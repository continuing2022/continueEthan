// Run against a local Vite preview. Optional ROOM_SHOTS saves repeatable comparison views.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const url = process.env.HOME_TEST_URL || 'http://127.0.0.1:5178/'
const output = process.env.ROOM_SHOTS
if (output) await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', args: ['--enable-unsafe-swiftshader'] })
const errors = []
const noteRows = Array.from({ length: 8 }, (_, i) => ({
  id: 'note-' + i,
  title: i === 0 ? '一篇很长的测试笔记，用来检查软木板上便签的换行和折角' : '笔记 ' + i,
  summary: '', tags: [], updated_at: `2026-11-${30 - i}T00:00:00Z`,
}))

async function room(touch, reduce) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1200, height: 800 },
    hasTouch: touch, isMobile: touch, reducedMotion: reduce ? 'reduce' : 'no-preference',
  })
  page.setDefaultTimeout(10000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => {
    if (m.type() === 'error' && /WebGL|Shader Error/.test(m.text())) errors.push(m.text())
  })
  // Isolate the optional notes feed and remote game. Verify the local frame and controls.
  await page.route(/^https?:/, route => {
    const request = new URL(route.request().url())
    if (request.pathname === '/rest/v1/knowledge_cards') {
      if (request.searchParams.get('select') === 'content') return route.fulfill({ json: [{ content: '测试正文' }] })
      return route.fulfill({ json: request.searchParams.has('id') ? [] : noteRows })
    }
    if (request.origin === new URL(url).origin) return route.continue()
    if (route.request().isNavigationRequest()) return route.fulfill({ contentType: 'text/html', body: '<main>Game frame</main>' })
    return route.abort()
  })
  await page.addInitScript(() => {
    sessionStorage.setItem('continue-room-particles-v1', '1')
    sessionStorage.setItem('continue-room-view-v1', JSON.stringify({ yaw: 90, pitch: -5.5 }))
    localStorage.setItem('continue-lighting-mode-v1', 'afternoon')
  })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.locator('.pano-stage canvas').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(800)
  return page
}

async function screenshot(page, name) {
  if (output) await page.screenshot({ path: output + '/' + name + '.png' })
}

const yaw = page => page.locator('.compass-dial__deg').evaluate(el => parseFloat(el.textContent))
const delta = (a, b) => (b - a + 540) % 360 - 180

async function checkWalls(page, activate, touch) {
  const dialog = page.locator('.exhibit-modal')
  await page.keyboard.press('4')
  const cards = page.locator('.experience-timeline__entry')
  await cards.first().waitFor()
  assert.equal(await cards.count(), 3)
  await screenshot(page, touch ? 'mobile-work' : 'work')
  for (const card of await cards.all()) {
    const title = (await card.getAttribute('aria-label')).split('：')[1]
    await activate(card)
    await dialog.waitFor()
    assert.equal(await page.locator('#exhibit-modal-title').innerText(), title)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(await yaw(page), 270)
  }

  await page.keyboard.press('1')
  const notes = page.locator('.notes-wall__note')
  await notes.first().waitFor()
  assert.equal(await notes.count(), 7)
  await screenshot(page, touch ? 'mobile-notes' : 'notes')
  await activate(page.locator('.notes-wall__new'))
  await page.locator('.diary-draft textarea').waitFor()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  const change = page.locator('.notes-wall__change')
  await change.evaluate(button => button.scrollIntoView({ block: 'center', inline: 'center' }))
  assert.equal(await page.locator('.css3d-renderer-root').evaluate(root => root.scrollLeft), 0)
  await activate(change)
  assert.equal(await notes.count(), 1)
  await activate(notes.first())
  await page.waitForURL('**/notes#note-7')
  await page.goBack()
  await notes.first().waitFor()
  assert.equal(await notes.count(), 1)
  assert.equal(await yaw(page), 0)
  await activate(page.locator('.notes-wall__change'))
  assert.equal(await notes.count(), 7)
}

async function sweep(page, touch, direction) {
  const { width, height } = page.viewportSize()
  const session = touch ? await page.context().newCDPSession(page) : null
  const y = Math.round(height * 0.695)
  const start = width * (direction > 0 ? 0.82 : 0.18)
  const end = width - start
  let last = await yaw(page)
  let travel = 0
  for (let n = 0; n < 20 && travel < 360; n++) {
    if (touch) {
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: start, y }] })
      for (let step = 1; step <= 6; step++) {
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: start + (end - start) * step / 6, y }] })
      }
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } else {
      await page.mouse.move(start, y)
      await page.mouse.down()
      await page.mouse.move(end, y, { steps: 8 })
      await page.mouse.up()
    }
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
    const next = await yaw(page)
    const change = direction * delta(last, next)
    assert.ok(change > 0 && change < 110, 'drag interrupted at ' + last + ' to ' + next)
    travel += change
    last = next
    assert.equal(await page.locator('.exhibit-modal').count(), 0)
    assert.equal(page.url(), url)
  }
  await session?.detach()
  assert.ok(travel >= 360)
  console.log(touch ? 'touch' : 'mouse', 'rotation', Math.round(travel) * direction)
}

try {
  for (const touch of [false, true]) {
    const page = await room(touch, true)
    const activate = locator => touch ? locator.tap() : locator.click()
    const apps = page.locator('.desk-panel nav button')
    assert.equal(await apps.count(), 4)
    await screenshot(page, touch ? 'mobile-desk' : 'desk')
    for (let i = 0; i < 3; i++) {
      await activate(apps.nth(i))
      await page.locator('.exhibit-modal').waitFor()
      console.log('opened', await page.locator('#exhibit-modal-title').innerText())
      await page.keyboard.press('Escape')
      await page.locator('.exhibit-modal').waitFor({ state: 'hidden' })
      assert.equal(await yaw(page), 90)
    }
    await activate(apps.last())
    await page.locator('.desk-game__frame').waitFor()
    await screenshot(page, touch ? 'mobile-game' : 'desk-game')
    if (!touch) {
      await activate(page.locator('.desk-game__btn--primary'))
      await activate(page.locator('.desk-game__fs-exit').first())
      await page.locator('.desk-game__fs-exit').waitFor({ state: 'hidden' })
    }
    await activate(page.locator('.desk-game__actions button').first())
    await apps.first().waitFor()
    // The desktop remounts before the camera restores its pre-game heading.
    await page.locator('.compass-dial__deg').filter({ hasText: /^90°$/ }).waitFor({ state: 'attached' })

    if (!touch) {
      await page.mouse.move(783, 325)
      const tip = page.locator('.prop-tooltip')
      assert.match(await tip.innerText(), /台灯/)
      await page.mouse.click(783, 325)
      await page.mouse.move(600, 530)
      await page.locator('.ambient-mode-btn').last().click()
      await page.waitForTimeout(200)
      await screenshot(page, 'lowered-lamp')
      await page.keyboard.press('c')
      await screenshot(page, 'curtain-closed')
      await page.keyboard.press('c')
      await page.mouse.move(296, 175)
      assert.match(await tip.innerText(), /窗帘/)
      await page.mouse.down()
      await page.mouse.move(436, 175, { steps: 6 })
      await page.mouse.up()
      await page.waitForTimeout(100)
      assert.equal(await yaw(page), 90)
      await page.mouse.move(476, 346)
      await page.mouse.down()
      await page.mouse.move(290, 346, { steps: 6 })
      await page.mouse.up()
      await page.waitForTimeout(100)
      assert.equal(await page.locator('.exhibit-modal').count(), 0)
      assert.notEqual(await yaw(page), 90)
    }
    await page.keyboard.press('2')
    for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowUp')
    await sweep(page, touch, 1)
    for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowDown')
    await sweep(page, touch, -1)
    await checkWalls(page, activate, touch)
    await page.close()
  }

  const page = await room(false, false)
  await page.evaluate(() => {
    window.windTest = { notes: [], levels: [], air: [] }
    for (const [klass, method, bucket] of [
      [OscillatorNode, 'start', 'notes'], [AudioBufferSourceNode, 'start', 'air'], [AudioParam, 'setTargetAtTime', 'levels'],
    ]) {
      const original = klass.prototype[method]
      klass.prototype[method] = function (...args) {
        window.windTest[bucket].push(args[0])
        return original.apply(this, args)
      }
    }
  })
  const sound = page.locator('.ambient-radio-btn')
  await sound.click()
  assert.equal(await sound.getAttribute('aria-pressed'), 'true')
  await page.keyboard.press('c')
  await page.keyboard.press('c')
  await page.locator('.ambient-mode-btn').last().click()
  await sound.click()
  assert.equal(await sound.getAttribute('aria-pressed'), 'false')
  const { notes, air, levels } = await page.evaluate(() => window.windTest)
  assert.ok(air.length === 1 && notes.length >= 5 && notes[0] > air[0] + 0.5)
  assert.ok(levels[0] < levels[1] && levels[2] < levels[1] && levels.at(-1) === 0)
  console.log('wind levels', levels)
  await page.mouse.move(640, 540)
  await page.mouse.wheel(0, 400)
  await page.waitForTimeout(650)
  assert.equal(await yaw(page), 116)
  await page.mouse.wheel(-325, 0)
  await page.waitForTimeout(650)
  assert.equal(await yaw(page), 90)
  await page.close()
  assert.deepEqual(errors, [])
  console.log('Panoramic room checks passed')
} finally {
  await browser.close()
}
