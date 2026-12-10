import { useEffect, useRef, useState } from 'react'
import type { CardId } from '../../config/cards'
import { content, resumeProfile } from '../../pages/content'

export interface ExhibitSelection {
  section: CardId
  entryId?: string
  draft?: boolean
}

interface ExhibitCallbacks {
  onOpen: (sel: ExhibitSelection) => void
  onNavigateSection: (section: CardId, entryId?: string) => void
}

const timelineEntries = content.experience.slice(0, 3).reverse()

export function ExperienceTimeline({ onOpen, onNavigateSection }: ExhibitCallbacks) {
  return (
    <section className="experience-timeline" aria-labelledby="experience-timeline-title">
      <svg className="experience-timeline__cord" viewBox="0 0 960 54" preserveAspectRatio="none" aria-hidden="true">
        <path d="M 6 8 Q 480 55 954 8" fill="none" stroke="currentColor" strokeWidth="4" />
        <circle cx="6" cy="8" r="5" /><circle cx="954" cy="8" r="5" />
      </svg>
      <ol className="experience-timeline__entries" aria-label="经历起止月份">
        {timelineEntries.map(item => (
          <li key={item.id} data-current={item.current || undefined}>
            <button
              type="button"
              className="experience-timeline__entry sticker-edge"
              onClick={() => onOpen({ section: 'experience', entryId: item.id })}
              aria-label={`查看经历：${item.title}`}
              aria-describedby={`experience-period-${item.id}`}
            >
              <span className="experience-timeline__period" id={`experience-period-${item.id}`}>{item.period ?? item.meta}</span>
              {item.current && <span className="sticker-pill experience-timeline__current">现在</span>}
              <strong>{item.shortTitle ?? item.title}</strong>
              <span className="sticker-pill experience-timeline__role">{item.role}</span>
              <span className="experience-timeline__summary">{item.detail}</span>
            </button>
            <span className="experience-timeline__star" aria-hidden="true" />
          </li>
        ))}
      </ol>
      <footer className="experience-timeline__footer">
        <h2 id="experience-timeline-title">实习与工作</h2>
        <button type="button" className="sticker-action sticker-edge" onClick={() => onNavigateSection('experience')}>完整履历 ↗</button>
      </footer>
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

export const DESK_GAME_URL = 'https://continuing2022.github.io/Stomplike/'
export const DESK_GAME_TITLE = '跃迁王国：星辉闯关'

export function DeskProjectPanel({
  onOpen,
  gameActive,
  gameFocused,
  suspendInlineGame,
  onGameActiveChange,
  onGameFocusChange,
  onOpenFallbackFullscreen,
  onNativeFullscreenChange,
}: {
  onOpen: (sel: ExhibitSelection) => void
  gameActive: boolean
  gameFocused: boolean
  suspendInlineGame: boolean
  onGameActiveChange: (active: boolean) => void
  onGameFocusChange: (focused: boolean) => void
  onOpenFallbackFullscreen: () => void
  onNativeFullscreenChange: (active: boolean) => void
}) {
  const stageRef = useRef<HTMLDivElement>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [gameLoaded, setGameLoaded] = useState(false)
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false)

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(stageRef.current && document.fullscreenElement === stageRef.current)
      setIsNativeFullscreen(active)
      onNativeFullscreenChange(active)
      if (active) {
        window.requestAnimationFrame(() => iframeRef.current?.focus())
      }
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [onNativeFullscreenChange])

  useEffect(() => {
    if (!gameActive) {
      setGameLoaded(false)
      if (stageRef.current && document.fullscreenElement === stageRef.current) {
        void document.exitFullscreen?.().catch(() => {})
      }
    }
  }, [gameActive])

  async function handleEnterFullscreen() {
    const el = stageRef.current
    if (el && typeof el.requestFullscreen === 'function') {
      try {
        await el.requestFullscreen()
        window.requestAnimationFrame(() => iframeRef.current?.focus())
        return
      } catch {
        // Fall through to full-viewport overlay fallback when Fullscreen API is unavailable
      }
    }
    onOpenFallbackFullscreen()
  }

  function handleExitNativeFullscreen() {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {})
    }
  }

  return (
    <section
      className="desk-surface desk-panel"
      aria-label={gameActive ? '游戏面板' : '项目面板'}
      data-mode={gameActive ? 'game' : 'projects'}
    >
      <nav aria-label="书桌菜单">
        <strong>~/ethan</strong>
        <button
          type="button"
          data-active={!gameActive || undefined}
          aria-current={!gameActive ? 'page' : undefined}
          onClick={() => {
            if (gameActive) {
              onGameActiveChange(false)
              onGameFocusChange(false)
            } else {
              onOpen({ section: 'projects' })
            }
          }}
        >
          项目
        </button>
        <button type="button" onClick={() => onOpen({ section: 'resume' })}>简历</button>
        <button type="button" onClick={() => onOpen({ section: 'notes' })}>笔记</button>
        <button
          type="button"
          data-active={gameActive || undefined}
          aria-current={gameActive ? 'page' : undefined}
          onClick={() => {
            onGameActiveChange(true)
            onGameFocusChange(true)
            window.requestAnimationFrame(() => iframeRef.current?.focus())
          }}
        >
          游戏
        </button>
      </nav>

      {gameActive ? (
        <div className="desk-game">
          <header className="desk-game__bar">
            <div className="desk-game__meta">
              <h2>星辉闯关</h2>
              <span>屏幕内直接开玩 · A/D 移动 · Space 跳跃</span>
            </div>
            <div className="desk-game__actions">
              <button
                type="button"
                className="desk-game__btn"
                onClick={() => onGameFocusChange(!gameFocused)}
                title={gameFocused ? '拉远回到房间全景视角' : '拉近聚焦显示屏'}
              >
                {gameFocused ? '拉远视角' : '聚焦屏幕'}
              </button>
              <button
                type="button"
                className="desk-game__btn desk-game__btn--primary"
                onClick={() => void handleEnterFullscreen()}
                title="全屏游玩（按 ESC 退出）"
              >
                ⛶ 全屏游玩
              </button>
            </div>
          </header>

          <div
            ref={stageRef}
            className="desk-game__stage"
            data-fullscreen={isNativeFullscreen || undefined}
          >
            {isNativeFullscreen && (
              <div className="desk-game__fs-bar">
                <span className="desk-game__fs-title">🎮 {DESK_GAME_TITLE}</span>
                <div className="desk-game__fs-right">
                  <span className="desk-game__fs-hint">按 <kbd>ESC</kbd> 退出全屏</span>
                  <button
                    type="button"
                    className="desk-game__fs-exit"
                    onClick={handleExitNativeFullscreen}
                  >
                    退出全屏
                  </button>
                </div>
              </div>
            )}

            <div className="desk-game__viewport">
              {!suspendInlineGame ? (
                <>
                  {!gameLoaded && (
                    <div className="desk-game__loading" role="status" aria-live="polite">
                      正在载入《{DESK_GAME_TITLE}》…
                    </div>
                  )}
                  <iframe
                    ref={iframeRef}
                    className="desk-game__frame"
                    src={DESK_GAME_URL}
                    title={DESK_GAME_TITLE}
                    allow="autoplay; fullscreen; gamepad"
                    allowFullScreen
                    onLoad={() => {
                      setGameLoaded(true)
                      iframeRef.current?.focus()
                    }}
                  />
                </>
              ) : (
                <div className="desk-game__loading">全屏游玩中…</div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="desk-panel__list">
          <h2>项目面板</h2>
          {content.projects.map(entry => (
            <button type="button" key={entry.id} className="desk-project" onClick={() => onOpen({ section: 'projects', entryId: entry.id })}>
              <span aria-hidden="true" className="desk-project__art" style={{ backgroundColor: entry.accent }} />
              <span><strong>{entry.title}</strong><small>{entry.tags?.slice(0, 2).join(' · ')}</small></span>
              <span aria-hidden="true">↗</span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

export function GameFullscreenOverlay({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!open) {
      setLoaded(false)
      return
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="game-fullscreen-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={DESK_GAME_TITLE}
    >
      <div className="desk-game__fs-bar">
        <span className="desk-game__fs-title">🎮 {DESK_GAME_TITLE}</span>
        <div className="desk-game__fs-right">
          <span className="desk-game__fs-hint">按 <kbd>ESC</kbd> 退出全屏</span>
          <button
            type="button"
            className="desk-game__fs-exit"
            onClick={onClose}
          >
            退出全屏
          </button>
        </div>
      </div>
      <div className="desk-game__viewport">
        {!loaded && (
          <div className="desk-game__loading" role="status" aria-live="polite">
            正在载入《{DESK_GAME_TITLE}》…
          </div>
        )}
        <iframe
          ref={iframeRef}
          className="desk-game__frame"
          src={DESK_GAME_URL}
          title={DESK_GAME_TITLE}
          allow="autoplay; fullscreen; gamepad"
          allowFullScreen
          onLoad={() => {
            setLoaded(true)
            iframeRef.current?.focus()
          }}
        />
      </div>
    </div>
  )
}
