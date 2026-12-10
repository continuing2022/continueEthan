import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { cards, type CardId } from '../../config/cards'
import { content, resumeProfile } from '../../pages/content'
import type { ExhibitSelection } from './WallExhibits'
import { ProjectVideo } from './ProjectVideo'
import { NotesStatus, PublishedNoteBody, usePublishedNotes } from '../PublishedNotes'

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.closest('[inert]') && el.offsetParent !== null,
  )
}

const draftKey = 'continue-diary-2026-12'

function DecemberDraft() {
  const [text, setText] = useState(() => {
    try { return localStorage.getItem(draftKey) ?? '' } catch { return '' }
  })
  const [storageFailed, setStorageFailed] = useState(false)
  return (
    <label className="diary-draft">
      这个月，写点什么？
      <textarea value={text} onChange={event => {
        const value = event.target.value
        setText(value)
        try {
          localStorage.setItem(draftKey, value)
          setStorageFailed(false)
        } catch { setStorageFailed(true) }
      }} />
      <small role="status">{storageFailed ? '浏览器无法保存，请在关闭前复制草稿。' : '草稿自动保存在当前浏览器。'}</small>
    </label>
  )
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
  const { notes } = usePublishedNotes()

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
          <div>
            <span className="exhibit-modal__section">{sectionMeta.title} · {sectionMeta.caption}</span>
            <h2 id="exhibit-modal-title">{selection.draft ? '新笔记' : activeEntry?.title ?? sectionMeta.title}</h2>
            <p className="exhibit-modal__meta">{selection.draft ? '2026.12' : activeEntry?.meta}</p>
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

        {selection.draft ? <DecemberDraft /> : !activeEntry ? <div className="exhibit-modal__body"><NotesStatus /></div> : <>
        <div className="exhibit-modal__tabs" role="tablist" aria-label={`${sectionMeta.title}条目切换`}>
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
          {section === 'projects' && <ProjectVideo key={activeEntry.id} entry={activeEntry} />}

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

          {section === 'notes' ? <PublishedNoteBody key={activeEntry.id} entry={activeEntry} /> :
            <p className="exhibit-modal__detail">{activeEntry.detail}</p>}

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
            <a className="project-repository" href={activeEntry.linkUrl} target="_blank" rel="noreferrer">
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
        </>}
      </div>
    </div>
  )
}
