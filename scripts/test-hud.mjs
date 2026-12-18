// Run after npm run build, against a dedicated Vite preview.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const url = process.env.HOME_TEST_URL || 'http://127.0.0.1:4198/'
const output = 'docs/redesign/shots/hud'
await mkdir(output, { recursive: true })
const errors = []
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})

// Match the first sheet in the design without depending on a live notes service.
const titles = ['agent实现', '功能实现', '浏览器渲染原理', 'Suspense', 'agent', '重新构建组件', 'Webpack打包过程分析']
const notes = Array.from({ length: 51 }, (_, i) => ({
  id: 'hud-' + i, title: titles[i] ?? '笔记 ' + (i + 1), summary: '', tags: [], updated_at: '2026-11-25T00:00:00Z',
}))

async function ready(page) {
  await page.locator('.pano-stage__webgl canvas').waitFor()
  await page.locator('.notes-wall__note').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
}

async function room(width, height, touch = false) {
  const page = await browser.newPage({
    viewport: { width, height }, deviceScaleFactor: 2, isMobile: touch, hasTouch: touch,
  })
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => {
    if (m.type() === 'error' && /WebGL|Shader Error/.test(m.text())) errors.push(m.text())
  })
  await page.route(/^https?:/, route => {
    const request = new URL(route.request().url())
    if (request.pathname === '/rest/v1/knowledge_cards') return route.fulfill({ json: request.searchParams.has('id') ? [] : notes })
    return request.origin === new URL(url).origin ? route.continue() : route.abort()
  })
  await page.addInitScript(mobile => {
    sessionStorage.setItem('continue-room-particles-v1', '1')
    sessionStorage.setItem('continue-room-view-v1', JSON.stringify({ yaw: mobile ? 0 : -6, pitch: mobile ? 0 : -4.5 }))
    localStorage.setItem('continue-lighting-mode-v1', 'morning')
  }, touch)
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await ready(page)
  return page
}

async function checkStyles(page, chat = false) {
  const selectors = [
    '.brand__name', '.pano-topbar__brand', '.pano-hint-note', '.ambient-lighting',
    '.ambient-mode-btn', '.ambient-radio-btn', '.compass-dock', '.compass-dial__deg',
    '.compass-zone-btn', '.compass-chat-btn',
  ]
  if (await page.locator('.pano-touch-hint').isVisible()) selectors.push('.pano-touch-hint')
  if (chat) selectors.push('.companion-chat', '.companion-chat__meta strong', '.companion-chat button')
  const failures = await page.evaluate(list => {
    const problems = []
    for (const selector of list) {
      const nodes = document.querySelectorAll(selector)
      if (!nodes.length) problems.push(selector + ' missing')
      for (const node of nodes) {
        const style = getComputedStyle(node)
        if (style.backdropFilter !== 'none' || /Georgia|Noto Serif|Songti|monospace/i.test(style.fontFamily)) {
          problems.push([selector, style.backdropFilter, style.fontFamily])
        }
        if (document.querySelector('.home-pano').dataset.period === 'night' &&
            node.matches('.ambient-lighting, .compass-dock, .companion-chat')) {
          const rgb = style.backgroundColor.match(/\d+/g).map(Number)
          if (rgb.length !== 3 || (rgb[0] + rgb[1] + rgb[2]) / 3 <= 180 || rgb[0] <= rgb[2]) {
            problems.push([selector, style.backgroundColor])
          }
        }
      }
    }
    return problems
  }, selectors)
  assert.deepEqual(failures, [])
}

async function layout(page) {
  const { width, height } = page.viewportSize()
  const { overflow, top, dock, problems } = await page.evaluate(() => {
    const rect = selector => document.querySelector(selector).getBoundingClientRect()
    const top = rect('.pano-topbar').bottom
    const dock = rect('.compass-dock')
    const problems = []
    // Check actual boxes too. The room itself clips overflow.
    for (const group of [
      '.pano-topbar__brand, .pano-hint-note, .pano-hint-restore, .ambient-lighting, .ambient-radio-btn, .pano-touch-hint, .companion-chat, .compass-dock',
      '.compass-zone-btn, .compass-chat-btn, .compass-dial',
      '.ambient-mode-btn, .ambient-lighting__current',
    ]) {
      const boxes = []
      for (const node of document.querySelectorAll(group)) {
        const box = node.getBoundingClientRect()
        if (!box.width) continue
        if (box.left < 0 || box.right > innerWidth || box.top < 0 || box.bottom > innerHeight ||
            boxes.some(b => box.left < b.right && box.right > b.left && box.top < b.bottom && box.bottom > b.top)) {
          problems.push([node.className, box.toJSON()])
        }
        boxes.push(box)
      }
    }
    return { overflow: document.documentElement.scrollWidth - innerWidth, top, dock: dock.top, problems }
  })
  console.log(width, height, { overflow, top, dock })
  assert.equal(overflow, 0)
  assert.deepEqual(problems, [])
  assert.ok(top < (width >= 768 ? 95 : 125))
  assert.ok(dock > height - 100)
  assert.match(await page.locator('.compass-dial__deg').textContent(), /^\d{1,3}°$/)
  if (width <= 420) assert.equal(await page.locator('.compass-dial').isVisible(), false)
  if (width === 390) {
    const hint = await page.locator('.pano-touch-hint').boundingBox()
    assert.ok(hint.y + hint.height < 587)
  }
  assert.deepEqual(errors, [])
}

async function shot(page, name) {
  await page.locator('.pano-toast').waitFor({ state: 'hidden' })
  await page.mouse.move(1, 1)
  await page.waitForTimeout(650) // let the room lighting and sticker transitions settle
  await layout(page)
  await page.screenshot({ path: output + '/' + name + '.png' })
  console.log(name)
}

async function mode(page, index) {
  const modes = page.locator('.ambient-mode-btn')
  assert.deepEqual(await modes.allTextContents(), ['跟随', '清晨', '午后', '夜晚'])
  await modes.nth(index).click()
  assert.equal(await page.locator('.ambient-mode-btn[data-active]').count(), 1)
  assert.equal(await modes.nth(index).getAttribute('data-active'), 'true')
  assert.equal(await modes.nth(index).getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('.ambient-mode-btn__star').count(), 1)
  await modes.nth(index).locator('svg.ambient-mode-btn__star').waitFor()
  if (index) assert.equal(await page.locator('.home-pano').getAttribute('data-period'), ['auto', 'morning', 'afternoon', 'night'][index])
}

async function radio(page, playing) {
  const button = page.locator('.ambient-radio-btn')
  await button.click()
  const toast = page.locator('.pano-toast')
  await toast.waitFor()
  assert.equal(await toast.evaluate(node => getComputedStyle(node).backdropFilter), 'none')
  assert.equal(await button.getAttribute('data-playing'), playing ? 'true' : null)
  assert.equal(await button.getAttribute('aria-pressed'), String(playing))
  assert.equal(await button.getByText('♪ ON').isVisible(), playing)
}

async function turn(page, zone, degrees) {
  const button = page.locator('.compass-zone-btn[data-zone="' + zone + '"]')
  const dock = page.locator('.compass-dock')
  const before = await dock.boundingBox()
  await button.click()
  await page.locator('.compass-dial__deg').filter({ hasText: new RegExp('^' + degrees + '°$') }).waitFor({ state: 'attached' })
  await button.locator('.compass-zone-btn__star').waitFor()
  assert.equal(await page.locator('.compass-zone-btn[data-active]').count(), 1)
  assert.equal(await button.getAttribute('aria-pressed'), 'true')
  await page.waitForFunction(id => {
    const node = document.querySelector('.compass-zone-btn[data-active]')
    return node?.dataset.zone === id && new DOMMatrix(getComputedStyle(node).transform).m42 < -5
  }, zone)
  assert.equal((await dock.boundingBox()).width, before.width)
}

try {
  const page = await room(1440, 900)
  await checkStyles(page)
  const replay = page.getByRole('button', { name: '重播入场动画' })
  await replay.click()
  await page.locator('.room-entry').waitFor()
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => document.activeElement?.matches('.room-entry-replay'))
  const fold = page.getByRole('button', { name: '收起操作提示' })
  const restore = page.getByRole('button', { name: '展开操作提示' })
  await fold.click()
  await restore.waitFor()
  assert.equal(await page.evaluate(() => sessionStorage.getItem('continue-hud-hint-folded-v1')), '1')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await ready(page)
  await restore.click()
  await fold.waitFor()
  await mode(page, 0)
  await mode(page, 1)
  await radio(page, true)
  await shot(page, 'desktop-morning-notes')
  await radio(page, false)
  await turn(page, 'resume', 90)
  await mode(page, 2)
  await fold.click()
  await shot(page, 'desktop-afternoon-desk')
  await restore.click()
  await turn(page, 'projects', 180)
  await mode(page, 3)
  await radio(page, true)
  await checkStyles(page)
  await shot(page, 'desktop-night-projects')
  await turn(page, 'experience', 270)
  await turn(page, 'notes', 0)
  const chat = page.locator('.compass-chat-btn')
  await chat.getByText('找他聊聊!').click()
  await page.locator('.companion-chat').waitFor()
  await page.locator('.compass-dial__deg').filter({ hasText: /^231°$/ }).waitFor()
  await checkStyles(page, true)
  await shot(page, 'desktop-chat-open')
  await page.keyboard.press('Escape')
  await page.locator('.companion-chat').waitFor({ state: 'detached' })
  assert.equal(await chat.getAttribute('aria-pressed'), 'false')
  for (const [width, height] of [[1200, 800], [768, 1024]]) {
    await page.setViewportSize({ width, height })
    await layout(page)
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await replay.waitFor({ state: 'detached' })
  assert.equal(await page.locator('.ambient-radio-btn__chime').evaluate(node => getComputedStyle(node).animationName), 'none')
  await page.close()

  for (const [width, height] of [[390, 844], [320, 568]]) {
    const mobile = await room(width, height, true)
    await checkStyles(mobile)
    await shot(mobile, width === 390 ? 'mobile-day' : 'mobile-320')
    if (width === 390) {
      await mode(mobile, 3)
      await radio(mobile, true)
      await checkStyles(mobile)
      await shot(mobile, 'mobile-night')
    }
    await mobile.locator('.compass-chat-btn').tap()
    await mobile.locator('.companion-chat__form input').waitFor()
    await mobile.locator('.companion-chat__close-btn').tap()
    await mobile.locator('.companion-chat').waitFor({ state: 'detached' })
    await mobile.close()
  }
  // Force the static guide without changing production feature detection.
  const fallback = await browser.newPage({ viewport: { width: 1200, height: 800 } })
  fallback.on('pageerror', e => errors.push(e.message))
  await fallback.route('**/rest/v1/knowledge_cards*', route => route.fulfill({ json: [] }))
  await fallback.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...args)
    }
  })
  await fallback.goto(url)
  await fallback.locator('.pano-fallback').waitFor()
  assert.match(await fallback.locator('.pano-hint-note').innerText(), /静态导览模式/)
  assert.equal(await fallback.locator('.room-entry-replay').count(), 0)
  await fallback.locator('.pano-fallback__chat-cta').click()
  await fallback.locator('.companion-chat').waitFor()
  await fallback.keyboard.press('Escape')
  await fallback.locator('.companion-chat').waitFor({ state: 'detached' })
  await fallback.close()
  assert.deepEqual(errors, [])
  console.log('HUD checks passed (pageerror: 0)')
} finally {
  await browser.close()
}
