import { useEffect, useRef, useState } from 'react'
import { cards, type CardId } from '../../config/cards'
import { content, resumeProfile, type Entry } from '../../pages/content'
import { ProjectMiniPreview, type ExhibitSelection } from './WallExhibits'

function InteractiveProjectStage({ entry }: { entry: Entry }) {
  const [activeSpot, setActiveSpot] = useState(0)
  const [timerRunning, setTimerRunning] = useState(true)
  const [secondsLeft, setSecondsLeft] = useState(24 * 60 + 30)

  useEffect(() => {
    if (entry.previewKind !== 'timer' || !timerRunning) return
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 25 * 60))
    }, 1000)
    return () => window.clearInterval(id)
  }, [entry.previewKind, timerRunning])

  if (entry.previewKind === 'map') {
    const spots = [
      { name: '梧桐雨檐 · 17:40', desc: '细雨顺着老洋房铁皮檐滴落，远处有自行车铃声经过。' },
      { name: '旧书店前 · 18:05', desc: '木门风铃轻响，翻书页与街面潮湿车轮声交叠。' },
      { name: '河岸晚风 · 18:32', desc: '雨停后的水面微澜，树叶沙沙与偶发的夜鸟鸣叫。' },
    ]
    return (
      <div className="inspector-demo">
        <ProjectMiniPreview kind="map" interactive />
        <div className="inspector-demo__controls">
          {spots.map((s, idx) => (
            <button
              key={s.name}
              type="button"
              className="inspector-chip"
              data-active={activeSpot === idx || undefined}
              onClick={() => setActiveSpot(idx)}
            >
              {s.name}
            </button>
          ))}
        </div>
        <p className="inspector-demo__caption">{spots[activeSpot].desc}</p>
      </div>
    )
  }

  if (entry.previewKind === 'shelf') {
    const books = [
      { name: '《设计心理学》', note: '好的空间暗示不需要说明书，门把手本身就在邀请你推或拉。' },
      { name: '《散步去》', note: '在熟悉的街区故意拐进没走过的小巷，世界立刻恢复了陌生的新鲜感。' },
      { name: '《阴翳礼赞》', note: '光并不是越亮越好，柔和的明暗过渡才让木头与纸张有了温度。' },
    ]
    return (
      <div className="inspector-demo">
        <ProjectMiniPreview kind="shelf" interactive />
        <div className="inspector-demo__controls">
          {books.map((b, idx) => (
            <button
              key={b.name}
              type="button"
              className="inspector-chip"
              data-active={activeSpot === idx || undefined}
              onClick={() => setActiveSpot(idx)}
            >
              {b.name}
            </button>
          ))}
        </div>
        <p className="inspector-demo__caption">折角摘录：{books[activeSpot].note}</p>
      </div>
    )
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const ss = String(secondsLeft % 60).padStart(2, '0')
  return (
    <div className="inspector-demo">
      <ProjectMiniPreview kind="timer" interactive />
      <div className="inspector-demo__controls">
        <button
          type="button"
          className="inspector-chip"
          data-active={timerRunning || undefined}
          onClick={() => setTimerRunning((v) => !v)}
        >
          {timerRunning ? `暂停计时 (${mm}:${ss})` : `继续计时 (${mm}:${ss})`}
        </button>
        <button
          type="button"
          className="inspector-chip"
          onClick={() => setSecondsLeft(25 * 60)}
        >
          重置 25:00
        </button>
      </div>
    </div>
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
  onNavigateSection: (section: CardId) => void
}) {
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!selection) return
    closeBtnRef.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selection, onClose])

  if (!selection) return null

  const { section, entryId } = selection
  const list = content[section]
  const activeIndex = Math.max(
    0,
    list.findIndex((item) => item.id === entryId),
  )
  const activeEntry = list[activeIndex] ?? list[0]
  const sectionMeta = cards[section]

  return (
    <div
      className="exhibit-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exhibit-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="exhibit-modal">
        <header className="exhibit-modal__header">
          <div>
            <span className="exhibit-modal__section">{sectionMeta.title} · {sectionMeta.caption}</span>
            <h2 id="exhibit-modal-title">{activeEntry.title}</h2>
            <p className="exhibit-modal__meta">{activeEntry.meta}</p>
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

        {/* Item Switcher Tabs within this room zone */}
        <div className="exhibit-modal__tabs" role="tablist" aria-label={`${sectionMeta.title}条目切换`}>
          {list.map((item) => {
            const selected = item.id === activeEntry.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                className="exhibit-modal__tab"
                data-selected={selected || undefined}
                onClick={() => onSelect({ section, entryId: item.id })}
              >
                {item.title}
              </button>
            )
          })}
        </div>

        <div className="exhibit-modal__body">
          {section === 'projects' && <InteractiveProjectStage entry={activeEntry} />}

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
                <span>{resumeProfile.email}</span>
                <span>{resumeProfile.github}</span>
                <span>{resumeProfile.status}</span>
              </div>
            </div>
          )}

          <p className="exhibit-modal__detail">{activeEntry.detail}</p>

          {activeEntry.highlights && activeEntry.highlights.length > 0 && (
            <div className="exhibit-modal__highlights">
              <h3>核心亮点 / 要点（示例数据，可在 content.ts 替换）</h3>
              <ul>
                {activeEntry.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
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
            onClick={() => onNavigateSection(section)}
          >
            打开完整「{sectionMeta.title}」页面 →
          </button>
        </footer>
      </div>
    </div>
  )
}
