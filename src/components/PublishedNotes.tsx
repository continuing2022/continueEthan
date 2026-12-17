import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import type { Entry } from '../pages/content'
import {
  createPublishedNote,
  deletePublishedNote,
  getStoredNotesAuth,
  hasConfiguredWriteAuth,
  loadPublishedBody,
  loadPublishedNotes,
  NoteAuthRequiredError,
  signInNotesWithKey,
  signInNotesWithPassword,
  signOutNotes,
  updatePublishedNote,
  type NoteMutationInput,
  type SupabaseNotesAuthState,
} from '../services/publishedNotes'
import { MarkdownRenderer } from './MarkdownRenderer'

type NotesState = { notes: Entry[]; message: string; failed: boolean }
const loading: NotesState = { notes: [], message: '正在读取笔记…', failed: false }

export interface NotesContextValue extends NotesState {
  pending: boolean
  bodyVersion: number
  auth: SupabaseNotesAuthState | null
  hasWriteAccess: boolean
  refresh: () => Promise<Entry[] | undefined>
  fetchBody: (id: string, signal?: AbortSignal) => Promise<string | undefined>
  getCachedBody: (id: string) => string | undefined
  openAuthDialog: (reason?: string) => Promise<boolean>
  signOut: () => Promise<void>
  createNote: (input: NoteMutationInput) => Promise<Entry | null>
  updateNote: (id: string, input: NoteMutationInput) => Promise<Entry | null>
  deleteNote: (id: string) => Promise<boolean>
}

const NotesContext = createContext<NotesContextValue>({
  ...loading,
  pending: true,
  bodyVersion: 0,
  auth: null,
  hasWriteAccess: false,
  refresh: async () => undefined,
  fetchBody: async () => undefined,
  getCachedBody: () => undefined,
  openAuthDialog: async () => false,
  signOut: async () => undefined,
  createNote: async () => null,
  updateNote: async () => null,
  deleteNote: async () => false,
})

export const usePublishedNotes = () => useContext(NotesContext)

function NotesAuthModal({
  reason,
  onSuccess,
  onCancel,
}: {
  reason: string
  onSuccess: (auth: SupabaseNotesAuthState) => void
  onCancel: () => void
}) {
  const [tab, setTab] = useState<'password' | 'apikey'>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const dialogRef = useRef<HTMLDivElement>(null)
  const firstInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    window.requestAnimationFrame(() => firstInputRef.current?.focus())
  }, [tab])

  // Capture Escape & Tab so underlying modals (like ExhibitModal) remain intact
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        if (!submitting) onCancel()
      } else if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const active = document.activeElement as HTMLElement | null
        if (!active || !dialogRef.current.contains(active)) {
          e.preventDefault()
          e.stopImmediatePropagation()
          first.focus()
        } else if (e.shiftKey && active === first) {
          e.preventDefault()
          e.stopImmediatePropagation()
          last.focus()
        } else if (!e.shiftKey && active === last) {
          e.preventDefault()
          e.stopImmediatePropagation()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [onCancel, submitting])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (submitting) return
    setError('')
    setSubmitting(true)
    try {
      if (tab === 'password') {
        const next = await signInNotesWithPassword(email, password)
        onSuccess(next)
      } else {
        const next = signInNotesWithKey(apiKey)
        onSuccess(next)
      }
    } catch (err) {
      setError((err as Error).message || '验证失败，请重试。')
    } finally {
      setSubmitting(false)
    }
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      className="note-auth-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onCancel()
      }}
    >
      <div
        ref={dialogRef}
        className="note-auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="note-auth-title"
      >
        <header className="note-auth-modal__head">
          <div>
            <span className="note-auth-modal__eyebrow">Supabase 数据同步</span>
            <h3 id="note-auth-title">管理员身份验证</h3>
          </div>
          <button
            type="button"
            className="note-auth-modal__close"
            onClick={onCancel}
            disabled={submitting}
            aria-label="关闭登录窗口"
          >
            ✕
          </button>
        </header>

        {reason && <p className="note-auth-modal__reason">{reason}</p>}

        <div className="note-auth-modal__tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'password'}
            data-active={tab === 'password' || undefined}
            onClick={() => {
              setTab('password')
              setError('')
            }}
          >
            账号密码登录
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'apikey'}
            data-active={tab === 'apikey' || undefined}
            onClick={() => {
              setTab('apikey')
              setError('')
            }}
          >
            写入密钥 (Secret Key)
          </button>
        </div>

        <form className="note-auth-modal__form" onSubmit={(e) => void handleSubmit(e)}>
          {tab === 'password' ? (
            <>
              <label className="note-auth-field">
                <span>管理员邮箱</span>
                <input
                  ref={firstInputRef}
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label className="note-auth-field">
                <span>登录密码</span>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Supabase Auth 登录密码"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
            </>
          ) : (
            <label className="note-auth-field">
              <span>Supabase Secret Key 或 Access Token</span>
              <input
                ref={firstInputRef}
                type="password"
                required
                autoComplete="off"
                placeholder="sb_secret_... 或 service_role JWT"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <small>密钥仅保存在当前浏览器的本地存储中，用于直接写入 knowledge_cards 表。</small>
            </label>
          )}

          {error && (
            <p className="note-auth-modal__error" role="alert">
              {error}
            </p>
          )}

          <div className="note-auth-modal__actions">
            <button type="button" className="note-btn note-btn--ghost" onClick={onCancel} disabled={submitting}>
              取消
            </button>
            <button type="submit" className="note-btn note-btn--primary" disabled={submitting}>
              {submitting ? '正在验证…' : '验证并继续'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    // Native modal dialogs make the rest of the document inert, including body portals.
    document.querySelector('dialog[open][data-notes-dialog]') ?? document.body,
  )
}

export function PublishedNotesProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(loading)
  const [pending, setPending] = useState(true)
  const [bodyVersion, setBodyVersion] = useState(0)
  const [auth, setAuth] = useState<SupabaseNotesAuthState | null>(() => getStoredNotesAuth())
  const [authPrompt, setAuthPrompt] = useState<{
    reason: string
    resolve: (ok: boolean) => void
  } | null>(null)

  const request = useRef<AbortController | null>(null)
  const bodyCache = useRef<Map<string, string>>(new Map())

  const refresh = useCallback(async () => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    const { signal } = controller
    setPending(true)
    setState((previous) => ({
      ...previous,
      message: previous.notes.length ? '' : loading.message,
      failed: false,
    }))
    try {
      const notes = await loadPublishedNotes(signal)
      if (signal.aborted) return
      setState({ notes, message: notes.length ? '' : '暂时没有已发布的笔记。', failed: false })
      return notes
    } catch {
      if (!signal.aborted) {
        setState((previous) => ({ ...previous, message: '笔记暂时无法加载。', failed: true }))
      }
    } finally {
      if (!signal.aborted) setPending(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    return () => request.current?.abort()
  }, [refresh])

  const fetchBody = useCallback(async (id: string, signal?: AbortSignal) => {
    if (bodyCache.current.has(id)) {
      return bodyCache.current.get(id)
    }
    const content = await loadPublishedBody(id, signal)
    if (content !== undefined) {
      bodyCache.current.set(id, content)
    }
    return content
  }, [])

  const getCachedBody = useCallback((id: string) => bodyCache.current.get(id), [])

  const openAuthDialog = useCallback((reason = '') => {
    return new Promise<boolean>((resolve) => {
      setAuthPrompt({ reason, resolve })
    })
  }, [])

  const handleSignOut = useCallback(async () => {
    await signOutNotes()
    setAuth(null)
  }, [])

  const runWithAuthRetry = useCallback(
    async <T,>(operation: () => Promise<T>): Promise<T | null> => {
      try {
        return await operation()
      } catch (err) {
        if (err instanceof NoteAuthRequiredError) {
          const authed = await openAuthDialog(err.message)
          if (!authed) return null
          return await operation()
        }
        throw err
      }
    },
    [openAuthDialog],
  )

  const createNote = useCallback(
    async (input: NoteMutationInput): Promise<Entry | null> => {
      const res = await runWithAuthRetry(() => createPublishedNote(input))
      if (!res) return null
      bodyCache.current.set(res.entry.id, res.content)
      setBodyVersion((v) => v + 1)
      setState((prev) => {
        const nextNotes = [res.entry, ...prev.notes.filter((n) => n.id !== res.entry.id)]
        return { notes: nextNotes, message: '', failed: false }
      })
      return res.entry
    },
    [runWithAuthRetry],
  )

  const updateNote = useCallback(
    async (id: string, input: NoteMutationInput): Promise<Entry | null> => {
      const res = await runWithAuthRetry(() => updatePublishedNote(id, input))
      if (!res) return null
      bodyCache.current.set(id, res.content)
      setBodyVersion((v) => v + 1)
      setState((prev) => {
        const nextNotes = prev.notes.map((n) => (n.id === id ? res.entry : n))
        return { ...prev, notes: nextNotes }
      })
      return res.entry
    },
    [runWithAuthRetry],
  )

  const deleteNote = useCallback(
    async (id: string): Promise<boolean> => {
      const res = await runWithAuthRetry(async () => {
        await deletePublishedNote(id)
        return true
      })
      if (!res) return false
      bodyCache.current.delete(id)
      setBodyVersion((v) => v + 1)
      setState((prev) => {
        const nextNotes = prev.notes.filter((n) => n.id !== id)
        return {
          notes: nextNotes,
          message: nextNotes.length ? '' : '暂时没有已发布的笔记。',
          failed: false,
        }
      })
      return true
    },
    [runWithAuthRetry],
  )

  return (
    <NotesContext.Provider
      value={{
        ...state,
        pending,
        bodyVersion,
        auth,
        hasWriteAccess: Boolean(auth || hasConfiguredWriteAuth()),
        refresh,
        fetchBody,
        getCachedBody,
        openAuthDialog,
        signOut: handleSignOut,
        createNote,
        updateNote,
        deleteNote,
      }}
    >
      {children}
      {authPrompt && (
        <NotesAuthModal
          reason={authPrompt.reason}
          onSuccess={(nextAuth) => {
            setAuth(nextAuth)
            const resolver = authPrompt.resolve
            setAuthPrompt(null)
            resolver(true)
          }}
          onCancel={() => {
            const resolver = authPrompt.resolve
            setAuthPrompt(null)
            resolver(false)
          }}
        />
      )}
    </NotesContext.Provider>
  )
}

export function NotesAuthBadge() {
  const { auth, openAuthDialog, signOut } = usePublishedNotes()
  if (auth) {
    const label = auth.mode === 'session' ? auth.email : auth.label
    return (
      <span className="note-auth-badge" data-authed="true">
        <span className="note-auth-badge__dot" aria-hidden="true" />
        <span className="note-auth-badge__label" title={label}>
          {label}
        </span>
        <button
          type="button"
          className="note-auth-badge__action"
          onClick={() => void signOut()}
        >
          退出
        </button>
      </span>
    )
  }
  return (
    <button
      type="button"
      className="note-auth-badge note-auth-badge--btn"
      onClick={() => void openAuthDialog('登录后可直接向 Supabase 新建、修改和删除笔记。')}
    >
      🔑 管理员登录
    </button>
  )
}

export function NotesStatus() {
  const { message, failed, refresh } = usePublishedNotes()
  return (
    message && (
      <p role="status">
        {message}{' '}
        {failed && (
          <button type="button" onClick={() => void refresh()}>
            重试
          </button>
        )}
      </p>
    )
  )
}

// Mount with key={entry.id} so switching notes also resets the reader.
export function PublishedNoteBody({ entry }: { entry: Entry }) {
  const { fetchBody, getCachedBody, bodyVersion } = usePublishedNotes()
  const [body, setBody] = useState<string | undefined>(() => getCachedBody(entry.id))
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const cached = getCachedBody(entry.id)
    if (cached !== undefined) {
      setBody(cached.trim() || entry.detail || '暂无正文。')
      setFailed(false)
      return
    }
    const controller = new AbortController()
    const { signal } = controller
    fetchBody(entry.id, signal)
      .then((text) => {
        if (!signal.aborted) {
          setBody(
            text === undefined
              ? '这篇笔记已不再公开。'
              : text.trim() || entry.detail || '暂无正文。',
          )
        }
      })
      .catch(() => {
        if (!signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [entry.id, entry.detail, attempt, bodyVersion, fetchBody, getCachedBody])

  if (failed) {
    return (
      <p role="status">
        正文暂时无法加载。{' '}
        <button
          type="button"
          onClick={() => {
            setFailed(false)
            setAttempt((value) => value + 1)
          }}
        >
          重试
        </button>
      </p>
    )
  }
  if (body === undefined) return <p role="status">正在读取正文…</p>
  return <MarkdownRenderer markdown={body} />
}
