import type { CardId } from '../config/cards'

export interface Entry {
  id: string
  title: string
  meta: string
  detail: string
  subtitle?: string
  period?: string
  role?: string
  tags?: string[]
  highlights?: string[]
  previewKind?: 'map' | 'shelf' | 'timer'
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

/**
 * 房间与独立子页共用的数据源。
 * 后续可直接在此处替换为真实的项目、实习/工作经历、笔记与简历条目。
 */
export const content: Record<CardId, Entry[]> = {
  projects: [
    {
      id: 'rain-map',
      title: '雨后地图',
      subtitle: 'After-Rain Soundwalk Atlas',
      meta: '创意开发 · React / Canvas / Web Audio',
      period: '2026.08',
      detail: '把散步时收集的雨声、风声与街角照片编织成一张可漫游的声音地图。沿着小径拖动光标，能听见每个街区在不同天气下的环境声场。',
      tags: ['React', 'Canvas', 'Web Audio', '空间音频'],
      highlights: [
        '基于距离衰减的双耳声像混合，移动路线时平滑交叉淡入不同采样点',
        '手绘等高线瓦片与实时涟漪着色，60fps 流畅缩放漫游',
        '支持自己上传录音坐标，生成可分享的散步明信片链接',
      ],
      previewKind: 'map',
      accent: '#4a86b8',
      linkLabel: '交互预览',
      linkUrl: '#rain-map',
    },
    {
      id: 'page-shelf',
      title: '一页书架',
      subtitle: 'One-Page Tactile Bookroom',
      meta: '网页应用 · TypeScript / CSS Grid',
      period: '2026.04',
      detail: '一间可以随手拖拽排布的小书房，按阅读心情整理读到一半的书、折角页码与舍不得划掉的句子，支持导出清爽的月度书单卡片。',
      tags: ['TypeScript', 'React', 'Drag & Drop', 'Local-First'],
      highlights: [
        '根据封面主色调自动生成立体的书脊厚度、纸张纹理与阴影',
        '纯键盘也可调整书籍排序与分类抽屉，离线优先存储于 IndexedDB',
        '内置摘录卡片排版器，一键生成高分辨率阅读分享海报',
      ],
      previewKind: 'shelf',
      accent: '#d4874b',
      linkLabel: '交互预览',
      linkUrl: '#page-shelf',
    },
    {
      id: 'quiet-timer',
      title: '留白计时器',
      subtitle: 'Breathing Margin Timer',
      meta: '交互原型 · Web Audio / SVG',
      period: '2025.12',
      detail: '不靠刺耳闹铃催促的专注计时工具。以轻柔的自然泛音提示专注与休息，倒计时结束时留出三十秒安静换气的空白过渡。',
      tags: ['Web Audio', 'SVG 动效', 'PWA', '极简工具'],
      highlights: [
        '实时合成木质风铃与雨滴泛音，随剩余时间自然变化音色密度',
        '无数字焦虑模式：可切换为如同日晷光影般缓慢流转的圆环刻度',
        '支持桌面小窗常驻与系统级减少动态效果无感降级',
      ],
      previewKind: 'timer',
      accent: '#5d9b7e',
      linkLabel: '交互预览',
      linkUrl: '#quiet-timer',
    },
  ],
  experience: [
    {
      id: 'platform-studio',
      title: '月台工作室 · 前端开发',
      subtitle: 'Platform Studio',
      role: '前端开发工程师',
      period: '2024.07 — 至今',
      meta: '2024.07 — 至今 · 全职',
      detail: '负责内容创作平台核心阅读器与互动专题页研发，和设计师并肩打磨微交互动效、设计系统组件及全站键盘可访问性。',
      tags: ['React', 'TypeScript', 'Design System', '动效工程'],
      highlights: [
        '主导重构富媒体阅读器渲染管线，首屏可交互时间（TTI）缩短 38%',
        '搭建 24 个高可访问性基础组件与统一弹簧动效规范，覆盖 5 条业务线',
        '制作多期年度叙事型互动专题页，累计服务超过百万次顺滑浏览',
      ],
      accent: '#4b729f',
    },
    {
      id: 'greenhouse-lab',
      title: '温室实验室 · 创意开发实习',
      subtitle: 'Greenhouse Interactive Lab',
      role: '创意前端实习生',
      period: '2023.06 — 2024.05',
      meta: '2023.06 — 2024.05 · 实习',
      detail: '探索 WebGL、2D 视频序列与手绘插画结合的网页叙事形式，验证复杂互动原型在桌面、平板与窄屏手机上的一致手感。',
      tags: ['Three.js', 'Canvas', 'Shader', '互动原型'],
      highlights: [
        '完成 6 个展陈级 Web 3D 与视差插画交互原型，沉淀可复用镜头控制库',
        '设计低功耗按需渲染循环（静止自动休眠 rAF），显著降低笔记本风扇负载',
        '编写自动化视觉回归脚本，在多浏览器下核验帧率与布局稳定性',
      ],
      accent: '#5d9b7e',
    },
    {
      id: 'campus-design',
      title: '校园设计社 · 技术主理',
      subtitle: 'Campus Design Collective',
      role: '前端开发 / 技术志愿者',
      period: '2021.09 — 2023.05',
      meta: '2021.09 — 2023.05 · 社团实践',
      detail: '为年度毕业展与独立插画展设计并维护线上展厅、预约签到及作品档案页，根据展览现场观众反馈快速迭代移动端体验。',
      tags: ['线上展厅', '响应式布局', '视觉排版', '团队协作'],
      highlights: [
        '从零上线线上虚拟画廊，支持 120+ 组参展作品高清检索与导览定位',
        '针对展馆弱网环境优化图片渐进加载与离线缓存，现场扫码秒开',
      ],
      accent: '#d4874b',
    },
  ],
  notes: [
    {
      id: 'slow-interface',
      title: '让界面慢一点',
      subtitle: 'On Interruptible Calm Motion',
      meta: '交互笔记 · 2026.11 · 4 min read',
      period: '2026.11',
      detail: '当动作随时可以被打断并平滑转向，等待的质感就变了。缓动的尾巴可以很长、很轻柔，但起手的前 60 毫秒仍然要立刻回应用户的意图。',
      tags: ['动效手记', '弹簧物理', '交互手感'],
      highlights: [
        '区分「响应延迟」与「舒展时长」：零延迟起步 + 临界阻尼收尾最自然',
        '永远不要在过渡中途锁死输入，把当前速度继承给下一次转向',
      ],
      accent: '#4a86b8',
    },
    {
      id: 'video-timeline',
      title: '把一段视频变成可拖动的时间轴',
      subtitle: 'Scrubbing Character Sequences Smoothly',
      meta: '开发笔记 · 2026.10 · 6 min read',
      period: '2026.10',
      detail: '先找准角色的中性帧和峰值帧，把「角色做动作的固有速度」和「鼠标指针移动的速度」拆成两层阻尼分开调，画面才不会像机械木偶。',
      tags: ['Canvas', '帧序列', '渲染管线'],
      highlights: [
        '按需解码与页面缓存淘汰，控制显存占用的同时避免切换闪烁',
        '用视线方向滞后量模拟自然转头的惯性与呼吸感',
      ],
      accent: '#c97b4b',
    },
    {
      id: 'contrast-margin',
      title: '清新页面里的光影层次与留白',
      subtitle: 'Warm Light, Soft Shadows & Crisp Ink',
      meta: '设计笔记 · 2026.09 · 5 min read',
      period: '2026.09',
      detail: '背景环境尽量用柔和的暖灰、木色和漫反射去托底，把最清晰锐利的墨色边界留给真正需要阅读的标题、画框内容与可点击控件。',
      tags: ['视觉色彩', '空间光影', '阅读体验'],
      highlights: [
        '用色温冷暖对比（窗外天光 vs 室内暖灯）代替生硬的纯黑阴影',
        '3D 场景里的信息卡片宜像真实纸张或木框标牌一样自然融入材质',
      ],
      accent: '#5d9b7e',
    },
    {
      id: 'sound-map-distance',
      title: '让街角的雨声慢慢靠近',
      period: '2026.08',
      meta: '声音笔记 · 2026.08',
      detail: '做雨后地图时，我把屋檐的滴水声放在街口。刚开始，指针一碰到街口，耳机里就突然响起来，像误触了一颗按钮。后来把声音铺到一小段路上，从远处就能听见一点，到屋檐下才听清每一滴。',
      highlights: ['拖动地图时，让前一处的环境音再停留片刻。两处声音短暂重叠，街道听起来才是连续的。'],
    },
    {
      id: 'keyboard-return',
      title: '给焦点留一条回去的路',
      period: '2026.07',
      meta: '交互笔记 · 2026.07',
      detail: '只用键盘逛了一遍房间。打开纸页很顺手，合上时却找不到刚刚读到哪儿了。我给每次打开记下原来的那枚木夹，按下 Escape，焦点就回到它夹着的那张纸。再按一次 Tab，刚好是下一篇。',
      highlights: ['把鼠标放到一旁，从第一篇读到最后一篇。每次合起纸页，都应该能接着刚才的位置往下走。'],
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
