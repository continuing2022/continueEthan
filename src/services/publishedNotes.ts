import type { Entry } from '../pages/content'

const projectUrl = import.meta.env.VITE_SUPABASE_URL as string
const publicKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY) as string
const envWriteKey = (import.meta.env.VITE_SUPABASE_WRITE_KEY as string | undefined)?.trim() || ''

const AUTH_STORAGE_KEY = 'continue-supabase-notes-auth-v1'

export type NoteCategory =
  | 'frontend'
  | 'engineering'
  | 'architecture'
  | 'agent'
  | 'question'
  | 'inspiration'
  | 'life'

export const NOTE_CATEGORIES: ReadonlyArray<{ value: NoteCategory; label: string }> = [
  { value: 'frontend', label: '前端技术' },
  { value: 'engineering', label: '工程实践' },
  { value: 'architecture', label: '系统架构' },
  { value: 'agent', label: 'AI Agent' },
  { value: 'question', label: '待解之问' },
  { value: 'inspiration', label: '设计灵感' },
  { value: 'life', label: '日常随笔' },
]

export interface NoteMutationInput {
  title: string
  summary?: string
  content: string
  tags?: string[]
  category?: NoteCategory | string
}

export type SupabaseNotesAuthState =
  | {
      mode: 'session'
      email: string
      accessToken: string
      refreshToken: string
      expiresAt: number
    }
  | {
      mode: 'apikey'
      label: string
      apiKey: string
    }

export class NoteAuthRequiredError extends Error {
  constructor(message = '需要管理员登录或配置写入密钥后，才能修改 Supabase 笔记。') {
    super(message)
    this.name = 'NoteAuthRequiredError'
  }
}

type NoteSummaryRow = {
  id: string
  title: string
  summary: string
  updated_at: string
  tags: string[] | null
  category?: string | null
}

function todayDateString(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function deriveNoteSummary(markdown: string, maxLen = 112): string {
  const cleaned = markdown
    .replace(/\r\n/g, '\n')
    .replace(/^---\n[\s\S]*?\n---\n?/, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^\s*>\s*\[![A-Z]+\][+-]?\s*/gim, '')
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+[.)])\s+/gm, '')
    .replace(/\[[ xX]\]\s+/g, '')
    .replace(/(\*\*\*|\*\*|\*|~~|==|`)/g, '')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleaned) return '暂无摘要'
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen).trimEnd()}…` : cleaned
}

function rowToEntry(row: NoteSummaryRow): Entry {
  const dateLabel = (row.updated_at || todayDateString()).slice(0, 10)
  return {
    id: row.id,
    title: row.title,
    detail: row.summary || '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    category: row.category || 'frontend',
    period: dateLabel,
    meta: dateLabel,
  }
}

export function getStoredNotesAuth(): SupabaseNotesAuthState | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SupabaseNotesAuthState
    if (parsed?.mode === 'session' && parsed.accessToken && parsed.email) return parsed
    if (parsed?.mode === 'apikey' && parsed.apiKey) return parsed
  } catch {
    // Ignore storage parse failures
  }
  return null
}

function persistNotesAuth(next: SupabaseNotesAuthState | null) {
  try {
    if (!next) localStorage.removeItem(AUTH_STORAGE_KEY)
    else localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage write errors in restricted contexts
  }
}

export function hasConfiguredWriteAuth(): boolean {
  return Boolean(getStoredNotesAuth() || envWriteKey)
}

export async function signInNotesWithPassword(
  email: string,
  password: string,
): Promise<SupabaseNotesAuthState> {
  const url = new URL('/auth/v1/token', projectUrl)
  url.search = 'grant_type=password'
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      apikey: publicKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: email.trim(), password }),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok || !data?.access_token) {
    const rawMsg = String(data?.error_description || data?.msg || data?.message || '')
    if (/invalid login credentials/i.test(rawMsg)) {
      throw new Error('邮箱或密码不正确，请检查后重试。')
    }
    throw new Error(rawMsg || `登录失败（HTTP ${response.status}）`)
  }

  const next: SupabaseNotesAuthState = {
    mode: 'session',
    email: data.user?.email || email.trim(),
    accessToken: data.access_token,
    refreshToken: data.refresh_token || '',
    expiresAt:
      typeof data.expires_at === 'number'
        ? data.expires_at
        : Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600),
  }
  persistNotesAuth(next)
  return next
}

export function signInNotesWithKey(rawKey: string): SupabaseNotesAuthState {
  const trimmed = rawKey.trim()
  if (!trimmed) throw new Error('请输入有效的 Supabase Secret Key 或 Access Token。')
  const next: SupabaseNotesAuthState = {
    mode: 'apikey',
    label: trimmed.startsWith('sb_secret_') ? 'Secret Key' : '访问令牌',
    apiKey: trimmed,
  }
  persistNotesAuth(next)
  return next
}

export async function signOutNotes(): Promise<void> {
  const current = getStoredNotesAuth()
  persistNotesAuth(null)
  if (current?.mode === 'session' && current.accessToken) {
    try {
      const url = new URL('/auth/v1/logout', projectUrl)
      await fetch(url, {
        method: 'POST',
        headers: {
          apikey: publicKey,
          Authorization: `Bearer ${current.accessToken}`,
        },
      })
    } catch {
      // Best-effort remote logout
    }
  }
}

async function resolveActiveAuth(): Promise<SupabaseNotesAuthState | null> {
  const stored = getStoredNotesAuth()
  if (!stored) {
    if (envWriteKey) {
      return {
        mode: 'apikey',
        label: '环境变量密钥',
        apiKey: envWriteKey,
      }
    }
    return null
  }

  if (stored.mode === 'session') {
    const nowSec = Math.floor(Date.now() / 1000)
    if (stored.expiresAt <= nowSec + 45 && stored.refreshToken) {
      const url = new URL('/auth/v1/token', projectUrl)
      url.search = 'grant_type=refresh_token'
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          apikey: publicKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh_token: stored.refreshToken }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data?.access_token) {
        persistNotesAuth(null)
        throw new NoteAuthRequiredError('管理员会话已过期，请重新登录。')
      }
      const refreshed: SupabaseNotesAuthState = {
        mode: 'session',
        email: data.user?.email || stored.email,
        accessToken: data.access_token,
        refreshToken: data.refresh_token || stored.refreshToken,
        expiresAt:
          typeof data.expires_at === 'number'
            ? data.expires_at
            : nowSec + Number(data.expires_in || 3600),
      }
      persistNotesAuth(refreshed)
      return refreshed
    }
  }

  return stored
}

async function buildMutationHeaders(): Promise<{
  headers: Record<string, string>
  authenticated: boolean
}> {
  const auth = await resolveActiveAuth()
  const base: Record<string, string> = {
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  }

  if (!auth) {
    return {
      headers: { ...base, apikey: publicKey },
      authenticated: false,
    }
  }

  if (auth.mode === 'session') {
    return {
      headers: {
        ...base,
        apikey: publicKey,
        Authorization: `Bearer ${auth.accessToken}`,
      },
      authenticated: true,
    }
  }

  // Opaque Supabase keys (sb_secret_...) use apikey directly; JWT tokens use Bearer
  if (auth.apiKey.startsWith('sb_')) {
    return {
      headers: { ...base, apikey: auth.apiKey },
      authenticated: true,
    }
  }

  return {
    headers: {
      ...base,
      apikey: publicKey,
      Authorization: `Bearer ${auth.apiKey}`,
    },
    authenticated: true,
  }
}

async function parseMutationError(response: Response, fallback: string): Promise<never> {
  const errBody = await response.json().catch(() => ({}))
  const code = String(errBody?.code || '')
  const msg = String(errBody?.message || errBody?.error || errBody?.msg || '')
  if (
    response.status === 401 ||
    response.status === 403 ||
    code === '42501' ||
    /row-level security|permission denied|jwt|unauthorized|forbidden/i.test(msg)
  ) {
    throw new NoteAuthRequiredError(
      '当前权限无法写入 Supabase 数据库，请登录管理员账号或配置写入密钥。',
    )
  }
  throw new Error(msg ? `${fallback}：${msg}` : `${fallback}（HTTP ${response.status}）`)
}

async function readRows<T>(params: Record<string, string>, signal?: AbortSignal): Promise<T[]> {
  const url = new URL('/rest/v1/knowledge_cards', projectUrl)
  url.search = new URLSearchParams({ ...params, status: 'eq.published' }).toString()
  const response = await fetch(url, { headers: { apikey: publicKey }, signal, cache: 'no-store' })
  if (!response.ok) throw new Error(`读取笔记失败（${response.status}）`)
  return response.json()
}

export async function loadPublishedNotes(signal: AbortSignal): Promise<Entry[]> {
  const rows: NoteSummaryRow[] = []
  for (;;) {
    const params: Record<string, string> = {
      select: 'id,title,summary,updated_at,tags,category',
      order: 'id.asc',
      limit: '100',
    }
    if (rows.length) params.id = 'gt.' + rows[rows.length - 1].id
    const page = await readRows<NoteSummaryRow>(params, signal)
    if (!page.length) break
    rows.push(...page)
  }
  return rows
    .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''))
    .map(rowToEntry)
}

export async function loadPublishedBody(id: string, signal?: AbortSignal) {
  const [row] = await readRows<{ content: string }>({ select: 'content', id: 'eq.' + id }, signal)
  return row?.content
}

function generateNoteId(): string {
  const stamp = Date.now().toString(36)
  const rand = Math.random().toString(36).slice(2, 6)
  return `note-${stamp}-${rand}`
}

function normalizeCategory(cat?: string): NoteCategory {
  const valid = NOTE_CATEGORIES.some((c) => c.value === cat)
  return valid ? (cat as NoteCategory) : 'frontend'
}

export async function createPublishedNote(
  input: NoteMutationInput,
): Promise<{ entry: Entry; content: string }> {
  const title = input.title.trim()
  if (!title) throw new Error('请填写笔记标题。')
  const content = input.content.replace(/\r\n/g, '\n')
  const summary = input.summary?.trim() || deriveNoteSummary(content)
  const tags = (input.tags ?? []).map((t) => t.trim()).filter(Boolean)
  const category = normalizeCategory(input.category)
  const updatedAt = todayDateString()
  const id = generateNoteId()

  const { headers } = await buildMutationHeaders()
  const url = new URL('/rest/v1/knowledge_cards', projectUrl)
  url.search = new URLSearchParams({
    select: 'id,title,summary,updated_at,tags,category',
  }).toString()

  const payload = {
    id,
    title,
    summary,
    content,
    category,
    tags,
    related_ids: [],
    depth: 0,
    x: Math.round((Math.random() - 0.5) * 560),
    y: Math.round((Math.random() - 0.5) * 380),
    updated_at: updatedAt,
    source: 'curated',
    featured_seed: false,
    pinned_recommend: false,
    meta: null,
    status: 'published',
    revision: 1,
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    await parseMutationError(response, '新建笔记失败')
  }

  const rows = (await response.json().catch(() => [])) as NoteSummaryRow[]
  const created = rows[0] ?? {
    id,
    title,
    summary,
    updated_at: updatedAt,
    tags,
    category,
  }

  return { entry: rowToEntry(created), content }
}

export async function updatePublishedNote(
  id: string,
  input: NoteMutationInput,
): Promise<{ entry: Entry; content: string }> {
  const title = input.title.trim()
  if (!title) throw new Error('请填写笔记标题。')
  const content = input.content.replace(/\r\n/g, '\n')
  const summary = input.summary?.trim() || deriveNoteSummary(content)
  const tags = (input.tags ?? []).map((t) => t.trim()).filter(Boolean)
  const updatedAt = todayDateString()

  const { headers, authenticated } = await buildMutationHeaders()
  const url = new URL('/rest/v1/knowledge_cards', projectUrl)
  url.search = new URLSearchParams({
    id: `eq.${id}`,
    select: 'id,title,summary,updated_at,tags,category',
  }).toString()

  const payload: Record<string, unknown> = {
    title,
    summary,
    content,
    tags,
    updated_at: updatedAt,
    modified_ts: new Date().toISOString(),
  }
  if (input.category) {
    payload.category = normalizeCategory(input.category)
  }

  const response = await fetch(url, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    await parseMutationError(response, '更新笔记失败')
  }

  const rows = (await response.json().catch(() => [])) as NoteSummaryRow[]
  if (rows.length === 0) {
    if (!authenticated) {
      throw new NoteAuthRequiredError('当前为访客只读模式，请先登录管理员账号或配置写入密钥。')
    }
    const existing = await loadPublishedBody(id).catch(() => undefined)
    if (existing !== undefined) {
      throw new NoteAuthRequiredError('当前凭证没有修改这篇笔记的权限，请检查 RLS 策略或使用 Secret Key。')
    }
    throw new Error('未找到要更新的笔记，可能已被删除。')
  }

  return { entry: rowToEntry(rows[0]), content }
}

// knowledge_cards 的 DELETE 权限被共享 schema 有意收回（grant 只有 select / insert / update），
// 因此删除沿用 Driftglass 的归档语义：把 status 置为 archived，公开读取（status=eq.published）即不可见。
export async function deletePublishedNote(id: string): Promise<void> {
  const { headers, authenticated } = await buildMutationHeaders()
  const url = new URL('/rest/v1/knowledge_cards', projectUrl)
  url.search = new URLSearchParams({
    id: `eq.${id}`,
    select: 'id',
  }).toString()

  const response = await fetch(url, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status: 'archived', modified_ts: new Date().toISOString() }),
  })

  if (!response.ok) {
    await parseMutationError(response, '删除笔记失败')
  }

  const rows = (await response.json().catch(() => [])) as Array<{ id: string }>
  if (rows.length === 0) {
    if (!authenticated) {
      throw new NoteAuthRequiredError('当前为访客只读模式，请先登录管理员账号或配置写入密钥。')
    }
    const existing = await loadPublishedBody(id).catch(() => undefined)
    if (existing !== undefined) {
      throw new NoteAuthRequiredError('当前账号没有删除这篇笔记的权限，请确认邮箱已加入 app_owners 白名单或改用 Secret Key。')
    }
  }
}
