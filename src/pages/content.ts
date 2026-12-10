import type { CardId } from '../config/cards'

export interface Entry {
  id: string
  title: string
  shortTitle?: string
  meta: string
  detail: string
  subtitle?: string
  period?: string
  current?: boolean
  role?: string
  tags?: string[]
  highlights?: string[]
  cover?: string
  recording?: { src: string; poster?: string }
  accent?: string
  linkLabel?: string
  linkUrl?: string
}

export interface ResumeProfile {
  name: string
  englishName: string
  role: string
  location: string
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
  }
}

// Configure a real contact email via VITE_CONTACT_EMAIL when deploying.
const configuredEmail = (import.meta.env.VITE_CONTACT_EMAIL as string | undefined)?.trim() || undefined

export const resumeProfile: ResumeProfile = {
  name: 'Ethan',
  englishName: 'continue',
  role: '前端开发工程师 / 创意交互开发',
  location: 'Shanghai · Remote Friendly',
  status: '2026 在看新的前端 / 创意开发机会',
  email: configuredEmail,
  github: 'github.com/continuing2022',
  githubUrl: 'https://github.com/continuing2022',
  contactNote: '欢迎通过 GitHub 主页联系交流',
  summary:
    '关注创意网页、空间化交互、可访问性与前端工程质量，喜欢把细腻的视觉构想落地成流畅、可维护的产品界面。',
  skillGroups: [
    { label: '核心技术', items: ['React 19', 'TypeScript', 'Next.js', 'HTML / CSS'] },
    { label: '图形与动效', items: ['Three.js', 'WebGL Shader', 'Framer Motion', 'Canvas 2D'] },
    { label: '工程与体验', items: ['Vite', 'Playwright', '性能优化', '无障碍键盘走查'] },
  ],
  education: {
    school: '数字媒体技术 · 本科',
    degree: '工学学士',
    period: '2020 — 2024',
    note: '主修交互设计、计算机图形学与 Web 前端工程，参与多次校园数字艺术展网站制作。',
  },
}

function projectRecording(id: string) {
  const base = `${import.meta.env.BASE_URL}projects/${id}`
  return { src: `${base}.mp4`, poster: `${base}.jpg` }
}

/**
 * 房间与独立子页共用的数据源。
 * 后续可直接在此处替换为真实的项目、实习/工作经历与简历条目。
 */
export const content: Record<Exclude<CardId, 'notes'>, Entry[]> = {
  projects: [
    {
      id: 'foliora',
      title: 'Foliora',
      meta: '知识问答 · Web 应用',
      detail: '在浏览器里发起知识问答，并从侧栏回看历史会话。',
      accent: '#b57632',
      linkLabel: 'GitHub 仓库',
      linkUrl: 'https://github.com/continuing2022/Foliora',
      recording: projectRecording('foliora'),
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
      recording: projectRecording('dailo'),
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
      recording: projectRecording('foodnote'),
    },
  ],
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
      tags: ['上海 / 远程', '前端工程', '创意交互'],
      highlights: [
        ...(resumeProfile.email ? [`联系邮箱：${resumeProfile.email}`] : [`联系渠道：${resumeProfile.contactNote}`]),
        `代码主页：${resumeProfile.github}`,
        `当前状态：${resumeProfile.status}`,
      ],
    },
    {
      id: 'resume-skills',
      title: '技术栈与工程方向',
      meta: '核心能力',
      detail: 'React、TypeScript、Three.js / WebGL、CSS 架构与动效工程；注重组件可维护性、首屏性能指标以及完整的键盘与触屏适配。',
      tags: ['React 19', 'TypeScript', 'Three.js', 'Framer Motion', 'Playwright'],
      highlights: resumeProfile.skillGroups.map((g) => `${g.label}：${g.items.join(' · ')}`),
    },
    {
      id: 'resume-edu',
      title: resumeProfile.education.school,
      meta: `${resumeProfile.education.period} · ${resumeProfile.education.degree}`,
      detail: resumeProfile.education.note,
      tags: ['数字媒体', '计算机图形学', '交互设计'],
      highlights: ['曾获校级优秀毕业设计展入选奖', '担任校园设计社技术负责人，组织多次工作坊'],
    },
  ],
}
