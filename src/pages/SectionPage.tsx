import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { motion as animate } from 'framer-motion'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { SiteBrand } from '../components/Theme/Theme'
import { cards, type CardId } from '../config/cards'
import { motion } from '../config/motion'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { content } from './content'

export function SectionPage({ id }: { id: CardId }) {
  const card = cards[id]
  const [leaving, setLeaving] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [id])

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
      </header>
      <div className="section-body">
        <Link className="section-back" to="/" onClick={back}>
          <span aria-hidden="true">←</span> 返回 3D 房间
        </Link>
        <section className="section-intro" aria-labelledby="section-title">
          <h1 id="section-title" ref={heading} tabIndex={-1}>{card.title}</h1>
          <p className="section-caption">{card.caption}</p>
        </section>
        <p className="sample-label">示例内容（可在 src/pages/content.ts 中替换为真实数据）</p>
        <ul className="section-list">
          {content[id].map((entry) => (
            <li key={entry.id} className="section-item">
              <p className="section-meta">{entry.meta}</p>
              <h2>{entry.title}</h2>
              <p>{entry.detail}</p>
              {entry.highlights && entry.highlights.length > 0 && (
                <ul className="section-item__bullets">
                  {entry.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              )}
              {entry.tags && entry.tags.length > 0 && (
                <div className="section-item__tags">
                  {entry.tags.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </animate.main>
  )
}
