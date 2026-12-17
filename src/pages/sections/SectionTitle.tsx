import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { cards, type CardId } from '../../config/cards'
import { useBounceTitle } from '../../hooks/useBounceTitle'

export function SectionTitle({ id }: { id: CardId }) {
  const heading = useBounceTitle()
  const { hash } = useLocation()
  useLayoutEffect(() => {
    if (hash) return
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [hash])
  return (
    <div className="section-title" data-ink={id}>
      <div>
        <h1 tabIndex={-1} ref={heading}>{id === 'experience' ? '经历巴士' : cards[id].title}</h1>
        <svg viewBox="0 0 200 16" preserveAspectRatio="none" aria-hidden="true">
          <path filter="url(#crayon-line)" fill="none" stroke="var(--wax)" strokeLinecap="round"
            strokeWidth="5" d="M4 11Q95 -2 191 6L127 10L198 12" />
        </svg>
      </div>
      {id !== 'experience' && <p>{cards[id].caption}</p>}
    </div>
  )
}
