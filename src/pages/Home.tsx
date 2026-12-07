import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
} from '../components/PanoramaRoom/panoramaMath'
import {
  PanoramaStage,
  type PanoramaStageHandle,
} from '../components/PanoramaRoom/PanoramaStage'
import {
  createAmbientRadio,
  playGuitarChord,
  playLampSwitch,
  playSoftChime,
} from '../components/PanoramaRoom/sound'
import type { ExhibitSelection } from '../components/PanoramaRoom/WallExhibits'
import { SiteBrand } from '../components/Theme/Theme'
import { cardList, type CardId } from '../config/cards'
import {
  detectTimePeriod,
  lightingThemes,
  roomZones,
  type LightingMode,
  type TimePeriod,
} from '../config/roomZones'
import { sceneAsset } from '../config/scene'
import { useMediaQuery } from '../hooks/useMediaQuery'
import {
  streamCompanionReply,
  type ChatMessage,
  type CompanionMood,
  type CompanionRoomAction,
} from '../services/companionApi'
import { content } from './content'

const CYCLE_ORDER: readonly TimePeriod[] = ['morning', 'afternoon', 'night']
const BOY_VIEW = { yaw: -118, pitch: -4.5 } as const

function createWelcomeMessage(): ChatMessage {
  return {
    id: 'welcome-0',
    role: 'assistant',
    content:
      '唔…醒啦 👋 欢迎来到 Ethan 的小房间！你可以问我关于他的项目、实习经历、简历联系方式，或者让我直接带你转头看墙上的画框、调灯光、弹吉他～',
    createdAt: Date.now(),
    actionLabels: [
      { label: '🖼 带我看项目画廊', action: { type: 'turn_to_zone', zone: 'projects' } },
      { label: '📄 翻阅桌面简历', action: { type: 'open_exhibit', section: 'resume', entryId: 'resume-overview' } },
      { label: '🎸 弹一段吉他', action: { type: 'play_guitar' } },
    ],
  }
}

export function Home({ returnFrom = null }: { returnFrom?: CardId | null }) {
  const navigate = useNavigate()
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const stageRef = useRef<PanoramaStageHandle>(null)

  const initialAngles = useMemo(() => {
    const saved = loadSavedRoomView()
    if (saved) return saved
    if (returnFrom) {
      const zone = roomZones.find((z) => z.id === returnFrom)
      if (zone) return { yaw: zone.yaw, pitch: zone.pitch }
    }
    return { yaw: 0, pitch: 1.2 }
  }, [returnFrom])

  const [yaw, setYaw] = useState(initialAngles.yaw)
  const [lightingMode, setLightingMode] = useState<LightingMode>('auto')
  const [clockPeriod, setClockPeriod] = useState<TimePeriod>(() => detectTimePeriod())
  const [selection, setSelection] = useState<ExhibitSelection | null>(null)
  const [webglAvailable, setWebglAvailable] = useState(true)
  const [companionLine, setCompanionLine] = useState<string | null>(null)
  const [companionMood, setCompanionMood] = useState<CompanionMood>('sleeping')
  const [chatOpen, setChatOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createWelcomeMessage()])
  const [streamingText, setStreamingText] = useState<string | null>(null)
  const [chatBusy, setChatBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [radioPlaying, setRadioPlaying] = useState(false)
  const [leavesLoaded, setLeavesLoaded] = useState(false)

  const companionTimer = useRef<number | undefined>(undefined)
  const toastTimer = useRef<number | undefined>(undefined)
  const doorTimer = useRef<number | undefined>(undefined)
  const streamAbortRef = useRef<AbortController | null>(null)
  const radioRef = useRef<ReturnType<typeof createAmbientRadio> | null>(null)

  const effectivePeriod: TimePeriod = lightingMode === 'auto' ? clockPeriod : lightingMode

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockPeriod(detectTimePeriod())
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    return () => {
      streamAbortRef.current?.abort()
      radioRef.current?.stop()
      window.clearTimeout(companionTimer.current)
      window.clearTimeout(toastTimer.current)
      window.clearTimeout(doorTimer.current)
    }
  }, [])

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  const setRadioState = useCallback(
    (forcePlay?: boolean) => {
      if (!radioRef.current) radioRef.current = createAmbientRadio()
      const currently = radioRef.current.isPlaying()
      if (typeof forcePlay === 'boolean' && forcePlay === currently) return
      const next = radioRef.current.toggle()
      setRadioPlaying(next)
      stageRef.current?.pulseRadio(next)
      showToast(next ? '📻 复古收音机已开启轻环境和弦' : '📻 复古收音机已静音')
    },
    [showToast],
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
  }, [effectivePeriod, showToast])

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
      if (turnCamera) focusCompanion()
    },
    [focusCompanion],
  )

  const handleOpenExhibit = useCallback((sel: ExhibitSelection) => {
    playSoftChime()
    const zone = roomZones.find((z) => z.id === sel.section)
    if (zone) {
      stageRef.current?.turnTo(zone.yaw, zone.pitch)
    }
    setSelection(sel)
  }, [])

  const executeRoomAction = useCallback(
    (action: CompanionRoomAction) => {
      if (action.type === 'turn_to_zone') {
        const zone = roomZones.find((z) => z.id === action.zone)
        if (zone) stageRef.current?.turnTo(zone.yaw, zone.pitch)
      } else if (action.type === 'TurnToCompanion') {
        focusCompanion()
      } else if (action.type === 'open_exhibit') {
        handleOpenExhibit({ section: action.section, entryId: action.entryId })
      } else if (action.type === 'set_lighting') {
        playLampSwitch()
        setLightingMode(action.mode)
      } else if (action.type === 'toggle_radio') {
        setRadioState(action.play)
      } else if (action.type === 'play_guitar') {
        stageRef.current?.turnTo(-75, -1)
        playGuitarChord()
        stageRef.current?.pluckGuitar()
      } else if (action.type === 'spin_globe') {
        stageRef.current?.turnTo(-72, 1)
        playSoftChime()
        stageRef.current?.spinGlobe()
      }
    },
    [focusCompanion, handleOpenExhibit, setRadioState],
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
            executeRoomAction(act)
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
    [chatBusy, effectivePeriod, executeRoomAction, messages, radioPlaying, yaw],
  )

  const handlePropTrigger = useCallback(
    (id: InteractivePropId) => {
      if (id === 'lamp' || id === 'cat-lamp') {
        cycleLampMood()
        return
      }
      if (id === 'radio') {
        handleToggleRadio()
        return
      }
      if (id === 'globe') {
        playSoftChime()
        stageRef.current?.spinGlobe()
        showToast('🌍 地球仪轻轻转了一圈 · 下一站想去哪里散步？')
        return
      }
      if (id === 'guitar') {
        playGuitarChord()
        stageRef.current?.pluckGuitar()
        showToast('🎸 拨响了一串温暖的 Gmaj9 和弦')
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
          if (lifeTuning.doorAction === 'home') {
            const angles = stageRef.current?.getAngles()
            if (angles) saveRoomView(angles.yaw, angles.pitch)
            void navigate('/')
            return
          }
          setSelection({ section: 'resume', entryId: 'resume-overview' })
          showToast('门开了，联系方式和简历在这里')
        }, lifeTuning.door.actionDelayMs)
        return
      }
      if (id === 'basketball') {
        if (stageRef.current?.shootBasketball()) showToast('🏀 球出手了')
        return
      }
      if (id === 'skate') {
        if (stageRef.current?.rollSkate()) showToast('🛹 滑出去，又自己滚回来')
      }
    },
    [cycleLampMood, handleToggleRadio, navigate, openCompanionChat, showToast],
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
  }, [])

  const handleNavigateSection = useCallback(
    (section: CardId) => {
      const current = stageRef.current?.getAngles()
      if (current) saveRoomView(current.yaw, current.pitch)
      void navigate('/' + section, { state: { fromHome: true } })
    },
    [navigate],
  )

  // Keyboard arrow rotation & 1-4 zone shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selection) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable) return

      if (e.key === 'Escape' && chatOpen) {
        e.preventDefault()
        setChatOpen(false)
        return
      }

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
      } else {
        const lifeKey = lifeKeys.find(item => item.key === e.key.toLowerCase())
        if (!lifeKey || e.repeat) return
        e.preventDefault()
        triggerLife(lifeKey.id, true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selection, chatOpen, triggerLife])

  return (
    <main className="home-pano" data-period={effectivePeriod}>
      <header className="pano-topbar">
        <div className="pano-topbar__brand">
          <SiteBrand home />
          <span className="pano-topbar__hint">拖拽 360° 环视房间 · 点击画框或唤醒角落小男孩对话</span>
        </div>

        <TimeLightingControls
          mode={lightingMode}
          effectivePeriod={effectivePeriod}
          radioPlaying={radioPlaying}
          onChangeMode={(m) => {
            playLampSwitch()
            setLightingMode(m)
          }}
          onToggleRadio={handleToggleRadio}
        />
      </header>

      {webglAvailable ? (
        <PanoramaStage
          stageRef={stageRef}
          initialYaw={initialAngles.yaw}
          initialPitch={initialAngles.pitch}
          period={effectivePeriod}
          reducedMotion={reduced}
          companionLine={companionLine}
          companionMood={companionMood}
          chatOpen={chatOpen}
          modalOpen={Boolean(selection)}
          onViewChange={handleViewChange}
          onSelectExhibit={handleOpenExhibit}
          onNavigateSection={handleNavigateSection}
          onPropTrigger={handlePropTrigger}
          onOpenChat={() => openCompanionChat(true)}
          onWebGLStatus={setWebglAvailable}
        />
      ) : (
        <section className="pano-fallback" aria-label="房间内容导览（静态兼容视图）">
          <img className="pano-fallback__bg" src={sceneAsset('room.webp')} alt="" />
          <div className="pano-fallback__grid">
            {cardList.map((card) => (
              <div key={card.id} className="pano-fallback__card">
                <h2>{card.title}</h2>
                <p>{card.caption}</p>
                <ul>
                  {content[card.id].map((item) => (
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

      {/* Subtle foreground out-of-focus botanical leaves framing */}
      <div
        className="pano-fg-leaves"
        data-ready={leavesLoaded || undefined}
        style={{
          transform: reduced ? undefined : `translate3d(${Math.sin((yaw * Math.PI) / 180) * -14}px, 0, 0)`,
        }}
        aria-hidden="true"
      >
        <img
          src={sceneAsset('fg_leaves.png')}
          alt=""
          decoding="async"
          onLoad={() => setLeavesLoaded(true)}
        />
      </div>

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
        onRunAction={executeRoomAction}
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

      <ExhibitModal
        selection={selection}
        onSelect={setSelection}
        onClose={() => setSelection(null)}
        onNavigateSection={handleNavigateSection}
      />
    </main>
  )
}
