// Run against the development server or a production preview.
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright-core'

const url = process.env.HOME_TEST_URL || 'http://127.0.0.1:5178/'
const engine = process.env.TEST_BROWSER || 'chromium'
const browser = await ({ chromium, firefox, webkit })[engine].launch({
  ...(engine === 'chromium' ? { channel: process.env.CHROME_CHANNEL || 'chrome' } : {}),
})
const errors = []
const ids = ['projects', 'experience', 'notes', 'resume']
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const track = (p) => p.on('pageerror', error => errors.push(error.message))
track(page)

const state = (p, kind, card = null) => p.waitForFunction(([kind, card]) => {
  const s = document.querySelector('.home')?.dataset
  return s?.nav === kind && (!card || s.focused === card)
}, [kind, card], { timeout: 8000 })
const link = id => '[data-card="' + id + '"] a'
async function center(p, selector) {
  const box = await p.locator(selector).boundingBox()
  assert.ok(box, selector + ' must be visible')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
const move = (p, pt, steps = 1) => p.mouse.move(pt.x, pt.y, { steps })
const camera = p => p.locator('.world').evaluate(el => {
  const m = new DOMMatrixReadOnly(getComputedStyle(el).transform)
  return { x: m.m41, y: m.m42, z: m.m43 }
})
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
async function snapshot(p, name) {
  if (process.env.SCENE_SHOTS) await p.screenshot({ path: process.env.SCENE_SHOTS + '/' + name + '.png' })
}

try {
  await page.goto(url)
  await page.locator('.character__canvas[data-ready]').waitFor()
  await snapshot(page, 'idle')
  await page.mouse.move(6, 300)
  const actor = await center(page, '.character-hit')
  await move(page, actor)
  await state(page, 'expanding')
  await state(page, 'expanded')
  await snapshot(page, 'expanded')
  const glanceTarget = await center(page, link('resume'))
  await move(page, glanceTarget)
  await page.waitForFunction(() => document.querySelector('.home')?.dataset.hoverCard === 'resume')
  await page.waitForTimeout(120)
  assert.equal(await page.locator('.home').getAttribute('data-nav'), 'expanded')
  await move(page, actor)
  await page.waitForTimeout(180)
  assert.equal(await page.locator('.home').getAttribute('data-nav'), 'expanded')

  for (const id of ids) {
    const departure = await center(page, link(id))
    const initialBox = await page.locator(link(id)).boundingBox()
    // A slow cross-stage walk outlasts the leave grace period.
    for (let i = 1; i <= 12; i++) {
      await move(page, { x: actor.x + (departure.x - actor.x) * i / 12, y: actor.y + (departure.y - actor.y) * i / 12 })
      await page.waitForTimeout(65)
    }
    await state(page, 'focused', id)
    const arrival = await center(page, link(id))
    const focusedBox = await page.locator(link(id)).boundingBox()
    assert.ok(distance(arrival, departure) < 2, 'Card center must stay anchored under pointer: ' + id)
    assert.ok(focusedBox.width > initialBox.width * 1.08, 'Focused card must zoom in place: ' + id)
    const hit = await page.evaluate(({ x, y }) =>
      document.elementFromPoint(x, y)?.closest('.nav-card')?.parentElement?.dataset.card, departure)
    assert.equal(hit, id, 'Pointer must still rest directly on ' + id + ' when focused')
    const pose = await camera(page)
    assert.ok(pose.z > 0)
    await move(page, { x: departure.x + 2, y: departure.y + 1 })
    await page.waitForTimeout(220)
    await state(page, 'focused', id)
    if (id === 'projects') {
      await snapshot(page, 'focused')
      // During a held gaze the body frame is stationary; only eye pixels change.
      const localBlink = await page.evaluate(async () => {
        const canvas = document.querySelector('.character__canvas')
        const ctx = canvas.getContext('2d')
        let base = null
        let head = ''
        const start = performance.now()
        while (performance.now() - start < 6500) {
          await new Promise(requestAnimationFrame)
          const frame = canvas.dataset.frame || ''
          if (!frame.includes('/eyes-')) {
            if (head !== frame) {
              head = frame
              base = ctx.getImageData(0, 0, canvas.width, canvas.height).data
            }
          } else if (base && frame.startsWith(head + '/eyes-') && Number(frame.split('-').pop()) >= .95) {
            const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
            let eyes = 0
            let body = 0
            for (let i = 0; i < data.length; i += 4) {
              if (Math.abs(data[i] - base[i]) < 3) continue
              const y = Math.floor(i / 4 / canvas.width)
              if (y > 220) body++
              else eyes++
            }
            return { eyes, body }
          }
        }
        return null
      })
      assert.ok(localBlink && localBlink.eyes > 80 && localBlink.body === 0, JSON.stringify(localBlink))
    }
    await move(page, await center(page, '.character-hit'))
    await state(page, 'expanded')
  }
  console.log('PASS four slow approaches, projected focus, stationary pointer and entry hysteresis')

  await page.evaluate(() => {
    window.navHistory = []
    new MutationObserver(() => window.navHistory.push(document.querySelector('.home').dataset.nav))
      .observe(document.querySelector('.home'), { attributes: true, attributeFilter: ['data-nav', 'data-focused'] })
  })
  for (const id of [...ids, ...ids].reverse()) {
    await move(page, await center(page, link(id)))
    await state(page, 'focusing', id)
    await page.waitForTimeout(70)
  }
  await state(page, 'focused', 'projects')
  const history = await page.evaluate(() => window.navHistory)
  assert.ok(!history.some(k => ['idle','expanded','recovering','collapsing'].includes(k)), history.join(', '))
  const corners = [{x: 5, y: 895}, {x: 1430, y: 884}, {x: 8, y: 80}]
  for (let i = 0; i < 24; i++) await move(page, corners[i % corners.length])
  await move(page, await center(page, link('notes')))
  await state(page, 'focused', 'notes')
  console.log('PASS eight in-flight redirects and rapid pointer sweep')

  await move(page, { x: 4, y: 890 })
  await state(page, 'recovering')
  await move(page, await center(page, link('experience')))
  await state(page, 'focusing', 'experience')
  await page.keyboard.press('Escape')
  await state(page, 'collapsing')
  await page.waitForTimeout(140)
  await move(page, await center(page, '.character-hit'))
  await state(page, 'expanding')
  await state(page, 'expanded')
  await page.keyboard.press('Escape')
  await state(page, 'collapsing')
  await move(page, await center(page, link('projects')))
  await state(page, 'focusing', 'projects')
  await page.keyboard.press('Escape')
  await state(page, 'idle')
  const returned = await camera(page)
  assert.ok(Math.hypot(returned.x, returned.y, returned.z) < .01)
  console.log('PASS recovery redirected, collapse reversed, camera returned to rest')

  await page.locator('.character-hit').focus()
  await page.keyboard.press('Enter')
  await state(page, 'expanded')
  await page.keyboard.press('Tab')
  await state(page, 'focused', 'projects')
  await page.keyboard.press('Enter')
  await state(page, 'navigating')
  await page.keyboard.press('Escape')
  await state(page, 'idle')
  assert.equal(new URL(page.url()).pathname, new URL(url).pathname)
  assert.ok(await page.locator('.character-hit').evaluate(el => el === document.activeElement))
  await page.keyboard.press('Enter')
  await state(page, 'expanded')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.waitForURL('**/projects')
  await page.locator('.section-back').click()
  await page.waitForURL(url)
  await state(page, 'idle')
  console.log('PASS keyboard activation, cancelled route, committed route and return')

  for (const viewport of [{width: 320, height: 568}, {width: 844, height: 390}]) {
    await page.setViewportSize(viewport)
    // WebKit can acknowledge the viewport change before its new layout paints.
    await page.waitForFunction(({width, height}) => {
      const r = document.querySelector('.character-hit').getBoundingClientRect()
      return Math.abs(r.x + r.width / 2 - width / 2) < 1 && Math.abs(r.y + r.height / 2 - height / 2) < 1
    }, viewport)
    await move(page, await center(page, '.character-hit'))
    await state(page, 'expanded')
    const entry = await center(page, link('resume'))
    await move(page, entry)
    await state(page, 'focused', 'resume')
    await page.mouse.click(entry.x, entry.y)
    await page.waitForURL('**/resume')
    await page.locator('.section-back').click()
    await state(page, 'idle')
  }
  console.log('PASS immediate hover after resize and click at the captured entrance')

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: 'dark' })
  track(mobile)
  await mobile.goto(url)
  await mobile.locator('.character-hit').tap()
  await state(mobile, 'expanded')
  await mobile.locator(link('notes')).tap()
  await state(mobile, 'focused', 'notes')
  await snapshot(mobile, 'mobile')
  await mobile.touchscreen.tap(8, 800)
  await state(mobile, 'idle')
  await mobile.locator('.character-hit').tap()
  await state(mobile, 'expanded')
  for (const id of ids) {
    await mobile.locator(link(id)).tap()
    await state(mobile, 'focused', id)
    const pt = await center(mobile, link(id))
    assert.ok(pt.x > 0 && pt.x < 390 && pt.y > 0 && pt.y < 844)
  }
  await mobile.locator(link('resume')).tap()
  await mobile.waitForURL('**/resume')
  assert.equal(await mobile.locator('.theme-toggle').count(), 0)
  const sky = await mobile.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)
  assert.equal(sky, 'rgb(223, 231, 242)')
  console.log('PASS touch retarget, background dismissal and two-tap navigation')

  const reduced = await browser.newPage({ reducedMotion: 'reduce' })
  track(reduced)
  await reduced.route('**/character/timeline.json', route => route.abort())
  await reduced.goto(url)
  await reduced.locator('.character-hit').click()
  await state(reduced, 'expanded')
  for (const id of ids) {
    await move(reduced, await center(reduced, link(id)))
    await state(reduced, 'focused', id)
    assert.deepEqual(await camera(reduced), { x: 0, y: 0, z: 0 })
  }
  await reduced.locator(link('experience')).click()
  await reduced.waitForURL('**/experience')
  console.log('PASS reduced motion, missing atlas and direct card click')

  const offline = await browser.newPage()
  track(offline)
  await offline.route('**/character/timeline.json', route => route.abort())
  await offline.goto(url)
  await offline.locator('.character-hit').click()
  await state(offline, 'expanded')
  await move(offline, await center(offline, link('notes')))
  await state(offline, 'focused', 'notes')
  await offline.locator(link('notes')).click()
  await offline.waitForURL('**/notes')
  console.log('PASS normal-motion navigation with unavailable character frames')
  assert.deepEqual(errors, [])
} catch (error) {
  console.error('Last desktop state', await page.locator('main').first().evaluate(el => ({ ...el.dataset })))
  console.error('History', await page.evaluate(() => window.navHistory), errors)
  throw error
} finally {
  await browser.close()
}
