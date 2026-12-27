import { useEffect, useRef, useState } from 'react'
import { DeskDesktop } from './DeskDesktop'
import { CityPostcard } from './CityPostcard'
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
      <svg className="experience-timeline__cord" viewBox="0 0 1340 54" aria-hidden="true">
        <defs>
          <radialGradient id="postcard-glow">
            <stop stopColor="#ffe190" stopOpacity=".96" />
            <stop offset=".42" stopColor="#ffa933" stopOpacity=".45" />
            <stop offset="1" stopColor="#ff9f30" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d="M15 12 Q670 66 1325 12" fill="none" stroke="currentColor" strokeWidth="5" />
        <g fill="#ecad51" stroke="currentColor" strokeWidth="4">
          <circle cx="15" cy="12" r="10" /><circle cx="1325" cy="12" r="10" />
        </g>
        {[0.07, 0.28, 0.39, 0.61, 0.72, 0.93].map(t => (
          <g key={t} className="experience-timeline__bulb" transform={`translate(${15 + 1310 * t} ${12 + 108 * t * (1 - t)})`}>
            <circle r="100" fill="url(#postcard-glow)" />
            <circle r="10" fill="#fffad2" stroke="#ffca48" strokeWidth="3" />
          </g>
        ))}
      </svg>
      <ol className="experience-timeline__entries" aria-label="经历起止月份">
        {timelineEntries.map(item => (
          <li key={item.id} data-current={item.current || undefined}>
            <button
              type="button"
              className="experience-timeline__entry"
              onClick={() => onOpen({ section: 'experience', entryId: item.id })}
              aria-label={`查看经历：${item.title}`}
              aria-describedby={`experience-period-${item.id}`}
            >
              <CityPostcard id={item.id} />
              <span className="experience-timeline__period" id={`experience-period-${item.id}`}>{item.period ?? item.meta}</span>
              <strong>{item.shortTitle ?? item.title}</strong>
              <span className="experience-timeline__role">{item.role}</span>
              <span className="experience-timeline__summary">{item.detail}</span>
              <svg className="experience-timeline__arrow" viewBox="0 0 44 44" aria-hidden="true">
                <circle cx="22" cy="22" r="20" fill="var(--accent)" stroke="currentColor" strokeWidth="3" />
                <path d="M13 22H31M23 14L31 22L23 30" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </svg>
            </button>
          </li>
        ))}
      </ol>
      <footer className="experience-timeline__footer">
        <h2 id="experience-timeline-title">
          <svg viewBox="0 0 78 70" aria-hidden="true" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
            <path d="M25 19V12Q25 5 31 5H47Q53 5 53 12V19" fill="none" />
            <rect x="4" y="16" width="70" height="48" rx="10" fill="#ec674d" />
            <path d="M5 33Q39 48 73 33M17 17V63M61 17V63" fill="none" />
            <rect x="30" y="35" width="18" height="13" rx="3" fill="#ffdc67" />
          </svg>
          实习与工作
        </h2>
        <svg className="experience-timeline__route" viewBox="0 0 630 90" aria-hidden="true">
          <path d="M10 52C124 -6 158 92 268 58C377 25 275 -21 268 29C261 79 398 87 495 38" fill="none"
            stroke="currentColor" strokeWidth="5" strokeDasharray="12 15" strokeLinecap="round" />
          <g stroke="currentColor" strokeWidth="4.5" strokeLinejoin="round">
            <path fill="#fffaf0" d="M513 32L617 9L568 81L550 53Z" />
            <path fill="#79bde8" d="M550 53L617 9L541 42L530 70Z" />
            <path fill="#e15e44" d="M530 70L550 53L557 64Z" />
          </g>
        </svg>
        <button type="button" onClick={() => onNavigateSection('experience')}>完整履历 ↗</button>
      </footer>
    </section>
  )
}

export function DeskResumeSheet({ onNavigateSection }: Pick<ExhibitCallbacks, 'onNavigateSection'>) {
  return (
    <button type="button" className="desk-surface desk-sheet" onClick={() => onNavigateSection('resume')} aria-label="查看完整简历">
      <span className="desk-sheet__heading">一页简历</span>
      <strong className="desk-sheet__name">{resumeProfile.name}</strong>
      <span className="desk-sheet__intro">{resumeProfile.role}</span>
      <span className="desk-sheet__row"><b>经历</b>{resumeProfile.education.school} · {content.experience.length} 段实习</span>
      <span className="desk-sheet__row"><b>项目</b>{content.projects[0].title}等 {content.projects.length} 项</span>
      <span className="desk-sheet__row"><b>技能</b>{resumeProfile.skillGroups[0].items.slice(0, 2).join(' · ')}</span>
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
      aria-label={gameActive ? '游戏面板' : '电脑桌面'}
      data-mode={gameActive ? 'game' : 'desktop'}
    >
      {gameActive ? (
        <div className="desk-game">
          <header className="desk-game__bar">
            <div className="desk-game__meta">
              <h2>星辉闯关</h2>
              <span>屏幕内直接开玩 · A/D 移动 · Space 跳跃</span>
            </div>
            <div className="desk-game__actions">
              <button type="button" className="desk-game__btn" onClick={() => {
                onGameFocusChange(false)
                onGameActiveChange(false)
              }}>返回桌面</button>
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
        <DeskDesktop onOpen={onOpen} onGame={() => {
          onGameActiveChange(true)
          onGameFocusChange(true)
          window.requestAnimationFrame(() => iframeRef.current?.focus())
        }} />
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
