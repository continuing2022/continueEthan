import { cards, type CardId } from '../../config/cards'
import { motion } from '../../config/motion'
import type { LifeState } from '../../state/homeMachine'
import { Spring } from '../Stage/camera'
import type { FrameClock } from '../Stage/clock'
import { createEyeLayer } from './eyes'
import { FrameLibrary } from './assets'
import type { Clip, Direction } from './assets'

export interface CharacterController {
  setLifeState(state: LifeState): void
  setLookTarget(direction: Direction | null, intensity: number, speed: number): void
  readiness(): number
  lookAtCard(cardId: CardId | null): void
}

type Gaze = { direction: Direction | null; intensity: number }

const neutral: Gaze = { direction: null, intensity: 0 }
const config = motion.character
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const damp = (value: number, target: number, dt: number, time: number) =>
  value + (target - value) * (1 - Math.exp(-dt / time))

export function createCharacterController(
  canvas: HTMLCanvasElement,
  clock: FrameClock,
  reduced: boolean,
  onFinished: (life: 'waking' | 'dozing') => void,
): CharacterController & { dispose(): void } {
  const context = canvas.getContext('2d')
  const previous = document.createElement('canvas')
  const previousContext = previous.getContext('2d')
  const library = new FrameLibrary(queue)
  let mounted = true
  const drawEyes = createEyeLayer()
  let blinkAt = performance.now() + 3900
  let blinkTimer = 0
  let nextGlance = 0
  let glanceTimer = 0
  let glanceIndex = 0
  let speed = 0
  const playhead = new Spring()
  let observing = false
  let lastTick = 0
  let idleMs = 0
  let life: LifeState = 'asleep'
  let lifeStart = performance.now()
  let progress = 0
  let finished = false
  let loadSettled = reduced
  let pointer = neutral
  let card: CardId | null = null
  let looking: Direction | null = null
  let gazeProgress = 0

  let lastFrameKey = ''
  let fadeStart: number | null = null
  let fadePending = false
  let fadeDuration: number = config.mediaFadeMs

  function queue() {
    if (mounted) clock.request(tick)
  }

  function startFade(duration: number) {
    if (!canvas.dataset.ready || !previousContext) return
    previous.width = canvas.width
    previous.height = canvas.height
    previousContext.drawImage(canvas, 0, 0)
    fadeStart = null
    fadePending = true
    fadeDuration = duration
  }

  function paint(clip: Clip | undefined, index: number, key: string, now: number, eyes = index, eyeMix = 0) {
    if (!context || !clip) return
    const frame = library.getFrame(clip, index)
    if (!frame) return
    const signature = key + '/' + frame.index + (eyeMix ? '/eyes-' + eyes + '-' + eyeMix.toFixed(2) : '')
    if (fadePending) {
      fadeStart = now
      fadePending = false
    }
    const mix = fadeStart === null ? 1 : Math.min(1, (now - fadeStart) / fadeDuration)
    if (signature === lastFrameKey && mix === 1 && fadeStart === null) return
    if (canvas.width !== frame.width || canvas.height !== frame.height) {
      canvas.width = frame.width
      canvas.height = frame.height
    }
    const { width, height } = canvas
    context.clearRect(0, 0, width, height)
    if (mix < 1) {
      context.globalAlpha = 1 - mix
      context.drawImage(previous, 0, 0)
      context.globalCompositeOperation = 'lighter'
    } else {
      fadeStart = null
    }
    context.globalAlpha = mix
    context.drawImage(frame.image, frame.x, frame.y, frame.width, frame.height, 0, 0, width, height)
    context.globalAlpha = 1
    context.globalCompositeOperation = 'source-over'
    const track = library.timeline?.clips.observe
    if (track?.eyes && clip === track) drawEyes(context, library, clip, track.eyes, index, eyes, eyeMix * mix)
    canvas.dataset.ready = 'true'
    canvas.dataset.frame = signature
    lastFrameKey = signature
  }

  function updateGaze(dt: number, now: number) {
    const target = card ? { direction: cards[card].direction, intensity: config.cardLookIntensity } : pointer
    const desired = target.intensity > config.neutralEpsilon ? target.direction : null
    const clips = library.timeline?.clips
    if (looking !== desired && gazeProgress <= config.neutralEpsilon) {
      const next = desired ? clips?.[desired] : undefined
      if (!next || library.isUnavailable(next) || library.getFrame(next, 0)) {
        startFade(config.lookSwapMs)
        looking = desired
        gazeProgress = 0
      }
    }
    const returningToNeutral = looking !== desired && gazeProgress > config.neutralEpsilon
    const intensity = looking && looking === desired ? target.intensity : 0
    const nextProgress = damp(gazeProgress, intensity, dt, intensity ? config.lookDampingMs : config.lookReturnDampingMs)
    gazeProgress = Math.abs(nextProgress - intensity) < config.neutralEpsilon ? intensity : nextProgress
    const current = looking ? clips?.[looking] : undefined
    if (current && looking && !library.isUnavailable(current)) {
      const peak = current.peak ?? Math.floor((current.count - 1) / 2)
      const index = Math.round(gazeProgress * peak)
      library.getFrame(current, Math.min(peak, index + (library.timeline?.pageSize ?? 1)))
      paint(current, index, looking, now)
    } else {
      paint(clips?.wake, (clips?.wake?.count ?? 1) - 1, 'wake', now)
    }
    return returningToNeutral || Math.abs(nextProgress - intensity) >= config.neutralEpsilon
  }

  function observe(dt: number, now: number) {
    const track = library.timeline?.clips.observe
    if (!track || library.isUnavailable(track)) return updateGaze(dt, now)
    const { marks } = track
    if (!observing) {
      playhead.snap(marks.rest)
      observing = true
      startFade(100)
    }
    const direction = card ? cards[card].direction : pointer.direction
    const intensity = card ? 1 : pointer.intensity
    if (direction && intensity > .08) {
      // Distance modulates the excursion within a recorded pose. Intervening
      // frames preserve the artist's timing between eyes, cheek, hood and hand.
      const mark = marks[direction]
      playhead.target = mark + Math.sign(marks.neutral - mark) * (1 - intensity) * 5
      nextGlance = now + 1800
      glanceIndex = 0
    } else {
      if (now >= nextGlance) {
        glanceIndex = (glanceIndex + 1) % 4
        nextGlance = now + [2300, 430, 1850, 1900][glanceIndex]
      }
      playhead.target = [marks.rest, marks.blink, marks.neutral, marks.down_left][glanceIndex]
    }
    const moving = playhead.step(dt / 1000, 5.6 + Math.min(speed, 1.5) * 2.5, .09)
    const head = Math.round(playhead.position)
    const eyeLead = clamp((playhead.target - playhead.position) * .55, -4, 4)
    let eyes = Math.round(playhead.position + eyeLead)
    let mix = eyes === head ? 0 : .9
    const blinkTime = now - blinkAt
    const blinking = blinkTime >= 0 && blinkTime < 185 && !!track.eyes
    if (blinking && track.eyes) {
      eyes = track.eyes.closedFrames.reduce((nearest, frame) =>
        Math.abs(head - frame) < Math.abs(head - nearest) ? frame : nearest)
      mix = clamp(Math.min(blinkTime / 55, (185 - blinkTime) / 100), 0, 1)
    }
    if (library.isUnavailable(track, head)) return updateGaze(dt, now)
    paint(track, head, 'observe', now, eyes, mix)
    if (blinkTime >= 185) blinkAt = now + 2900 + Math.random() * 1800
    if (!moving && !blinking && track.eyes) {
      clearTimeout(blinkTimer)
      blinkTimer = window.setTimeout(queue, Math.max(1, blinkAt - now))
    }
    if (!moving && !card && intensity <= .08) {
      clearTimeout(glanceTimer)
      glanceTimer = window.setTimeout(queue, Math.max(1, nextGlance - now))
    }
    return moving || blinking
  }

  function tick(now: number) {
    const dt = Math.min(config.maxFrameMs, lastTick ? Math.max(0, now - lastTick) : 16)
    lastTick = now
    const { clips, fps = 15 } = library.timeline ?? {}
    const idle = clips?.idle
    const wake = clips?.wake
    let keepTicking = false
    if (life === 'asleep' && reduced) delete canvas.dataset.ready
    if (life === 'asleep' && !reduced && idle && !library.isUnavailable(idle)) {
      const frame = Math.floor(idleMs * fps / 1000) % idle.count
      if (library.getFrame(idle, frame)) idleMs += dt
      library.getFrame(idle, (frame + (library.timeline?.pageSize ?? 1)) % idle.count)
      paint(idle, frame, 'idle', now)
      keepTicking = !library.isUnavailable(idle, frame)
    }
    if (life === 'waking' || life === 'dozing') {
      const next = life === 'waking' ? 1 : 0
      const allowFallback = (loadSettled && !wake) ||
        (wake && library.isUnavailable(wake)) || now - lifeStart >= config.wakeFallbackMs
      const duration = wake ? (wake.count - 1) * 1000 / fps / (next ? 2.45 : 1.65) : 400
      const candidate = reduced ? next : clamp(progress + (next ? dt : -dt) / Math.max(1, duration), 0, 1)
      const index = Math.round(candidate * ((wake?.count ?? 1) - 1))
      if ((allowFallback && !wake) || reduced) progress = next
      else if (allowFallback || (wake && library.getFrame(wake, index))) progress = candidate
      if (!reduced) paint(wake, Math.round(progress * ((wake?.count ?? 1) - 1)), 'wake', now)
      if (progress === next && !finished) {
        finished = true
        onFinished(life)
      }
      keepTicking = !finished
    }
    if (life === 'awake') {
      if (reduced) paint(wake, (wake?.count ?? 1) - 1, 'wake', now)
      else keepTicking = observe(dt, now)
    }
    if (keepTicking || (fadeStart !== null && now - fadeStart < fadeDuration + config.maxFrameMs)) queue()
    else lastTick = 0
  }

  void library.load().then(() => {
      if (!mounted) return
      const clips = library.timeline?.clips
      if (!reduced && clips?.idle) library.warm(clips.idle)
      if (!reduced && clips?.wake) library.warm(clips.wake, life === 'waking' || life === 'dozing')
    }).catch(() => undefined).finally(() => {
      loadSettled = true
      queue()
    })

  return {
    setLifeState(next) {
      if (life === next) return
      const now = performance.now()
      if (next === 'asleep' || (next === 'waking' && life === 'asleep') || next === 'dozing') {
        startFade(config.mediaFadeMs)
      }
      clearTimeout(glanceTimer)
      clearTimeout(blinkTimer)
      if (next === 'asleep') idleMs = 0
      if (next === 'awake') {
        observing = false
        nextGlance = now + 1600
        blinkAt = now + 2400
        progress = 1
      }
      if (next === 'dozing') {
        gazeProgress = 0
        looking = null
      }
      const wake = library.timeline?.clips.wake
      if (!reduced && wake && (next === 'waking' || next === 'dozing')) library.warm(wake, true)
      life = next
      lifeStart = now
      finished = false
      queue()
    },
    readiness: () => life === 'awake' || reduced ? 1 : progress,
    setLookTarget(direction, intensity, motionSpeed) {
      speed = motionSpeed
      const previousTarget = pointer
      pointer = { direction, intensity: clamp(intensity, 0, 1) }
      if (life === 'awake' && !reduced &&
        (previousTarget.direction !== direction || previousTarget.intensity !== pointer.intensity)) queue()
    },
    lookAtCard(cardId) {
      if (card === cardId) return
      card = cardId
      if (life === 'awake' && !reduced) queue()
    },
    dispose() {
      mounted = false
      clock.cancel(tick)
      clearTimeout(glanceTimer)
      clearTimeout(blinkTimer)
      delete canvas.dataset.ready
      delete canvas.dataset.frame
    },
  }
}
