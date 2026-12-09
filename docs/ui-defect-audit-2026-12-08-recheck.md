# continueEthan 修复后复检

- 复检时间：2026-12-08 01:00–01:01（America/Los_Angeles）
- 基线：工作区最新代码（HEAD `2e71639` + 未提交的 UI/场景修复），`npm run build` 通过
- 运行地址：`http://localhost:5173/`（用户给的 `:5180` 仍无服务；`:5173` 是 Vite dev server）
- 视口：1440×900、1024×600、844×390、390×664、320×568、768×1024
- 方式：Playwright + Chrome，真实点击、键盘、路由、无 WebGL2 适配、reduced-motion
- 结果：**26 项中 21 项已修复，5 项仍为残余问题；P0 已清零。**
- 截图：`docs/ui-defect-audit-shots/fixed/`

---

## 1. 结论摘要

| 状态 | 数量 | 项目 |
|---|---:|---|
| 已修复 | 21 | F-01、F-02、F-04、F-05、F-06、A-01、A-02、A-05、A-06、A-07、A-08、I-01、I-02、I-03、I-04、I-05、I-07、I-08、I-09、I-10、I-11 |
| 部分修复 | 4 | F-03、F-07、A-03、I-06 |
| 仍存在 | 1 | A-04 |

没有 P0。剩余问题集中在两处：

1. **A-04：3D 缩放后的项目卡文字仍然过小**，1440 下标题有效字号约 6.36px，390 下约 3.49px；这是目前最值得修的可读性问题。
2. **A-03：软装让房间不空了，但构图在窄屏和 K 视角仍失衡**，前景玩偶被裁、投影压住顶栏。

其余是内容/工程卫生问题：占位邮箱、`three` 分包警告、聊天快捷 chip 32px 触控高度、深链自动滚动把 section 顶部 nav 滚出视口。

---

## 2. 逐项状态

### 功能

| 编号 | 状态 | 复检结果 |
|---|---|---|
| F-01 | **已修复** | 390 下 tab 36px、预览 122px、body 可滚动；1024×600 预览 152px；844×390 预览 100px、body scroll 466/151。不再压扁。 |
| F-02 | **已修复** | fallback 改为同色系卡片导览 + “静态兼容模式”banner + 聊天入口；关闭了无效的光照组；聊天 CTA 可打开对话。 |
| F-03 | **部分修复** | “示例院校 / 示例数据 / 示例内容”已移除；但简历与聊天仍使用 `hello@continue.example`（保留域名，不能收信）。 |
| F-04 | **已修复** | `primary → /projects#rain-map`；nav 4 项、active 状态、锚点高亮、展开/收起、项目预览均可用；移动端 nav 55×44 不溢出。 |
| F-05 | **已修复** | 无存储时默认 `跟随时间`；01:xx 打开即夜晚模式。 |
| F-06 | **已修复** | 数字键 1 显示 `0°`，不再是 360°。 |
| F-07 | **部分修复** | 已拆 `SectionPage`/`PanoramaStage`/`motion`/`react-vendor`；但 `three` 仍 579.22 kB，Vite >500kB 警告仍在。 |

### 审美

| 编号 | 状态 | 复检结果 |
|---|---|---|
| A-01 | **已修复** | 夜晚变为深蓝环境光 + 暖色壁灯/床头灯/阅读灯；窗口与室内不再割裂。 |
| A-02 | **已修复** | 西墙水平色带、右缘锯齿墙块、地板锯齿光斑、南墙斜三角、门橙色条纹均已消失。 |
| A-03 | **部分修复** | 软装解决了空墙，但地毯/玩偶占比过大；320/390 前景玩偶被裁；K 视角投影仍压住顶栏。 |
| A-04 | **仍存在** | CSS 已无 <12px 文本，但 3D 变换后项目卡标题有效字号：1440 6.36px、390 3.49px、320 2.86px；meta 5.57/3.05/2.50px。西墙便签标题已到 16.8px。 |
| A-05 | **已修复** | 墙上项目卡去掉迷你浏览器 chrome，改为主标题 + 一行 meta + “查看”；模态内才使用交互预览。 |
| A-06 | **已修复** | 椅子降低、接触阴影、门框/门把手、床头灯范围；房间物件明显更落地。仅玩偶接触阴影仍偏弱。 |
| A-07 | **已修复** | section 页有品牌、四分区间 nav、个人名片、项目预览、锚点、展开要点；与房间共用暖色/深蓝纸感。 |
| A-08 | **已修复** | 夜晚 CSS3D 卡片改为暖褐纸、降低亮度；不再是最亮的一层。 |

### 交互 / 无障碍

| 编号 | 状态 | 复检结果 |
|---|---|---|
| I-01 | **已修复** | 弹窗打开后焦点落在关闭按钮，Tab 只在弹窗 7 个可聚焦元素内循环；关闭后回到触发墙卡。 |
| I-02 | **已修复** | 离屏 CSS3D 槽位 `inert` + `aria-hidden`；北墙 Tab 不再进入西墙便签；转到 W 后便签可正常聚焦。 |
| I-03 | **已修复** | 手机点聊天快捷话题/动作后自动收起对话并 toast；不再遮住转向结果。 |
| I-04 | **已修复** | 输入框内按 Escape 可直接关闭聊天。 |
| I-05 | **已修复** | 快捷话题从 8 个减为 5 个并改为 flex-wrap 两行；390 下全部落在 24–311px，无裁切。 |
| I-06 | **部分修复** | 390/320 的 dock zone、life keys、聊天按钮均为 44px，320 下 W 标签不再被裁；768 下 D/K 不再压 dock。残余：聊天快捷 chip 32px，768 的 zone/chat 40px。 |
| I-07 | **已修复** | 键盘 C 可开关窗帘并 toast（“窗帘已合上/拉开”），必要时会自动转向东墙。 |
| I-08 | **已修复** | tablist/tab/tabpanel、`aria-controls`、`aria-selected`、Arrow/Home/End 均可用。 |
| I-09 | **已修复** | 手机新增“左右拖动环视 360°”提示，可关闭；D/K 不再以键盘键帽作为手机主提示。 |
| I-10 | **已修复** | reduced-motion 下相机导航即时（52ms 内到 90°），聊天/弹窗/CSS 动画关闭。 |
| I-11 | **已修复** | 入口改为“开门联系”“滑一下”；聊天副文案改为“房间小管家 · 带你逛房间”，不再写“可接真实 API”。 |

---

## 3. 仍然存在的问题

### A-04（P2）3D 项目卡文字仍然过小

**测量**

| 视口 | 卡片实际宽度 | 标题 CSS 字号 | 标题有效字号 | meta 有效字号 |
|---|---:|---:|---:|---:|
| 1440 | 180.9px | 16px | **6.36px** | 5.57px |
| 390 | 99.2px | 16px | **3.49px** | 3.05px |
| 320 | 81.4px | 16px | **2.86px** | 2.50px |

这里的“有效字号” = 计算字号 × CSS3D 卡片缩放比。CSS 端确实已无 <12px 声明，但 3D 世界缩放把文字又压小了。手机上标题几乎只能当纹理看。

**证据**

![390 宽项目卡：标题只有约 3.5px 有效字号](ui-defect-audit-shots/fixed/11-mobile-north-fixed.png)

**建议**

- 墙卡只保留一个视觉层级：大标题 + “查看”；meta 行在 `max-width: 480px` 时隐藏。
- 或把卡片世界尺寸再放大 30–40%，并在窄屏切换到 HTML 列表作为主入口。
- 若保留 3D 卡，至少让标题有效字号 ≥ 12px，并在 `aria-label` 之外提供可见文本。

### A-03（P2）软装构图在窄屏和 K 视角失衡

**现象**

- 1440：地毯与两个玩偶占据下半屏，项目卡仍是第一视觉；但前景玩偶头在右下角被裁。
- 390/320：地毯、玩偶、前景玩偶占底部约一半，前景玩偶只剩半张脸；三张项目卡缩到 99/81px 宽，内容让位于软装。
- K 键 `turnTo(-146,-17)`：经历投影从左上压住顶栏，滑板在画面中央但房间主体偏右，构图仍不稳。

**证据**

![1440 北墙：软装已填满空间，但前景玩偶被裁](ui-defect-audit-shots/fixed/02-north-afternoon-fixed.png)

![320 宽：软装占下半屏，项目卡变成缩略纹理](ui-defect-audit-shots/fixed/14-mobile-320-fixed.png)

![K 视角：投影压顶栏、构图偏右](ui-defect-audit-shots/fixed/07-skate-fixed.png)

**建议**

- 前景玩偶整体后移/缩小 15–20%，确保完整落在画面内；窄屏再单独缩小。
- K 视角改为更接近滑板的独立机位，降低俯仰或增加距离，避免投影盖住顶栏。
- 320–390 下可把底部软装降低透明度/裁切上限，让项目卡保持第一层级。

### F-03（P2）联系邮箱仍是保留域名

`src/pages/content.ts:43` 仍是：

```ts
email: 'hello@continue.example',
```

这个地址不能收信。若这是演示站，建议在 UI 上标注“示例联系方式”；若是正式作品集，替换为真实邮箱或隐藏邮箱、只保留表单。

### F-07（P3）three 分包仍超过 500 kB

构建结果：

- `three-zPNFC3EX.js` 579.22 kB（gzip 146.61 kB）
- `react-vendor` 254.96 kB、`motion` 122.67 kB、`PanoramaStage` 86.94 kB、`index` 58.30 kB
- 仍有 Vite >500kB 警告

代码拆分已经生效，但 3D 依赖本身仍大。可以接受，或进一步拆 three 的 addons / 延迟加载非首屏房间模块。

### I-06（P3）少数触控目标仍小于 44px

- 390：dock zone、life keys、聊天按钮、关闭按钮均已 44px；320 下 W 标签也已完整。
- 聊天快捷话题 `.chat-prompt-pill` 仍 `min-height: 32px`。
- 768 下 zone/chat 约 40px，dock 58px 但内部按钮未到 44。

建议把 `.chat-prompt-pill` 和 768 的 zone/chat 提到 44px；若担心占高，可把聊天 prompt 改成可横向滚动的 44px 行。

### F-04 残余（P3）深链自动滚动会隐藏顶部 nav

从弹窗进入 `/projects#rain-map` 时，浏览器自动 `scrollY=74`，70px 高的 `.section-header` 被滚出视口，顶部品牌和四分区间 nav 都看不到；直接打开 `/projects` 则正常。

建议给 `.section-item` 加 `scroll-margin-top: 84px`，或在 hash 滚动后把焦点放到条目标题并保留 sticky header。

---

## 4. 已验证的关键路径

- 默认：`跟随时间` → `period=night`，`deg=0°`；无 console/pageerror。
- 弹窗：390/1024/844 均可滚动，tab 36px，预览 122/152/100px。
- 焦点：弹窗 Tab 循环，关闭回墙卡；输入框 Escape 关闭聊天；北墙不进入离屏便签，W 墙可进入。
- 聊天：5 个快捷话题两行换行；手机点“代表项目”后自动收起并 toast “已带你转向「项目画廊」”。
- 键盘：数字键 1 → 0°；C → “窗帘已合上”；reduced-motion → 52ms 内到 90°。
- 路由：`/projects#rain-map` 高亮并滚动到条目；`/projects` 顶部 nav 四项；移动端 nav 55×44。
- 降级：WebGL2 关闭后 4 张卡片 + banner + 聊天入口；“和小男孩聊聊”可打开聊天；光照组隐藏。
- 构建：`npm run build` 通过，491 modules。

---

## 5. 证据索引

| 文件 | 说明 |
|---|---|
| `fixed/01-north-night-fixed.png` | 夜晚北墙：暗环境 + 暖灯 + 暖褐卡片 |
| `fixed/02-north-afternoon-fixed.png` | 午后北墙：新地毯/玩偶/错落画框 |
| `fixed/03-east-night-fixed.png` | 夜晚东墙：窗景与室内暖光 |
| `fixed/04-east-afternoon-fixed.png` | 午后东墙：书桌/椅/床 |
| `fixed/05-south-night-fixed.png` | 夜晚南墙：投影与暖光 |
| `fixed/06-west-afternoon-fixed.png` | 午后西墙：干净墙面/便签 |
| `fixed/07-skate-fixed.png` | K 视角：投影压顶栏的残余构图问题 |
| `fixed/08-modal-390-fixed.png` | 390 弹窗：tab/预览已恢复 |
| `fixed/09-modal-1024-fixed.png` | 1024×600 弹窗 |
| `fixed/10-modal-landscape-fixed.png` | 844×390 弹窗 |
| `fixed/11-mobile-north-fixed.png` | 390 北墙：项目卡有效字号仍小 |
| `fixed/12-mobile-east-fixed.png` | 390 东墙：桌/椅/床裁切 |
| `fixed/13-mobile-chat-fixed.png` | 390 聊天：5 个 prompt 两行换行 |
| `fixed/14-mobile-320-fixed.png` | 320 北墙：dock 标签已完整 |
| `fixed/15-tablet-768-fixed.png` | 768 平板：D/K 不再压 dock |
| `fixed/16-section-projects-top-fixed.png` | `/projects` 顶部 nav |
| `fixed/17-section-projects-hash-fixed.png` | `/projects#rain-map` 高亮/展开 |
| `fixed/18-section-mobile-fixed.png` | 390 section 页 |
| `fixed/19-webgl-fallback-fixed.png` | 新 fallback |
| `fixed/20-section-resume-fixed.png` | `/resume` 名片与卡片 |

原始报告（修复前）见 [ui-defect-audit-2026-12-07.md](./ui-defect-audit-2026-12-07.md)。

---

*本次复检未修改业务源码；只新增本报告与截图目录。*
