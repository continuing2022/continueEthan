// Short UI feedback and the window's shared wind timeline.
let sharedCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!sharedCtx) sharedCtx = new Ctor()
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {})
  }
  return sharedCtx
}

export function playLampSwitch() {
  const ctx = getAudioContext()
  if (!ctx) return
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(520, now)
  osc.frequency.exponentialRampToValueAtTime(840, now + 0.045)
  gain.gain.setValueAtTime(0.06, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09)
  osc.connect(gain).connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.095)
}

export function playSoftChime() {
  const ctx = getAudioContext()
  if (!ctx) return
  const now = ctx.currentTime
  ;[523.25, 659.25].forEach((freq, idx) => {
    const start = now + idx * 0.06
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, start)
    gain.gain.setValueAtTime(0.032, start)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42)
    osc.connect(gain).connect(ctx.destination)
    osc.start(start)
    osc.stop(start + 0.45)
  })
}

export type WindowWind = ReturnType<typeof createWindowWind>

// A gust owns one envelope. The curtain, paper, bell and air filter sample the
// same peak times. Audio runs independently of frame rate and reduced motion.
export function createWindowWind() {
  let playing = false
  let night = false
  let opening = 0.56
  let timer: number | undefined
  let noise: AudioBuffer | undefined
  let bus: GainNode | undefined
  let start = 0
  let duration = 0
  let strength = 0
  const envelope = [[0, 0], [0.28, 1], [0.51, 0.32], [0.67, 0.68], [1, 0]]
  const volume = () => (0.19 + 0.81 * opening) * (night ? 0.45 : 0.85)

  function setLevel() {
    if (bus) bus.gain.setTargetAtTime(volume(), bus.context.currentTime, 0.12)
  }

  function fadeOut() {
    window.clearTimeout(timer)
    const old = bus
    bus = undefined
    duration = 0
    if (!old) return
    old.gain.setTargetAtTime(0, old.context.currentTime, 0.025)
    window.setTimeout(() => old.disconnect(), 180)
  }

  function gust() {
    if (!playing || !bus || !sharedCtx) return
    const ctx = sharedCtx
    const now = ctx.currentTime
    start = now
    duration = 3.3 + Math.random() * 2.4
    strength = 0.66 + Math.random() * 0.34
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
      const samples = noise.getChannelData(0)
      let last = 0
      for (let i = 0; i < samples.length; i++) {
        last = 0.965 * last + 0.035 * (Math.random() * 2 - 1)
        samples[i] = last
      }
    }
    const air = ctx.createBufferSource()
    air.buffer = noise
    const low = ctx.createBiquadFilter()
    low.Q.value = 0.35
    const high = ctx.createBiquadFilter()
    high.type = 'highpass'
    high.frequency.value = 135
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, now)
    for (const [t, level] of envelope) {
      low.frequency.linearRampToValueAtTime(380 + 890 * level * strength, now + duration * t)
      gain.gain.linearRampToValueAtTime(0.48 * level * strength, now + duration * t)
    }
    air.connect(high).connect(low).connect(gain).connect(bus)
    air.start(now)
    air.stop(now + duration)

    // Slight detuning gives glass a beating tail, with a shorter, brighter attack.
    const hits = [0.31]
    if (strength > 0.78 && !night) hits.push(0.43)
    if (strength > 0.87 || (!night && Math.random() > 0.5)) hits.push(0.70)
    const tone = 1175 + Math.random() * 8
    for (const t of hits) {
      const at = now + duration * t
      const pitch = t === 0.43 ? tone * 4 / 3 : t > 0.5 ? tone * 9 / 8 : tone
      for (const [ratio, amplitude, tail] of [[1, 1, 2.7], [1.003, 0.42, 2.1], [2.56, 0.19, 0.98], [3.91, 0.062, 0.42], [5.28, 0.018, 0.13]]) {
        const osc = ctx.createOscillator()
        osc.frequency.value = pitch * ratio
        const strike = ctx.createGain()
        strike.gain.setValueAtTime(0, at)
        strike.gain.linearRampToValueAtTime((t === 0.31 ? 0.078 : 0.043) * strength * amplitude, at + 0.005)
        strike.gain.exponentialRampToValueAtTime(0.000015, at + tail)
        osc.connect(strike).connect(bus)
        osc.start(at)
        osc.stop(at + tail + 0.02)
      }
    }
    timer = window.setTimeout(gust, 1000 * (duration + (night ? 6 : 2) + Math.random() * 6))
  }

  function visibility() {
    fadeOut()
    if (document.hidden || !playing || !sharedCtx) return
    bus = sharedCtx.createGain()
    bus.gain.value = volume()
    bus.connect(sharedCtx.destination)
    gust()
  }

  function stop() {
    playing = false
    document.removeEventListener('visibilitychange', visibility)
    fadeOut()
  }

  return {
    stop,
    toggle() {
      if (playing) stop()
      else if (getAudioContext()) {
        playing = true
        document.addEventListener('visibilitychange', visibility)
        visibility()
      }
      return playing
    },
    isPlaying: () => playing,
    setNight(value: boolean) { night = value; setLevel() },
    setOpening(value: number) { opening = value; setLevel() },
    sample(elapsed: number) {
      let wind = 0.13 + 0.07 * Math.sin(elapsed * 1.47)
      let swing = 0
      if (duration && sharedCtx) {
        const t = (sharedCtx.currentTime - start) / duration
        for (let i = 1; i < envelope.length; i++) {
          const [end, level] = envelope[i]
          if (t > end) continue
          const [prev, from] = envelope[i - 1]
          wind += strength * (from + (level - from) * (t - prev) / (end - prev))
          swing = -Math.cos((t - 0.31) * Math.PI / 0.13) * Math.sin(t * Math.PI) * strength
          break
        }
      } else {
        wind += 0.32 * (1 + Math.sin(elapsed * 0.53))
      }
      const scale = (0.32 + opening * 0.68) * (night ? 0.72 : 1)
      return { wind: wind * scale, swing: swing * scale }
    },
  }
}
