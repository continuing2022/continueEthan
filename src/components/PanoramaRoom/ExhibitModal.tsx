import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { cards, type CardId } from '../../config/cards'
import { content, resumeProfile } from '../../pages/content'
import { NOTE_CATEGORIES } from '../../services/publishedNotes'
import { NoteDeleteConfirm, NoteEditor } from '../NoteEditor'
import { NotesAuthBadge, NotesStatus, PublishedNoteBody, usePublishedNotes } from '../PublishedNotes'
import { ProjectMedia } from './ProjectMedia'
import type { ExhibitSelection } from './WallExhibits'

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.closest('[inert]') && el.offsetParent !== null,
  )
}

function getCategoryLabel(category?: string): string | null {
  if (!category) return null
  return NOTE_CATEGORIES.find((c) => c.value === category)?.label ?? null
}

export function ExhibitModal({
  selection,
  onSelect,
  onClose,
  onNavigateSection,
}: {
  selection: ExhibitSelection | null
  onSelect: (next: ExhibitSelection) => void
  onClose: () => void
  onNavigateSection: (section: CardId, entryId?: string) => void
}) {
  const modalRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const wasOpenRef = useRef(false)
  const isOpen = Boolean(selection)
  const { notes, deleteNote } = usePublishedNotes()

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  // Reset inline edit/delete states when switching entries or closing
  useEffect(() => {
    setEditingNoteId(null)
    setConfirmDeleteId(null)
    setDeleteError('')
  }, [selection?.section, selection?.entryId, selection?.draft])

  // Capture trigger focus when opening and restore it when closing
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const active = document.activeElement
      previousFocusRef.current = active instanceof HTMLElement ? active : null
      closeBtnRef.current?.focus({ preventScroll: true })
    } else if (!isOpen && wasOpenRef.current) {
      const prev = previousFocusRef.current
      previousFocusRef.current = null
      if (prev && prev.isConnected) {
        window.requestAnimationFrame(() => {
          prev.focus({ preventScroll: true })
        })
      }
    }
    wasOpenRef.current = isOpen
  }, [isOpen])

  // Escape dismissal & Tab focus trap while dialog is open
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusables = getFocusableElements(modalRef.current)
        if (focusables.length === 0) {
          e.preventDefault()
          return
        }
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const active = document.activeElement as HTMLElement | null
        if (!active || !modalRef.current.contains(active)) {
          e.preventDefault()
          first.focus()
        } else if (e.shiftKey && active === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && active === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  if (!selection) return null

  const { section, entryId } = selection
  const list = section === 'notes' ? notes : content[section]
  const activeIndex = Math.max(
    0,
    list.findIndex((item) => item.id === entryId),
  )
  const activeEntry = list[activeIndex] ?? list[0]
  const sectionMeta = cards[section]
  const activeTabId = `exhibit-tab-${activeEntry?.id}`
  const isEditingCurrent = Boolean(section === 'notes' && activeEntry && editingNoteId === activeEntry.id)
  const isDeletingCurrent = Boolean(section === 'notes' && activeEntry && confirmDeleteId === activeEntry.id)
  const categoryLabel = section === 'notes' ? getCategoryLabel(activeEntry?.category) : null

  function handleTabKeyDown(e: ReactKeyboardEvent<HTMLButtonElement>, idx: number) {
    let nextIdx: number | null = null
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % list.length
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + list.length) % list.length
    else if (e.key === 'Home') nextIdx = 0
    else if (e.key === 'End') nextIdx = list.length - 1
    if (nextIdx === null) return
    e.preventDefault()
    const nextItem = list[nextIdx]
    onSelect({ section, entryId: nextItem.id })
    tabRefs.current[nextIdx]?.focus()
  }

  async function handleConfirmDelete() {
    if (!activeEntry || deleting) return
    const targetId = activeEntry.id
    const fallbackEntry = list[activeIndex + 1] ?? list[activeIndex - 1]
    setDeleting(true)
    setDeleteError('')
    try {
      const ok = await deleteNote(targetId)
      if (!ok) return
      setConfirmDeleteId(null)
      if (fallbackEntry) {
        onSelect({ section: 'notes', entryId: fallbackEntry.id })
      } else {
        onSelect({ section: 'notes' })
      }
    } catch (err) {
      setDeleteError((err as Error).message || '请稍后重试')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div
      className="exhibit-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={modalRef}
        className={section === 'notes' ? 'exhibit-modal diary-reader' : 'exhibit-modal'}
        role="dialog"
        aria-modal="true"
        aria-labelledby="exhibit-modal-title"
      >
        <header className="exhibit-modal__header">
          <div className="exhibit-modal__title-wrap">
            <span className="exhibit-modal__section">
              {sectionMeta.title} · {sectionMeta.caption}
            </span>
            <h2 id="exhibit-modal-title">
              {selection.draft
                ? '新建 Markdown 笔记'
                : isEditingCurrent
                  ? `编辑 · ${activeEntry.title}`
                  : activeEntry?.title ?? sectionMeta.title}
            </h2>
            <p className="exhibit-modal__meta">
              {selection.draft
                ? '同步发布至 Supabase knowledge_cards'
                : [activeEntry?.meta, categoryLabel].filter(Boolean).join(' · ')}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="exhibit-modal__close"
            onClick={onClose}
            aria-label="关闭检视面板回到房间"
          >
            ✕
          </button>
        </header>

        {section === 'notes' && (
          <div className="exhibit-modal__note-bar">
            <NotesAuthBadge />
            <div className="exhibit-modal__note-actions">
              {!selection.draft && (
                <button
                  type="button"
                  className="note-btn note-btn--accent note-btn--sm"
                  onClick={() => onSelect({ section: 'notes', draft: true })}
                >
                  ＋ 新建笔记
                </button>
              )}
              {!selection.draft && activeEntry && (
                <>
                  <button
                    type="button"
                    className="note-btn note-btn--sm"
                    onClick={() => {
                      setConfirmDeleteId(null)
                      setEditingNoteId(isEditingCurrent ? null : activeEntry.id)
                    }}
                  >
                    {isEditingCurrent ? '返回阅读' : '✎ 编辑'}
                  </button>
                  <button
                    type="button"
                    className="note-btn note-btn--danger note-btn--sm"
                    disabled={deleting}
                    onClick={() => {
                      setDeleteError('')
                      setConfirmDeleteId(isDeletingCurrent ? null : activeEntry.id)
                    }}
                  >
                    🗑 删除
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {isDeletingCurrent && activeEntry && (
          <div className="exhibit-modal__confirm-wrap">
            <NoteDeleteConfirm
              title={activeEntry.title}
              deleting={deleting}
              error={deleteError}
              onConfirm={() => void handleConfirmDelete()}
              onCancel={() => {
                setConfirmDeleteId(null)
                setDeleteError('')
              }}
            />
          </div>
        )}

        {selection.draft ? (
          <NoteEditor
            key="modal-create-note"
            mode="create"
            inModal
            onSaved={(saved) => onSelect({ section: 'notes', entryId: saved.id })}
            onCancel={
              notes.length > 0
                ? () => onSelect({ section: 'notes', entryId: notes[0].id })
                : onClose
            }
          />
        ) : !activeEntry ? (
          <div className="exhibit-modal__body">
            <NotesStatus />
          </div>
        ) : isEditingCurrent ? (
          <NoteEditor
            key={`modal-edit-${activeEntry.id}`}
            mode="edit"
            entry={activeEntry}
            inModal
            onSaved={(saved) => {
              setEditingNoteId(null)
              onSelect({ section: 'notes', entryId: saved.id })
            }}
            onCancel={() => setEditingNoteId(null)}
          />
        ) : (
          <>
            <div
              className="exhibit-modal__tabs"
              role="tablist"
              aria-label={`${sectionMeta.title}条目切换`}
            >
              {list.map((item, idx) => {
                const selected = item.id === activeEntry.id
                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el
                    }}
                    id={`exhibit-tab-${item.id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls="exhibit-tabpanel"
                    tabIndex={selected ? 0 : -1}
                    className="exhibit-modal__tab"
                    data-selected={selected || undefined}
                    onClick={() => onSelect({ section, entryId: item.id })}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  >
                    {item.title}
                  </button>
                )
              })}
            </div>

            <div
              id="exhibit-tabpanel"
              role="tabpanel"
              aria-labelledby={activeTabId}
              className="exhibit-modal__body"
            >
              {section === 'projects' && <ProjectMedia key={activeEntry.id} entry={activeEntry} />}

              {section === 'resume' && (
                <div className="resume-card-sheet">
                  <div className="resume-card-sheet__head">
                    <div>
                      <strong>{resumeProfile.name}</strong>
                      <span>{resumeProfile.role}</span>
                    </div>
                    <small>{resumeProfile.location}</small>
                  </div>
                  <div className="resume-card-sheet__contacts">
                    {resumeProfile.email ? (
                      <a href={`mailto:${resumeProfile.email}`}>{resumeProfile.email}</a>
                    ) : (
                      <span>{resumeProfile.contactNote}</span>
                    )}
                    <a href={resumeProfile.githubUrl} target="_blank" rel="noreferrer">
                      {resumeProfile.github}
                    </a>
                    <span>{resumeProfile.status}</span>
                  </div>
                </div>
              )}

              {section === 'notes' ? (
                <>
                  {activeEntry.detail && (
                    <p className="exhibit-modal__note-summary">{activeEntry.detail}</p>
                  )}
                  <div className="exhibit-modal__note-paper">
                    <PublishedNoteBody key={activeEntry.id} entry={activeEntry} />
                  </div>
                </>
              ) : (
                <p className="exhibit-modal__detail">{activeEntry.detail}</p>
              )}

              {activeEntry.highlights && activeEntry.highlights.length > 0 && (
                <div className="exhibit-modal__highlights">
                  <h3>核心亮点</h3>
                  <ul>
                    {activeEntry.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}

              {activeEntry.linkUrl && (
                <a
                  className="project-repository"
                  href={activeEntry.linkUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {activeEntry.linkLabel}
                </a>
              )}

              {activeEntry.tags && activeEntry.tags.length > 0 && (
                <div className="exhibit-modal__tags">
                  {activeEntry.tags.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              )}
            </div>

            <footer className="exhibit-modal__footer">
              <button type="button" className="exhibit-modal__btn-ghost" onClick={onClose}>
                继续逛房间
              </button>
              <button
                type="button"
                className="exhibit-modal__btn-primary"
                onClick={() => onNavigateSection(section, activeEntry.id)}
              >
                打开完整「{sectionMeta.title}」页面 →
              </button>
            </footer>
          </>
        )}
      </div>
    </div>
  )
}
