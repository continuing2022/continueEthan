import type { CardId } from '../../config/cards'
import { content, resumeProfile, type Entry } from '../../pages/content'

export interface ExhibitSelection {
  section: CardId
  entryId?: string
  draft?: boolean
}

export function ProjectMiniPreview({
  kind,
  interactive = false,
  variant = 'wall',
}: {
  kind?: Entry['previewKind']
  interactive?: boolean
  variant?: 'wall' | 'modal'
}) {
  const showHeader = variant === 'modal'

  if (kind === 'shelf') {
    return (
      <div
        className="mini-site mini-site--shelf"
        data-interactive={interactive || undefined}
        data-variant={variant}
      >
        {showHeader && (
          <div className="mini-site__chrome">
            <span className="mini-site__badge">一页书架 · 交互预览</span>
            <span className="mini-site__pill">12 本在读</span>
          </div>
        )}
        <div className="mini-shelf__body">
          <div className="mini-shelf__row">
            {[
              { c: '#4c7cb0', h: 60, t: '设计心理学' },
              { c: '#d88652', h: 68, t: '散步去' },
              { c: '#5f9a7c', h: 56, t: '阴翳礼赞' },
              { c: '#dfba68', h: 64, t: '造物有灵' },
              { c: '#7e73ad', h: 62, t: '色彩互动学' },
              { c: '#c76c68', h: 54, t: '慢读集' },
            ].map((b, idx) => (
              <div
                key={b.t}
                className="mini-shelf__spine"
                style={{ '--spine-bg': b.c, '--spine-h': `${b.h}px`, '--spine-i': idx } as React.CSSProperties}
                title={b.t}
              >
                <span>{b.t.slice(0, 2)}</span>
              </div>
            ))}
          </div>
          <div className="mini-shelf__plank" />
          <div className="mini-shelf__quote">
            <p>“留一点空白给下午四点的阳光。”</p>
          </div>
        </div>
      </div>
    )
  }

  if (kind === 'timer') {
    return (
      <div
        className="mini-site mini-site--timer"
        data-interactive={interactive || undefined}
        data-variant={variant}
      >
        {showHeader && (
          <div className="mini-site__chrome">
            <span className="mini-site__badge">留白计时器 · 交互预览</span>
            <span className="mini-site__pill">雨滴泛音</span>
          </div>
        )}
        <div className="mini-timer__body">
          <svg className="mini-timer__dial" viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="44" fill="none" stroke="rgba(27,47,94,0.12)" strokeWidth="6" />
            <circle
              className="mini-timer__arc"
              cx="60"
              cy="60"
              r="44"
              fill="none"
              stroke="#5d9b7e"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="210 280"
              transform="rotate(-90 60 60)"
            />
            <circle cx="60" cy="16" r="4.5" fill="#e8a63f" />
            <text x="60" y="58" textAnchor="middle" className="mini-timer__time">24:30</text>
            <text x="60" y="77" textAnchor="middle" className="mini-timer__sub">专注呼吸中</text>
          </svg>
          {showHeader && (
            <div className="mini-timer__tags">
              <span>木风铃</span>
              <span>换气留白 30s</span>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Default: 'map' — After-Rain Soundwalk Atlas
  return (
    <div
      className="mini-site mini-site--map"
      data-interactive={interactive || undefined}
      data-variant={variant}
    >
      {showHeader && (
        <div className="mini-site__chrome">
          <span className="mini-site__badge">雨后地图 · 交互预览</span>
          <span className="mini-site__pill">3 个声场</span>
        </div>
      )}
      <div className="mini-map__body">
        <svg className="mini-map__svg" viewBox="0 0 260 124" aria-hidden="true">
          <path d="M-10,95 Q65,65 130,84 T270,58" fill="none" stroke="rgba(74,134,184,0.22)" strokeWidth="14" />
          <path
            className="mini-map__trail"
            d="M24,96 C68,42 118,102 162,56 S218,38 238,52"
            fill="none"
            stroke="#2f6699"
            strokeWidth="2.8"
            strokeDasharray="5 4"
          />
          {[
            { x: 48, y: 78, label: '梧桐雨檐' },
            { x: 136, y: 74, label: '旧书店前' },
            { x: 210, y: 44, label: '河岸晚风' },
          ].map((pt, i) => (
            <g key={pt.label} className="mini-map__pin" style={{ '--pin-delay': `${i * 0.45}s` } as React.CSSProperties}>
              <circle className="mini-map__ripple" cx={pt.x} cy={pt.y} r="13" fill="rgba(74,134,184,0.22)" />
              <circle cx={pt.x} cy={pt.y} r="5.5" fill="#e8a63f" stroke="#1b2f5e" strokeWidth="1.8" />
              <text x={pt.x} y={pt.y - 11} textAnchor="middle" fontSize="12" fill="#1b2f5e" fontWeight="700">
                {pt.label}
              </text>
            </g>
          ))}
        </svg>
        {showHeader && (
          <div className="mini-map__wave">
            <i /><i /><i /><i /><i /><i />
            <span>正在播放：梧桐街角雨后采样</span>
          </div>
        )}
      </div>
    </div>
  )
}

export function ProjectFrameCard({
  entry,
  onOpen,
  onNavigateSection,
}: {
  entry: Entry
  onOpen: (sel: ExhibitSelection) => void
  onNavigateSection: (section: CardId, entryId?: string) => void
}) {
  const shortMeta = entry.tags?.slice(0, 2).join(' · ') ?? entry.meta
  return (
    <button
      type="button"
      className="wall-frame paper-card"
      onClick={(event) => {
        if (event.altKey) onNavigateSection('projects', entry.id)
        else onOpen({ section: 'projects', entryId: entry.id })
      }}
      aria-label={`查看项目：${entry.title}`}
    >
      <div className="wall-frame__viewport" aria-hidden="true">
        <ProjectMiniPreview kind={entry.previewKind} variant="wall" />
      </div>
      <div className="wall-frame__caption">
        <div className="wall-frame__title-row">
          <strong>{entry.title}</strong>
          <span className="wall-frame__cta" aria-hidden="true">
            <span className="wall-frame__cta-text">查看</span> ↗
          </span>
        </div>
        <small>{shortMeta}</small>
      </div>
    </button>
  )
}

interface ExhibitCallbacks {
  onOpen: (sel: ExhibitSelection) => void
  onNavigateSection: (section: CardId, entryId?: string) => void
}

export function ExperienceProjection({ onOpen, onNavigateSection }: ExhibitCallbacks) {
  return (
    <section className="experience-projection" aria-labelledby="experience-projection-title">
      <header className="experience-projection__heading">
        <h2 id="experience-projection-title">工作与实习</h2>
        <button type="button" className="experience-projection__link" onClick={() => onNavigateSection('experience')}>
          完整履历 <span aria-hidden="true">↗</span>
        </button>
      </header>
      <ul className="experience-projection__entries">
        {content.experience.slice(0, 3).map(item => (
          <li key={item.id}>
            <button
              type="button"
              className="experience-projection__entry"
              onClick={() => onOpen({ section: 'experience', entryId: item.id })}
              aria-label={`查看经历：${item.title}`}
            >
              <span className="experience-projection__period">{item.period ?? item.meta}</span>
              <span className="experience-projection__copy">
                <strong>{item.title}</strong>
                {item.role && <span className="experience-projection__role">{item.role}</span>}
                <span className="experience-projection__summary">{item.detail}</span>
              </span>
              <span className="experience-projection__arrow" aria-hidden="true">→</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function DeskResumeSheet({ onNavigateSection }: Pick<ExhibitCallbacks, 'onNavigateSection'>) {
  return (
    <button type="button" className="desk-surface desk-sheet" onClick={() => onNavigateSection('resume')} aria-label="查看完整简历">
      <span className="desk-sheet__heading">一页简历</span>
      <strong className="desk-sheet__name">{resumeProfile.name}</strong>
      <span className="desk-sheet__intro">[一句话介绍]</span>
      <span className="desk-sheet__row"><b>经历</b>[公司/学校·年份]</span>
      <span className="desk-sheet__row"><b>项目</b>{content.projects[0].title}等 {content.projects.length} 项</span>
      <span className="desk-sheet__row"><b>技能</b>React · TypeScript</span>
      <span className="desk-sheet__link">查看完整简历 →</span>
    </button>
  )
}

export function DeskProjectPanel({ onOpen }: Pick<ExhibitCallbacks, 'onOpen'>) {
  return (
    <section className="desk-surface desk-panel" aria-label="项目面板">
      <nav aria-label="书桌菜单">
        <strong>~/ethan</strong>
        <button type="button" onClick={() => onOpen({ section: 'projects' })}>项目</button>
        <button type="button" onClick={() => onOpen({ section: 'resume' })}>简历</button>
        <button type="button" onClick={() => onOpen({ section: 'notes' })}>笔记</button>
      </nav>
      <div className="desk-panel__list">
        <h2>项目面板</h2>
        {content.projects.map(entry => (
          <button type="button" key={entry.id} className="desk-project" onClick={() => onOpen({ section: 'projects', entryId: entry.id })}>
            <span aria-hidden="true" className={`desk-project__art desk-project__art--${entry.previewKind}`} />
            <span><strong>{entry.title}</strong><small>{entry.tags?.slice(0, 2).join(' · ')}</small></span>
            <span aria-hidden="true">↗</span>
          </button>
        ))}
      </div>
    </section>
  )
}

export function NotesCards({ onOpen, onNavigateSection, portrait }: ExhibitCallbacks & { portrait: boolean }) {
  const pages = [null, ...content.notes]
  const rows = portrait ? [pages.slice(0, 3), pages.slice(3)] : [pages]
  return (
    <section className="notes-cards" aria-label="开发手记" data-portrait={portrait || undefined}>
      {rows.map((row, rowIndex) => (
        <div className="diary-row" key={rowIndex}>
          <svg className="diary-cord" viewBox="0 0 960 54" preserveAspectRatio="none" aria-hidden="true">
            <path d="M 6 8 Q 480 61 954 8" fill="none" stroke="currentColor" strokeWidth="3.5" />
            <circle cx="6" cy="8" r="5" /><circle cx="954" cy="8" r="5" />
          </svg>
          {rowIndex === 0 && (
            <button type="button" className="paper-section-link" onClick={() => onNavigateSection('notes')}>
              全部笔记 →
            </button>
          )}
          <div className="diary-pages">
            {row.map((note, index) => {
              const t = (index + 0.5) / row.length
              return (
                <button
                  type="button"
                  className="diary-page"
                  data-empty={!note || undefined}
                  key={note?.id ?? 'december'}
                  style={{ top: 106 * t * (1 - t) - 2 }}
                  onClick={() => onOpen(note ? { section: 'notes', entryId: note.id } : { section: 'notes', draft: true })}
                  aria-label={note ? `阅读笔记：${note.title}` : '十二月新笔记'}
                >
                  <span className="diary-page__date">{note?.period ?? '2026.12'}</span>
                  <strong>{note?.title ?? '这个月，写点什么？'}</strong>
                  <span className="diary-page__action">{note ? '翻开阅读 →' : '＋ 新笔记'}</span>
                </button>
              )
            })}
          </div>
          <ol className="diary-months" aria-label="月份时间轴">
            {row.map(note => (
              <li key={note?.id ?? 'december'} aria-current={!note ? 'date' : undefined}>
                {note ? note.period?.slice(-2) : '12'}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  )
}
