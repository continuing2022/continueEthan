import type { CSSProperties, MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import { cardList, type CardId } from '../../config/cards'
import { isOpen, subjectOf, type NavState } from '../../state/homeMachine'

interface Props {
  nav: NavState
  hovered: CardId | null
  onFocus: (id: CardId) => void
  onBlur: () => void
  onSelect: (id: CardId, event: MouseEvent<HTMLAnchorElement>) => void
}

export function NavCards({ nav, hovered, onFocus, onBlur, onSelect }: Props) {
  const opened = isOpen(nav)
  const selected = hovered ?? subjectOf(nav)
  return (
    <nav id="scene-navigation" className="nav-cards" aria-label="探索个人站点" aria-hidden={!opened}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) onBlur() }}>
      {cardList.map((card) => (
        <div key={card.id} className="nav-card-anchor" data-card={card.id} data-selected={selected === card.id}>
          <Link to={'/' + card.id} className="nav-card" aria-label={card.title} tabIndex={opened ? 0 : -1}
            style={{ '--card-angle': card.angle * .52 + 'deg' } as CSSProperties}
            onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) onFocus(card.id) }}
            onClick={(e) => onSelect(card.id, e)}>
            <strong>{card.title}</strong><span>{card.caption}</span><i aria-hidden="true" />
          </Link>
        </div>
      ))}
    </nav>
  )
}
