import type { Entry } from '../pages/content'

const projectUrl = import.meta.env.VITE_SUPABASE_URL
const publicKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY

type NoteSummary = {
  id: string
  title: string
  summary: string
  updated_at: string
  tags: string[]
}

async function readRows<T>(params: Record<string, string>, signal: AbortSignal): Promise<T[]> {
  const url = new URL('/rest/v1/knowledge_cards', projectUrl)
  url.search = new URLSearchParams({ ...params, status: 'eq.published' }).toString()
  const response = await fetch(url, { headers: { apikey: publicKey }, signal, cache: 'no-store' })
  if (!response.ok) throw new Error(`读取笔记失败（${response.status}）`)
  return response.json()
}

export async function loadPublishedNotes(signal: AbortSignal): Promise<Entry[]> {
  const rows: NoteSummary[] = []
  for (;;) {
    const params: Record<string, string> = { select: 'id,title,summary,updated_at,tags', order: 'id.asc', limit: '100' }
    if (rows.length) params.id = 'gt.' + rows[rows.length - 1].id
    const page = await readRows<NoteSummary>(params, signal)
    if (!page.length) break
    rows.push(...page)
  }
  return rows.sort((a, b) => b.updated_at.localeCompare(a.updated_at)).map(row => ({
    id: row.id, title: row.title, detail: row.summary, tags: row.tags,
    period: row.updated_at.slice(0, 10), meta: row.updated_at.slice(0, 10),
  }))
}

export async function loadPublishedBody(id: string, signal: AbortSignal) {
  const [row] = await readRows<{ content: string }>({ select: 'content', id: 'eq.' + id }, signal)
  return row?.content
}
