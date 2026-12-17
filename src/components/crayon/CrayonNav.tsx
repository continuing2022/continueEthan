import { CrayonLink } from './ScribbleTransition'
import { cardList, type CardId } from '../../config/cards'
import { identity } from '../../config/site'

export function CrayonNav({ id }: { id: CardId }) {
  return (
    <header className="section-header">
      <div className="crayon-bar">
        <CrayonLink className="section-back" to="/">
          <svg viewBox="0 0 44 48" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" aria-hidden="true">
            <path fill="#f3b773" d="M7 44V10Q21 3 37 9V44Z" />
            <path fill="#ff7661" d="M13 44V13L31 8V46Z" />
            <circle fill="#ffdc57" cx="25" cy="29" r="2.8" />
            <path d="M2 44H42" strokeLinecap="round" />
          </svg>
          回家啦
        </CrayonLink>
        <span className="crayon-brand">{identity.name}</span>
        <nav className="section-nav" aria-label="站点分区切换">
          {cardList.map(item => (
            <CrayonLink key={item.id} to={`/${item.id}`} className="section-nav__link"
              data-ink={item.id} aria-current={item.id === id ? 'page' : undefined}>
              <svg viewBox="0 0 144 44" preserveAspectRatio="none" aria-hidden="true" stroke="currentColor" strokeWidth="3" strokeLinejoin="round">
                <path fill="var(--wax)" d="M6 4L115 3L139 17Q144 22 139 27L115 41L6 40Q1 21 6 4Z" />
                <path fill="var(--wrap)" d="M16 4L112 3Q107 22 112 41L16 40Q12 24 16 4Z" />
                <path d="M23 5Q20 23 23 39M101 4Q97 20 101 40" strokeWidth="5" />
                <path d="M31 10L88 9M118 11L129 17" stroke="white" opacity=".6" strokeLinecap="round" />
              </svg>
              <span>{item.title}</span>
            </CrayonLink>
          ))}
        </nav>
      </div>
    </header>
  )
}
