import type { CardId } from '../config/cards'

export interface Entry {
  id: string
  title: string
  shortTitle?: string
  meta: string
  detail: string
  category?: string
  subtitle?: string
  period?: string
  current?: boolean
  role?: string
  tags?: string[]
  highlights?: string[]
  resumePoints?: string[]
  cover?: string
  recording?: { src: string }
  accent?: string
  linkLabel?: string
  linkUrl?: string
}

export interface ResumeProfile {
  name: string
  englishName: string
  role: string
  status: string
  email?: string
  github: string
  githubUrl: string
  contactNote: string
  summary: string
  skillGroups: Array<{ label: string; items: string[] }>
  education: {
    school: string
    degree: string
    period: string
    note: string
    honors: string[]
  }
}

export interface ProjectShowcaseData {
  title: string
  subtitle: string
  index: number
  total: number
  cover: string
  githubUrl: string
  stack: { layer: string; color: 'blue' | 'pink' | 'green' | 'yellow'; items: string[] }[]
  features: { title: string; desc: string }[]
}

type ProjectSource = Entry & Pick<ProjectShowcaseData, 'stack' | 'features'> & {
  cover: string
  linkUrl: string
  aliases?: string[]
}

// Configure a real contact email via VITE_CONTACT_EMAIL when deploying.
const configuredEmail = (import.meta.env.VITE_CONTACT_EMAIL as string | undefined)?.trim() || undefined

export const resumeProfile: ResumeProfile = {
  name: '张凯能',
  englishName: 'Ethan',
  role: '前端 / Java 后端 / 全栈开发',
  status: '2026 届 · 求职中',
  email: configuredEmail,
  github: 'github.com/continuing2022',
  githubUrl: 'https://github.com/continuing2022',
  contactNote: '欢迎通过 GitHub 主页联系交流',
  summary:
    '在微购，我开发了按需加载插件，让沙盒环境中「新增仓库」页的 JS 体积减少了 83.32%。在 Foliora，我实现了流式对话和多轮会话恢复。',
  skillGroups: [
    { label: '前端开发', items: ['Vue 2 / 3', 'React', 'Webpack', 'Taro · Kuikly'] },
    { label: '后端开发', items: ['Java · Spring Boot', 'Node.js · Express', 'MySQL · Redis', 'Fastify'] },
    { label: '智能应用', items: ['LangChain', 'LangGraph', 'LlamaIndex', 'RAG 检索增强'] },
  ],
  education: {
    school: '江西理工大学',
    degree: '计算机科学与技术 · 本科',
    period: '2022 — 2026',
    note: '软件设计师 · 大学英语四级',
    honors: ['蓝桥杯全国优秀奖、省级一等奖和三等奖', '校级一、二、三等奖学金，数学竞赛三等奖'],
  },
}

function projectRecording(id: string) {
  const base = `${import.meta.env.BASE_URL}projects/${id}`
  return { cover: `${base}.jpg`, recording: { src: `${base}.mp4` } }
}

/**
 * 房间与独立子页共用的数据源。
 * 后续可直接在此处替换为真实的项目、实习/工作经历与简历条目。
 */
function defineProjects(entries: ProjectSource[]) {
  return entries.map(({ stack, features, ...entry }, index) => ({
    ...entry,
    showcase: {
      title: entry.title,
      subtitle: entry.detail,
      index: index + 1,
      total: entries.length,
      cover: entry.cover,
      githubUrl: entry.linkUrl,
      stack,
      features,
    } satisfies ProjectShowcaseData,
  }))
}

export const content: Record<Exclude<CardId, 'notes' | 'projects'>, Entry[]> & { projects: ReturnType<typeof defineProjects> } = {
  projects: defineProjects([
    {
      id: 'foliora',
      title: 'Foliora',
      meta: '个人知识库 · AI 助手',
      role: '全栈工程师',
      period: '2026.05 — 2026.12',
      detail: '支持多模型切换、个人知识库问答、图片识别和文档追问。',
      resumePoints: [
        '用 Fetch 发起 POST 请求，解析 SSE 流中的跨分片字符和多行消息。服务端限制写入队列长度，断连时取消模型调用并保留已生成的内容。',
        '按 Token 用量压缩会话历史，将摘要和对应的消息边界存入 MySQL。LangGraph 状态丢失时，从摘要和后续消息恢复上下文。',
        '用私有 OSS 存储附件，在 MySQL 事务中关联消息与附件。删除会话时记录清理任务，失败可重试。',
        '用 Web Locks 协调多个标签页刷新登录凭据，后端在事务中轮换 Refresh Token，检测到重放时撤销旧凭据。',
      ],
      accent: '#b57632',
      linkLabel: 'GitHub 仓库',
      linkUrl: 'https://github.com/continuing2022/Foliora',
      ...projectRecording('foliora'),
      stack: [
        { layer: '前端', color: 'blue', items: ['Vue 3', 'Element Plus'] },
        { layer: '后端', color: 'pink', items: ['Express', 'Spring Boot'] },
        { layer: '数据', color: 'green', items: ['MySQL'] },
        { layer: 'AI', color: 'yellow', items: ['LangChain', 'LangGraph', 'LlamaIndex'] },
      ],
      features: [
        { title: '知识问答', desc: '围绕自己的资料提问，边生成边阅读回答。' },
        { title: '历史会话', desc: '从侧栏找回之前的对话，接着上次的问题聊。' },
        { title: '私有知识库', desc: '上传文件或导入网页，建立个人问答资料库。' },
        { title: '用户管理', desc: '管理员可以查看用户列表，批量管理和导出记录。' },
      ],
    },
    {
      id: 'dailo',
      title: 'Dailo',
      meta: '习惯追踪',
      tags: ['iOS', 'Swift'],
      detail: '查看今天的习惯、记录完成情况，并在统计页回顾进度。',
      accent: '#557d66',
      linkLabel: 'GitHub 仓库',
      linkUrl: 'https://github.com/continuing2022/Dailo',
      ...projectRecording('dailo'),
      stack: [
        { layer: '前端', color: 'blue', items: ['Swift', 'iOS', 'WidgetKit'] },
        { layer: '数据', color: 'green', items: ['本地 JSON', 'App Groups'] },
      ],
      features: [
        { title: '分时提醒', desc: '为同一件事设置多个提醒时间，到点收到通知。' },
        { title: '今日打卡', desc: '按时间查看待办事项，完成后记下一次打卡。' },
        { title: '连续天数', desc: '在统计页回顾坚持了多久，查看自己的最佳纪录。' },
        { title: '桌面小组件', desc: '用三种尺寸的小组件查看当天进度，直接打卡。' },
      ],
    },
    {
      id: 'foodnote',
      title: 'FoodNote',
      meta: '饮食记录',
      tags: ['微信小程序', 'Node.js'],
      detail: '按天记录吃过什么，在饮食日历里翻看之前的餐食。',
      accent: '#ab6647',
      linkLabel: 'GitHub 仓库',
      linkUrl: 'https://github.com/continuing2022/FoodNote',
      ...projectRecording('foodnote'),
      stack: [
        { layer: '前端', color: 'blue', items: ['微信小程序', 'JavaScript'] },
        { layer: '后端', color: 'pink', items: ['Node.js'] },
        { layer: '数据', color: 'green', items: ['小程序文件系统', '腾讯云 COS'] },
        { layer: 'AI', color: 'yellow', items: ['混元图像生成'] },
      ],
      features: [
        { title: '拍照记餐', desc: '拍照或从相册选图，把这顿饭放进当天的餐次卡。' },
        { title: '照片风格化', desc: '选择喜欢的画风，为餐食照片生成风格图。' },
        { title: '份量调整', desc: '在餐食详情里修正份量、添加备注。' },
        { title: '饮食日历', desc: '按日期补记漏掉的一餐，翻看当天的照片拼贴。' },
      ],
    },
    {
      id: 'panoramic-room',
      title: 'Panoramic Room',
      shortTitle: '全景房间',
      aliases: ['devc', 'harness', 'dsh', '全景房间'],
      meta: 'DeepSeek Harness 插件',
      tags: ['DeepSeek Harness', 'Three.js'],
      detail: '用四张不同朝向的图片搭建 360° 房间，拖动就能环顾四周。',
      accent: '#437e91',
      linkLabel: 'GitHub 仓库',
      linkUrl: 'https://github.com/continuing2022/dsh-plugin-panoramic-room',
      cover: `${import.meta.env.BASE_URL}projects/panoramic-room.jpg`,
      stack: [
        { layer: '插件', color: 'blue', items: ['DeepSeek Harness', 'JavaScript', 'npm'] },
        { layer: '场景', color: 'green', items: ['Three.js', 'TypeScript', 'CSS3D'] },
      ],
      features: [
        { title: '全景搭建', desc: '从四张方向图、一张全景图或已有的 Three.js 场景开始。' },
        { title: '原地环视', desc: '固定相机位置，拖动时转头，松手后靠惯性平滑停下。' },
        { title: '墙面交互', desc: '把网页内容贴到墙上，设置可点击的展品和热点。' },
        { title: '环视检查', desc: '转一整圈，检查画面接缝、缺失的墙面和视角偏移。' },
      ],
    },
    {
      id: 'feishu-lite-blocks',
      title: 'Feishu Lite Blocks',
      shortTitle: 'Obsidian',
      aliases: ['obsidian', '飞书', 'feishu'],
      meta: 'Obsidian 桌面插件',
      tags: ['Obsidian', 'Markdown'],
      detail: '在 Obsidian 里用飞书式段落排版，在空行输入 / 就能插入表格、任务和附件。',
      accent: '#7863b3',
      linkLabel: 'GitHub 仓库',
      linkUrl: 'https://github.com/continuing2022/Feishu-Lite-Blocks',
      cover: `${import.meta.env.BASE_URL}projects/feishu-lite-blocks.svg`,
      stack: [
        { layer: '编辑', color: 'blue', items: ['Obsidian API', 'CodeMirror 6'] },
        { layer: '开发', color: 'pink', items: ['TypeScript', 'CSS', 'esbuild'] },
      ],
      features: [
        { title: '段落排版', desc: '按 Enter 分段，Shift + Enter 在段内换行，阅读时保留段落间距。' },
        { title: '选区工具栏', desc: '选中文字就能加粗、添加删除线或更改文字颜色。' },
        { title: '快捷插入', desc: '点击行首的加号或在空行输入 /，插入标题、任务、代码块和表格。' },
        { title: '本地附件', desc: '将选中的文件复制到笔记库的附件目录，并在正文插入链接或嵌入内容。' },
      ],
    },
  ]),
  experience: [
    {
      id: 'weigou',
      title: '深圳市微购科技有限公司',
      shortTitle: '深圳微购科技',
      role: '前端开发工程师',
      period: '2026.03 — 至今',
      current: true,
      meta: '2026.03 — 至今 · 前端开发工程师',
      detail: '重构 H5 宿主，新增仓库页面 JS 体积在沙盒下降 83.32%。',
      resumePoints: [
        '开发 Webpack 插件，按页面依赖生成资源清单。沙盒环境中，「新增仓库」页的 JS 从 9.89 MB 降至 1.65 MB，减少 83.32%。',
        '将 Kotlin/JS 宿主迁移到原生 JavaScript，为 Kuikly 实现单页导航，支持缓存和恢复最多 3 个页面实例。',
        '参与小程序分包与依赖隔离，在 CI 中校验包体积。共享版和专享版主包分别缩小 11.15% 和 7.06%。',
        '用 Node.js 和 Fastify 接入工蜂 Webhook，自动审查合并请求，按需读取关联源码并将审查报告推送到飞书。',
      ],
      tags: ['Kuikly', 'JavaScript', 'Webpack', 'Taro 2', 'Node.js'],
      highlights: [
        'H5 宿主重构：将 Kotlin/JS 容器迁移至原生 JavaScript 与 Webpack，建立共享渲染核心、页面 Bundle、JS 宿主三层架构，迁移网络、路由、媒体和 IM 桥接模块，统一模块、组件与属性的注册机制。',
        'Kuikly 单页路由：基于 History API 实现前进、回退和页面恢复，支持缓存最多 3 个页面实例。通过管理渲染委托器的生命周期，修复切页时全局事件误发的问题。',
        '小程序包体优化：参与 Taro 2 小程序分包、依赖隔离和 CI 包体积校验。共享版主包缩小 11.15%（202.9 KB），整包缩小 7.35%（1,585 KB）。专享版主包缩小 7.06%（138.4 KB），整包缩小 7.41%。',
        '页面按需加载：设计 runtime、foundation、shared、entry 四层加载方案，开发 Webpack 插件生成资源清单。典型页面 JS 体积在本地开发环境下降约 24%–68%，在沙盒环境下降约 25%–83%，其中新增仓库页面从 9.89 MB 降至 1.65 MB。',
        'AI 代码审查：使用 Node.js、Fastify 和工蜂 Webhook 串联 MR 变更获取、AI 审查、报告生成和飞书通知。通过工具调用按需读取关联源码与项目知识，并通过 Nacos 动态配置各项目的审查策略。',
      ],
      accent: '#4b729f',
    },
    {
      id: 'hikvision',
      title: '杭州海康威视数字技术股份有限公司',
      shortTitle: '杭州海康威视',
      role: '前端工程师',
      period: '2025.11 — 2026.03',
      meta: '2025.11 — 2026.03 · 前端工程师',
      detail: '开发 ID 卡可视化编辑器和支持刷新后续传的大文件上传引擎。',
      resumePoints: [
        '用 interact.js 实现 ID 卡字段拖拽和缩放，双重校验防止字段越界。',
        '在 Web Worker 中计算文件分片哈希，用 IndexedDB 保存进度，刷新后可断点续传。通过动态并发池和指数退避重试应对弱网。',
      ],
      tags: ['Vue 3', 'interact.js', 'Web Worker', 'IndexedDB'],
      highlights: [
        'ID 卡编辑器：基于 interact.js 实现字段排序、定位和尺寸调整。通过双重边界校验限制元素越界，并用 Schema 驱动渲染，解耦字段配置与展示。',
        '大文件上传：封装分片、并发调度和重试逻辑，在 Web Worker 中计算分片哈希，通过 IndexedDB 保存上传进度，支持刷新后恢复。使用动态并发池和指数退避应对异常网络。',
        '跨版本迁移：使用 Vue 3 重构响应式数据流，按业务拆分大组件并统一 Props/Emits 接口，将深度监听改为针对所需字段的监听。',
      ],
      accent: '#5d9b7e',
    },
    {
      id: 'jiawei',
      title: '广州嘉为科技有限公司',
      shortTitle: '广州嘉为科技',
      role: '前端实习生',
      period: '2025.05 — 2025.09',
      meta: '2025.05 — 2025.09 · 前端实习生',
      detail: '主导 5 种节点类型的表单重构，并用 SSE 实现实时数据同步。',
      resumePoints: [
        '针对 5 种节点表单代码重复率超过 60% 的问题，主导重构，用 Schema 复用列定义，用插槽处理差异。',
        '用 SSE 替代 localStorage 轮询，通过 AbortController 取消过期请求。',
      ],
      tags: ['Vue 2', 'Schema', 'SSE', 'AbortController'],
      highlights: [
        '表单组件重构：5 种节点类型原有代码重复率超过 60%。将列定义抽为 Schema，通过条件配置和插槽处理差异，并用计算属性缓存列配置。',
        '实时同步与请求管理：用 SSE 替代 localStorage 轮询，通过 AbortController 统一管理和取消请求。',
        '问题诊断：使用 Chrome DevTools 定位并修复渲染异常、交互错误和状态不同步，封装 v-lazy 指令优化懒加载时序。',
      ],
      accent: '#d4874b',
    },
  ],
  resume: [
    {
      id: 'resume-overview',
      title: `${resumeProfile.name} · 个人简介`,
      meta: resumeProfile.role,
      detail: resumeProfile.summary,
      tags: ['前端开发', 'Java 后端', '全栈开发'],
      highlights: ['在海康威视开发大文件上传引擎，支持刷新后断点续传。', '在嘉为主导 5 种节点的表单重构，用 SSE 实现实时同步。'],
    },
    {
      id: 'resume-skills',
      title: '技术栈与工程方向',
      meta: '核心能力',
      detail: '用 Vue 和 React 开发 Web 界面，参与 H5、小程序的分包与性能优化。用 Java 和 Node.js 开发后端服务，实现流式输出和多轮对话。',
      tags: ['Vue', 'React', 'Webpack', 'Spring Boot', 'Node.js'],
      highlights: resumeProfile.skillGroups.map((g) => `${g.label}：${g.items.join(' · ')}`),
    },
    {
      id: 'resume-edu',
      title: resumeProfile.education.school,
      meta: `${resumeProfile.education.period} · ${resumeProfile.education.degree}`,
      detail: resumeProfile.education.note,
      tags: ['计算机科学与技术', '本科'],
      highlights: resumeProfile.education.honors,
    },
  ],
}
