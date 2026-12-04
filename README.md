# continue

一个以手绘角色为入口的个人首页。四个子页包含示例内容，可在 [src/pages/content.ts](src/pages/content.ts) 中替换。品牌名在 [src/config/site.ts](src/config/site.ts)，主题、布局和动画参数在 [src/config](src/config)。

## 运行

需要 Node.js 20.19+。角色素材与字体已经随项目提供。

```sh
npm ci
npm run dev
```

`npm run build` 生成 `dist/`，`npm run preview` 本地预览生产构建。部署到静态站点时，将四个子路由的路径回退到 `index.html`，即可直接访问或刷新子页。

## 使用

桌面端把鼠标移到人物身上，等他醒来并展开卡片后，移到任一卡片并点击进入。触屏轻触角色展开，第一次点卡片聚焦，第二次进入，点空白处收起。键盘可用 Tab 聚焦角色，苏醒后继续用 Tab 选择卡片，按 Enter 打开。

## 场景与交互

背景光带、地面、角色和导航共享以角色为原点的透视场景。镜头控制器在世界坐标中保存位置、目标、变焦及速度，聚焦时以目标卡片为光学变焦锚点柔和推进，使卡片留在指针下方原位放大、背景与角色产生景深视差，并根据视口限制取景范围。卡片本身就是链接；鼠标悬停时卡片高亮与角色注视立即响应，短暂驻留后才推进镜头，移向另一张可见卡片可以直接改换目标。

场景、角色和指针采样共用按需调度的帧时钟。八个导航状态在 `src/state/homeMachine.ts` 中管理，镜头和卡片实际停止后才提交完成事件。Esc 可以收回导航，也可以取消尚未提交的页面跳转。系统开启减少动态效果时，会使用静态角色姿态和固定镜头。

角色使用原片中画出的眼、头、手和衣服动作。连续环顾轨道上的标记驱动头部朝向，眼睛通过左右眼锚点单独采样，可以提前看向目标，也可以在保持头部姿势时眨眼。原片没有独立的躯干、四肢图层，也没有完整的上下左右视角，斜向注视选择最接近的原始画格。新角色可替换整段镜头及眼位标记，也可以通过 `CharacterController` 接入分层角色。

## 浏览器验证

先运行 `npm run dev -- --host 127.0.0.1 --port 5178`，再运行 `npm run test:home`。默认使用已安装的 Chrome。环境变量 `HOME_TEST_URL` 可指向生产预览，`TEST_BROWSER=firefox` 或 `TEST_BROWSER=webkit` 可切换到已安装的 Playwright 引擎。回归脚本覆盖四条慢速移动路径、聚焦中连续改换目标、镜头恢复、收回中重新展开、独立眨眼、键盘与触屏导航，以及减少动态效果和素材加载失败。

## 重新处理素材

依赖带有 `chromakey`、`despill`、`libwebp` 和 `libvpx-vp9` 的 FFmpeg。命令从 `resource/` 读取素材，生成到 `public/character/`。

```sh
npm run process-assets -- resource public/character --webm
```

- 网页统一使用带 Alpha 的 WebP 分页图集。Canvas 可以按帧正向或反向取图，Chrome、Edge、Firefox 和 Safari 共用一份运行时素材。图集比连续视频占用更多下载与解码内存，运行时按需解码并限制缓存页数。
- `--webm` 额外输出带透明通道的 VP9，全关键帧，适合逐帧定位。当前浏览器播放路径统一使用 WebP，Safari 无需 HEVC。
- 本项目的苏醒与环顾视频在源文件中裁掉了脚。处理脚本将待机画面的下半身对齐补齐，保留连续的环顾轨道，并从中标记不同方向与闭眼姿态。随附的八个独立方向片段也可作为兼容素材使用。随附的首屏 `poster.png` 取自处理后的待机首帧。
- 可通过 `FFMPEG` 指定可执行文件。抠色参数为 `KEY_COLOR`、`KEY_SIMILARITY`、`KEY_BLEND`。

## 替换角色和字体

独立素材命名为 `idle_asleep`、`wake`、`look_left`、`look_right`、`look_up`、`look_down`、`look_up_left`、`look_up_right`、`look_down_left`、`look_down_right`，扩展名支持 MP4、MOV 或 WebM。把新素材和可选的透明 `poster.png` 放在同一目录。保留完整角色和一致的中性姿态，脚本会用首帧的主体高度和脚部锚点对齐画板：

```sh
npm run process-assets -- /path/to/source public/character --full-frame --webm
```

方向片段默认取中点作为峰值。可用 `PEAK_UP_LEFT=1.6` 等环境变量按秒覆盖。若已有多姿态图或序列帧，可以将图按同一尺寸放进 WebP 图集，在 `public/character/timeline.json` 中填写图集网格、帧数、帧率和每个方向从 0 起计的峰值下标。首页通过 `CharacterController` 调用 `setLifeState`、`setLookTarget` 和 `lookAtCard`。以后换成其它渲染后端时，替换 `CharacterRenderer` 后的实现即可。

新增品牌字、卡片名或示例内容后，可以用 [scripts/subset-fonts.py](scripts/subset-fonts.py) 更新 WOFF2。将 Google Fonts 的三份原始 TTF 和对应 OFL 许可证放进同一个目录。文件名见脚本，然后用安装了 `fonttools[woff]` 的 Python 运行。

```sh
python scripts/subset-fonts.py /path/to/font-sources
```
