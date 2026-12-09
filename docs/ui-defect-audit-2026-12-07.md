# continueEthan 缺陷审计：功能 / 审美 / 交互

- 审计对象：`http://localhost:5173/`（用户给的是 `:5180`，该端口无服务；`:5173` 是本项目 Vite 开发服务器）
- 首次审计：2026-12-07
- 复检：2026-12-08 00:15（最新 HEAD `2e71639` + 工作区 `createLounge.ts` / `createSofaGallery.ts` 未提交改动）
- 审计方式：Playwright + Chrome，真实点击/键盘/路由；视口覆盖 1440×900、1280×700、1024×600、768×1024、390×664、360×640、320×568、844×390
- 代码基线：`npm run build` 通过，测试路径无 console/pageerror
- 结论：**项目可以运行，构建也干净；问题集中在“短视口下信息被压扁”“夜晚光影不像夜晚”“键盘/手机上的可操作性与可达性”三处。**
- 本文只做审计，没有修改源码。截图在 [`docs/ui-defect-audit-shots/`](./ui-defect-audit-shots/)。

> **复检说明**：本文记录的是修复前基线。最新工作区已完成 UI/响应式/焦点/弹窗/聊天/路由/光影的大幅修复，**P0 已清零**；最新状态见 [ui-defect-audit-2026-12-08-recheck.md](./ui-defect-audit-2026-12-08-recheck.md)。

---

## 0. 先说清楚：这些不是 bug

审计中一度以为“按 E / 数字键不转向”，后来确认是自动化窗口在后台被浏览器节流 `requestAnimationFrame` 导致的假象：

- 后台会话 `document.hidden === true`，600ms 内 0 帧；相机 spring 只走完最初几帧，看起来停在 0°/52°。
- 前台 Playwright（`document.hidden === false`）里 E→90°、S→180°、W→270°、数字键 1–4 都正常。
- 因此**不把“相机控制失效”列为缺陷**；真正可复现的是度数显示 360°、矮视口弹窗、焦点等问题。

`npm run build` 通过（tsc 无错误）；`/projects`、`/notes`、`/experience`、`/resume` 路由可进入和返回。

---

## 1. 功能缺陷

### F-01（P0）项目弹窗在矮视口被 flex 压扁，预览和 tab 标签丢失

**现象**

- 390×664 手机：弹窗里的项目 tab 高度被压到 **16.05px**（正常 31.92px），标签文字溢出胶囊、掉到分隔线下方；项目预览（mini-site）被压成 **0 高**，只剩一条边线。
- 1024×600：预览区只剩 **25.4px** 的浏览器条，地图内容完全消失；active tab 文字被上缘裁掉。
- 844×390 横屏手机：预览区只剩 **2px**；正文 `scrollHeight 259 / clientHeight 114`，内容看不全。
- 1440×900 下正常。

**证据**

- [`22b-mobile-modal-top.png`](./ui-defect-audit-shots/22b-mobile-modal-top.png)：tab 文字下坠、预览缺失
- [`70-modal-desktop-short.png`](./ui-defect-audit-shots/70-modal-desktop-short.png)：1024×600 下只剩浏览器条
- [`70-modal-landscape-phone.png`](./ui-defect-audit-shots/70-modal-landscape-phone.png)：横屏下预览完全消失

**根因**

`.exhibit-modal` 是受 `max-height` 限制的 flex column，几个子项都能被压缩：

- `src/styles.css:1334` `.exhibit-modal { max-height: min(86dvh, 760px); display:flex; flex-direction:column; }`
- `src/styles.css:1383` `.exhibit-modal__tabs { display:flex; overflow-x:auto; }`
- `src/styles.css:1413` `.inspector-demo { overflow:hidden; }`
- `src/styles.css:1419` `.inspector-demo .mini-site { height:186px; }`

没有给 header/tabs/footer/预览加 `flex-shrink:0`，也没有给 body 加 `min-height:0`。高度不足时，tabs 和预览被按比例压扁，形成“有外框、没内容”的假弹窗。

**建议**

```css
.exhibit-modal__header,
.exhibit-modal__tabs,
.exhibit-modal__footer { flex-shrink: 0; }

.exhibit-modal__body {
  flex: 1 1 auto;
  min-height: 0;        /* 真正允许滚动而不是压扁 */
  overflow-y: auto;
}

.inspector-demo { flex-shrink: 0; }
```

移动端更推荐把弹窗做成全屏 sheet：header/tabs 固定，body 独立滚动，预览保持比例；或者在小高度下隐藏预览，只保留文字。

---

### F-02（P1）WebGL fallback 与主版本不是同一个产品

**现象**

禁用 WebGL 后，页面显示 `.pano-fallback`：

- 4 张卡（项目/经历/笔记/简历）仍能点，能进子页——这是好的。
- 但背景是一张**完全不同的明亮插画**（植物、吉他、音箱、滑板、猫、毛绒地毯），与 3D 房间的橙色/青绿扁平沙发不是同一空间。
- 没有指南针、没有“找他聊聊”、没有 D/K、没有四面导航。
- 顶部光照与音乐控件**仍然显示且可点**，但背景是静态图，点了没有对应反馈。
- 页面没有任何“WebGL 不可用 / 静态兼容模式”的提示。

**证据**

- [`50-webgl-fallback.png`](./ui-defect-audit-shots/50-webgl-fallback.png)

**影响**

低端机、远程桌面、部分企业浏览器、WebGL 被禁用时，访客看到的是一张与主站无关的插画；聊天入口消失，光照按钮变成死控件。

**建议**

- 用同一张 `room.webp` + 模糊/遮罩做 fallback，而不是另一张插画。
- 隐藏或禁用与 3D 绑定的光照/音乐控件；提供可见的“静态模式”说明。
- 至少保留聊天入口和 4 个 section 的明显入口。

---

### F-03（P1）面向访客的界面里直接出现“示例数据”

这是作品集可信度问题，不是代码 bug，但上线前必须处理。

已确认的可见文案：

- `src/components/PanoramaRoom/ExhibitModal.tsx:208`：`核心亮点 / 要点（示例数据，可在 content.ts 替换）`
- `src/pages/SectionPage.tsx:53`：`示例内容（可在 src/pages/content.ts 中替换为真实数据）`
- `src/pages/content.ts:53/128/144/160/241`：电话/邮箱 `hello@continue.example`、`github.com/continuing2022`、`数字媒体技术 · 本科（示例院校）`、经历里的“（示例）”
- 简历弹窗里的 `hello@continue.example` 直接可见。

**证据**

- [`11-project-modal.png`](./ui-defect-audit-shots/11-project-modal.png)
- [`40-section-projects-desktop.png`](./ui-defect-audit-shots/40-section-projects-desktop.png)

**建议**

- 上线前替换为真实邮箱、GitHub、学校/公司信息。
- 若这仍是模板，把“示例”说明移到 README 或仅在 dev 模式显示，不要进入生产 UI。

---

### F-04（P1）从卡片打开独立页面会丢失具体项目上下文

**现象**

- 项目弹窗底部“打开完整「项目」页面 →”只跳到 `/projects`，没有 hash/id，也没有滚动到对应项目；访客找不到刚才看的是哪一条。
- `/projects` 里的三张卡是纯静态的，不可点击、没有 hover/focus 链接态；项目详情只存在于 3D 弹窗里。
- 四个 section 页面（projects/experience/notes/resume）之间没有互相导航；只能“返回 3D 房间”再转墙角。

**证据**

- [`40-section-projects-desktop.png`](./ui-defect-audit-shots/40-section-projects-desktop.png)

**建议**

- 用 `/projects#rainmap` 这类锚点，并在页面加载时高亮目标卡。
- 卡片改成真正的链接/按钮，能进入项目详情或至少展开。
- Section 页加一条轻量的兄弟页导航（项目 / 经历 / 笔记 / 简历），不要逼用户每次都回 3D 房间。

---

### F-05（P2）默认光影是硬编码的“午后”，不是“跟随时间”

`src/pages/Home.tsx:73`：

```ts
const [lightingMode, setLightingMode] = useState<LightingMode>('afternoon')
```

- `detectTimePeriod` 已经存在（05:30–11:29 morning / 11:30–17:59 afternoon / 其余 night）。
- 但首次访问永远是“午后夕照”。审计时本地 23:37 打开页面，看到的仍是午后；点“跟随时间”后才切到“夜晚暖灯”。

这可能是刻意让首屏保持暖色，但从产品语义上，`跟随时间` 应该是默认值，至少应该保存上次选择。

**建议**：默认 `'auto'`；或者把默认值命名为“午后展示”，不要暗示它会跟随系统时间。

---

### F-06（P2）指南针会在正北显示 360°

`src/components/PanoramaRoom/CompassDock.tsx:24`：

```ts
const degrees = Math.round(wrapAngle(yaw))
```

- 数字键 `1` 回到正北时，罗盘显示 **360°** 而不是 0°；E 目标 90° 也出现过 89°，W 266°。
- 原因是 `PanoramaStage` 的 `onViewChange` 只在变化 ≥0.35° 时通知；spring 最终 snap 到 0°，但这个最后值没有上报，UI 停在 359.x 并四舍五入成 360。
- `activeZoneAtYaw` 仍然是正确的 N，方向不是问题，只是读数。

**建议**：`degrees >= 359.5 ? 0 : degrees`，并在 snap 完成后强制通知一次；或者把度数显示改为 `Math.round(((yaw % 360) + 360) % 360)`。

---

### F-07（P2）首屏 bundle 偏大，Vite 已警告

`npm run build` 输出：

- 复检（2026-12-08）：`dist/assets/index-*.js` **524.47 kB**（gzip 177.99 kB）
- `dist/assets/three-*.js` **571.30 kB**（gzip 145.15 kB）
- 警告：`Some chunks are larger than 500 kB after minification`

Three.js 和整个首页一次性加载；`SectionPage` 也没有按路由 lazy load。移动网络下首屏成本偏高。

**建议**

- 路由级 `React.lazy` + `Suspense`，把 `/projects` 等页面拆出去。
- Three.js 仅在 3D 舞台挂载时动态 `import()`；WebGL 不可用时完全不下载 three chunk。
- 考虑把 `three` 与 `index` 进一步 manualChunks，避免主包被 three 拖大。

---

## 2. 审美 / 视觉缺陷

### A-01（P1）夜晚不像夜晚；光照模式只是换色，没有可信光源

这是当前最明显的审美问题，夜晚模式在四面墙都能复现。

**现象（2026-12-08 复检）**

- 北墙夜晚：整体仍灰紫，像给白天加了灰色滤镜；三张 CSS3D 项目卡仍然**纯白刺眼**；床头灯现在有可见暖光（新提交 `25a52a2` 增强），但只覆盖左侧局部，电视/画框/项目卡/地毯仍接近日间亮度；顶部“夜晚暖灯”的承诺没有落到整屋。
- 东墙夜晚：窗外是深蓝夜空、星星、亮窗城市，室内床、白色简历纸、显示器**仍是日间亮度**；墙面偏紫粉；台灯不发光。CSS3D 和床/桌面材质几乎没有被夜色影响。
- 西墙夜晚：墙是米灰、地板是紫色、男孩是暖色，三套色温并存；落地灯有光晕但灯罩不亮；巨大圆形光斑没有明确光源。
- 早晨模式：画面被洗成灰白，门、地板、画框阴影都不统一；和午后只是整体色相不同。

**证据**

- [`03-north-night.png`](./ui-defect-audit-shots/03-north-night.png)
- [`05-east-night.png`](./ui-defect-audit-shots/05-east-night.png)
- [`08-west-night.png`](./ui-defect-audit-shots/08-west-night.png)
- 对照 [`01-north-afternoon.png`](./ui-defect-audit-shots/01-north-afternoon.png)

**根因**

- `src/config/roomZones.ts:126-148` 的 night 主题：ambient 0.46 / sun 0.08 / reading 3.4 / accent 2.45 / sofa 5.5。局部点光源是存在的，但灯罩没有明显 emissive，光池也很弱；toon 材质的色阶让光斑变成大块平涂。
- 项目卡、便签、简历是 CSS3D DOM，**完全不参与 Three.js 光照**。它们在夜里仍然是白纸，形成悬浮的亮矩形。
- 部分家具/床品材质对光照不敏感（或 envMap/颜色过亮），夜晚仍接近日间亮度。

**复检判断**：局部灯光有改善（北墙左侧暖光、床头灯更亮），但“CSS3D 不参与光照 + 整体环境光仍偏高”没有变；A-01 仍成立，属于**部分改善、未根治**。

**建议**

- night 下给 CSS3D 槽加同步的 `data-period`，统一降低纸张亮度、加暖/蓝 tint（但保留文字对比度），或者把卡片的“纸”做成半透明暗色。
- 给灯罩加 emissive + 光晕 sprite；地灯、台灯、床头灯各有一个可见光池。
- 夜晚把 ambient 再压低，增加蓝调环境光 + 局部暖点光，让“亮处”有来源；不要只整体 tint。
- 若要更强的氛围，加轻量 bloom/光晕；注意移动端性能。

---

### A-02（P1）地板/墙面有明显的渲染伪影与几何破面

**现象**

- K 视角（`-146° / -17°`）地板出现大块**锯齿状奶油色光斑**，边缘像低分辨率 shadow map；同一画面右下还有橙色锯齿多边形。
- 西墙中部有一条水平硬色带；靠右有一段竖向亮条，但西墙没有窗，这个亮条没有光源解释。
- 西墙右缘有**锯齿状突起墙块**（夜景尤其明显），像未对齐的墙面/天花板几何。
- 北墙三张画框下方有灰色模糊“阴影块”，晨光下更明显；门左侧橙色条纹像 UV 拉伸/贴图接缝；门底边离地约 20–40px，像悬空。
- 南墙上方墙/天花板交界呈现一条大斜三角，像是投影或墙板接缝。

**证据**

- [`33-skate-view.png`](./ui-defect-audit-shots/33-skate-view.png)（地板锯齿光斑）
- [`07-west.png`](./ui-defect-audit-shots/07-west.png)（墙面色带、右缘破面）
- [`08-west-night.png`](./ui-defect-audit-shots/08-west-night.png)（更明显的墙块）
- [`06-south.png`](./ui-defect-audit-shots/06-south.png)（斜三角）

**建议**

- 检查地面/墙面的 shadow map bias、shadow camera 范围、以及光照平面是否与地板共面。
- 检查墙面几何是否重叠/拼接错位；右缘墙块要么补全，要么切干净。
- 重做门：门套、门框、门槛、接触阴影，修正木纹 UV；不要用一条橙色条纹模拟光。
- 画框阴影改为柔和的接触阴影，避免框下灰块。

---

### A-03（P1）比例、构图与相机目标点不匹配

**现象（2026-12-08 复检）**

- 北墙：新增大尺寸卡通地毯、沙发玩偶、前景趴卧玩偶与错落画框后，空间不再空；但地毯+前景玩偶在 1440×900 占底部约 1/3，在 390×664 占底部约 1/2，前景玩偶头被底边裁切；沙发+咖啡桌仍偏大，视觉重心从“项目卡”转到“地毯上的卡通脸”。**局部改善，但构图/层级问题加重。**
- 东墙：书桌/床都被右裁，椅子背挡桌，A4 简历与显示器叠压；1440 下简历纸仅约 100×140 CSS px。
- 南墙：投影是浮空白板，左侧床/男孩被裁，右侧大面积空墙，滑板悬空。
- 西墙：落地灯罩过大，男孩偏小，灯柱和“跟小男孩聊聊”气泡重叠。
- **K（滑一下）** 的目标是 `-146° / -17°`，画面里经历投影从左上压过顶栏，滑板反而在画面中部，主次完全乱了。
- 320 宽下顶部 chrome 占三行（约 152px / 568px），3D 场景只剩很窄的一条。

**证据**

- [`01-north-afternoon.png`](./ui-defect-audit-shots/01-north-afternoon.png)
- [`20-mobile-north.png`](./ui-defect-audit-shots/20-mobile-north.png)（新地毯/玩偶在 390 下占底部约 1/2）
- [`33-skate-view.png`](./ui-defect-audit-shots/33-skate-view.png)
- [`80-narrow-320.png`](./ui-defect-audit-shots/80-narrow-320.png)

**建议**

- 把新地毯缩到当前 0.7–0.8、把前景玩偶移出默认主视角或降低尺寸；它们是氛围层，不应压过项目卡。
- 整体把沙发/桌子/床缩小 10–20%，把椅子背降低并侧移；让桌面物件不再互相遮挡。
- 重新定相机目标：E 不要 90° 正对（略偏 70–80° 更能同时看到窗/桌/床边缘）；S 把投影略偏左或降低，给右侧留呼吸；K 换到更远、俯角更小的位置，确保投影不盖顶栏。
- 移动端按宽高比缩放舞台，而不是简单裁切；至少保证沙发、桌、床头各有一个完整锚点。

---

### A-04（P1）可读性：大量 6–10px 文字，透视后更糊

**统计**

- 1440×900 首页 132 个可见文本节点中，**46 个小于 12px**。
- 项目卡内部：9.5px（梧桐雨檐/旧书店前/河岸晚风/专注呼吸中）、10px（mini-site URL、书脊、今日折角）、10.5px（3 个声场、正在播放）。
- 便签卡在 CSS3D 里缩放后视觉约 **6–7.5px**，正文几乎不可读。
- 独立页正文 12px 左右；`sample-label` 10–13px；弹窗小标题 12px。
- 颜色对比：`--muted` #5b6b8c on #fbf9f4 = 5.08:1（通过）；但 `#b47024` 的金色小标题 on #fbf9f4 = **3.78:1**（12px 粗体不达 AA 4.5）；`#7d91b9` 仅 **3.01:1**。

**证据**

- [`01-north-afternoon.png`](./ui-defect-audit-shots/01-north-afternoon.png)
- [`22b-mobile-modal-top.png`](./ui-defect-audit-shots/22b-mobile-modal-top.png)
- [`40-section-projects-desktop.png`](./ui-defect-audit-shots/40-section-projects-desktop.png)

**建议**

- 3D 卡片不要承载“正文级”信息：只保留标题 + 一行摘要 + 大号 CTA；详细内容放到弹窗。
- 卡片内文字下限 12px（理想 13–14px）；便签卡要么放大，要么点击后用 HTML 浮层展示。
- 弹窗正文 14–15px，独立页正文 14–16px；金色小标题加深到 4.5:1 以上。
- 不要依赖 CSS3D 透视下的 9px 文字；透视缩放会进一步降低清晰度。

---

### A-05（P2）四种 UI 语言叠在同一个房间上

现在同时存在：

1. 手绘/扁平 toon 的 3D 房间；
2. 三张带 macOS 浏览器 chrome 的项目卡（红黄绿点 + URL + pill）；
3. 米白纸卡/便签；
4. 深蓝+金色+衬线体的“作品集 UI”；
5. 底部胶囊 dock + 左下键帽 + 右上光影控件 + 右下聊天。

它们不是完全不能共存，但当前缺乏统一的“材质/层级/字号”规则，导致房间像背景板，卡片像嵌入的网页截图，控件像另一个 App。

**证据**

- [`01-north-afternoon.png`](./ui-defect-audit-shots/01-north-afternoon.png)
- [`09-chat-desktop.png`](./ui-defect-audit-shots/09-chat-desktop.png)

**建议**

- 去掉项目卡里的浏览器 chrome（圆点、URL、pill），改为同材质的“纸卡 + 手绘缩略图 + 标题”。
- 统一纸卡圆角/边框/阴影；夜里纸卡有统一的暗色版本。
- 固定一套字号阶梯（10/12/14/18/28/64），不要每个组件各写一套。

---

### A-06（P2）3D 物件的“落地感”不足

- 沙发、床、桌子、滑板、画框缺少接触阴影；物体像贴在地板/墙上。
- 门没有门套、门槛，底边悬空；右侧门把手像一根细线。
- 窗外是扁平卡通云+紫色城市剪影；南墙投影是梯形白板；室内外绘画精度不一致。
- 台灯、落地灯没有灯泡发光；光只出现在墙面，不出现在灯罩。
- 书架/柜体的倒角、木纹、金属件都很少，toon 大色块让物件显得像纸模。

**建议**：优先补“接触阴影 + 门套 + 灯泡 emissive + 桌面物件投影”，这四项对“房间是否真实”的感知最大；不要先加更多道具。

---

### A-07（P2）独立 section 页与 3D 房间像两个品牌

- `/projects` 是 720px 白卡列表，左右大留白；背景是奶油色大渐变；与房间的橙色墙、青绿沙发、深蓝 UI 没有图像上的联系。
- 页面卡片是静态文章，无 hover/focus 链接态；只有“返回 3D 房间”一个出口。
- 移动端 390×1491 可读，但同样缺少跨 section 导航。

**证据**

- [`40-section-projects-desktop.png`](./ui-defect-audit-shots/40-section-projects-desktop.png)

**建议**：至少复用房间的纸张材质、边框、金色小标题和插画缩略图；把卡片做成可点击的“房卡”，而不是通用博客列表。

---

### A-08（P2）CSS3D 白卡在夜晚成为最亮的东西

- 夜晚北墙：房间灰紫，三张项目卡纯白，视觉重心完全跑到卡片上。
- 夜晚西墙：便签卡纯白，和米灰墙、暖色男孩割裂。
- 白天也有“卡片比房间亮”的问题，但夜晚最严重。

这是 A-01 的一部分，但值得单独列为视觉层级问题：**3D 场景与 DOM 信息层没有共享曝光/色温。**

---

## 3. 交互与无障碍缺陷

### I-01（P1）弹窗没有焦点陷阱，Tab 会跑到背景

**实测**

项目弹窗打开后焦点正确落在关闭按钮；连续 Tab：

1. 关闭
2. 3 个 tab
3. 项目内的 chips
4. 底部两个按钮
5. **第 9 个 Tab 进入背景顶部“跟随时间”**
6. 清晨 / 午后 / 夜晚 / 轻音乐 / 墙卡……

`aria-modal="true"` 只写在了 backdrop 上，背景没有被 `inert`；关闭弹窗后焦点也不回到触发卡片。

**证据**：`/tmp/pw-focus.js` 输出；交互由 Playwright 在 1440×900 下记录。

**建议**

- 使用原生 `<dialog>`，或手写 focus trap：Tab/Shift+Tab 在弹窗内循环。
- 打开时给背景根节点加 `inert`；关闭后 `trigger.focus()`。
- 把 `aria-modal` 放到 dialog 角色元素上，而不是 backdrop。

---

### I-02（P1）离屏的 CSS3D 卡片仍然能 Tab 到

**实测**

从 body 连续 Tab 24 次，顺序中包含：

- 北墙 3 张项目卡（当前可见，正常）
- **西墙 3 张笔记卡 + “全部笔记”**：真实 rect 为 `x=-32013 / y=-1648`、`x=-76213 / y=-17307`、`x=-2089 / y=-334`、`x=-5490 / y=26`
- 然后是窗帘键、D/K、dock。

这些元素在当前朝向下被 3D 变换移出屏幕，但仍在 DOM 的 tab 序里，键盘用户会得到“焦点消失”的体验。

**建议**

- 根据槽位是否面向相机，给离屏槽加 `inert` / `aria-hidden="true"`，并把内部按钮 `tabIndex=-1`。
- 仅保留“当前墙面 + 当前可见槽”在 tab 序；转向后重新启用。
- 如果 CSS3D 的 `visibility:hidden` 已经存在，仍需显式处理后代焦点（visibility 不会自动移除 tab 序）。

---

### I-03（P1）聊天里的“带我去……”不收起聊天，手机上结果被面板挡住

**实测**

- 桌面：点欢迎语“带我看项目画廊”，相机转到 0°/360°，聊天面板**保持打开**。
- 移动端 390×664：聊天面板高 358px，覆盖屏幕下半部；相机转向北墙后，用户看不到项目卡，只能看到聊天。
- 欢迎语的 3 个 action chip 与底部 5 个建议 prompt 内容重复（项目/简历/午后），信息重复。

**证据**

- [`23-mobile-chat.png`](./ui-defect-audit-shots/23-mobile-chat.png)
- [`60-chat-action-mobile.png`](./ui-defect-audit-shots/60-chat-action-mobile.png)

**建议**

- room action 执行前收起/最小化聊天，或把聊天改成不遮住当前墙面的侧栏/底部小条。
- 收起后显示一条 toast：“已带你到项目画廊”，并保留“继续聊”入口。
- 去掉重复的 action 组，保留一组。

---

### I-04（P2）输入框聚焦时 Escape 关不掉聊天

`src/pages/Home.tsx`：

```ts
343: if (selection) return
347: if (tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable) return
349: if (e.key === 'Escape' && chatOpen) { ... }
```

- 焦点在聊天输入框时，Escape 先被 347 行的 INPUT 过滤拦掉，349 行的聊天关闭逻辑永远到不了。
- 实测 `{chat:true, active:'INPUT'}` 时按 Escape 无效；先点背景让输入框失焦后才可关闭。

**建议**：把 `Escape` 分支提到 INPUT/TEXTAREA 过滤之前；或者在聊天输入框的 `onKeyDown` 里单独处理 Escape。

---

### I-05（P2）快捷 prompt 横向溢出，第三枚被裁且没有任何提示

- 5 个 `QUICK_PROMPTS`：桌面第三枚 `right=1474` > 面板 `right=1406`（1440 视口），移动端第三枚 `right=451` > 面板 `right=380`。
- `.companion-chat__prompts` 有 `overflow-x:auto` + 隐藏滚动条；没有渐隐、箭头或“更多”，用户不知道还能横滑。
- 桌面/手机都只看到前 2–2.5 枚。

**证据**

- [`09-chat-desktop.png`](./ui-defect-audit-shots/09-chat-desktop.png)
- [`23-mobile-chat.png`](./ui-defect-audit-shots/23-mobile-chat.png)

**建议**：改成两行 `flex-wrap`，或显示 2 个 + “更多话题”展开；若保留横滑，加右侧渐隐和滚动提示。

---

### I-06（P2）多处触摸目标小于 44px，窄屏 dock 还会裁标签

**实测尺寸**

| 控件 | 尺寸 |
|---|---|
| dock zone 按钮 | 高 31–35px |
| 左下 D/K | 高 33px |
| 桌面聊天关闭 | 28px |
| 弹窗关闭 | 34px |
| section 返回 | 高 35px |
| 聊天头部小按钮 | 约 22–28px 高 |

- 320×568：dock 300px，W“笔记角”被聊天按钮裁掉；顶部 music 被挤到第三行，chrome 占约 152px / 568px。
- 768×1024：CSS 断点 `max-width:760px` 刚好未命中，D/K 仍在 `bottom:22px`，和 dock（y=950）及表盘重叠。

**证据**

- [`80-narrow-320.png`](./ui-defect-audit-shots/80-narrow-320.png)
- [`80-narrow-768-tablet.png`](./ui-defect-audit-shots/80-narrow-768-tablet.png)

**建议**

- 触控目标统一 min-height 44px；窄屏 dock 允许横向滚动或把“找他聊聊”移到独立圆形 FAB。
- 把断点改为 `max-width: 820px` 或按 `max-height` 同时处理，确保 tablet 竖屏 D/K 上移。
- 320 下把音乐按钮改成纯图标，避免第三行。

---

### I-07（P2）窗帘快捷键出现在北墙中央，且在别的朝向按了没有反馈

- `pano-curtain-key` 未聚焦时 `clip-path: inset(50%)`，聚焦后显示为 142×40 的白色胶囊，位于**北墙画框中央**，直接遮住画作。
- 在正北按它，切换的是东墙窗帘，但相机不动、没有 toast；用户看不到任何变化。
- 鼠标用户平时看不到这个键；键盘用户看到它时，它又不在窗帘旁边。

**证据**

- [`31-curtain-closed.png`](./ui-defect-audit-shots/31-curtain-closed.png)（焦点胶囊遮住中间画）

**建议**

- 把快捷键做成随焦点出现的“可交互物件”提示，靠近实际窗帘；或按 `C` 时先转到东墙再切换。
- 切换后给 toast（“窗帘已合上 / 已打开”），即使不在视野内也有反馈。

---

### I-08（P2）弹窗 tab 的 ARIA 不完整

`src/components/PanoramaRoom/ExhibitModal.tsx:165-178`：

- 有 `role="tablist"`、`role="tab"`、`aria-selected`，但没有 `aria-controls`；
- 没有对应的 `role="tabpanel"` / `aria-labelledby`；
- 没有 ArrowLeft/ArrowRight/Home/End 键盘切换，也没有 roving tabindex。

**建议**：补齐标准 tabs pattern；如果不打算实现键盘 tab 模式，就不要用 `role=tab`，改成普通按钮组并加 `aria-pressed`。

---

### I-09（P2）手机上仍显示 D/K 键帽，但没有键盘

- 390 宽下左下仍是“出门逛逛 D / 滑一下 K”。
- 移动端没有实体键盘，键帽是误导性提示；同时也没有“拖动环视”的手势提示（hint 在 760 以下被隐藏）。
- 触屏用户第一次进入时，唯一的引导是底部方位 dock。

**建议**：触摸设备隐藏 `<kbd>`，或改成图标；首屏增加一次轻量的手势提示（“拖动看看四周”），可关闭。

---

### I-10（P2）`prefers-reduced-motion` 覆盖不完整

已覆盖：

- 3D 相机 spring → 立即；
- CSS 的部分 transition；
- 收音机柱状动画。

未覆盖：

- 聊天面板 `chat-slide-in 0.24s`、消息入场、typing dots；
- 弹窗/backdrop 的 `modal-fade-in 0.2s`；
- 聊天的光标闪烁。

另外复检测 reducedMotion 下相机读数：页面加载后等 100ms 再点 E，要约 4.3s 才显示 90°；等 400ms 后点约 187ms，等 1–2s 后约 156–166ms。首访延迟可能受场景初始化影响，不是稳定“相机 bug”，但“即时”预期仍未满足，保留为待确认项。

**建议**：把所有装饰动画放进 `@media (prefers-reduced-motion: reduce)` 的关闭列表；相机模式切换后主动通知一次角度。

---

### I-11（P3）文案与行为有轻微错位

- “出门逛逛”实际是“走到门边 → 打开简历弹窗”，不是离开房间；移动端没有 tooltip 解释。
- “打开或合上窗帘”在非东墙朝向无可见反馈（同 I-07）。
- 聊天标题“演示导览模式 · 可接真实 API”是开发者语言，不是访客语言。
- “轻音乐”状态变化只靠 `aria-pressed` 和右侧音量条，视觉反馈偏弱。

---

## 4. 优先级建议

### 发布前必须处理

1. **F-01 弹窗 flex 压缩**：移动端/矮屏主内容不可用。
2. **F-03 示例数据**：作品集可信度。
3. **I-01/I-02 焦点管理**：键盘用户无法正常使用弹窗/房间。
4. **I-03 聊天动作遮挡结果**：手机上的核心对话路径。
5. **I-06 窄屏 dock / 触摸目标**：320 标签被裁、768 重叠，属于明确的坏状态。

### 第二轮（视觉与一致性）

1. **A-01 夜晚光照**：当前最影响“作品完成度”的审美问题。
2. **A-02 渲染伪影**：地板锯齿光斑、墙面色带、门和画框。
3. **A-03 构图/相机目标**：尤其 K 视角和移动端裁切。
4. **A-04 字号与对比**：把 6–10px 的文字从 3D 卡里移出去。
5. **F-02 WebGL fallback**：至少和主版本同一空间、保留聊天入口。

### 第三轮（打磨）

- F-04 深链接与 section 导航
- F-06 360° 读数
- I-04 Escape、I-05 prompt 溢出、I-07 窗帘反馈、I-08 tabs ARIA
- F-07 代码分割
- A-05/A-06/A-07 的视觉统一与材质细节

---

## 5. 修复前复检状态（2026-12-08 00:15，已过时）

> 本节记录的是本轮大修**之前**的状态；最新状态已更新为 21 项修复、5 项残余，见 [ui-defect-audit-2026-12-08-recheck.md](./ui-defect-audit-2026-12-08-recheck.md)。

复检基于最新 `2e71639` + 工作区未提交的家具改动。逐项状态：

| 编号 | 状态 | 复检备注 |
|---|---|---|
| F-01 | 仍存在 | 390×664 tab 仍 16.05px、预览 0 高；1024×600 预览 25.4px；844×390 预览 2px |
| F-02 | 仍存在 | fallback 卡片 4 个，dock 0 个；仍是另一张插画，光照/音乐仍显示 |
| F-03 | 仍存在 | `示例院校`、`continue.example`、`示例数据` 仍在 |
| F-04 | 仍存在 | `/projects` 仍无锚点/详情；4 个 section 仍无互导航 |
| F-05 | 仍存在 | 00:0x 打开仍默认“午后夕照” |
| F-06 | 仍存在 | 数字键 1 仍显示 360°；E 90°、S 180°、W 266° |
| F-07 | 仍存在 | index 现 524.47 kB（gzip 177.99），three 571.30 kB |
| A-01 | **部分改善** | 床头灯暖光更明显；CSS3D 白卡、东墙床/简历/桌面仍日间亮度 |
| A-02 | 仍存在 | 西墙色带/右缘破面、K 视角地板锯齿光斑、门条纹、画框灰块、南墙斜三角均复现 |
| A-03 | **部分改善/局部加重** | 空间不再空；但大地毯+玩偶在 390 占底部约 1/2，前景玩偶被裁，视觉重心转移 |
| A-04 | 仍存在 | 9.5–10.5px 卡片字、便签透视后 6–7.5px、金色小标题 3.78:1 未变 |
| A-05 | 仍存在 | 浏览器 chrome 项目卡、纸卡、深蓝 UI、toon 房间仍混用 |
| A-06 | 仍存在 | 门无门套、画框/家具接触阴影、灯罩 emissive 等未变 |
| A-07 | 仍存在 | 独立页仍是静态白卡列表，无跨 section 导航 |
| A-08 | 仍存在 | 夜晚 CSS3D 白卡仍是最亮层 |
| I-01 | 仍存在 | 弹窗第 9 个 Tab 仍进入背景光照按钮；无 focus trap |
| I-02 | 仍存在 | 离屏 notes 卡仍在 tab 序（x=-32013 等） |
| I-03 | 仍存在 | 点“带我看项目画廊”后相机转 360°，聊天仍 open；手机被面板挡住 |
| I-04 | 仍存在 | 输入框内 Escape 无效；失焦后才可关 |
| I-05 | 仍存在/加重 | prompt 增至 8 个，桌面 third right=1474、移动 right=451，仍裁切 |
| I-06 | 仍存在 | 320 W 标签被裁；768 D/K 与 dock 重叠；触摸目标 31–35px |
| I-07 | 仍存在 | 窗帘焦点胶囊仍盖住北墙中间画；切换无 toast |
| I-08 | 仍存在 | tabs 仍无 aria-controls/tabpanel/方向键 |
| I-09 | 仍存在 | 手机仍显示 D/K 键帽；无手势提示 |
| I-10 | 仍存在 | CSS 仅覆盖部分 transition；聊天/弹窗动画未关；相机首访延迟待确认 |
| I-11 | 仍存在 | “出门逛逛”仍打开简历；副文案仍是“可接真实 API” |

**总计**：24 项完全复现，2 项（A-01 / A-03）局部改善但未根治。另有 2 处“加重”：A-03 移动端裁切、I-05 快捷 prompt 数量从 5 增至 8。

---

## 6. 证据索引

所有截图在 [`docs/ui-defect-audit-shots/`](./ui-defect-audit-shots/)：

| 文件 | 说明 |
|---|---|
| `01-north-afternoon.png` | 1440×900 北墙默认视图 |
| `02-north-morning.png` | 清晨模式，画面发白、阴影不一致 |
| `03-north-night.png` | 夜晚北墙，CSS3D 白卡刺眼 |
| `05-east-night.png` | 夜晚东墙，窗外夜景与室内日间亮度冲突 |
| `06-south.png` | 南墙投影、构图与斜三角 |
| `07-west.png` | 西墙水平色带、右缘破面、便签过小 |
| `08-west-night.png` | 夜晚西墙，墙块与光晕问题 |
| `09-chat-desktop.png` | 桌面聊天，底部第三枚 prompt 被裁 |
| `11-project-modal.png` | 桌面项目弹窗，示例文案可见 |
| `12-resume-modal.png` | 桌面简历弹窗，示例邮箱可见 |
| `20-mobile-north.png` | 390 宽北墙，卡片过小、沙发被裁 |
| `21-mobile-east.png` | 390 宽东墙，椅/窗/床裁切 |
| `22-mobile-project-modal.png` | 390 宽项目弹窗整体 |
| `22b-mobile-modal-top.png` | 390 宽弹窗 tab 压缩细节 |
| `23-mobile-chat.png` | 390 宽聊天覆盖 |
| `33-skate-view.png` | K 视角，地板锯齿光斑、投影压顶栏 |
| `35-auto-night.png` | 跟随时间切到夜晚 |
| `40-section-projects-desktop.png` | 独立页 `/projects` |
| `50-webgl-fallback.png` | WebGL fallback 的不同插画 |
| `70-modal-desktop-short.png` | 1024×600 弹窗压扁 |
| `70-modal-landscape-phone.png` | 844×390 弹窗预览消失 |
| `80-narrow-320.png` | 320 宽 dock 标签被裁 |
| `80-narrow-768-tablet.png` | 768 宽 D/K 与 dock 重叠 |

---

## 7. 尚未覆盖 / 需要产品确认

- 真实 API 接入后的聊天错误/重试/取消路径未测；当前是本地 mock。
- Safari/iOS 实机、Firefox、WebGL context loss、低端 Android 的帧率未测。
- 音频版权/自动播放策略未测。
- 目前内容都是示例；需要先确认真实项目、经历、联系方式，再判断 F-03/F-04 的最终改法。
- 是否要把“房间”作为唯一入口，还是允许 section 页独立导航，属于产品方向，不是纯 bug。

---

*审计脚本与中间数据未提交；本文与截图是唯一产物。*
