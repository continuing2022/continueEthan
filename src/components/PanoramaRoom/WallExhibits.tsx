import type { CardId } from '../../config/cards'
import { content, resumeProfile, type Entry } from '../../pages/content'

export interface ExhibitSelection {
  section: CardId
  entryId?: string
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

export function DeskResumeSheet({ onOpen, onNavigateSection }: ExhibitCallbacks) {
  return (
    <div className="desk-resume paper-card">
      <button
        type="button"
        className="desk-resume__sheet"
        onClick={() => onOpen({ section: 'resume', entryId: 'resume-overview' })}
        aria-label="翻阅个人简历"
      >
        <span className="desk-paper-label">个人简历</span>
        <strong className="desk-resume__name">{resumeProfile.name}</strong>
        <span className="desk-resume__role">{resumeProfile.role}</span>
        <span className="desk-resume__summary">{resumeProfile.summary}</span>
      </button>
      <button
        type="button"
        className="desk-resume__sublink"
        onClick={() => onNavigateSection('resume')}
      >
        完整简历 →
      </button>
    </div>
  )
}

export function DeskSkillsCard({ onOpen }: { onOpen: ExhibitCallbacks['onOpen'] }) {
  return (
    <button
      type="button"
      className="desk-skills desk-monitor-screen"
      onClick={() => onOpen({ section: 'resume', entryId: 'resume-skills' })}
      aria-label="查看显示器上的技术栈与工程方向"
    >
      <span className="desk-monitor-screen__bar">
        <span className="desk-monitor-screen__dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="desk-monitor-screen__title">ethan@studio:~/skills</span>
        <span className="desk-monitor-screen__status">● LIVE</span>
      </span>
      <span className="desk-monitor-screen__body">
        {resumeProfile.skillGroups.map(group => (
          <span className="desk-monitor-screen__row" key={group.label}>
            <strong>{group.label}</strong>
            <small>{group.items.slice(0, 3).join(' · ')}</small>
          </span>
        ))}
      </span>
      <span className="desk-monitor-screen__footer">点击展开技术栈与工程详情 ↗</span>
    </button>
  )
}

export function NotesCards({ onOpen, onNavigateSection }: ExhibitCallbacks) {
  return (
    <section className="notes-cards" aria-label="开发手记">
      <div className="paper-card-row">
        {content.notes.map(note => (
          <button
            type="button"
            className="paper-card wall-paper-card"
            key={note.id}
            onClick={() => onOpen({ section: 'notes', entryId: note.id })}
            aria-label={`阅读笔记：${note.title}`}
          >
            <span className="wall-paper-card__meta">{note.period ?? note.meta}</span>
            <strong>{note.title}</strong>
            <span className="wall-paper-card__cta" aria-hidden="true">翻开阅读 →</span>
          </button>
        ))}
      </div>
      <button type="button" className="paper-section-link" onClick={() => onNavigateSection('notes')}>
        全部笔记 →
      </button>
    </section>
  )
}
