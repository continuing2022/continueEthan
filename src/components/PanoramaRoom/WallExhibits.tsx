import type { CardId } from '../../config/cards'
import { content, resumeProfile, type Entry } from '../../pages/content'

export interface ExhibitSelection {
  section: CardId
  entryId?: string
}

export function ProjectMiniPreview({ kind, interactive = false }: { kind?: Entry['previewKind']; interactive?: boolean }) {
  if (kind === 'shelf') {
    return (
      <div className="mini-site mini-site--shelf" data-interactive={interactive || undefined}>
        <div className="mini-site__chrome">
          <span className="mini-site__dots"><i /><i /><i /></span>
          <span className="mini-site__url">bookroom.continue.dev</span>
          <span className="mini-site__pill">12 本在读</span>
        </div>
        <div className="mini-shelf__body">
          <div className="mini-shelf__row">
            {[
              { c: '#4c7cb0', h: 56, t: '设计心理学' },
              { c: '#d88652', h: 64, t: '散步去' },
              { c: '#5f9a7c', h: 52, t: '阴翳礼赞' },
              { c: '#dfba68', h: 60, t: '造物有灵' },
              { c: '#7e73ad', h: 58, t: '色彩互动学' },
              { c: '#c76c68', h: 50, t: '慢读集' },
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
            <small>今日折角 · P.142</small>
            <p>“留一点空白给下午四点的阳光。”</p>
          </div>
        </div>
      </div>
    )
  }

  if (kind === 'timer') {
    return (
      <div className="mini-site mini-site--timer" data-interactive={interactive || undefined}>
        <div className="mini-site__chrome">
          <span className="mini-site__dots"><i /><i /><i /></span>
          <span className="mini-site__url">margin-timer.app</span>
          <span className="mini-site__pill">雨滴泛音</span>
        </div>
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
            <text x="60" y="59" textAnchor="middle" className="mini-timer__time">24:30</text>
            <text x="60" y="75" textAnchor="middle" className="mini-timer__sub">专注呼吸中</text>
          </svg>
          <div className="mini-timer__tags">
            <span>木风铃</span>
            <span>换气留白 30s</span>
          </div>
        </div>
      </div>
    )
  }

  // Default: 'map' — After-Rain Soundwalk Atlas
  return (
    <div className="mini-site mini-site--map" data-interactive={interactive || undefined}>
      <div className="mini-site__chrome">
        <span className="mini-site__dots"><i /><i /><i /></span>
        <span className="mini-site__url">rainwalk.continue.dev</span>
        <span className="mini-site__pill">3 个声场</span>
      </div>
      <div className="mini-map__body">
        <svg className="mini-map__svg" viewBox="0 0 260 124" aria-hidden="true">
          <path d="M-10,95 Q65,65 130,84 T270,58" fill="none" stroke="rgba(74,134,184,0.22)" strokeWidth="14" />
          <path
            className="mini-map__trail"
            d="M24,96 C68,42 118,102 162,56 S218,38 238,52"
            fill="none"
            stroke="#2f6699"
            strokeWidth="2.5"
            strokeDasharray="5 4"
          />
          {[
            { x: 46, y: 78, label: '梧桐雨檐' },
            { x: 138, y: 74, label: '旧书店前' },
            { x: 214, y: 44, label: '河岸晚风' },
          ].map((pt, i) => (
            <g key={pt.label} className="mini-map__pin" style={{ '--pin-delay': `${i * 0.45}s` } as React.CSSProperties}>
              <circle className="mini-map__ripple" cx={pt.x} cy={pt.y} r="13" fill="rgba(74,134,184,0.22)" />
              <circle cx={pt.x} cy={pt.y} r="5.2" fill="#e8a63f" stroke="#1b2f5e" strokeWidth="1.6" />
              <text x={pt.x} y={pt.y - 10} textAnchor="middle" fontSize="9.5" fill="#1b2f5e" fontWeight="600">
                {pt.label}
              </text>
            </g>
          ))}
        </svg>
        <div className="mini-map__wave">
          <i /><i /><i /><i /><i /><i />
          <span>正在播放：梧桐街角雨后采样</span>
        </div>
      </div>
    </div>
  )
}

export function ProjectFrameCard({
  entry,
  index,
  onOpen,
  onNavigateSection,
}: {
  entry: Entry
  index: number
  onOpen: (sel: ExhibitSelection) => void
  onNavigateSection: (section: CardId) => void
}) {
  return (
    <div className="wall-frame" data-frame-index={index}>
      <button
        type="button"
        className="wall-frame__surface"
        onClick={() => onOpen({ section: 'projects', entryId: entry.id })}
        aria-label={`查看项目：${entry.title}`}
      >
        <div className="wall-frame__spotlight" aria-hidden="true" />
        <div className="wall-frame__viewport">
          <ProjectMiniPreview kind={entry.previewKind} />
        </div>
        <div className="wall-frame__plaque">
          <div className="wall-frame__plaque-main">
            <span className="wall-frame__index">0{index + 1}</span>
            <div>
              <strong>{entry.title}</strong>
              <small>{entry.meta}</small>
            </div>
          </div>
          <span className="wall-frame__cta" onClick={(e) => {
            if (e.altKey) {
              e.stopPropagation()
              onNavigateSection('projects')
            }
          }}>
            点开检视 ↗
          </span>
        </div>
      </button>
    </div>
  )
}

export function ExperiencePinboard({
  onOpen,
  onNavigateSection,
}: {
  onOpen: (sel: ExhibitSelection) => void
  onNavigateSection: (section: CardId) => void
}) {
  const items = content.experience
  return (
    <div className="exp-board">
      <div className="exp-board__header">
        <div>
          <span className="exp-board__eyebrow">INTERNSHIP & WORK JOURNEY</span>
          <h2>实习与工作经历墙</h2>
        </div>
        <button
          type="button"
          className="exp-board__all-btn"
          onClick={() => onNavigateSection('experience')}
        >
          完整履历页 →
        </button>
      </div>

      <div className="exp-board__rail" aria-hidden="true">
        <span className="exp-board__line" />
      </div>

      <div className="exp-board__cards">
        {items.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            className="exp-badge"
            style={{ '--badge-tilt': `${idx === 0 ? -1.4 : idx === 1 ? 1.1 : -0.9}deg` } as React.CSSProperties}
            onClick={() => onOpen({ section: 'experience', entryId: item.id })}
          >
            <span className="exp-badge__pin" aria-hidden="true" />
            <span className="exp-badge__period">{item.period ?? item.meta}</span>
            <strong className="exp-badge__title">{item.title}</strong>
            <span className="exp-badge__role">{item.role ?? '前端研发'}</span>
            <p className="exp-badge__desc">{item.detail}</p>
            {item.tags && (
              <div className="exp-badge__tags">
                {item.tags.slice(0, 3).map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}

export function DeskResumeSheet({
  onOpen,
  onNavigateSection,
}: {
  onOpen: (sel: ExhibitSelection) => void
  onNavigateSection: (section: CardId) => void
}) {
  return (
    <div className="desk-resume">
      <button
        type="button"
        className="desk-resume__sheet"
        onClick={() => onOpen({ section: 'resume', entryId: 'resume-overview' })}
        aria-label="展开桌面个人简历夹"
      >
        <div className="desk-resume__clip" aria-hidden="true" />
        <div className="desk-resume__top">
          <div>
            <span className="desk-resume__tag">CURRICULUM VITAE</span>
            <h2>{resumeProfile.name}</h2>
            <p className="desk-resume__role">{resumeProfile.role}</p>
          </div>
          <span className="desk-resume__status">OPEN · 2026</span>
        </div>

        <p className="desk-resume__summary">{resumeProfile.summary}</p>

        <div className="desk-resume__skills">
          {resumeProfile.skillGroups[0].items.concat(resumeProfile.skillGroups[1].items.slice(0, 2)).map((skill) => (
            <span key={skill}>{skill}</span>
          ))}
        </div>

        <div className="desk-resume__footer">
          <span>{resumeProfile.education.school}</span>
          <strong>点击翻阅完整简历 ↗</strong>
        </div>
      </button>

      <button
        type="button"
        className="desk-resume__sublink"
        onClick={() => onNavigateSection('resume')}
      >
        打开独立简历页 (/resume) →
      </button>
    </div>
  )
}

export function DeskMonitorWidget({ onOpen }: { onOpen: (sel: ExhibitSelection) => void }) {
  return (
    <button
      type="button"
      className="desk-monitor"
      onClick={() => onOpen({ section: 'resume', entryId: 'resume-skills' })}
      aria-label="查看技能栈与工程方向"
    >
      <div className="desk-monitor__bar">
        <span className="desk-monitor__dot" />
        <span>ethan@studio:~/skills</span>
      </div>
      <div className="desk-monitor__grid">
        {resumeProfile.skillGroups.map((g) => (
          <div key={g.label} className="desk-monitor__row">
            <small>{g.label}</small>
            <p>{g.items.join(' · ')}</p>
          </div>
        ))}
      </div>
      <span className="desk-monitor__hint">点击查看技术栈详情 →</span>
    </button>
  )
}

export function NotesSketchBoard({
  onOpen,
  onNavigateSection,
}: {
  onOpen: (sel: ExhibitSelection) => void
  onNavigateSection: (section: CardId) => void
}) {
  const items = content.notes
  return (
    <div className="notes-board">
      <div className="notes-board__header">
        <div>
          <span className="notes-board__eyebrow">FIELD NOTES & SKETCHBOOK</span>
          <h2>日常思考与开发手记</h2>
        </div>
        <button
          type="button"
          className="notes-board__all-btn"
          onClick={() => onNavigateSection('notes')}
        >
          全部笔记 →
        </button>
      </div>

      <div className="notes-board__grid">
        {items.map((note, idx) => (
          <button
            key={note.id}
            type="button"
            className="note-card"
            style={{ '--note-rot': `${idx === 0 ? -1.6 : idx === 1 ? 1.2 : -0.8}deg` } as React.CSSProperties}
            onClick={() => onOpen({ section: 'notes', entryId: note.id })}
          >
            <span className="note-card__tape" aria-hidden="true" />
            <span className="note-card__meta">{note.meta}</span>
            <strong>{note.title}</strong>
            <p>{note.detail}</p>
            <span className="note-card__read">翻开阅读 ↗</span>
          </button>
        ))}
      </div>
    </div>
  )
}
