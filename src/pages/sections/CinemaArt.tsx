import { useRef } from 'react'
import { gsap, motionQuery, useGSAP } from '../../components/crayon/motion'
import { useBounceTitle } from '../../hooks/useBounceTitle'

function Twinkle({ x, y, size = 1, color = '#ffda40' }: { x: number; y: number; size?: number; color?: string }) {
  return <path transform={`translate(${x} ${y}) scale(${size})`} fill={color}
    d="M0 -23Q2 -4 17 -1Q4 2 1 22Q-2 4 -17 1Q-3 -3 0 -23Z" />
}

function Popcorn() {
  return <g transform="translate(94 72) rotate(-13)">
    <path fill="#fff2bb" d="M-39 -5C-55 -14 -42 -34 -32 -31C-33 -45 -18 -50 -10 -41C-4 -60 16 -57 17 -42Q38 -46 36 -26Q53 -22 40 -4Z" />
    <path fill="#fffbe1" d="M-41 -5Q-47 -24 -26 -21C-24 -35 -12 -36 -5 -29Q3 -43 17 -32Q26 -34 27 -22Q46 -24 40 0Z" />
    <path d="M-30 -33q6 -5 9 0M-6 -18q1 -9 9 -6M11 -39l-3 -4M15 -15q3 -6 7 -2" stroke="#d59732" />
    <path fill="#fff7dc" d="M-42 -10Q0 -6 42 -10L30 49Q4 56 -30 49Z" />
    <path fill="#fb5243" stroke="none" d="M-40 -8L-27 -7L-19 49L-29 48ZM-12 -7H-4L-2 51H-12ZM10 -7H22L16 50L7 51ZM33 -8H40L29 48L24 49Z" />
    <path d="M-43 -8Q-1 -4 43 -9" strokeWidth="6" />
    <path fill="#ffe053" d="M-26 18C-27 -4 22 -6 25 17C28 43 -22 45 -26 18Z" />
    <path d="M-11 14v3M9 14v3M-5 23q5 6 10 -1" strokeWidth="4" />
    <path d="M-18 23h3M15 22h3" stroke="#ff8161" strokeWidth="5" />
    <path fill="#fff1b1" d="M-63 -24q-13 -6 -5 -14q-1 -10 9 -6q7 -7 9 4q11 10 -3 10q0 11 -10 6ZM49 -32q-8 -15 3 -13q5 -10 11 1q13 2 4 12q-3 12 -11 2Z" />
  </g>
}

function Clapper() {
  return <g transform="translate(800 76) rotate(11)">
    <path fill="#544745" d="M-48 -16L46 -17L45 41L-45 42Z" />
    <path fill="#fffbed" stroke="none" d="M-47 -15H44V-2H-47Z" />
    <g transform="translate(-47 -16) rotate(-28)">
      <path fill="#fffbed" d="M0 0L0 -15L99 -16L98 -1Z" />
      {[8, 33, 58, 82].map(x => <path key={x} fill="currentColor" d={`M${x} -14h10l-9 12h-10Z`} />)}
    </g>
    {[-31, -7, 17, 41].map(x => <path key={x} fill="currentColor" d={`M${x} -15h-10l10 13h10Z`} />)}
    <path d="M-46 -1H44" />
    <path d="M-35 11L34 10M-35 24L34 23M-12 25V35M15 24V35" stroke="#fff9da" />
    <circle cx="-44" cy="-15" r="6" fill="#ffcf41" />
    <path d="M-50 -42l-6 -12M-63 -34l-13 -5M-36 -45l3 -11" stroke="#e74332" strokeWidth="5" />
  </g>
}

// Travel clockwise around the sign so the bulbs chase each other at the premiere.
const row = Array.from({ length: 17 }, (_, i) => 228 + i * 27.75)
const bulbs = [
  ...row.map(x => [x, 16]), ...[40, 66, 92].map(y => [676, y]),
  ...[...row].reverse().map(x => [x, 116]), ...[92, 66, 40].map(y => [224, y]),
]

export function Marquee() {
  const heading = useBounceTitle()
  const sign = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add(motionQuery, () => {
      gsap.from('.lamp', { opacity: .12, stagger: .025, duration: .24, delay: .22 })
      gsap.to('.lamp', { opacity: .52, stagger: { each: .08, repeat: -1, yoyo: true }, duration: 1.2, delay: 1.6 })
    })
    return () => media.revert()
  }, { scope: sign })

  return <div className="marquee" ref={sign}>
    <svg viewBox="0 0 900 132" preserveAspectRatio="xMidYMid slice" className="cinema-art" aria-hidden="true">
      <g filter="url(#crayon-line)">
        <g className="concessions"><Popcorn /></g>
        <g className="slate"><Clapper /></g>
        <g className="sparkles">
          <Twinkle x={168} y={39} />
          <Twinkle x={184} y={91} size={.54} color="#ff8873" />
          <Twinkle x={28} y={88} size={.72} />
          <Twinkle x={715} y={91} size={.8} />
          <Twinkle x={874} y={49} size={1.1} />
          <Twinkle x={853} y={16} size={.52} color="#76beff" />
        </g>
      </g>
      <path fill="#f74a3a" strokeWidth="4" d="M233 4Q449 1 667 4Q689 4 689 26L688 108Q687 129 667 129L232 128Q211 128 211 107L210 24Q210 4 233 4Z" />
      <path stroke="#ff9885" d="M219 33Q215 9 232 10L649 9" />
      <path fill="#fff9df" d="M243 28L655 27Q666 27 665 38L664 94Q664 104 654 104L243 105Q233 105 234 93V39Q233 28 243 28Z" />
      <path d="M238 52H661M238 78H661" stroke="#efdcb6" strokeWidth="2" />
      {bulbs.map(([x,y]) => <g key={`${x}-${y}`}>
        <circle cx={x} cy={y} r="7.3" fill="#d47428" strokeWidth="2.5" />
        <g className="lamp" stroke="none">
          <circle cx={x} cy={y} r="10" fill="#ffeb6955" />
          <circle cx={x} cy={y} r="6" fill="#ffeb60" />
          <circle cx={x - 2} cy={y - 2} r="2.7" fill="#fff" />
        </g>
      </g>)}
    </svg>
    <div><span>★ NOW SHOWING ★</span><h1 ref={heading} tabIndex={-1}>春日部电影院</h1></div>
  </div>
}

export function PhoneArt({ food }: { food: boolean }) {
  return <svg className="cinema-art phone-art" viewBox="0 0 380 196" aria-hidden="true">
    <Twinkle x={40} y={57} size={.65} />
    <Twinkle x={276} y={124} size={.63} />
    <Twinkle x={339} y={147} size={.4} color="#fff" />
    <Twinkle x={122} y={27} size={.42} color="#fff" />
    {food ? <>
      <g transform="translate(83 99) rotate(-16)">
        <path fill="#fff9e6" d="M-33 8C-47 -21 -15 -15 -8 -33C12 -50 39 -20 30 -1C26 9 40 29 11 33Q-25 39 -33 8Z" />
        <circle r="18" fill="#ffc735" /><path d="M-10 -5Q-8 -11 1 -12" stroke="#ffef97" strokeWidth="5" />
      </g>
      <g transform="translate(300 68) rotate(15)">
        <path fill="#ff654d" d="M0 -17Q36 -39 30 2Q21 30 1 27Q-25 31 -31 3Q-34 -34 0 -17Z" />
        <path fill="#77ce52" d="M-4 -21L-19 -25L-9 -16L-17 -8L0 -13L11 -7L8 -16L19 -24L3 -21L2 -31H-3Z" />
        <path d="M-23 -6L-24 1" stroke="#fff2bf" strokeWidth="5" />
      </g>
    </> : <>
      <g transform="translate(83 104) rotate(-15)">
        <path d="M-14 20L-22 34M14 21L25 33M0 -25V-33M-7 -33H7" strokeWidth="5" />
        <path fill="#fa6353" d="M-39 -11Q-38 -37 -15 -34ZM12 -33Q34 -42 37 -14Z" />
        <circle r="28" fill="#79b7ff" /><circle r="21" fill="#fffbee" />
        <path d="M-9 -9L0 0L10 -12M-42 -24l-6 -6M-34 -35l-4 -9" strokeWidth="4" />
      </g>
      <path fill="#ff9858" d="M312 31L268 78L297 73L288 111L330 56L302 61Z" />
    </>}
    <path d="M108 60l12 -9M113 70l13 -3M257 87l10 5M262 77l10 1" strokeWidth="4" />
  </svg>
}

export function Projector() {
  return <svg className="cinema-art projector" viewBox="0 0 208 90" aria-hidden="true">
    <path fill="#ffdf6f" stroke="#ffbd38" d="M79 52L201 4V85L80 64Z" opacity=".65" />
    <path d="M22 74L13 86M47 73L57 86M67 52L82 44V71L67 64Z" fill="#ffe679" />
    {[21,55].map(x => <g key={x} transform={`translate(${x} 25)`}>
      <circle r="16" fill="#fff7dc" />
      {[0,90,180,270].map(a => <circle key={a} transform={`rotate(${a})`} cy="8" r="2" fill="currentColor" />)}
    </g>)}
    <path fill="#70b9fb" d="M7 40L68 41V76L7 75Z" />
    <path d="M16 51V63M22 51V63M28 51V63" />
    <circle cx="54" cy="56" r="6" fill="#ff7157" />
    <Twinkle x={126} y={53} size={.55} color="#fff" />
  </svg>
}

// The same little film reel reacts to the four beats of each story.
export function Reel({ beat }: { beat: number }) {
  return <svg className="cinema-art reel" viewBox="0 0 90 60" aria-hidden="true">
    <g transform={`translate(46 31) rotate(${[-9, 12, -14, 8][beat]})`}>
      <path fill="#82736a" d="M0 11Q-25 21 -37 5L-39 16Q-31 30 -1 23Z" />
      <circle r="24" fill="#ffe092" />
      <circle cy="2" r="18" fill="#fff9df" strokeWidth="2" />
      <path d="M-10 -19l1 1M0 -20v1M10 -18l-1 1" />
      <path d="M-13 7h3M10 7h3" stroke="#ff9b84" strokeWidth="5" />
      {beat === 0 && <path d="M-8 -3v3M7 -3v3M-4 8q4 4 8 0M25 -17q-4 -9 4 -9q10 1 3 9l-3 3M29 -9v1" />}
      {beat === 1 && <path d="M-11 1q3 -7 7 -1M4 -3l7 3l-7 2M-5 7q5 7 10 0M25 -10l8 -4M26 -4h9" />}
      {beat === 2 && <>
        <path d="M-9 -5v5M8 -5v5M24 -12l7 -7M28 -6l9 -2M19 -18l4 -8" />
        <ellipse cy="8" rx="4" ry="5" fill="#ff8474" />
      </>}
      {beat === 3 && <>
        <path d="M-11 1l4 -5l3 4M4 0l3 -4l4 5" />
        <path fill="#ff8474" d="M-6 6H6Q0 19 -6 6Z" />
        <Twinkle x={30} y={-9} size={.56} />
        <Twinkle x={-30} y={-13} size={.41} />
      </>}
    </g>
  </svg>
}
