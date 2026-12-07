import type { CardId } from '../config/cards'
import type { LightingMode, TimePeriod } from '../config/roomZones'
import { content, resumeProfile } from '../pages/content'

export type CompanionMood = 'sleeping' | 'waking' | 'idle' | 'thinking' | 'talking' | 'happy'

export type CompanionRoomAction =
  | { type: 'turn_to_zone'; zone: CardId }
  | { type: 'TurnToCompanion' }
  | { type: 'open_exhibit'; section: CardId; entryId?: string }
  | { type: 'set_lighting'; mode: LightingMode }
  | { type: 'toggle_radio'; play?: boolean }
  | { type: 'play_guitar' }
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
  { id: 'intro', label: '👋 介绍一下主人 Ethan', prompt: '你好呀！能介绍一下你自己和房间主人 Ethan 吗？' },
  { id: 'projects', label: '🖼 推荐一个代表项目', prompt: '墙上挂着的项目里，最推荐我先看哪一个？' },
  { id: 'experience', label: '📌 聊聊实习与工作经历', prompt: '能带我看看 Ethan 的实习和工作经历吗？' },
  { id: 'vibe', label: '🌙 切到夜晚开灯听歌', prompt: '帮我把房间调成夜晚暖灯氛围，再放点轻音乐吧！' },
  { id: 'guitar', label: '🎸 弹一段吉他听听', prompt: '墙角那把吉他能弹一段听听吗？' },
  { id: 'contact', label: '📄 看看简历与联系方式', prompt: '我想看看完整简历和联系方式，怎么找你？' },
]

/**
 * 构建传给真实大模型的 System Prompt（自动同步 content.ts 中的简历与作品数据）。
 * 接入真实 API 时可直接作为 system message 发送，无需重复维护人设。
 */
export function buildCompanionSystemPrompt(ctx: CompanionContext): string {
  const projectSummary = content.projects.map((p) => `- 《${p.title}》(${p.meta})：${p.detail}`).join('\n')
  const expSummary = content.experience.map((e) => `- ${e.title} (${e.period ?? e.meta})：${e.detail}`).join('\n')
  const noteSummary = content.notes.map((n) => `- 《${n.title}》：${n.detail}`).join('\n')

  return [
    `你是住在这间 3D 清新小房间里的卷发小男孩（${resumeProfile.name} 的数字分身与房间小管家）。`,
    `语气温暖、自然、真诚、有一点点文艺与少年感，每次回答控制在 2～4 句以内，简洁好读。`,
    `当前房间光影：${ctx.currentPeriod}，复古收音机状态：${ctx.radioPlaying ? '播放中' : '关闭'}。`,
    `主人档案：${resumeProfile.name}，${resumeProfile.role}，${resumeProfile.summary}。邮箱：${resumeProfile.email}，GitHub：${resumeProfile.github}。`,
    `项目画廊（北墙）：\n${projectSummary}`,
    `实习与工作经历（南墙）：\n${expSummary}`,
    `日常笔记（西墙）：\n${noteSummary}`,
    `如需在回复时联动控制 3D 房间，可在回复末尾附带动作标记，例如 [ACTION:zone=projects] [ACTION:lighting=night] [ACTION:radio=on] [ACTION:guitar] [ACTION:globe]。`,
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
      } else if (key === 'guitar') {
        actions.push({ type: 'play_guitar' })
      } else if (key === 'globe') {
        actions.push({ type: 'spin_globe' })
      }
      return ''
    })
    .trim()
  return { cleanText, actions }
}

/**
 * 真实 API 接入配置：
 * 后续只需在 .env.local 中配置：
 *   VITE_COMPANION_API_URL=https://your-api.example.com/v1/chat/completions  (或你自己的后端代理接口)
 *   VITE_COMPANION_API_KEY=sk-... (建议通过自己的服务端转发以隐藏密钥)
 *   VITE_COMPANION_MODEL=gpt-4o-mini (或 deepseek-chat / gemini-2.5-flash 等)
 */
const API_CONFIG = {
  endpoint: (import.meta.env.VITE_COMPANION_API_URL as string | undefined)?.trim() || '',
  apiKey: (import.meta.env.VITE_COMPANION_API_KEY as string | undefined)?.trim() || '',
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
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (API_CONFIG.apiKey) {
    headers.Authorization = `Bearer ${API_CONFIG.apiKey}`
  }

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
    headers,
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

  if (/夜晚|晚上|关灯|开灯|夜灯|氛围|音乐|收音机|清晨|早上|午后|阳光/.test(q)) {
    const wantMorning = /清晨|早上|晨光/.test(q)
    const wantAfternoon = /午后|下午|阳光|暖阳/.test(q)
    const targetMode: LightingMode = wantMorning ? 'morning' : wantAfternoon ? 'afternoon' : 'night'
    const modeName = wantMorning ? '清晨晨光' : wantAfternoon ? '午后暖阳' : '夜晚暖灯'
    const wantMusic = /音乐|歌|收音机/.test(q)
    const autoActions: CompanionRoomAction[] = [{ type: 'set_lighting', mode: targetMode }]
    if (wantMusic && !ctx.radioPlaying) {
      autoActions.push({ type: 'toggle_radio', play: true })
    }
    return {
      content: wantMusic
        ? `好呀，已经帮你把房间调成「${modeName}」，顺手拧开了书桌上的复古收音机 📻 听着轻柔的和弦慢慢逛吧～`
        : `没问题！已经帮你切换到「${modeName}」光影啦 ✨ 你也可以随时点书桌上的方块台灯或我身边的猫咪小夜灯来换光色。`,
      mood: 'happy',
      autoActions,
      suggestedActions: [
        { label: '☀️ 切回午后暖阳', action: { type: 'set_lighting', mode: 'afternoon' } },
        { label: '📻 开关复古收音机', action: { type: 'toggle_radio' } },
      ],
    }
  }

  if (/吉他|弹|音乐|和弦|guitar/.test(q)) {
    return {
      content: '这就给你拨一串我最喜欢的 Gmaj9 暖和弦 🎸 平时写代码卡壳的时候，靠在书架边弹几下就会安静下来。',
      mood: 'happy',
      autoActions: [{ type: 'play_guitar' }],
      suggestedActions: [
        { label: '🎸 再弹一次和弦', action: { type: 'play_guitar' } },
        { label: '🌍 转一下地球仪', action: { type: 'spin_globe' } },
      ],
    }
  }

  if (/项目|作品|画框|雨后|书架|计时器|project/.test(q)) {
    const matchShelf = /书架/.test(q)
    const matchTimer = /计时/.test(q)
    const picked = matchShelf
      ? content.projects[1]
      : matchTimer
        ? content.projects[2]
        : content.projects[0]
    return {
      content: `帮你把视角转向正北面的「项目画廊」啦！墙上三幅木相框里装的都是实时微缩主页——我最推荐你先试试《${picked.title}》，${picked.detail}`,
      mood: 'talking',
      autoActions: [{ type: 'turn_to_zone', zone: 'projects' }],
      suggestedActions: [
        { label: `🖼 打开《${picked.title}》详情`, action: { type: 'open_exhibit', section: 'projects', entryId: picked.id } },
        { label: '📚 打开《一页书架》', action: { type: 'open_exhibit', section: 'projects', entryId: 'page-shelf' } },
      ],
    }
  }

  if (/实习|工作|经历|公司|履历|哪家|experience|intern/.test(q)) {
    const latest = content.experience[0]
    return {
      content: `带你转到背后的软木「经历墙」看看 📌 目前最近的一段是在「${latest.title}」（${latest.period}），之前还在温室实验室做过创意开发实习。点墙上的工牌卡片就能看具体产出！`,
      mood: 'talking',
      autoActions: [{ type: 'turn_to_zone', zone: 'experience' }],
      suggestedActions: [
        { label: '📌 查看月台工作室经历', action: { type: 'open_exhibit', section: 'experience', entryId: latest.id } },
        { label: '🌱 查看温室实验室实习', action: { type: 'open_exhibit', section: 'experience', entryId: 'greenhouse-lab' } },
      ],
    }
  }

  if (/简历|联系|邮箱|求职|技能|技术栈|学校|学历|resume|cv|email|github/.test(q)) {
    return {
      content: `看右边百叶窗下的橡木书桌！Ethan 主修数字媒体与前端工程，擅长 ${resumeProfile.skillGroups[0].items.slice(0, 3).join(' / ')} 与 Three.js 创意交互。联系邮箱是 ${resumeProfile.email}，桌上的简历夹点开就能翻阅全文～`,
      mood: 'talking',
      autoActions: [{ type: 'turn_to_zone', zone: 'resume' }],
      suggestedActions: [
        { label: '📄 展开桌面完整简历', action: { type: 'open_exhibit', section: 'resume', entryId: 'resume-overview' } },
        { label: '💻 查看技术栈详情', action: { type: 'open_exhibit', section: 'resume', entryId: 'resume-skills' } },
      ],
    }
  }

  if (/笔记|文章|博客|手记|思考|写|note/.test(q)) {
    const note = content.notes[0]
    return {
      content: `我左手边的亚麻板就是日常的「笔记角」📓 上面贴着关于动效阻尼、视频时间轴和光影留白的开发手记，比如《${note.title}》，欢迎随时翻开读读。`,
      mood: 'talking',
      autoActions: [{ type: 'turn_to_zone', zone: 'notes' }],
      suggestedActions: [
        { label: `📓 阅读《${note.title}》`, action: { type: 'open_exhibit', section: 'notes', entryId: note.id } },
      ],
    }
  }

  if (/你好|嗨|谁|介绍|名字|逛|hello|hi/.test(q)) {
    return {
      content: `嗨，欢迎来做客！我是 ${resumeProfile.name} 的小房间分身 👋 这里四面墙藏着他的作品与日常：北墙挂着真实项目相框、东边窗下是书桌简历、南墙钉着实习与工作履历、西墙是读书笔记角。想先去哪一面看看？`,
      mood: 'happy',
      suggestedActions: [
        { label: '🖼 看项目画廊', action: { type: 'turn_to_zone', zone: 'projects' } },
        { label: '💼 看书桌简历', action: { type: 'turn_to_zone', zone: 'resume' } },
        { label: '📌 看经历照片墙', action: { type: 'turn_to_zone', zone: 'experience' } },
      ],
    }
  }

  return {
    content: `记下你的问题啦！（当前为本地演示对话模式，接入真实大模型 API 后我就能自由畅聊任何话题啦 ✨）在此之前，我可以随时带你转向房间的「项目画廊」「书桌简历」「经历墙」或帮你调灯光放音乐！`,
    mood: 'talking',
    suggestedActions: [
      { label: '🖼 带我看项目画廊', action: { type: 'turn_to_zone', zone: 'projects' } },
      { label: '📄 翻阅个人简历', action: { type: 'open_exhibit', section: 'resume', entryId: 'resume-overview' } },
      { label: '🎸 拨一下墙角吉他', action: { type: 'play_guitar' } },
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
