# continue

一个以手绘角色与深度视差房间插画为入口的个人首页。项目、经历与简历可在 [src/pages/content.ts](src/pages/content.ts) 中编辑。品牌名在 [src/config/site.ts](src/config/site.ts)，房间锚点、目标点、主题和动画参数在 [src/config](src/config)。

沙发墙的软木板从 Driftglass 读取已发布笔记，每批最多七篇。点击便签打开该篇正文，「换一批」循环翻阅，「全部笔记」打开完整目录。「+ 新笔记」打开当前浏览器的本地草稿。

床头墙轮播 Foliora、Dailo 和 FoodNote 的实操录屏，以及 Panoramic Room（DeepSeek Harness 插件）和 Feishu Lite Blocks（Obsidian 插件）的封面。录屏默认静音，单张封面停留约 12 秒。落地灯墙从早到晚展示三段真实经历，照片挂在晾衣绳上方。项目、媒体路径和经历统一在 [src/pages/content.ts](src/pages/content.ts) 维护，两个插画位在 [src/pages/roomExhibits.ts](src/pages/roomExhibits.ts) 配置。

仓库的 `.env` 提供 Driftglass 站点公开使用的项目地址和 publishable key，本地和生产构建共用。需要更换数据源时，可在 `.env.local` 或构建环境中覆盖 `VITE_SUPABASE_URL` 和 `VITE_SUPABASE_PUBLISHABLE_KEY`。

## 运行

需要 Node.js 20.19+。房间场景、角色素材与字体已经随项目提供。

```sh
npm ci
npm run dev
```

`npm run build` 生成 `dist/`，`npm run preview` 本地预览生产构建。部署到静态站点时，将四个子路由的路径回退到 `index.html`，即可直接访问或刷新子页。

## 小男孩对话

在项目根目录的 `.env.local` 中填入 `DEEPSEEK_API_KEY`，然后重启 `npm run dev`。本地开发服务器会使用 `deepseek-flash` 流式生成回复，Key 只由服务器读取。没有配置 Key 或对话接口时，聊天使用本地模拟回复。

GitHub Pages 上的对话需要独立的后端接口。通过构建环境中的 `VITE_COMPANION_API_URL` 配置接口地址，真实 Key 填在后端的环境变量中。

## 使用

桌面端把鼠标移到人物身上，等他醒来并展开卡片后，移到任一卡片并点击进入。触屏轻触角色展开，第一次点卡片聚焦，第二次进入，点空白处收起。键盘可用 Tab 聚焦角色，苏醒后继续用 Tab 选择卡片，按 Enter 打开。

## 场景与交互

背景采用手绘动画风男生卧室插画（`public/scene/room.webp`）与灰度深度图（`public/scene/room_depth.png`），通过动态加载的 Three.js 正交相机与自定义着色器实现真实深度视差。单一弹簧镜头状态 `camera = { x, y, zoom }` 每帧同步驱动着色器 uniform 与 DOM 世界容器 CSS 变量，使远景、地毯与小人、四张卡片及前景虚化叶子（`public/scene/fg_leaves.png`）按深度分层运动且永不脱节。

小人脚底锚定在背景图白圆地毯的归一化坐标上，窗口尺寸变化时根据含 8% 四周余量的 cover 矩形实时重算屏幕位置。聚焦四张卡片时，镜头分别朝左侧书架与地球仪、右侧窗外城市、地毯摊开的书、右侧铁皮柜与书堆平滑拉近，并支持中途打断无缝切换。鼠标与镜头静止时自动停止 `requestAnimationFrame` 按需休眠；不支持 WebGL 或开启系统减少动态效果时自动降级为静态图片背景。

## 浏览器验证

先运行 `npm run dev -- --host 127.0.0.1 --port 5178`（或 `npm run preview`），再运行 `npm run test:home`。默认使用已安装的 Chrome。环境变量 `HOME_TEST_URL` 可指向生产预览，`TEST_BROWSER=firefox` 或 `TEST_BROWSER=webkit` 可切换到已安装的 Playwright 引擎。

## 重新处理素材

依赖带有 `chromakey`、`despill`、`libwebp` 和 `libvpx-vp9` 的 FFmpeg。命令从 `resource/` 读取角色视频素材，生成到 `public/character/`。

```sh
npm run process-assets -- resource public/character --webm
```

新增品牌字、卡片名或示例内容后，可以用 [scripts/subset-fonts.py](scripts/subset-fonts.py) 更新 WOFF2。
