import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Entry } from '../pages/content'
import { loadPublishedBody, loadPublishedNotes } from '../services/publishedNotes'
import { MarkdownRenderer } from './MarkdownRenderer'

type NotesState = { notes: Entry[]; message: string; failed: boolean }
const loading: NotesState = { notes: [], message: '正在读取笔记…', failed: false }
const NotesContext = createContext({
  ...loading,
  pending: true,
  refresh: async (): Promise<Entry[] | undefined> => undefined,
})
export const usePublishedNotes = () => useContext(NotesContext)

export function PublishedNotesProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(loading)
  const [pending, setPending] = useState(true)
  const request = useRef<AbortController | null>(null)
  const refresh = useCallback(async () => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    const { signal } = controller
    setPending(true)
    setState(previous => ({ ...previous, message: previous.notes.length ? '' : loading.message, failed: false }))
    try {
      const notes = await loadPublishedNotes(signal)
      if (signal.aborted) return
      setState({ notes, message: notes.length ? '' : '暂时没有已发布的笔记。', failed: false })
      return notes
    } catch {
      if (!signal.aborted) {
        setState(previous => ({ ...previous, message: '笔记暂时无法加载。', failed: true }))
      }
    } finally {
      if (!signal.aborted) setPending(false)
    }
  }, [])
  useEffect(() => {
    void refresh()
    return () => request.current?.abort()
  }, [refresh])
  return <NotesContext.Provider value={{ ...state, pending, refresh }}>{children}</NotesContext.Provider>
}

export function NotesStatus() {
  const { message, failed, refresh } = usePublishedNotes()
  return message && <p role="status">{message} {failed && <button type="button" onClick={() => void refresh()}>重试</button>}</p>
}

// Mount with key={entry.id} so switching notes also resets the reader.
export function PublishedNoteBody({ entry }: { entry: Entry }) {
  const [body, setBody] = useState<string | undefined>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    loadPublishedBody(entry.id, signal).then(text => {
      if (!signal.aborted) setBody(text === undefined ? '这篇笔记已不再公开。' : text.trim() || entry.detail || '暂无正文。')
    }).catch(() => {
      if (!signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [entry.id, entry.detail, attempt])
  if (failed) return <p role="status">正文暂时无法加载。 <button type="button" onClick={() => {
    setFailed(false)
    setAttempt(value => value + 1)
  }}>重试</button></p>
  if (body === undefined) return <p role="status">正在读取正文…</p>
  return <MarkdownRenderer markdown={body} />
}
