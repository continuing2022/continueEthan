import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { motion as animate } from 'framer-motion'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ProjectVideo } from '../components/PanoramaRoom/ProjectVideo'
import { SiteBrand } from '../components/Theme/Theme'
import { cardList, cards, type CardId } from '../config/cards'
import { motion } from '../config/motion'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { content, resumeProfile } from './content'
import { NotesStatus, PublishedNoteBody, usePublishedNotes } from '../components/PublishedNotes'

export function SectionPage({ id }: { id: CardId }) {
  const card = cards[id]
  const { notes } = usePublishedNotes()
  const [leaving, setLeaving] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const highlightedId = location.hash ? decodeURIComponent(location.hash.slice(1)) : ''
  const entries = id === 'notes' ? notes : content[id]

  useEffect(() => {
    if (highlightedId) {
      setExpandedId(highlightedId)
      const target = document.getElementById(highlightedId)
      if (target) {
        const headerBottom = document.querySelector('.section-header')?.getBoundingClientRect().bottom ?? 0
        const rect = target.getBoundingClientRect()
        const alreadyVisible = rect.top >= headerBottom + 8 && rect.top < window.innerHeight * 0.65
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
  }, [id, highlightedId, reduced, entries])

  function back(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    setLeaving(true)
  }

  function finish() {
    if (!leaving) return
    if (location.state?.fromHome) void navigate(-1)
    else void navigate('/', { replace: true })
  }

  return (
    <animate.main
      className="section-page"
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
        </div>

        <section className="section-intro" aria-labelledby="section-title">
          <h1 id="section-title" ref={heading} tabIndex={-1}>{card.title}</h1>
          <p className="section-caption">{card.caption}</p>
        </section>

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
            const isExpanded = expandedId === entry.id || !entry.highlights?.length
            return (
              <li
                key={entry.id}
                id={entry.id}
                tabIndex={-1}
                className="section-item"
                data-highlighted={isHighlighted || undefined}
                style={{ '--entry-accent': entry.accent ?? '#58ae95' } as React.CSSProperties}
              >
                {id === 'projects' && entry.recording && (
                  <div className="section-item__preview">
                    <ProjectVideo entry={entry} />
                  </div>
                )}

                <div className="section-item__content">
                  <div className="section-item__top">
                    <p className="section-meta">{entry.meta}</p>
                    <a
                      href={`#${encodeURIComponent(entry.id)}`}
                      className="section-item__anchor"
                      aria-label={`定位到「${entry.title}」`}
                    >
                      #
                    </a>
                  </div>
                  <h2>{entry.title}</h2>
                  <p className="section-item__detail">{entry.detail}</p>
                  {id === 'notes' && <>
                    <button type="button" className="section-item__toggle" aria-expanded={expandedId === entry.id}
                      onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}>
                      {expandedId === entry.id ? '收起正文' : '阅读全文'}
                    </button>
                    {expandedId === entry.id && <PublishedNoteBody key={entry.id} entry={entry} />}
                  </>}

                  {entry.highlights && entry.highlights.length > 0 && (
                    <div className="section-item__more">
                      <button
                        type="button"
                        className="section-item__toggle"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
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
                    <a className="project-repository" href={entry.linkUrl} target="_blank" rel="noreferrer">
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
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </animate.main>
  )
}
