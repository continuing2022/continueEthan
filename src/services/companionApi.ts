import type { CardId } from '../config/cards'
import type { LightingMode, TimePeriod } from '../config/roomZones'
import { content, resumeProfile, type Entry } from '../pages/content'

export type CompanionMood = 'sleeping' | 'waking' | 'idle' | 'thinking' | 'talking' | 'happy'

export type CompanionRoomAction =
  | { type: 'turn_to_zone'; zone: CardId }
  | { type: 'TurnToCompanion' }
  | { type: 'open_exhibit'; section: CardId; entryId?: string }
  | { type: 'set_lighting'; mode: LightingMode }
  | { type: 'toggle_radio'; play?: boolean }
  | { type: 'spin_globe' }

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: number
  actions?: CompanionRoomAction[]
  actionLabels?: Array<{ label: string; action: CompanionRoomAction }>
}

export interface CompanionContext {
  notes: Entry[]
  currentPeriod: TimePeriod
  currentYaw: number
  radioPlaying: boolean
}

export interface StreamReplyOptions {
  messages: ChatMessage[]
  context: CompanionContext
  signal?: AbortSignal
  onToken: (delta: string, fullText: string) => void
}

export interface CompanionReplyResult {
  content: string
  mood: CompanionMood
  autoActions?: CompanionRoomAction[]
  suggestedActions?: Array<{ label: string; action: CompanionRoomAction }>
}

export interface QuickPrompt {
  id: string
  label: string
  prompt: string
}

export const QUICK_PROMPTS: readonly QuickPrompt[] = [
  { id: 'intro', label: '👋 认识 Ethan', prompt: '你好呀！能介绍一下你自己和房间主人 Ethan 吗？' },
  { id: 'projects', label: '🖼 代表项目', prompt: '墙上挂着的项目里，最推荐我先看哪一个？' },
  { id: 'experience', label: '📌 实习经历', prompt: '能带我看看 Ethan 的实习和工作经历吗？' },
  { id: 'vibe', label: '🌙 夜晚听风', prompt: '帮我把房间调成夜晚暖灯氛围，再打开风铃吧！' },
  { id: 'contact', label: '📄 简历联系', prompt: '我想看看完整简历和联系方式，怎么找你？' },
]

/**
 * 构建传给真实大模型的 System Prompt（自动同步 content.ts 中的简历与作品数据）。
 * 接入真实 API 时可直接作为 system message 发送，无需重复维护人设。
 */
export function buildCompanionSystemPrompt(ctx: CompanionContext): string {
  const projectSummary = content.projects.map((p) => {
    const keywords = p.aliases ? `，检索词包括 ${p.aliases.join('、')}` : ''
    return `- 《${p.title}》(${p.meta}${keywords})：${p.detail}`
  }).join('\n')
  const expSummary = content.experience.map((e) => `- ${e.title} (${e.meta})：${e.detail}`).join('\n')
  const noteSummary = ctx.notes.slice(0, 5).map((n) => `- 《${n.title}》：${n.detail}`).join('\n')

  return [
    `你是住在这间 3D 清新小房间里的卷发小男孩（${resumeProfile.name} 的数字分身与房间小管家）。`,
    `语气温暖、自然、真诚、有一点点文艺与少年感，每次回答控制在 2～4 句以内，简洁好读。`,
    `当前房间光影：${ctx.currentPeriod}，窗边风铃状态：${ctx.radioPlaying ? '播放中' : '关闭'}。`,
    `主人档案：${resumeProfile.name}（${resumeProfile.englishName}），求职方向为${resumeProfile.role}。${resumeProfile.email ? `邮箱：${resumeProfile.email}，` : ''}GitHub：${resumeProfile.github}。`,
    ...content.resume.map(entry => [entry.title, entry.meta, entry.detail, ...(entry.highlights ?? [])].join(' · ')),
    `项目投影（南墙）：\n${projectSummary}`,
    `实习与工作经历（西墙时间轴）：\n${expSummary}`,
    `日常笔记（北墙）：\n${noteSummary}`,
    `如需在回复时联动控制 3D 房间，可在回复末尾附带动作标记，例如 [ACTION:zone=projects] [ACTION:lighting=night] [ACTION:radio=on] [ACTION:globe]。`,
  ].join('\n\n')
}

/**
 * 解析大模型返回文本中可选的房间控制标记，例如 [ACTION:zone=projects]
 */
function parseEmbeddedActions(raw: string): { cleanText: string; actions: CompanionRoomAction[] } {
  const actions: CompanionRoomAction[] = []
  const cleanText = raw
    .replace(/\[ACTION:([^\]]+)\]/g, (_match, spec: string) => {
      const [key, val] = spec.split('=').map((s) => s.trim())
      if (key === 'zone' && (val === 'projects' || val === 'resume' || val === 'experience' || val === 'notes')) {
        actions.push({ type: 'turn_to_zone', zone: val })
      } else if (key === 'lighting' && (val === 'morning' || val === 'afternoon' || val === 'night' || val === 'auto')) {
        actions.push({ type: 'set_lighting', mode: val })
      } else if (key === 'radio') {
        actions.push({ type: 'toggle_radio', play: val !== 'off' })
      } else if (key === 'globe') {
        actions.push({ type: 'spin_globe' })
      }
      return ''
    })
    .trim()
  return { cleanText, actions }
}

// 本地开发由 Vite 注入 DeepSeek 代理地址，线上使用部署的后端接口地址。
const API_CONFIG = {
  endpoint: (import.meta.env.VITE_COMPANION_API_URL as string | undefined)?.trim() || '',
  model: (import.meta.env.VITE_COMPANION_MODEL as string | undefined)?.trim() || 'gpt-4o-mini',
}

export function isRealApiConfigured(): boolean {
  return Boolean(API_CONFIG.endpoint)
}

async function requestOpenAICompatibleStream({
  messages,
  context,
  signal,
  onToken,
}: StreamReplyOptions): Promise<CompanionReplyResult> {
  const payload = {
    model: API_CONFIG.model,
    stream: true,
    messages: [
      { role: 'system', content: buildCompanionSystemPrompt(context) },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ],
  }

  const res = await fetch(API_CONFIG.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  })
  if (!res.ok) {
    throw new Error(`API 请求失败 (${res.status})`)
  }

  // 支持标准 SSE 流式响应与普通 JSON 响应两种后端格式
  const contentType = res.headers.get('content-type') || ''
  if (!contentType.includes('text/event-stream') || !res.body) {
    const json = (await res.json()) as {
      reply?: string
      choices?: Array<{ message?: { content?: string } }>
    }
    const raw = json.reply ?? json.choices?.[0]?.message?.content ?? '我收到啦，不过刚刚信号闪了一下～'
    const { cleanText, actions } = parseEmbeddedActions(raw)
    onToken(cleanText, cleanText)
    return { content: cleanText, mood: 'talking', autoActions: actions }
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let accumulated = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const rawLine of lines) {
      const line = rawLine.trim()
      if (!line.startsWith('data:')) continue
      const dataStr = line.slice(5).trim()
      if (!dataStr || dataStr === '[DONE]') continue
      try {
        const parsed = JSON.parse(dataStr) as {
          choices?: Array<{ delta?: { content?: string } }>
          delta?: string
        }
        const delta = parsed.delta ?? parsed.choices?.[0]?.delta?.content ?? ''
        if (delta) {
          accumulated += delta
          const visible = accumulated.replace(/\[ACTION:[^\]]*\]?/g, '')
          onToken(delta, visible)
        }
      } catch {
        // Ignore partial chunk JSON errors
      }
    }
  }

  const { cleanText, actions } = parseEmbeddedActions(accumulated)
  return { content: cleanText, mood: 'happy', autoActions: actions }
}

/**
 * 本地智能模拟对话引擎（未配置真实 API 时默认启用）：
 * 基于房间数据理解访客意图，模拟真实的流式打字输出，并能直接驱动 3D 房间旋转、开关灯与打开展品。
 */
function buildMockReply(input: string, ctx: CompanionContext): CompanionReplyResult {
  const q = input.toLowerCase().trim()

  const sound = /风铃|风声|听风|音乐|收音机|听歌/.test(q)
  const lights = /夜晚|晚上|关灯|开灯|夜灯|氛围|清晨|早上|午后|下午|阳光/.test(q)
  if (sound || lights) {
    const targetMode: LightingMode = /清晨|早上|晨光/.test(q) ? 'morning' : /午后|下午|阳光|暖阳/.test(q) ? 'afternoon' : 'night'
    const modeName = targetMode === 'morning' ? '清晨晨光' : targetMode === 'afternoon' ? '午后暖阳' : '夜晚暖灯'
    const play = !/静音|别放|停|关(?!灯)/.test(q)
    const autoActions: CompanionRoomAction[] = []
    if (lights) autoActions.push({ type: 'set_lighting', mode: targetMode })
    if (sound && play !== ctx.radioPlaying) autoActions.push({ type: 'toggle_radio', play })
    const reply = lights ? `已经切换到「${modeName}」。` : ''
    return {
      content: reply + (sound ? (play ? '风铃打开啦，风吹过来就能听到。' : '风铃已静音。') : '点落地灯或小白夜灯也能换光色。'),
      mood: 'happy',
      autoActions,
      suggestedActions: [
        { label: '☀️ 切回午后暖阳', action: { type: 'set_lighting', mode: 'afternoon' } },
        { label: '🎐 开关窗边风铃', action: { type: 'toggle_radio' } },
      ],
    }
  }

  if (/地球仪|globe/.test(q)) {
    return {
      content: '地球仪在南墙的矮柜上，我带你转过去看。',
      mood: 'happy',
      autoActions: [{ type: 'spin_globe' }],
    }
  }

  const picked = content.projects.find(project =>
    q.includes(project.id) || q.includes(project.title.toLowerCase()) || project.aliases?.some(alias => q.includes(alias)),
  )
  if (picked || /项目|作品|投影|插件|project/.test(q)) {
    const projects = picked ? [picked] : content.projects.filter(project => !q.includes('插件') || project.meta.includes('插件'))
    return {
      content: picked
        ? `《${picked.title}》· ${picked.meta}\n${picked.detail}`
        : `南墙的投影会轮播 ${content.projects.length} 个项目。点下面的项目名，就能查看详情。`,
      mood: 'talking',
      autoActions: [{ type: 'turn_to_zone', zone: 'projects' }],
      suggestedActions: projects.map(project => ({
        label: `查看 ${project.title}`,
        action: { type: 'open_exhibit', section: 'projects', entryId: project.id },
      })),
    }
  }

  if (/实习|工作|经历|公司|履历|哪家|experience|intern/.test(q)) {
    const latest = content.experience[0]
    return {
      content: `带你转到西面的「经历墙」看看 📌 最近一段是「${latest.title}」的${latest.role}经历（${latest.period}）。${latest.detail} 点时间轴上的条目可以看详情。`,
      mood: 'talking',
      autoActions: [{ type: 'turn_to_zone', zone: 'experience' }],
      suggestedActions: content.experience.map((entry) => ({
        label: `查看${entry.shortTitle ?? entry.title}经历`,
        action: { type: 'open_exhibit', section: 'experience', entryId: entry.id },
      })),
    }
  }

  if (/简历|联系|邮箱|求职|技能|技术栈|学校|学历|大学|专业|毕业|获奖|resume|cv|email|github/.test(q)) {
    const { education, skillGroups, name, englishName, role } = resumeProfile
    const school = `${name}（${englishName}）在${education.school}读的是${education.degree}（${education.period}）。`
    const details = /学校|学历|大学|专业|毕业|获奖/.test(q)
      ? [education.note, ...education.honors].join('。')
      : `求职方向是${role}。常用技术包括 ${skillGroups.map(group => group.items.slice(0, 2).join('、')).join('、')}`
    const contactLine = resumeProfile.email
      ? `联系邮箱是 ${resumeProfile.email}，也可以访问 ${resumeProfile.github}`
      : `可以通过 GitHub 主页（${resumeProfile.github}）联系到他`
    return {
      content: `${school}${details}。${contactLine}。`,
      mood: 'talking',
      autoActions: [{ type: 'turn_to_zone', zone: 'resume' }],
      suggestedActions: [
        { label: '📄 展开桌面完整简历', action: { type: 'open_exhibit', section: 'resume', entryId: 'resume-overview' } },
        { label: '💻 查看技术栈详情', action: { type: 'open_exhibit', section: 'resume', entryId: 'resume-skills' } },
      ],
    }
  }

  if (/笔记|文章|博客|手记|思考|写|note/.test(q)) {
    const note = ctx.notes[0]
    return {
      content: note ? `北墙上挂着最近更新的笔记 📓，第一篇是《${note.title}》。要翻开看看吗？` : '北墙是 Ethan 的笔记墙，点「全部笔记」可以查看公开目录。',
      mood: 'talking',
      autoActions: [{ type: 'turn_to_zone', zone: 'notes' }],
      suggestedActions: note ? [
        { label: `📓 阅读《${note.title}》`, action: { type: 'open_exhibit', section: 'notes', entryId: note.id } },
      ] : [],
    }
  }

  if (/你好|嗨|谁|介绍|名字|逛|hello|hi/.test(q)) {
    return {
      content: `嗨，欢迎来做客！我是 ${resumeProfile.name} 的小房间分身 👋 这里四面墙藏着他的作品与日常：北墙是笔记相框、东边窗下是书桌简历、南墙放映项目录屏、西墙是工作与实习时间轴。想先去哪一面看看？`,
      mood: 'happy',
      suggestedActions: [
        { label: '🖼 看项目投影', action: { type: 'turn_to_zone', zone: 'projects' } },
        { label: '💼 看书桌简历', action: { type: 'turn_to_zone', zone: 'resume' } },
        { label: '📌 看经历墙', action: { type: 'turn_to_zone', zone: 'experience' } },
      ],
    }
  }

  return {
    content: `记下你的问题啦！我可以随时带你逛「项目投影」「书桌简历」「经历墙」「笔记墙」，也可以帮你调灯光、听风铃或转一下地球仪 ✨`,
    mood: 'talking',
    suggestedActions: [
      { label: '🖼 带我看项目投影', action: { type: 'turn_to_zone', zone: 'projects' } },
      { label: '📄 翻阅个人简历', action: { type: 'open_exhibit', section: 'resume', entryId: 'resume-overview' } },
      { label: '🌍 转一下地球仪', action: { type: 'spin_globe' } },
    ],
  }
}

export async function streamCompanionReply(options: StreamReplyOptions): Promise<CompanionReplyResult> {
  if (isRealApiConfigured()) {
    return requestOpenAICompatibleStream(options)
  }

  const lastUser = [...options.messages].reverse().find((m) => m.role === 'user')?.content ?? ''
  const reply = buildMockReply(lastUser, options.context)

  // Simulate natural thinking pause + smooth streaming typewriter output
  await sleep(260, options.signal)
  const chars = Array.from(reply.content)
  let built = ''
  for (let i = 0; i < chars.length; i += 2) {
    if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    const chunk = chars.slice(i, i + 2).join('')
    built += chunk
    options.onToken(chunk, built)
    await sleep(22, options.signal)
  }
  return reply
}

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const id = window.setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        window.clearTimeout(id)
        reject(new DOMException('Aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}
