import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { motion as animate } from 'framer-motion'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { NoteDeleteConfirm, NoteEditor } from '../components/NoteEditor'
import { ProjectMedia } from '../components/PanoramaRoom/ProjectMedia'
import {
  NotesAuthBadge,
  NotesStatus,
  PublishedNoteBody,
  usePublishedNotes,
} from '../components/PublishedNotes'
import { SiteBrand } from '../components/Theme/Theme'
import { cardList, cards, type CardId } from '../config/cards'
import { motion } from '../config/motion'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { NOTE_CATEGORIES } from '../services/publishedNotes'
import { content, resumeProfile } from './content'

function getCategoryLabel(category?: string): string | null {
  if (!category) return null
  return NOTE_CATEGORIES.find((c) => c.value === category)?.label ?? null
}

export function SectionPage({ id }: { id: CardId }) {
  const card = cards[id]
  const { notes, deleteNote } = usePublishedNotes()
  const [leaving, setLeaving] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [creatingNote, setCreatingNote] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const heading = useRef<HTMLHeadingElement>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const highlightedId = location.hash ? decodeURIComponent(location.hash.slice(1)) : ''
  const rawEntries = id === 'notes' ? notes : content[id]

  const entries = useMemo(() => {
    if (id !== 'notes' || !searchQuery.trim()) return rawEntries
    const q = searchQuery.trim().toLowerCase()
    return rawEntries.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.tags?.some((t) => t.toLowerCase().includes(q)),
    )
  }, [id, rawEntries, searchQuery])

  useEffect(() => {
    if (highlightedId) {
      setExpandedId(highlightedId)
      const target = document.getElementById(highlightedId)
      if (target) {
        const headerBottom =
          document.querySelector('.section-header')?.getBoundingClientRect().bottom ?? 0
        const rect = target.getBoundingClientRect()
        const alreadyVisible =
          rect.top >= headerBottom + 8 && rect.top < window.innerHeight * 0.65
        if (!alreadyVisible) {
          target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
        }
        target.focus({ preventScroll: true })
        return
      }
    } else {
      window.scrollTo(0, 0)
    }
    heading.current?.focus({ preventScroll: true })
  }, [id, highlightedId, reduced, rawEntries])

  function back(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.button !== 0)
      return
    event.preventDefault()
    setLeaving(true)
  }

  function finish() {
    if (!leaving) return
    if (location.state?.fromHome) void navigate(-1)
    else void navigate('/', { replace: true })
  }

  async function handleConfirmDelete(noteId: string) {
    if (deletingId) return
    setDeletingId(noteId)
    setDeleteError('')
    try {
      const ok = await deleteNote(noteId)
      if (!ok) return
      setConfirmDeleteId(null)
      if (expandedId === noteId) setExpandedId(null)
      if (editingId === noteId) setEditingId(null)
    } catch (err) {
      setDeleteError((err as Error).message || '请稍后重试')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <animate.main
      className="section-page"
      data-section={id}
      initial={{ opacity: 0 }}
      animate={{ opacity: leaving ? 0 : 1 }}
      transition={{ ease: motion.ease, duration: reduced ? motion.reducedFade : motion.fade }}
      onAnimationComplete={finish}
    >
      <header className="section-header">
        <SiteBrand />
        <nav className="section-nav" aria-label="站点分区切换">
          {cardList.map((item) => (
            <Link
              key={item.id}
              to={`/${item.id}`}
              className="section-nav__link"
              data-active={item.id === id || undefined}
              aria-current={item.id === id ? 'page' : undefined}
            >
              {item.title}
            </Link>
          ))}
        </nav>
      </header>
      <div className="section-body">
        <div className="section-toolbar">
          <Link className="section-back" to="/" onClick={back}>
            <span aria-hidden="true">←</span> 返回 3D 房间
          </Link>
          {id === 'notes' && <NotesAuthBadge />}
        </div>

        <section className="section-intro" aria-labelledby="section-title">
          <div className="section-intro__row">
            <div>
              <h1 id="section-title" ref={heading} tabIndex={-1}>
                {card.title}
              </h1>
              <p className="section-caption">{card.caption}</p>
            </div>
            {id === 'notes' && (
              <button
                type="button"
                className="note-btn note-btn--primary"
                onClick={() => {
                  setCreatingNote((prev) => !prev)
                  setEditingId(null)
                }}
              >
                {creatingNote ? '收起新建面板' : '＋ 新建笔记'}
              </button>
            )}
          </div>
        </section>

        {id === 'notes' && creatingNote && (
          <section className="section-note-composer" aria-label="新建笔记">
            <NoteEditor
              mode="create"
              onSaved={(saved) => {
                setCreatingNote(false)
                setSearchQuery('')
                setExpandedId(saved.id)
                void navigate(`/notes#${encodeURIComponent(saved.id)}`, { replace: true })
              }}
              onCancel={() => setCreatingNote(false)}
            />
          </section>
        )}

        {id === 'notes' && rawEntries.length > 0 && (
          <div className="section-notes-filter">
            <input
              type="search"
              className="section-notes-filter__input"
              placeholder={`搜索 ${rawEntries.length} 篇笔记（标题、摘要或标签）…`}
              aria-label="搜索笔记"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery.trim() && (
              <span className="section-notes-filter__count">
                匹配 {entries.length} / {rawEntries.length} 篇
              </span>
            )}
          </div>
        )}

        {id === 'resume' && (
          <section className="section-profile-card" aria-label="个人名片">
            <div className="section-profile-card__head">
              <div>
                <strong>{resumeProfile.name}</strong>
                <span>{resumeProfile.role}</span>
              </div>
              <small>{resumeProfile.location}</small>
            </div>
            <div className="section-profile-card__contacts">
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
          </section>
        )}

        {id === 'notes' && <NotesStatus />}

        <ul className="section-list">
          {entries.map((entry) => {
            const isHighlighted = highlightedId === entry.id
            const isNoteExpanded = expandedId === entry.id
            const isExpanded = isNoteExpanded || !entry.highlights?.length
            const isEditing = id === 'notes' && editingId === entry.id
            const isConfirmingDelete = id === 'notes' && confirmDeleteId === entry.id
            const catLabel = id === 'notes' ? getCategoryLabel(entry.category) : null

            return (
              <li
                key={entry.id}
                id={entry.id}
                tabIndex={-1}
                className="section-item"
                data-highlighted={isHighlighted || undefined}
                style={{ '--entry-accent': entry.accent ?? '#58ae95' } as CSSProperties}
              >
                {id === 'projects' && (
                  <div className="section-item__preview">
                    <ProjectMedia entry={entry} />
                  </div>
                )}

                <div className="section-item__content">
                  {isEditing ? (
                    <NoteEditor
                      key={`section-edit-${entry.id}`}
                      mode="edit"
                      entry={entry}
                      onSaved={(saved) => {
                        setEditingId(null)
                        setExpandedId(saved.id)
                      }}
                      onCancel={() => setEditingId(null)}
                    />
                  ) : (
                    <>
                      <div className="section-item__top">
                        <p className="section-meta">
                          {[entry.meta, catLabel].filter(Boolean).join(' · ')}
                        </p>
                        <a
                          href={`#${encodeURIComponent(entry.id)}`}
                          className="section-item__anchor"
                          aria-label={`定位到「${entry.title}」`}
                        >
                          #
                        </a>
                      </div>
                      <h2>{entry.title}</h2>
                      {entry.detail && <p className="section-item__detail">{entry.detail}</p>}

                      {id === 'notes' && (
                        <>
                          <div className="section-note-actions">
                            <button
                              type="button"
                              className="section-item__toggle"
                              aria-expanded={isNoteExpanded}
                              onClick={() => setExpandedId(isNoteExpanded ? null : entry.id)}
                            >
                              {isNoteExpanded ? '收起正文' : '阅读全文'}
                            </button>
                            <button
                              type="button"
                              className="note-btn note-btn--sm"
                              onClick={() => {
                                setCreatingNote(false)
                                setConfirmDeleteId(null)
                                setEditingId(entry.id)
                              }}
                            >
                              ✎ 编辑
                            </button>
                            <button
                              type="button"
                              className="note-btn note-btn--danger note-btn--sm"
                              disabled={deletingId === entry.id}
                              onClick={() => {
                                setDeleteError('')
                                setConfirmDeleteId(isConfirmingDelete ? null : entry.id)
                              }}
                            >
                              🗑 删除
                            </button>
                          </div>

                          {isConfirmingDelete && (
                            <NoteDeleteConfirm
                              title={entry.title}
                              deleting={deletingId === entry.id}
                              error={deleteError}
                              onConfirm={() => void handleConfirmDelete(entry.id)}
                              onCancel={() => {
                                setConfirmDeleteId(null)
                                setDeleteError('')
                              }}
                            />
                          )}

                          {isNoteExpanded && (
                            <div className="section-note-reader">
                              <PublishedNoteBody key={entry.id} entry={entry} />
                            </div>
                          )}
                        </>
                      )}

                      {entry.highlights && entry.highlights.length > 0 && (
                        <div className="section-item__more">
                          <button
                            type="button"
                            className="section-item__toggle"
                            aria-expanded={isExpanded}
                            onClick={() =>
                              setExpandedId(expandedId === entry.id ? null : entry.id)
                            }
                          >
                            {isExpanded ? '收起要点' : `查看核心要点 (${entry.highlights.length})`}
                          </button>
                          {isExpanded && (
                            <ul className="section-item__bullets">
                              {entry.highlights.map((h) => (
                                <li key={h}>{h}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}

                      {entry.linkUrl && (
                        <a
                          className="project-repository"
                          href={entry.linkUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {entry.linkLabel}
                        </a>
                      )}

                      {entry.tags && entry.tags.length > 0 && (
                        <div className="section-item__tags">
                          {entry.tags.map((t) => (
                            <span key={t}>{t}</span>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </animate.main>
  )
}
