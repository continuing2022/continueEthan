// Run against a production preview with the same browser and viewport for both builds.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const url = process.env.HOME_TEST_URL || 'http://127.0.0.1:5178/'
const errors = []

async function measure(browser, intro) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
  page.on('pageerror', error => errors.push(error.message))
  await page.route(/^https?:/, route => {
    const request = new URL(route.request().url())
    if (request.origin === new URL(url).origin) return route.continue()
    if (request.pathname.endsWith('/knowledge_cards')) return route.fulfill({ json: [] })
    return route.abort()
  })
  await page.addInitScript(withIntro => {
    if (!withIntro) sessionStorage.setItem('continue-room-particles-v1', '1')
    localStorage.setItem('continue-lighting-mode-v1', 'afternoon')
    const data = window.roomStats = { gaps: [], longTasks: [], graphics: {} }
    const proto = WebGL2RenderingContext.prototype
    for (const method of ['linkProgram', 'bufferData', 'texSubImage2D']) {
      const original = proto[method]
      proto[method] = function (...args) {
        data.graphics[method] = (data.graphics[method] || 0) + 1
        return original.apply(this, args)
      }
    }
    new PerformanceObserver(entries => {
      for (const task of entries.getEntries()) data.longTasks.push(Math.round(task.duration))
    }).observe({ type: 'longtask', buffered: true })
    let last
    function frame(now) {
      if (last) data.gaps.push(Math.round((now - last) * 10) / 10)
      last = now
      if (!data.roomMs && document.querySelector('.pano-stage__webgl canvas')) data.roomMs = Math.round(now)
      if (data.roomMs && !data.entryMs && !document.querySelector('.room-entry')) data.entryMs = Math.round(now)
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }, intro)
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.roomStats.entryMs)
  const startup = await page.evaluate(() => window.roomStats)
  console.log(intro ? 'First visit' : 'No intro', {
    canvasMountedMs: startup.roomMs, entryFinishedMs: startup.entryMs,
    maxGapMs: Math.max(...startup.gaps), longestTaskMs: Math.max(0, ...startup.longTasks),
  })
  await page.waitForTimeout(500)
  for (let lap = 1; lap <= 2; lap++) {
    const { gaps, graphics, longTasks, headings } = await page.evaluate(async () => {
      const stats = window.roomStats
      const stage = document.querySelector('.pano-stage')
      const headings = new Set()
      stats.graphics = {}
      stats.gaps = []
      stats.longTasks = []
      // One 3-degree wheel input per frame. Check the compass actually crossed all walls.
      for (let i = 0; i < 120; i++) {
        await new Promise(requestAnimationFrame)
        stage.dispatchEvent(new WheelEvent('wheel', { deltaY: 3 / .065, bubbles: true, cancelable: true }))
        headings.add(Math.floor(parseFloat(document.querySelector('.compass-dial__deg').textContent) / 90))
      }
      await new Promise(resolve => setTimeout(resolve, 350))
      return { ...stats, headings: headings.size }
    })
    gaps.sort((a, b) => a - b)
    console.log('Lap', lap, {
      p95Ms: gaps[Math.floor(gaps.length * .95)], maxGapMs: gaps.at(-1),
      over50Ms: gaps.filter(value => value > 50).length, longTasks, graphics,
    })
    assert.equal(headings, 4)
    assert.equal(graphics.linkProgram ?? 0, 0, 'A material compiled during the turn')
  }
  await page.close()
}

// A fresh browser process for each cold path, then another context with warm driver caches.
for (const intro of [true, false]) {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
  try {
    await measure(browser, intro)
    if (!intro) await measure(browser, false)
  } finally {
    await browser.close()
  }
}
assert.deepEqual(errors, [])
