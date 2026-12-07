// Lightweight Web Audio tactile feedback & optional vintage radio warm chord pad.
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

export function playGuitarChord() {
  const ctx = getAudioContext()
  if (!ctx) return
  const notes = [196.0, 246.94, 293.66, 369.99, 440.0, 587.33] // Gmaj9 warm open chord
  const now = ctx.currentTime
  notes.forEach((freq, i) => {
    const start = now + i * 0.052
    const osc = ctx.createOscillator()
    const sub = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    sub.type = 'sine'
    osc.frequency.setValueAtTime(freq, start)
    sub.frequency.setValueAtTime(freq * 2, start)
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(1800, start)
    filter.frequency.exponentialRampToValueAtTime(620, start + 1.4)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.linearRampToValueAtTime(0.045, start + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.85)
    osc.connect(filter)
    sub.connect(filter)
    filter.connect(gain).connect(ctx.destination)
    osc.start(start)
    sub.start(start)
    osc.stop(start + 1.9)
    sub.stop(start + 1.9)
  })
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

export interface AmbientRadio {
  toggle: () => boolean
  stop: () => void
  isPlaying: () => boolean
}

export function createAmbientRadio(): AmbientRadio {
  let playing = false
  let timer: number | undefined
  const chords = [
    [261.63, 329.63, 392.0, 493.88], // Cmaj7
    [220.0, 261.63, 329.63, 392.0],  // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 349.23], // G7sus
  ]
  let step = 0

  function triggerPad() {
    if (!playing) return
    const ctx = getAudioContext()
    if (!ctx) return
    const now = ctx.currentTime
    const chord = chords[step % chords.length]
    step += 1
    chord.forEach((freq) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const filter = ctx.createBiquadFilter()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now)
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(680, now)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(0.016, now + 0.9)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.6)
      osc.connect(filter).connect(gain).connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 3.7)
    })
  }

  return {
    toggle() {
      playing = !playing
      if (playing) {
        triggerPad()
        timer = window.setInterval(triggerPad, 3400)
      } else {
        window.clearInterval(timer)
      }
      return playing
    },
    stop() {
      playing = false
      window.clearInterval(timer)
    },
    isPlaying: () => playing,
  }
}
