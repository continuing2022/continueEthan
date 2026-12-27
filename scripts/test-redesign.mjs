import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const output = 'docs/redesign/shots/p4p5'
const baseURL = process.env.REDESIGN_URL ?? 'http://localhost:5174'
const errors = []
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })

async function cinema(page, width, shot) {
  const desktop = width >= 980
  const movies = ['foliora', 'dailo', 'foodnote', 'panoramic-room', 'feishu-lite-blocks']
  const stage = page.locator('.cinema-stage')
  const room = page.locator('.screening[open]')
  const position = () => stage.evaluate(el => getComputedStyle(el).position)
  const active = async index => {
    const id = movies[index]
    await page.locator(`#${id}[data-active]`).waitFor()
    await page.locator('.picks button[aria-current="true"]').filter({ hasText: '0' + (index + 1) }).waitFor()
    assert.match(await page.locator('.film-strip span').innerText(), new RegExp('0' + (index + 1) + ' / 05'))
  }

  assert.equal(await page.locator('.movie').count(), 5)
  assert.equal(await page.locator('video').count(), 0)
  assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some(r => r.name.endsWith('.mp4'))), false)
  assert.equal(await position(), desktop ? 'sticky' : 'static')
  assert.ok(await page.evaluate(() => document.fonts.check('24px "ZCOOL KuaiLe"')))
  assert.ok(await page.locator('h1').evaluate(h => !h.firstElementChild || h.firstElementChild.offsetHeight > 24))
  for (const [percent, index] of [[0, 0], [50, 2], [100, 4]]) {
    await page.evaluate(p => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * p / 100), percent)
    await active(index)
    await page.waitForTimeout(850)
    if (desktop) {
      const centered = await page.locator('.movie[data-active]').evaluate(card => {
        const box = card.getBoundingClientRect()
        const bar = document.querySelector('.film-controls').getBoundingClientRect()
        const sign = document.querySelector('.marquee').getBoundingClientRect()
        const header = document.querySelector('.section-header').getBoundingClientRect()
        return Math.abs(box.x + box.width / 2 - innerWidth / 2) < 2 && bar.bottom <= innerHeight && sign.top >= header.bottom
      })
      assert.ok(centered, 'poster, sign or film controls out of place')
    }
    await shot('gallery-' + percent, true)
  }

  if (desktop) {
    await page.locator('.film-controls button').first().click()
    await active(3)
    await page.waitForTimeout(750)
    await page.keyboard.press('ArrowRight')
    await active(4)
    await page.waitForTimeout(750)
    await page.keyboard.press('ArrowLeft')
    await active(3)
    await page.waitForTimeout(750)
  }
  await page.locator('.picks button').first().press('Enter')
  await active(0)
  await page.waitForTimeout(950)
  await page.locator('#foliora .preview img').click()
  const checkRoom = async index => {
    const id = movies[index]
    await page.waitForURL('**/projects#' + id)
    await page.locator(`.screening[open][data-flip-id="${id}"]`).waitFor()
    assert.equal(await room.locator('h2').innerText(), await page.locator('#' + id + ' h2').innerText())
    assert.equal(await room.locator('.koma').count(), 4)
    assert.deepEqual(await room.locator('.koma b').allTextContents(), ['起', '承', '转', '合'])
    assert.deepEqual(await room.locator('.sticker').allTextContents(), await page.locator('#' + id + ' .sticker').allTextContents())
    assert.equal(await room.locator('.cast a').getAttribute('href'), await page.locator('#' + id + ' a').getAttribute('href'))
    assert.equal(await page.locator('video').count(), index < 3 ? 1 : 0)
    if (index < 3) {
      await page.waitForFunction(() => document.querySelector('video')?.currentTime > 0)
    } else {
      await room.locator('.projector').waitFor()
      await room.locator('.project-media img').evaluate(img => img.decode())
    }
    await page.waitForTimeout(1100)
    assert.equal(await room.evaluate(el => el.scrollWidth - el.clientWidth), 0)
    assert.equal(await room.evaluate(el => el.contains(document.activeElement)), true)
  }
  await checkRoom(0)
  await page.mouse.move(2, 2)
  await page.waitForTimeout(1800)
  await shot('room-foliora', true)
  if (!desktop) {
    await room.evaluate(el => { el.scrollTop = el.scrollHeight })
    await shot('room-credits', true)
  }
  for (const index of [1, 2, 3]) {
    await room.getByRole('button', { name: /下一部连映/ }).click()
    await checkRoom(index)
    if (index === 3) {
      await page.mouse.move(2, 2)
      await page.waitForTimeout(400)
      await shot('room-panoramic', true)
    }
  }
  await page.keyboard.press('Escape')
  await page.locator('dialog.screening').waitFor({ state: 'detached' })
  await page.waitForURL('**/projects')
  await active(3)
  await page.locator('#panoramic-room .admit:focus').waitFor()
  assert.equal(await page.locator('video').count(), 0)
  await page.goto('/projects#dailo')
  await checkRoom(1)
  await active(1)
  await page.reload()
  await checkRoom(1)
  await active(1)
  await room.locator('header button').click()
  await page.locator('dialog.screening').waitFor({ state: 'detached' })
  await page.locator('#dailo .admit:focus').waitFor()
  await page.locator('#dailo .admit').press('Enter')
  await room.waitFor()
  await page.waitForTimeout(750)
  await page.mouse.click(3, 3)
  await page.locator('dialog.screening').waitFor({ state: 'detached' })
  await page.locator('#dailo .admit:focus').waitFor()

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.movie')).transform === 'none')
  await page.waitForTimeout(300)
  await page.evaluate(() => scrollTo(0, 0))
  await active(0)
  assert.equal(await position(), 'static')
  assert.equal(await page.locator('.scribble').isVisible(), false)
  assert.ok(await page.locator('.movie').evaluateAll(cards =>
    cards.every((card, i) => !card.inert && getComputedStyle(card).transform === 'none'
      && (!i || card.offsetTop > cards[i - 1].offsetTop))))
  assert.ok(await page.locator('.movie').first().evaluate(el => el.getBoundingClientRect().bottom <= innerHeight))
  await shot('reduced', true)
  await page.locator('.picks button').last().click()
  await active(4)
  await page.locator('#feishu-lite-blocks .admit').click()
  await checkRoom(4)
  await page.keyboard.press('Escape')
  await page.locator('dialog.screening').waitFor({ state: 'detached' })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
}

const fixtures = [
  ['frontend', '浏览器是怎样画出一帧的？', '从样式计算到合成，跟着一颗小球走完渲染流水线。', ['CSS', '性能优化']],
  ['agent', '给小狗装一个 AI 大脑', '拆开 Agent 的工具调用循环，看看它怎么找到丢失的玩具。', ['Agent', 'LangGraph']],
  ['architecture', '用积木搭一座组件城堡', '把页面拆成可以复用的小模块，让每一块都能独立替换。', ['组件设计', 'React']],
  ['life', '雨天的牛奶和曲奇', '今天没有写代码，在窗边画了一本新的手账。', ['生活']],
  ['engineering', '工具箱里的打包小车', '给每个入口做一次体检，找出首屏多余的依赖。', ['Vite', '构建']],
  ['inspiration', '让按钮轻轻弹一下', '从果冻的形变里寻找交互灵感。', ['动效', 'GSAP']],
  ['question', '动画为什么会掉帧？', '怎么判断一段动画究竟慢在哪里？', ['性能优化']],
  ['frontend', 'CSS 网格里的小秘密', '用 CSS Grid 排出会自动换行的贴纸墙。', ['布局', 'Grid']],
  ['frontend', '用键盘逛一圈网页', '焦点应该怎样回到打开弹窗的按钮？', ['无障碍', '交互']],
]
async function mockNotes(page) {
  const rows = fixtures.map(([category, title, summary, tags], i) => ({
    id: 'note-' + i, category, title, summary, tags,
    updated_at: '2026-11-' + [25, 24, 23, 21, 21, 17, 16, 15, 13][i],
    content: '## 今天的实验\n\n' + summary + '\n\n> 先画下起点和终点，再观察中间的变化。\n\n### 画出第一帧\n\n```js\nconst ball = document.querySelector(".ball")\nrequestAnimationFrame(() => {\n  ball.style.transform = "translateX(80px)"\n})\n```\n\n### 观察记录\n\n- 打开浏览器的性能面板，录制一小段动画。\n- 对照时间线，看看哪些步骤消耗了时间。\n\n**明天再试试** 把动画放进不同的布局里。',
  }))
  await page.route('**/auth/v1/token**', route => route.fulfill({ json: { access_token: 'test-session' } }))
  await page.route('**/rest/v1/knowledge_cards**', route => {
    const request = route.request()
    const id = new URL(request.url()).searchParams.get('id')
    if (id?.startsWith('gt.')) return route.fulfill({ json: [] })
    const row = rows.find(item => id === 'eq.' + item.id)
    if (request.method() === 'POST') {
      const created = request.postDataJSON()
      rows.unshift(created)
      return route.fulfill({ json: [created] })
    }
    if (request.method() === 'PATCH') Object.assign(row, request.postDataJSON())
    return route.fulfill({ json: row ? [row] : rows.filter(r => r.status !== 'archived') })
  })
  return rows
}

async function diary(page, shot, rows) {
  const cards = page.locator('.diary-card')
  const book = page.locator('.diary-book[open]')
  const search = page.getByRole('searchbox')
  const filter = page.locator('.crayon-box [aria-pressed]')
  const settle = async () => {
    await page.mouse.move(1, 1)
    await page.waitForTimeout(650)
  }
  assert.equal(await cards.count(), fixtures.length)
  assert.equal(await page.locator('.attendance .gold-star').count(), 8)
  assert.equal(await filter.count(), 8)
  await shot('diary-wall', true)
  await filter.nth(1).click()
  await settle()
  assert.equal(await cards.count(), 3)
  await search.fill('css')
  assert.equal(await cards.count(), 2)
  assert.equal(await cards.locator('h2 mark,p mark,.sticker mark').count(), 3)
  await search.blur()
  await shot('diary-filter', true)
  await page.getByLabel('清空搜索').click()
  await cards.first().locator('.diary-picture').click()
  await book.locator('.note-md-codeblock').waitFor()
  await settle()
  await page.waitForURL('**/notes#note-0')
  await shot('diary-reader', true)
  await page.keyboard.press('ArrowRight')
  await page.waitForURL('**/notes#note-7')
  await book.locator('h2').first().filter({ hasText: fixtures[7][1] }).waitFor()
  await book.getByText(/下一篇/).click()
  await page.waitForURL('**/notes#note-8')
  await book.locator('h2').first().filter({ hasText: fixtures[8][1] }).waitFor()
  await book.getByText(/上一篇/).click()
  await page.waitForURL('**/notes#note-7')
  await book.locator('h2').first().filter({ hasText: fixtures[7][1] }).waitFor()
  await page.keyboard.press('ArrowLeft')
  await page.waitForURL('**/notes#note-0')
  await book.locator('.note-auth-badge').click()
  await book.locator('input[type=email]:focus').waitFor()
  await page.keyboard.press('Escape')
  await book.locator('.note-auth-modal').waitFor({ state: 'detached' })
  await page.keyboard.press('Escape')
  await page.waitForURL('**/notes')
  await page.locator('#note-0 button:focus').waitFor()
  await page.getByText('＋ 写新日记').click()
  await book.locator('textarea').waitFor()
  await settle()
  await shot('diary-create', true)
  await page.keyboard.press('Escape')
  await book.waitFor({ state: 'detached' })
  await cards.first().locator('.edit').click()
  await book.locator('.note-editor textarea').waitFor()
  await book.getByText('取消').click()
  await book.locator('.book-close').click()
  await page.locator('#note-0 .edit:focus').waitFor()
  await cards.first().locator('.erase').click()
  await book.getByRole('alertdialog').waitFor()
  await book.getByText('取消').click()
  await page.keyboard.press('Escape')
  await page.locator('#note-0 .erase:focus').waitFor()
  await page.goto('/notes#note-5')
  await book.locator('.note-md-codeblock').waitFor()
  assert.equal(await book.locator('h2').first().innerText(), fixtures[5][1])
  await book.locator('.note-auth-badge').click()
  await book.locator('input[type=email]').fill('admin@example.test')
  await book.locator('input[type=password]').fill('test-only')
  await book.locator('.note-auth-modal button[type=submit]').click()
  await book.locator('[data-authed]').waitFor()
  await page.mouse.click(2, 2)
  await book.waitFor({ state: 'detached' })
  await page.getByText('＋ 写新日记').click()
  await book.locator('input').first().fill('测试草稿')
  await book.locator('textarea').fill('## 新正文')
  await book.locator('[type=submit]').click()
  await book.locator('.note-md-h').waitFor()
  assert.equal(new URL(page.url()).hash, '#' + rows[0].id)
  await book.locator('.edit').click()
  await book.locator('textarea').fill('## 修改后')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await book.locator('textarea').count(), 1)
  await book.locator('[type=submit]').click()
  await book.locator('.note-md-h').filter({ hasText: '修改后' }).waitFor()
  await book.locator('.erase').click()
  await book.getByText('确认删除').click()
  await page.waitForURL('**/notes')
  assert.equal(rows[0].status, 'archived')
  assert.equal(await cards.count(), fixtures.length)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  if (await page.locator('.more-colors').isVisible()) {
    await page.locator('.more-colors').click()
    await page.waitForFunction(() => document.querySelector('.crayon-box > div').scrollLeft > 0)
  }
  await filter.nth(2).click()
  assert.equal(await cards.count(), 1)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
}

async function resume(page, width, shot) {
  const badge = page.locator('.name-badge')
  await badge.locator('.tulip').waitFor()
  await badge.locator('.yellow-hat').waitFor()
  assert.match(await badge.innerText(), /张凯能/)
  assert.match(await page.locator('#resume-edu').textContent(), /江西理工大学.*计算机科学与技术/)
  assert.match(await page.locator('.file-index a[href$="#weigou"]').textContent(), /沙盒.*83\.32%/)
  assert.match(await page.locator('.file-index a[href$="#foliora"]').textContent(), /全栈工程师.*LangGraph/)
  assert.equal(await page.locator('.skill-list .gold-star').count(), 60)
  assert.equal(await page.locator('.well-done').count(), 3)
  await page.waitForTimeout(850)
  await shot('resume-top', true)
  if (width > 980) {
    const box = await badge.boundingBox()
    await page.mouse.move(box.x + 100, box.y + 200)
    await page.mouse.down()
    await page.mouse.move(box.x + 160, box.y + 230, { steps: 6 })
    await page.waitForTimeout(120)
    assert.ok(Math.abs((await badge.boundingBox()).x - box.x) > 5)
    await page.mouse.up()
    await page.waitForTimeout(1300)
    assert.ok(Math.abs((await badge.boundingBox()).x - box.x) < 1)
  } else {
    await page.locator('.report-card').evaluate(el => el.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(2300)
    await shot('resume-skills', true)
  }
  assert.ok(await page.locator('.skill-list .gold-star').last().evaluate(el => el.getBoundingClientRect().width > 10))
  await page.locator('.diploma').evaluate(el => el.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(1150)
  assert.equal(await page.locator('.diploma li').count(), 2)
  assert.deepEqual(await page.locator('.file-index a').evaluateAll(links => links.map(a => a.getAttribute('href'))),
    ['/experience#weigou', '/experience#hikvision', '/experience#jiawei', '/projects#foliora', '/projects#dailo',
      '/projects#foodnote', '/projects#panoramic-room', '/projects#feishu-lite-blocks'])
  await shot('resume-education', true)
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(600)
  await shot('resume-bottom', true)
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async value => { window.copied = value } } })
  })
  const openResume = page.getByRole('button', { name: '查看完整简历' })
  await openResume.click()
  const reader = page.getByRole('dialog', { name: /完整简历/ })
  await reader.waitFor()
  assert.equal(await reader.locator('li').count(), 21)
  assert.equal(await reader.locator('a[href^="mailto:"]').count(), 1)
  assert.doesNotMatch(await reader.innerText(), /1[3-9]\d{9}|打印/)
  assert.ok(await reader.locator('article').evaluate(el => el.scrollWidth <= el.clientWidth))
  await shot('resume-reader', true)
  for (const title of ['实习经历', '项目经历', '个人优势', '教育经历']) {
    await reader.getByRole('button', { name: title }).click()
    assert.ok(await reader.getByRole('heading', { name: title }).evaluate(el => {
      const rect = el.getBoundingClientRect()
      return rect.top >= el.closest('article').getBoundingClientRect().top && rect.bottom <= innerHeight
    }))
  }
  await page.keyboard.press('Escape')
  await reader.waitFor({ state: 'hidden' })
  await openResume.click()
  assert.equal(await reader.locator('article').evaluate(el => el.scrollTop), 0)
  await reader.getByRole('button', { name: '关闭完整简历' }).click()
  await reader.waitFor({ state: 'hidden' })
  await page.locator('.launch-plane').click()
  await page.locator('.contact-desk [role=status]:not(:empty)').waitFor()
  const feedback = await page.locator('.contact-desk [role=status]').textContent()
  if (!feedback.includes('写信给')) {
    assert.match(feedback, /GitHub 地址已复制/)
    assert.equal(await page.evaluate(() => window.copied), await page.locator('.contact-desk > a').getAttribute('href'))
  }
  await page.mouse.move(1, 1)
  await page.waitForTimeout(830)
  await shot('resume-flight', true)
  if (!feedback.includes('写信给')) {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.evaluate(() => {
      navigator.clipboard.writeText = async () => { throw new Error('Permission denied') }
      document.execCommand = command => {
        window.fallback = [command, document.activeElement.value]
        return true
      }
    })
    await page.locator('.launch-plane').click()
    assert.deepEqual(await page.evaluate(() => window.fallback), ['copy', await page.locator('.contact-desk > a').getAttribute('href')])
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  }
  await page.locator('.file-index a').first().click()
  await page.waitForURL('**/experience#weigou')
  await page.locator('#weigou .flip-card[aria-expanded=true]').waitFor()
  await page.goto('/resume')
  await page.locator('.file-index a').last().click()
  await page.waitForURL('**/projects#feishu-lite-blocks')
  await page.locator('.screening[open][data-flip-id="feishu-lite-blocks"]').waitFor()
}

async function capture(width, height) {
  const page = await browser.newPage({
    baseURL, viewport: { width, height }, isMobile: width < 720, hasTouch: width < 720,
  })
  const rows = await mockNotes(page)
  page.on('pageerror', error => errors.push(String(error)))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.setDefaultTimeout(15000)

  async function shot(name, save = false) {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    assert.equal(overflow, 0, name + ' overflows')
    {
      const serif = await page.locator('.section-page *, .note-auth-modal *').evaluateAll(elements => elements.some(el =>
        /Noto Serif|Songti|STSong|Source Han Serif|SimSun|宋体/.test(getComputedStyle(el).fontFamily)))
      assert.equal(serif, false, name + ' uses serif fonts')
      assert.deepEqual(await page.locator('.diary-book,.diary-spread,.diary-writing,.diary-text').evaluateAll(elements =>
        elements.filter(el => el.scrollWidth > el.clientWidth).map(el => [el.className, el.scrollWidth, el.clientWidth])), [], name + ' has internal overflow')
    }
    if (save && !name.match(/^(gallery|room|reduced)/)) {
      await page.screenshot({ path: `${output}/${name}-${width}x${height}.png` })
    }
    console.log(width, name)
  }

  for (const route of ['experience', 'projects', 'notes', 'resume']) {
    if (process.env.REDESIGN_ONLY && !process.env.REDESIGN_ONLY.includes(route)) continue
    await page.goto('/' + route)
    await page.locator('h1').waitFor()
    await page.evaluate(() => document.fonts.ready)
    if (route === 'notes') await page.locator('.notes-filter').waitFor()
    await page.waitForTimeout(1650)
    if (route === 'projects') {
      await cinema(page, width, shot)
      continue
    }
    if (route !== 'experience') {
      if (route === 'notes') await diary(page, shot, rows)
      else await resume(page, width, shot)
      continue
    }

    for (const [percent, id] of [[0, 'jiawei'], [40, 'hikvision'], [100, 'weigou']]) {
      await page.evaluate(value => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * value / 100), percent)
      await page.locator(`#${id}[data-here]`).waitFor()
      await page.waitForTimeout(percent ? 1500 : 200)
      const distance = await page.evaluate(progress => {
        const path = document.querySelector('.driven')
        const position = path.getPointAtLength(path.getTotalLength() * progress / 100)
        const axle = document.querySelector('.bus-position').getScreenCTM()
        const expected = position.matrixTransform(path.getScreenCTM())
        return Math.hypot(expected.x - axle.e, expected.y - axle.f)
      }, percent)
      assert.ok(distance < 6, `bus off route by ${distance}px`)
      await shot('experience-' + percent)
    }
    const flip = page.locator('#weigou .flip-card')
    await flip.press('Enter')
    await page.waitForTimeout(1600)
    assert.equal(await flip.getAttribute('aria-expanded'), 'true')
    assert.equal(await page.locator('#weigou .work-list li').count(), 5)
    assert.deepEqual(await page.locator('#weigou .work-list [data-value]').allTextContents(), ['9.89', '1.65', '11.15'])
    await shot('experience-back')
    await flip.press('Space')
    assert.equal(await flip.getAttribute('aria-expanded'), 'false')
    await page.locator('.route-end a').first().click()
    await page.waitForURL('**/resume')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('.section-nav__link[data-ink="experience"]').click()
    await page.waitForURL('**/experience')
    await page.locator('.station').first().waitFor()
    assert.equal(await page.locator('.scribble').isVisible(), false)
    assert.equal(await page.locator('.map-board').evaluate(el => getComputedStyle(el).position), 'static')
    assert.equal(await page.locator('#weigou .metric [data-value]').textContent(), '83.32')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  }
  await page.close()
}

try {
  await Promise.all([capture(1440, 900), capture(390, 844)])
  assert.deepEqual(errors, [])
  console.log('pageerror: 0, console errors: 0')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
