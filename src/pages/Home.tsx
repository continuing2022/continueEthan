import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CompanionChat } from '../components/PanoramaRoom/CompanionChat'
import { CompassDock, TimeLightingControls } from '../components/PanoramaRoom/CompassDock'
import { LifePropKeys } from '../components/PanoramaRoom/life/LifePropKeys'
import { lifeKeys, lifeTuning, type LifePropId } from '../components/PanoramaRoom/life/params'
import { ExhibitModal } from '../components/PanoramaRoom/ExhibitModal'
import type { InteractivePropId } from '../components/PanoramaRoom/buildRoomScene'
import {
  loadSavedRoomView,
  saveRoomView,
  turnDistance,
} from '../components/PanoramaRoom/panoramaMath'
import type { PanoramaStageHandle } from '../components/PanoramaRoom/PanoramaStage'
import { isFirstRoomVisit, RoomEntrance } from '../components/PanoramaRoom/RoomEntrance'
import {
  createWindowWind,
  playLampSwitch,
  playSoftChime,
} from '../components/PanoramaRoom/sound'
import { GameFullscreenOverlay, type ExhibitSelection } from '../components/PanoramaRoom/WallExhibits'
import { SiteBrand } from '../components/Theme/Theme'
import { cardList, type CardId } from '../config/cards'
import {
  detectTimePeriod,
  lightingThemes,
  roomZones,
  type LightingMode,
  type TimePeriod,
} from '../config/roomZones'
import { useMediaQuery } from '../hooks/useMediaQuery'
import {
  streamCompanionReply,
  type ChatMessage,
  type CompanionMood,
  type CompanionRoomAction,
} from '../services/companionApi'
import { content } from './content'
import { NotesStatus, usePublishedNotes } from '../components/PublishedNotes'

const PanoramaStage = lazy(() =>
  import('../components/PanoramaRoom/PanoramaStage').then((m) => ({ default: m.PanoramaStage })),
)

// A failed scene chunk or renderer can still hand off to the static room guide.
class RoomStageBoundary extends Component<{ onUnavailable: () => void; children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onUnavailable() }
  render() { return this.state.failed ? null : this.props.children }
}

const CYCLE_ORDER: readonly TimePeriod[] = ['morning', 'afternoon', 'night']
const BOY_VIEW = { yaw: -129, pitch: -13 } as const
const LIGHTING_STORAGE_KEY = 'continue-lighting-mode-v1'
const TOUCH_HINT_DISMISSED_KEY = 'continue-touch-hint-v1'

function detectWebGL2(): boolean {
  if (typeof document === 'undefined') return true
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2', { alpha: false })
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

function loadSavedLightingMode(): LightingMode {
  try {
    const saved = localStorage.getItem(LIGHTING_STORAGE_KEY)
    if (saved === 'auto' || saved === 'morning' || saved === 'afternoon' || saved === 'night') {
      return saved
    }
  } catch {
    // Ignore storage errors in private mode
  }
  return 'auto'
}

function createWelcomeMessage(): ChatMessage {
  return {
    id: 'welcome-0',
    role: 'assistant',
    content:
      '唔…醒啦 👋 欢迎来到 Ethan 的小房间！你可以点下方快捷话题，或者直接问我他的项目、经历、简历，也能让我带你转头看墙面、调灯光、听风铃。',
    createdAt: Date.now(),
  }
}

export function Home({ returnFrom = null }: { returnFrom?: CardId | null }) {
  const { notes } = usePublishedNotes()
  const navigate = useNavigate()
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const isTouchViewport = useMediaQuery('(hover: none), (pointer: coarse), (max-width: 760px)')
  const stageRef = useRef<PanoramaStageHandle>(null)

  const initialAngles = useMemo(() => {
    const saved = loadSavedRoomView()
    if (saved) return saved
    const zone = roomZones.find((zone) => zone.id === (returnFrom ?? 'projects')) ?? roomZones[0]
    return { yaw: zone.yaw, pitch: zone.pitch }
  }, [returnFrom])

  const [yaw, setYaw] = useState(initialAngles.yaw)
  const [lightingMode, setLightingModeState] = useState<LightingMode>(loadSavedLightingMode)
  const [clockPeriod, setClockPeriod] = useState<TimePeriod>(() => detectTimePeriod())
  const [selection, setSelection] = useState<ExhibitSelection | null>(null)
  const [gameActive, setGameActive] = useState(false)
  const [gameFocused, setGameFocused] = useState(false)
  const [gameFallbackFullscreen, setGameFallbackFullscreen] = useState(false)
  const [gameNativeFullscreen, setGameNativeFullscreen] = useState(false)
  const [stageStatus, setStageStatus] = useState<'loading' | 'ready' | 'unavailable'>(() =>
    detectWebGL2() ? 'loading' : 'unavailable',
  )
  const webglAvailable = stageStatus !== 'unavailable'
  const [showEntrance, setShowEntrance] = useState(isFirstRoomVisit)
  const replayRef = useRef<HTMLButtonElement>(null)
  const restoreReplayFocus = useRef(false)
  const finishEntrance = useCallback(() => setShowEntrance(false), [])
  useEffect(() => {
    if (!showEntrance && restoreReplayFocus.current) {
      restoreReplayFocus.current = false
      replayRef.current?.focus({ preventScroll: true })
    }
  }, [showEntrance])
  const handleStageStatus = useCallback((available: boolean) => setStageStatus(available ? 'ready' : 'unavailable'), [])
  const [companionLine, setCompanionLine] = useState<string | null>(null)
  const [companionMood, setCompanionMood] = useState<CompanionMood>('sleeping')
  const [chatOpen, setChatOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createWelcomeMessage()])
  const [streamingText, setStreamingText] = useState<string | null>(null)
  const [chatBusy, setChatBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [radioPlaying, setRadioPlaying] = useState(false)
  const [touchHintVisible, setTouchHintVisible] = useState(() => {
    try {
      return !sessionStorage.getItem(TOUCH_HINT_DISMISSED_KEY)
    } catch {
      return true
    }
  })

  const companionTimer = useRef<number | undefined>(undefined)
  const toastTimer = useRef<number | undefined>(undefined)
  const doorTimer = useRef<number | undefined>(undefined)
  const streamAbortRef = useRef<AbortController | null>(null)
  const wind = useMemo(createWindowWind, [])

  const effectivePeriod: TimePeriod = lightingMode === 'auto' ? clockPeriod : lightingMode

  const setLightingMode = useCallback((next: LightingMode) => {
    setLightingModeState(next)
    try {
      localStorage.setItem(LIGHTING_STORAGE_KEY, next)
    } catch {
      // Ignore storage errors
    }
  }, [])

  const dismissTouchHint = useCallback(() => {
    setTouchHintVisible(false)
    try {
      sessionStorage.setItem(TOUCH_HINT_DISMISSED_KEY, '1')
    } catch {
      // Ignore storage errors
    }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockPeriod(detectTimePeriod())
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    return () => {
      streamAbortRef.current?.abort()
      wind.stop()
      window.clearTimeout(companionTimer.current)
      window.clearTimeout(toastTimer.current)
      window.clearTimeout(doorTimer.current)
    }
  }, [wind])

  useEffect(() => {
    wind.setNight(effectivePeriod === 'night')
  }, [wind, effectivePeriod])

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2800)
  }, [])

  const setRadioState = useCallback(
    (forcePlay?: boolean) => {
      const currently = wind.isPlaying()
      if (typeof forcePlay === 'boolean' && forcePlay === currently) return
      const next = wind.toggle()
      setRadioPlaying(next)
      showToast(next ? '窗边的风铃已开启' : currently ? '风铃已静音' : '当前浏览器无法播放风铃')
    },
    [showToast, wind],
  )

  const handleToggleRadio = useCallback(() => {
    setRadioState()
  }, [setRadioState])

  const cycleLampMood = useCallback(() => {
    playLampSwitch()
    const idx = CYCLE_ORDER.indexOf(effectivePeriod)
    const next = CYCLE_ORDER[(idx + 1) % CYCLE_ORDER.length]
    setLightingMode(next)
    showToast(`💡 已切换至「${lightingThemes[next].label}」氛围`)
  }, [effectivePeriod, setLightingMode, showToast])

  const focusCompanion = useCallback(() => {
    stageRef.current?.turnTo(BOY_VIEW.yaw, BOY_VIEW.pitch)
    stageRef.current?.nudgeCompanion()
  }, [])

  const openCompanionChat = useCallback(
    (turnCamera = true) => {
      playSoftChime()
      setCompanionLine(null)
      setCompanionMood((prev) => (prev === 'sleeping' ? 'idle' : prev))
      setChatOpen(true)
      if (turnCamera && webglAvailable) focusCompanion()
    },
    [focusCompanion, webglAvailable],
  )

  const handleOpenGameFallbackFullscreen = useCallback(() => {
    setChatOpen(false)
    setGameFallbackFullscreen(true)
  }, [])

  const handleNativeFullscreenChange = useCallback((active: boolean) => {
    setGameNativeFullscreen(active)
    if (active) setChatOpen(false)
  }, [])

  const handleOpenExhibit = useCallback((sel: ExhibitSelection, turnToSection = true) => {
    playSoftChime()
    const zone = roomZones.find((z) => z.id === sel.section)
    if (turnToSection && zone && webglAvailable) {
      setGameFocused(false)
      stageRef.current?.turnTo(zone.yaw, zone.pitch)
    }
    setSelection(sel)
  }, [webglAvailable])

  const executeRoomAction = useCallback(
    (action: CompanionRoomAction, fromChip = false) => {
      const compact = typeof window !== 'undefined' && window.innerWidth < 960
      if (action.type === 'turn_to_zone') {
        const zone = roomZones.find((z) => z.id === action.zone)
        if (!webglAvailable) {
          setChatOpen(false)
          const firstEntry = action.zone === 'notes' ? notes[0] : content[action.zone][0]
          setSelection({ section: action.zone, entryId: firstEntry?.id })
          return
        }
        if (zone) {
          stageRef.current?.turnTo(zone.yaw, zone.pitch)
          if (fromChip || compact) {
            setChatOpen(false)
            showToast(`已带你转向「${zone.label}」· 点右下角可继续聊`)
          }
        }
      } else if (action.type === 'TurnToCompanion') {
        focusCompanion()
      } else if (action.type === 'open_exhibit') {
        setChatOpen(false)
        handleOpenExhibit({ section: action.section, entryId: action.entryId })
      } else if (action.type === 'set_lighting') {
        playLampSwitch()
        setLightingMode(action.mode)
        const periodLabel = action.mode === 'auto' ? '跟随时间' : lightingThemes[action.mode].label
        if (fromChip && compact) setChatOpen(false)
        showToast(`💡 已切换至「${periodLabel}」光影`)
      } else if (action.type === 'toggle_radio') {
        setRadioState(action.play)
      } else if (action.type === 'spin_globe') {
        if (webglAvailable) {
          stageRef.current?.turnTo(165, -10)
          playSoftChime()
          stageRef.current?.spinGlobe()
          if (fromChip || compact) setChatOpen(false)
          showToast('🌍 地球仪轻轻转了一圈')
        }
      }
    },
    [focusCompanion, handleOpenExhibit, setLightingMode, setRadioState, showToast, webglAvailable, notes],
  )

  const handleSendChat = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || chatBusy) return

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        createdAt: Date.now(),
      }
      const nextHistory = [...messages, userMsg]
      setMessages(nextHistory)
      setChatBusy(true)
      setStreamingText('')
      setCompanionMood('thinking')
      stageRef.current?.nudgeCompanion()

      const controller = new AbortController()
      streamAbortRef.current = controller

      try {
        let firstTokenSeen = false
        const result = await streamCompanionReply({
          messages: nextHistory,
          context: {
            notes,
            currentPeriod: effectivePeriod,
            currentYaw: yaw,
            radioPlaying,
          },
          signal: controller.signal,
          onToken(_delta, fullText) {
            if (!firstTokenSeen) {
              firstTokenSeen = true
              setCompanionMood('talking')
            }
            setStreamingText(fullText)
          },
        })

        const assistantMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: result.content,
          createdAt: Date.now(),
          actions: result.autoActions,
          actionLabels: result.suggestedActions,
        }
        setMessages((prev) => [...prev, assistantMsg])
        setStreamingText(null)
        setChatBusy(false)
        setCompanionMood('idle')

        // Run any room actions triggered by the reply
        if (result.autoActions) {
          for (const act of result.autoActions) {
            executeRoomAction(act, false)
          }
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          setStreamingText((partial) => {
            if (partial && partial.trim()) {
              setMessages((prev) => [
                ...prev,
                {
                  id: `a-${Date.now()}`,
                  role: 'assistant',
                  content: `${partial}（已停止）`,
                  createdAt: Date.now(),
                },
              ])
            }
            return null
          })
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: `err-${Date.now()}`,
              role: 'assistant',
              content: `抱歉，对话接口刚刚开小差了（${(err as Error).message}），稍后再试一下吧～`,
              createdAt: Date.now(),
            },
          ])
          setStreamingText(null)
        }
        setChatBusy(false)
        setCompanionMood('idle')
      }
    },
    [chatBusy, effectivePeriod, executeRoomAction, messages, radioPlaying, yaw, notes],
  )

  const handleToggleCurtains = useCallback(() => {
    const eastZone = roomZones.find((z) => z.id === 'resume')
    const current = stageRef.current?.getAngles()
    if (eastZone && current && Math.abs(turnDistance(current.yaw, eastZone.yaw)) > 48) {
      stageRef.current?.turnTo(eastZone.yaw, eastZone.pitch)
    }
    const opened = stageRef.current?.toggleCurtains()
    if (typeof opened === 'boolean') {
      showToast(opened ? '🪟 窗帘已拉开' : '🪟 窗帘已合上')
    }
  }, [showToast])

  const handlePropTrigger = useCallback(
    (id: InteractivePropId) => {
      if (id === 'desk-lamp') {
        showToast(stageRef.current?.toggleDeskLamp() ? '台灯已调低' : '台灯已抬高')
        return
      }
      if (id === 'lamp' || id === 'shiro-lamp') {
        cycleLampMood()
        return
      }
      if (id === 'globe') {
        playSoftChime()
        stageRef.current?.spinGlobe()
        showToast('🌍 地球仪轻轻转了一圈 · 下一站想去哪里散步？')
        return
      }
      if (id === 'companion') {
        openCompanionChat(true)
        return
      }
      if (id === 'door') {
        const opening = stageRef.current?.toggleDoor() ?? false
        window.clearTimeout(doorTimer.current)
        if (!opening) {
          showToast('门轻轻合上了')
          return
        }
        doorTimer.current = window.setTimeout(() => {
          setSelection({ section: 'resume', entryId: 'resume-overview' })
          showToast('门开了，联系方式和简历在这里')
        }, lifeTuning.door.actionDelayMs)
        return
      }
      if (id === 'skate') {
        if (stageRef.current?.rollSkate()) showToast('🛹 滑出去，又自己滚回来')
      }
    },
    [cycleLampMood, openCompanionChat, showToast],
  )

  const triggerLife = useCallback((id: LifePropId, turn: boolean) => {
    if (turn) {
      const view = lifeTuning.views[id]
      stageRef.current?.turnTo(view.yaw, view.pitch)
    }
    handlePropTrigger(id)
  }, [handlePropTrigger])

  const handleViewChange = useCallback((nextYaw: number) => {
    setYaw(nextYaw)
    if (touchHintVisible && Math.abs(turnDistance(initialAngles.yaw, nextYaw)) > 8) {
      dismissTouchHint()
    }
  }, [dismissTouchHint, initialAngles.yaw, touchHintVisible])

  const handleNavigateSection = useCallback(
    (section: CardId, entryId?: string) => {
      const current = stageRef.current?.getAngles()
      if (current) saveRoomView(current.yaw, current.pitch)
      const hash = entryId ? `#${encodeURIComponent(entryId)}` : ''
      void navigate(`/${section}${hash}`, { state: { fromHome: true } })
    },
    [navigate],
  )

  // Keyboard arrow rotation, Escape chat close, C curtain toggle & 1-4 zone shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameFallbackFullscreen || gameNativeFullscreen || selection || showEntrance) return
      if (e.metaKey || e.ctrlKey || e.altKey) return

      // Allow Escape to close chat even while typing in the chat input
      if (e.key === 'Escape' && chatOpen) {
        e.preventDefault()
        setChatOpen(false)
        return
      }

      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable) return
      // Pause room hotkeys (like D for door or Arrow keys) while playing on the desk monitor
      if (gameFocused || (gameActive && target?.closest?.('.desk-panel'))) return

      if (!webglAvailable) return

      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        stageRef.current?.nudge(-18, 0)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        stageRef.current?.nudge(18, 0)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        stageRef.current?.nudge(0, 3)
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        stageRef.current?.nudge(0, -3)
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        const zone = roomZones[Number(e.key) - 1]
        if (zone) stageRef.current?.turnTo(zone.yaw, zone.pitch)
      } else if (e.key.toLowerCase() === 'c' && !e.repeat) {
        e.preventDefault()
        handleToggleCurtains()
      } else {
        const lifeKey = lifeKeys.find(item => item.key === e.key.toLowerCase())
        if (!lifeKey || e.repeat) return
        e.preventDefault()
        triggerLife(lifeKey.id, true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selection, showEntrance, chatOpen, webglAvailable, handleToggleCurtains, triggerLife, gameActive, gameFocused, gameFallbackFullscreen, gameNativeFullscreen])

  return (
    <main className="home-pano" data-period={webglAvailable ? effectivePeriod : 'afternoon'}>
      {showEntrance && (
        <RoomEntrance
          period={effectivePeriod}
          ready={stageStatus !== 'loading'}
          animate={!reduced && webglAvailable}
          onDone={finishEntrance}
        />
      )}
      <div className="home-pano__shell" inert={Boolean(selection) || showEntrance || gameFallbackFullscreen}>
        <header className="pano-topbar">
          <div className="pano-topbar__brand">
            <SiteBrand home />
            {webglAvailable && !reduced && (
              <button
                ref={replayRef}
                type="button"
                className="room-entry-replay"
                title="重播入场动画"
                aria-label="重播入场动画"
                onClick={() => {
                  restoreReplayFocus.current = true
                  setShowEntrance(true)
                }}
              >↻</button>
            )}
            <span className="pano-topbar__hint">
              {webglAvailable
                ? '拖拽 360° 环视房间 · 点击墙面展品或和小男孩对话'
                : '静态导览模式 · 浏览内容或与小男孩对话'}
            </span>
          </div>

          <TimeLightingControls
            mode={lightingMode}
            effectivePeriod={effectivePeriod}
            radioPlaying={radioPlaying}
            showLighting={webglAvailable}
            onChangeMode={(m) => {
              playLampSwitch()
              setLightingMode(m)
            }}
            onToggleRadio={handleToggleRadio}
          />
        </header>

        {webglAvailable ? (
          <RoomStageBoundary onUnavailable={() => handleStageStatus(false)}>
            <Suspense
              fallback={
                <div className="pano-stage-loading" role="status" aria-live="polite">
                  <span>正在点亮 3D 小房间…</span>
                </div>
              }
            >
              <PanoramaStage
                stageRef={stageRef}
                wind={wind}
                initialYaw={initialAngles.yaw}
                initialPitch={initialAngles.pitch}
                period={effectivePeriod}
                reducedMotion={reduced}
                companionLine={companionLine}
                companionMood={companionMood}
                chatOpen={chatOpen}
                modalOpen={Boolean(selection) || showEntrance || gameFallbackFullscreen}
                gameActive={gameActive}
                gameFocused={gameFocused}
                suspendInlineGame={gameFallbackFullscreen}
                onViewChange={handleViewChange}
                onSelectExhibit={handleOpenExhibit}
                onNavigateSection={handleNavigateSection}
                onPropTrigger={handlePropTrigger}
                onToggleCurtains={handleToggleCurtains}
                onOpenChat={() => openCompanionChat(true)}
                onGameActiveChange={setGameActive}
                onGameFocusChange={setGameFocused}
                onOpenGameFallbackFullscreen={handleOpenGameFallbackFullscreen}
                onGameNativeFullscreenChange={handleNativeFullscreenChange}
                onWebGLStatus={handleStageStatus}
              />
            </Suspense>
          </RoomStageBoundary>
        ) : (
          <section className="pano-fallback" aria-label="房间内容导览（静态兼容视图）">
            <div className="pano-fallback__backdrop" aria-hidden="true" />
            <div className="pano-fallback__banner" role="note">
              <div>
                <strong>静态兼容模式</strong>
                <p>3D 房间暂时无法显示，你可以在这里浏览内容或与小男孩对话。</p>
              </div>
              <button
                type="button"
                className="pano-fallback__chat-cta"
                onClick={() => openCompanionChat(false)}
              >
                <span className="compass-chat-btn__dot" data-awake={companionMood !== 'sleeping' || undefined} />
                <span>{chatOpen ? '收起小男孩对话' : '和小男孩聊聊'}</span>
              </button>
            </div>
            <div className="pano-fallback__grid">
              {cardList.map((card) => (
                <div key={card.id} className="pano-fallback__card">
                  <h2>{card.title}</h2>
                  <p>{card.caption}</p>
                  {card.id === 'notes' && <NotesStatus />}
                  <ul>
                    {(card.id === 'notes' ? notes.slice(0, 5) : content[card.id]).map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setSelection({ section: card.id, entryId: item.id })}
                        >
                          {item.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <Link to={`/${card.id}`}>进入 {card.title} 页 →</Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {webglAvailable && isTouchViewport && touchHintVisible && !chatOpen && (
          <button
            type="button"
            className="pano-touch-hint"
            onClick={dismissTouchHint}
            aria-label="左右拖动可 360 度环视房间，点击关闭提示"
          >
            <span>👆 左右拖动环视 360° 房间</span>
            <span className="pano-touch-hint__close" aria-hidden="true">✕</span>
          </button>
        )}

        {toast && (
          <div className="pano-toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}

        <CompanionChat
          open={chatOpen}
          mood={companionMood}
          messages={messages}
          streamingText={streamingText}
          busy={chatBusy}
          onSend={(t) => {
            void handleSendChat(t)
          }}
          onCancelStream={() => streamAbortRef.current?.abort()}
          onRunAction={(act) => executeRoomAction(act, true)}
          onFocusBoy={focusCompanion}
          onClear={() => {
            streamAbortRef.current?.abort()
            setChatBusy(false)
            setStreamingText(null)
            setMessages([createWelcomeMessage()])
          }}
          onClose={() => setChatOpen(false)}
        />

        {webglAvailable && (
          <LifePropKeys
            disabled={Boolean(selection)}
            onTrigger={id => triggerLife(id, true)}
          />
        )}

        {webglAvailable && (
          <CompassDock
            yaw={yaw}
            chatOpen={chatOpen}
            companionAwake={companionMood !== 'sleeping'}
            onSelectZone={(_id, targetYaw, targetPitch) => {
              stageRef.current?.turnTo(targetYaw, targetPitch)
            }}
            onToggleChat={() => {
              if (chatOpen) setChatOpen(false)
              else openCompanionChat(true)
            }}
          />
        )}
      </div>

      <ExhibitModal
        selection={selection}
        onSelect={setSelection}
        onClose={() => setSelection(null)}
        onNavigateSection={handleNavigateSection}
      />

      <GameFullscreenOverlay
        open={gameFallbackFullscreen}
        onClose={() => setGameFallbackFullscreen(false)}
      />
    </main>
  )
}
