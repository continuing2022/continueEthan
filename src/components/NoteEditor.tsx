import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import type { Entry } from '../pages/content'
import { NOTE_CATEGORIES, type NoteCategory } from '../services/publishedNotes'
import { MarkdownRenderer } from './MarkdownRenderer'
import { usePublishedNotes } from './PublishedNotes'
import './noteEditor.css'

const DRAFT_STORAGE_KEY = 'continue-note-draft-v2'
const LEGACY_DRAFT_KEY = 'continue-diary-2026-12'

interface StoredDraft {
  title: string
  category: NoteCategory
  tagsText: string
  summary: string
  content: string
}

function loadCreateDraft(): StoredDraft {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredDraft>
      return {
        title: parsed.title ?? '',
        category: (parsed.category as NoteCategory) || 'frontend',
        tagsText: parsed.tagsText ?? '',
        summary: parsed.summary ?? '',
        content: parsed.content ?? '',
      }
    }
    const legacy = localStorage.getItem(LEGACY_DRAFT_KEY)
    if (legacy) {
      return {
        title: '',
        category: 'life',
        tagsText: '',
        summary: '',
        content: legacy,
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    title: '',
    category: 'frontend',
    tagsText: '',
    summary: '',
    content: '',
  }
}

function saveCreateDraft(draft: StoredDraft): boolean {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft))
    localStorage.setItem(LEGACY_DRAFT_KEY, draft.content)
    return true
  } catch {
    return false
  }
}

function clearCreateDraft() {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY)
    localStorage.removeItem(LEGACY_DRAFT_KEY)
  } catch {
    // Ignore storage clear errors
  }
}

function parseTags(raw: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of raw.split(/[,，、;；]+/)) {
    const clean = part.trim()
    if (clean && !seen.has(clean)) {
      seen.add(clean)
      out.push(clean)
    }
  }
  return out
}

type EditorViewMode = 'write' | 'preview' | 'split'

export function NoteEditor({
  mode,
  entry,
  inModal = false,
  onSaved,
  onCancel,
}: {
  mode: 'create' | 'edit'
  entry?: Entry
  inModal?: boolean
  onSaved: (saved: Entry) => void
  onCancel?: () => void
}) {
  const { fetchBody, getCachedBody, createNote, updateNote } = usePublishedNotes()
  const initialDraft = useMemo(
    () =>
      mode === 'create'
        ? loadCreateDraft()
        : {
            title: entry?.title ?? '',
            category: ((entry?.category as NoteCategory) || 'frontend') as NoteCategory,
            tagsText: (entry?.tags ?? []).join(', '),
            summary: entry?.detail ?? '',
            content: (entry ? getCachedBody(entry.id) : '') ?? '',
          },
    [mode, entry, getCachedBody],
  )

  const [title, setTitle] = useState(initialDraft.title)
  const [category, setCategory] = useState<NoteCategory>(initialDraft.category)
  const [tagsText, setTagsText] = useState(initialDraft.tagsText)
  const [summary, setSummary] = useState(initialDraft.summary)
  const [content, setContent] = useState(initialDraft.content)
  const [viewMode, setViewMode] = useState<EditorViewMode>('write')
  const [loadingBody, setLoadingBody] = useState(
    mode === 'edit' && Boolean(entry && getCachedBody(entry.id) === undefined),
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [draftFailed, setDraftFailed] = useState(false)

  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Load remote Markdown body when editing an existing note whose body isn't cached yet
  useEffect(() => {
    if (mode !== 'edit' || !entry) return
    const cached = getCachedBody(entry.id)
    if (cached !== undefined) {
      setContent(cached)
      setLoadingBody(false)
      return
    }
    let active = true
    const controller = new AbortController()
    setLoadingBody(true)
    fetchBody(entry.id, controller.signal)
      .then((text) => {
        if (!active) return
        setContent(text ?? entry.detail ?? '')
        setLoadingBody(false)
      })
      .catch(() => {
        if (!active) return
        setError('读取原始笔记正文失败，请关闭后重试。')
        setLoadingBody(false)
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [mode, entry, fetchBody, getCachedBody])

  // Auto-save new note draft locally while typing
  useEffect(() => {
    if (mode !== 'create') return
    const ok = saveCreateDraft({ title, category, tagsText, summary, content })
    setDraftFailed(!ok)
  }, [mode, title, category, tagsText, summary, content])

  const parsedTags = useMemo(() => parseTags(tagsText), [tagsText])

  function applySnippet(prefix: string, suffix = '', placeholder = '') {
    const el = textareaRef.current
    if (!el) {
      setContent((prev) => `${prev}${prev.endsWith('\n') || !prev ? '' : '\n'}${prefix}${placeholder}${suffix}`)
      return
    }
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = content.slice(start, end)
    const inner = selected || placeholder
    const nextValue = content.slice(0, start) + prefix + inner + suffix + content.slice(end)
    setContent(nextValue)
    if (viewMode === 'preview') setViewMode('write')
    window.requestAnimationFrame(() => {
      el.focus()
      const cursorStart = start + prefix.length
      const cursorEnd = cursorStart + inner.length
      el.setSelectionRange(cursorStart, cursorEnd)
    })
  }

  function handleTextareaKeyDown(e: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault()
      applySnippet('**', '**', '加粗文字')
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'i') {
      e.preventDefault()
      applySnippet('*', '*', '斜体文字')
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      applySnippet('[', '](https://)', '链接描述')
    } else if ((e.metaKey || e.ctrlKey) && (e.key === 'Enter' || e.key.toLowerCase() === 's')) {
      e.preventDefault()
      void submitNote()
    }
  }

  async function submitNote(e?: FormEvent) {
    e?.preventDefault()
    if (saving || loadingBody) return
    if (!title.trim()) {
      setError('请先填写笔记标题。')
      return
    }
    if (!content.trim()) {
      setError('请填写 Markdown 正文内容。')
      return
    }

    setError('')
    setSaving(true)
    try {
      const payload = {
        title: title.trim(),
        category,
        tags: parsedTags,
        summary: summary.trim(),
        content,
      }
      const saved =
        mode === 'create'
          ? await createNote(payload)
          : entry
            ? await updateNote(entry.id, payload)
            : null

      // Null means user cancelled the admin authentication prompt
      if (!saved) return

      if (mode === 'create') {
        clearCreateDraft()
      }
      onSaved(saved)
    } catch (err) {
      setError((err as Error).message || '保存失败，请稍后重试。')
    } finally {
      setSaving(false)
    }
  }

  const rootClass = [
    'note-editor',
    inModal ? 'note-editor--modal' : '',
    mode === 'create' ? 'diary-draft' : '',
  ]
    .filter(Boolean)
    .join(' ')

  if (loadingBody) {
    return (
      <div className={rootClass}>
        <div className="note-editor__loading" role="status">
          正在载入 Markdown 原文…
        </div>
      </div>
    )
  }

  return (
    <form className={rootClass} onSubmit={(e) => void submitNote(e)}>
      {!inModal && (
        <div className="note-editor__top">
          <h3 className="note-editor__heading">
            {mode === 'create' ? '✨ 新建 Markdown 笔记' : `✎ 编辑「${entry?.title ?? ''}」`}
          </h3>
        </div>
      )}

      <div className="note-editor__fields">
        <div className="note-editor__row">
          <label className="note-editor__field">
            <span>标题 *</span>
            <input
              type="text"
              required
              placeholder="输入笔记标题…"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label className="note-editor__field">
            <span>分类</span>
            <select value={category} onChange={(e) => setCategory(e.target.value as NoteCategory)}>
              {NOTE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="note-editor__row">
          <label className="note-editor__field">
            <span>摘要（可选，留空自动提取）</span>
            <input
              type="text"
              placeholder="一句话概括核心问题或结论…"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </label>
          <label className="note-editor__field">
            <span>标签（逗号分隔）</span>
            <input
              type="text"
              placeholder="React, 性能优化"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
            />
          </label>
        </div>

        {parsedTags.length > 0 && (
          <div className="note-editor__tags-preview" aria-label="已解析标签">
            {parsedTags.map((t) => (
              <span key={t}>#{t}</span>
            ))}
          </div>
        )}
      </div>

      <div className="note-editor__workspace">
        <div className="note-editor__bar">
          <div className="note-editor__modes" role="tablist" aria-label="编辑与预览模式">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'write'}
              className="note-editor__mode-btn"
              data-active={viewMode === 'write' || undefined}
              onClick={() => setViewMode('write')}
            >
              源码
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'preview'}
              className="note-editor__mode-btn"
              data-active={viewMode === 'preview' || undefined}
              onClick={() => setViewMode('preview')}
            >
              预览
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'split'}
              className="note-editor__mode-btn"
              data-active={viewMode === 'split' || undefined}
              onClick={() => setViewMode('split')}
            >
              分栏
            </button>
          </div>

          {viewMode !== 'preview' && (
            <div className="note-editor__tools" aria-label="Markdown 快捷格式">
              <button
                type="button"
                className="note-editor__tool-btn"
                title="二级标题"
                onClick={() => applySnippet('## ', '', '章节标题')}
              >
                H2
              </button>
              <button
                type="button"
                className="note-editor__tool-btn"
                title="三级标题"
                onClick={() => applySnippet('### ', '', '小节标题')}
              >
                H3
              </button>
              <button
                type="button"
                className="note-editor__tool-btn"
                title="加粗 (Ctrl+B)"
                onClick={() => applySnippet('**', '**', '重点内容')}
              >
                B
              </button>
              <button
                type="button"
                className="note-editor__tool-btn"
                title="斜体 (Ctrl+I)"
                onClick={() => applySnippet('*', '*', '斜体')}
              >
                I
              </button>
              <button
                type="button"
                className="note-editor__tool-btn"
                title="行内代码"
                onClick={() => applySnippet('`', '`', 'code')}
              >
                {'</>'}
              </button>
              <button
                type="button"
                className="note-editor__tool-btn"
                title="代码块"
                onClick={() => applySnippet('\n```tsx\n', '\n```\n', '// 在此输入代码')}
              >
                代码块
              </button>
              <button
                type="button"
                className="note-editor__tool-btn"
                title="提示块 Callout"
                onClick={() => applySnippet('\n> [!TIP] 核心思路\n> ', '\n', '在这里记录关键技巧…')}
              >
                提示块
              </button>
              <button
                type="button"
                className="note-editor__tool-btn"
                title="无序列表"
                onClick={() => applySnippet('- ', '', '列表项')}
              >
                • 列表
              </button>
              <button
                type="button"
                className="note-editor__tool-btn"
                title="待办清单"
                onClick={() => applySnippet('- [ ] ', '', '待办事项')}
              >
                ☑ 待办
              </button>
              <button
                type="button"
                className="note-editor__tool-btn"
                title="表格"
                onClick={() =>
                  applySnippet(
                    '\n| 对比项 | 方案 A | 方案 B |\n| :--- | :---: | :--- |\n| ',
                    ' | 说明 | 说明 |\n',
                    '维度',
                  )
                }
              >
                表格
              </button>
              <button
                type="button"
                className="note-editor__tool-btn"
                title="插入链接 (Ctrl+K)"
                onClick={() => applySnippet('[', '](https://)', '链接标题')}
              >
                链接
              </button>
            </div>
          )}
        </div>

        <div className="note-editor__panes" data-view={viewMode}>
          {viewMode !== 'preview' && (
            <textarea
              ref={textareaRef}
              className="note-editor__textarea"
              aria-label="Markdown 笔记正文"
              placeholder="支持标准 Markdown 与 Obsidian 语法：# 标题、**加粗**、`代码`、```代码块、> [!TIP] 提示块、嵌套列表、待办与表格…"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleTextareaKeyDown}
            />
          )}
          {viewMode !== 'write' && (
            <div className="note-editor__preview" aria-label="Markdown 实时预览">
              <MarkdownRenderer
                markdown={content}
                compact
                emptyText="在左侧输入 Markdown 内容，此处将实时渲染预览…"
              />
            </div>
          )}
        </div>
      </div>

      {error && (
        <p className="note-editor__error" role="alert">
          {error}
        </p>
      )}

      <div className="note-editor__footer">
        <small className="note-editor__hint" role="status">
          {mode === 'create'
            ? draftFailed
              ? '浏览器无法本地缓存草稿，请及时发布。'
              : `草稿已自动暂存 · ${content.length} 字 · Ctrl+Enter 快速发布`
            : `${content.length} 字 · Ctrl+S 保存修改到 Supabase`}
        </small>
        <div className="note-editor__actions">
          {onCancel && (
            <button
              type="button"
              className="note-btn note-btn--ghost"
              onClick={onCancel}
              disabled={saving}
            >
              取消
            </button>
          )}
          <button type="submit" className="note-btn note-btn--primary" disabled={saving}>
            {saving
              ? '正在同步至 Supabase…'
              : mode === 'create'
                ? '发布笔记'
                : '保存修改'}
          </button>
        </div>
      </div>
    </form>
  )
}

export function NoteDeleteConfirm({
  title,
  deleting,
  error,
  onConfirm,
  onCancel,
}: {
  title: string
  deleting: boolean
  error?: string
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div className="note-delete-confirm" role="alertdialog" aria-label={`确认删除笔记：${title}`}>
      <span className="note-delete-confirm__msg">
        {error ? `删除失败：${error}` : `确定删除「${title}」吗？删除后将归档，不再公开展示。`}
      </span>
      <div className="note-delete-confirm__btns">
        <button
          type="button"
          className="note-btn note-btn--ghost note-btn--sm"
          onClick={onCancel}
          disabled={deleting}
        >
          取消
        </button>
        <button
          type="button"
          className="note-btn note-btn--danger-solid note-btn--sm"
          onClick={onConfirm}
          disabled={deleting}
        >
          {deleting ? '正在删除…' : '确认删除'}
        </button>
      </div>
    </div>
  )
}
