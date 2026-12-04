// Run against the development server or a production preview.
import assert from 'node:assert/strict'
import fs from 'node:fs'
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

if (process.env.SCENE_SHOTS) {
  fs.mkdirSync(process.env.SCENE_SHOTS, { recursive: true })
}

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
  const s = el.style
  return {
    x: parseFloat(s.getPropertyValue('--cam-x') || '0'),
    y: parseFloat(s.getPropertyValue('--cam-y') || '0'),
    zoom: parseFloat(s.getPropertyValue('--cam-zoom') || '1'),
  }
})

// Verify character's shoe-bottom screen coordinate matches the exact shader projection of charAnchor (0.50, 0.77) on the rug.
const rugAlignmentDelta = p => p.evaluate(() => {
  const scene = document.querySelector('.scene')
  const world = document.querySelector('.world')
  const charEl = document.querySelector('.character')
  const cs = getComputedStyle(scene)
  const coverX = parseFloat(cs.getPropertyValue('--cover-x'))
  const coverY = parseFloat(cs.getPropertyValue('--cover-y'))
  const coverW = parseFloat(cs.getPropertyValue('--cover-w'))
  const coverH = parseFloat(cs.getPropertyValue('--cover-h'))
  const camX = parseFloat(world.style.getPropertyValue('--cam-x') || '0')
  const camY = parseFloat(world.style.getPropertyValue('--cam-y') || '0')
  const camZoom = parseFloat(world.style.getPropertyValue('--cam-zoom') || '1')

  // Expected rug anchor screen coordinates from unified camera math:
  const rugBaseX = coverX + 0.50 * coverW - window.innerWidth / 2
  const rugBaseY = coverY + 0.77 * coverH - window.innerHeight / 2
  const expectedX = window.innerWidth / 2 + (rugBaseX - camX) * camZoom
  const expectedY = window.innerHeight / 2 + (rugBaseY - camY) * camZoom

  // Actual rendered character foot-bottom (48.5% X, 95.8% Y of .character rect):
  const rect = charEl.getBoundingClientRect()
  const actualX = rect.left + rect.width * 0.485
  const actualY = rect.top + rect.height * 0.958
  return Math.hypot(actualX - expectedX, actualY - expectedY)
})

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

async function snapshot(p, name) {
  if (process.env.SCENE_SHOTS) await p.screenshot({ path: process.env.SCENE_SHOTS + '/' + name + '.png' })
}

try {
  await page.goto(url)
  await page.locator('.character__canvas[data-ready]').waitFor()
  await page.locator('.scene-bg[data-loaded="true"]').waitFor()

  // Verify zero night-mode residue
  assert.equal(await page.locator('.theme-toggle').count(), 0, 'Night mode toggle must be removed')
  assert.equal(await page.locator('meta[name="color-scheme"]').getAttribute('content'), 'light')
  assert.equal(await page.locator('html').getAttribute('data-theme'), null)
  assert.equal(await page.locator('.backdrop').count(), 0, 'Legacy backdrop must be removed')

  // Dashed rug ellipse must be hidden when idle
  const idleOrbitOpacity = await page.locator('.orbit').evaluate(el => parseFloat(getComputedStyle(el).opacity))
  assert.equal(idleOrbitOpacity, 0, 'Dashed rug ellipse must stay hidden at idle')
  assert.ok((await rugAlignmentDelta(page)) < 1.5, 'Character feet must sit on rug anchor at idle')
  await snapshot(page, 'idle')

  // Verify parallax across layers on horizontal mouse sweep & zero rug slip
  await move(page, { x: 120, y: 450 }, 6)
  await page.waitForTimeout(180)
  assert.ok((await rugAlignmentDelta(page)) < 1.5, 'Character feet must not slide on rug when mouse is left')
  const leftLeaves = await page.locator('.fg-leaves').evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41)
  await move(page, { x: 1320, y: 450 }, 8)
  await page.waitForTimeout(180)
  assert.ok((await rugAlignmentDelta(page)) < 1.5, 'Character feet must not slide on rug when mouse is right')
  const rightLeaves = await page.locator('.fg-leaves').evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41)
  assert.ok(Math.abs(rightLeaves - leftLeaves) > 25, 'Foreground leaves must exhibit strong parallax shift')

  const actor = await center(page, '.character-hit')
  await move(page, actor)
  await state(page, 'expanding')
  await state(page, 'expanded')
  const expandedOrbitOpacity = await page.locator('.orbit').evaluate(el => parseFloat(getComputedStyle(el).opacity))
  assert.ok(expandedOrbitOpacity > 0.7, 'Dashed rug ellipse must fade in when navigation expands')
  await snapshot(page, 'expanded')

  // Verify on-demand rendering stops completely when mouse is stationary
  await page.waitForFunction(() => document.querySelector('.scene')?.dataset.rendering === 'false', null, { timeout: 4000 })
  const rendersBefore = await page.locator('.scene-bg__canvas').getAttribute('data-renders')
  await page.waitForTimeout(350)
  const rendersAfter = await page.locator('.scene-bg__canvas').getAttribute('data-renders')
  assert.equal(rendersAfter, rendersBefore, 'WebGL render loop must stop completely when stationary')
  console.log('PASS daytime-only, rug foot-anchor lock, multi-layer parallax, and on-demand render stop')

  const glanceTarget = await center(page, link('resume'))
  await move(page, glanceTarget)
  await page.waitForFunction(() => document.querySelector('.home')?.dataset.hoverCard === 'resume')
  await page.waitForTimeout(120)
  assert.equal(await page.locator('.home').getAttribute('data-nav'), 'expanded')
  await move(page, actor)
  await page.waitForTimeout(180)
  assert.equal(await page.locator('.home').getAttribute('data-nav'), 'expanded')

  const expectedPanSigns = {
    projects:   [-1, -1], // 左侧书架和地球仪
    experience: [1, -1],  // 右侧窗外的城市
    notes:      [-1, 1],  // 地毯上摊开的书
    resume:     [1, 1],   // 右侧铁皮柜和书堆
  }

  for (const id of ids) {
    const departure = await center(page, link(id))
    const initialBox = await page.locator(link(id)).boundingBox()
    for (let i = 1; i <= 12; i++) {
      await move(page, { x: actor.x + (departure.x - actor.x) * i / 12, y: actor.y + (departure.y - actor.y) * i / 12 })
      await page.waitForTimeout(65)
    }
    await state(page, 'focused', id)
    const arrival = await center(page, link(id))
    const focusedBox = await page.locator(link(id)).boundingBox()
    assert.ok(distance(arrival, departure) < 3, 'Card center must stay anchored under pointer: ' + id)
    assert.ok(focusedBox.width > initialBox.width * 1.08, 'Focused card must zoom in place: ' + id)
    const hit = await page.evaluate(({ x, y }) =>
      document.elementFromPoint(x, y)?.closest('.nav-card')?.parentElement?.dataset.card, departure)
    assert.equal(hit, id, 'Pointer must still rest directly on ' + id + ' when focused (not blocked by fg_leaves)')

    // Verify camera moved toward the corresponding room object & zoomed ~1.35 without character slipping off rug
    const pose = await camera(page)
    const [sx, sy] = expectedPanSigns[id]
    assert.ok(pose.zoom > 1.3, 'Camera must zoom in (~1.35) on ' + id + ', got ' + pose.zoom)
    assert.ok(pose.x * sx > 30, `Camera X (${pose.x}) must pan toward ${id} room target`)
    assert.ok(pose.y * sy > 20, `Camera Y (${pose.y}) must pan toward ${id} room target`)
    assert.ok((await rugAlignmentDelta(page)) < 1.5, 'Character feet must stay locked to rug during focus on ' + id)

    await snapshot(page, 'focused_' + id)

    await move(page, { x: departure.x + 2, y: departure.y + 1 })
    await page.waitForTimeout(220)
    await state(page, 'focused', id)
    if (id === 'projects') {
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
  console.log('PASS four slow approaches, room object camera pan/zoom, stationary pointer, and local blink')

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
  assert.ok(Math.hypot(returned.x, returned.y, returned.zoom - 1) < .01)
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
  assert.equal(await page.locator('.theme-toggle').count(), 0, 'Section page must not have night mode toggle')
  await page.locator('.section-back').click()
  await page.waitForURL(url)
  await state(page, 'idle')
  console.log('PASS keyboard activation, cancelled route, committed route and return')

  for (const viewport of [{width: 320, height: 568}, {width: 844, height: 390}]) {
    await page.setViewportSize(viewport)
    await page.waitForFunction(({width}) => {
      const r = document.querySelector('.character-hit').getBoundingClientRect()
      return Math.abs(r.x + r.width / 2 - width / 2) < 2
    }, viewport)
    assert.ok((await rugAlignmentDelta(page)) < 1.5, 'Character feet must stay on rug after resize to ' + viewport.width + 'x' + viewport.height)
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
  console.log('PASS resize cover recalculation, rug lock, and click at captured entrance')

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  track(mobile)
  await mobile.goto(url)
  await mobile.locator('.scene-bg[data-loaded="true"]').waitFor()
  await mobile.locator('.character-hit').tap()
  await state(mobile, 'expanded')
  await mobile.locator(link('notes')).tap()
  await state(mobile, 'focused', 'notes')
  const mobilePose = await camera(mobile)
  assert.ok(mobilePose.zoom > 1.2 && mobilePose.x < -20, 'Touch focus must drive camera pan and zoom')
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
  console.log('PASS portrait touch focus camera parallax, background dismissal, and two-tap navigation')

  const reduced = await browser.newPage({ reducedMotion: 'reduce' })
  track(reduced)
  await reduced.route('**/character/timeline.json', route => route.abort())
  await reduced.goto(url)
  await reduced.locator('.scene-bg[data-mode="static"]').waitFor()
  await reduced.locator('.character-hit').click()
  await state(reduced, 'expanded')
  for (const id of ids) {
    await move(reduced, await center(reduced, link(id)))
    await state(reduced, 'focused', id)
    assert.deepEqual(await camera(reduced), { x: 0, y: 0, zoom: 1 })
  }
  await reduced.locator(link('experience')).click()
  await reduced.waitForURL('**/experience')
  console.log('PASS reduced motion static cover fallback, disabled parallax/pan, and direct card click')

  // WebGL unavailable fallback + missing scene assets graceful warning test
  const noWebgl = await browser.newPage()
  track(noWebgl)
  await noWebgl.addInitScript(() => { window.__DISABLE_WEBGL__ = true })
  await noWebgl.goto(url)
  await noWebgl.locator('.scene-bg[data-mode="static"][data-loaded="true"]').waitFor()
  console.log('PASS WebGL-unavailable static cover fallback')

  const missingScene = await browser.newPage()
  const warnings = []
  missingScene.on('console', msg => { if (msg.type() === 'warning') warnings.push(msg.text()) })
  track(missingScene)
  await missingScene.route('**/scene/**', route => route.abort())
  await missingScene.route('**/character/timeline.json', route => route.abort())
  await missingScene.goto(url)
  await missingScene.locator('.scene-bg[data-missing="true"]').waitFor()
  assert.ok(warnings.some(w => w.includes('素材缺失')), 'Must log warning in console when scene assets are missing')
  await missingScene.locator('.character-hit').click()
  await state(missingScene, 'expanded')
  await missingScene.locator(link('notes')).click()
  await missingScene.waitForURL('**/notes')
  console.log('PASS missing scene assets gradient fallback and console warning without errors')

  assert.deepEqual(errors, [])
} catch (error) {
  console.error('Last desktop state', await page.locator('main').first().evaluate(el => ({ ...el.dataset })).catch(() => null))
  console.error('Errors', errors)
  throw error
} finally {
  await browser.close()
}
