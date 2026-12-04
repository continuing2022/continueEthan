import type { CardId } from '../config/cards'

interface Entry {
  title: string
  detail: string
  meta: string
}

export const content: Record<CardId, Entry[]> = {
  projects: [
    { title: '雨后地图', meta: '创意开发 · React / Canvas', detail: '把散步时收集的声音和照片编成一张地图。沿着小径拖动，听见每个地点独有的声响。' },
    { title: '一页书架', meta: '网页应用 · TypeScript', detail: '一间可以随手拖拽排布的小书房，记录读到一半的书和舍不得划掉的句子。' },
    { title: '留白计时器', meta: '交互原型 · Web Audio', detail: '以轻柔的环境声音提示专注与休息，时间到时留出几秒钟安静换气。' },
  ],
  experience: [
    { title: '月台工作室 · 前端开发', meta: '2024 至今', detail: '为内容产品实现页面与组件，和设计伙伴一起打磨动效、键盘操作及阅读体验。' },
    { title: '温室实验室 · 创意开发实习', meta: '2023—2024', detail: '制作互动原型，研究动画素材如何应对鼠标、触摸和不同的屏幕尺寸。' },
    { title: '校园设计社 · 技术志愿者', meta: '2021—2023', detail: '为独立展览维护报名与作品展示页面，记录现场使用中的问题并修正。' },
  ],
  notes: [
    { title: '让界面慢一点', meta: '交互笔记 · 2026.11', detail: '当动作可以被打断，等待的质感就变了。缓动的尾巴可以很长，开头仍然要及时回应。' },
    { title: '把一段视频变成可拖动的时间轴', meta: '开发笔记 · 2026.10', detail: '先找中性帧和峰值帧，把做动作的速度和指针移动的速度分开调。' },
    { title: '深色页面里的低对比和留白', meta: '设计笔记 · 2026.09', detail: '在装饰里收住对比，把最清楚的边界留给正文和能操作的控件。' },
  ],
  resume: [
    { title: 'Ethan', meta: '前端开发 / 交互原型', detail: '关注创意网页、可访问性与动效工程，擅长从小型原型推进到可维护的前端实现。' },
    { title: '工具与方向', meta: '技能', detail: 'React、TypeScript、CSS、Framer Motion、Canvas。用浏览器性能工具和键盘走查定位交互问题。' },
    { title: '本科 · 数字媒体', meta: '2019—2023 · 示例教育经历', detail: '学习网页开发、视觉设计与交互叙事，参与校园展览网站的开发。' },
  ],
}
