// Small drawings share the same round pen, including the moving parts of the bus.
function Cloud({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} stroke="#548abd" strokeWidth="3" fill="#c4e6fa">
      <path d="M11 49C-6 49 0 26 18 30C13 15 32 8 43 20C52 -8 88 -3 87 25Q105 12 113 35C125 34 129 50 111 50Z" />
      <path d="M24 33Q23 19 36 25M52 19Q62 3 76 15" fill="none" stroke="white" strokeWidth="5" />
    </g>
  )
}

function Sun() {
  return (
    <g filter="url(#crayon-line)" transform="rotate(10)">
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M0 -49L1 -61" strokeWidth="5" transform={`rotate(${i * 30})`} />
      ))}
      <circle r="39" fill="#ffd43f" strokeWidth="4" />
      <path d="M-22 -2q5 -12 11 0M9 -2q5 -12 11 0M-9 10q10 14 20 -1" fill="none" strokeWidth="4" />
      <path d="M-26 8l6 1M21 8l6 -1" stroke="#ff9265" strokeWidth="9" />
    </g>
  )
}

export function Sky() {
  return (
    <>
      <svg className="map-sky" viewBox="0 0 1200 164" aria-hidden="true">
        <Cloud x={12} y={84} scale={.68} />
        <Cloud x={136} y={31} scale={.93} />
        <Cloud x={911} y={72} scale={.95} />
        <g transform="translate(1100 79)"><Sun /></g>
        <path d="M327 94q12 -2 16 9q3 -14 17 -16M365 58q11 -1 13 8q4 -12 16 -13" fill="none" />
      </svg>
      <svg className="map-stars" viewBox="0 0 500 106" aria-hidden="true" fill="#ffda47">
        <g filter="url(#crayon-line)">
          <path d="M38 12Q39 36 56 39Q40 42 36 64Q35 45 18 42Q35 36 38 12ZM449 41Q451 63 469 66Q450 70 447 91Q444 71 429 70Q448 63 449 41Z" />
          <path fill="#ff8f76" d="M63 59L70 72L80 75L67 80L65 91L59 78L49 75L60 70ZM468 6L474 19L486 22L474 28L472 42L466 30L454 26L466 20Z" />
        </g>
      </svg>
    </>
  )
}

function Pine() {
  return <>
    <path fill="#be8050" d="M-5 0L-3 -39H5L7 0Z" />
    <path fill="#84c469" d="M-1 -103L22 -62L13 -64L31 -35L18 -38L37 -12L8 -17L0 -12L-11 -18L-35 -12L-20 -41L-29 -37L-12 -65L-22 -61Z" />
    <path fill="none" d="M-9 -38L0 -31L13 -41M0 -31V-16M-5 -65L0 -60L7 -65" />
  </>
}

function Cottage() {
  return <>
    <path fill="#ffd79f" d="M-33 -4L-32 -54L0 -84L34 -55V-3Z" />
    <path fill="#f26b54" d="M19 -64V-86H30V-54M-43 -51L2 -95L44 -50L35 -47L0 -80L-36 -44Z" />
    <path fill="#a87153" d="M-23 -4V-32Q-11 -46 -3 -32V-4Z" />
    <path fill="#acdbf6" d="M6 -40H25V-21H6ZM15 -40V-21M6 -31H25" />
    <path d="M-10 -18H-9" />
  </>
}

function Flowers() {
  return <>
    <path fill="#91ca74" d="M0 -28V0Q-15 -3 -16 -16Q-4 -16 0 0Q3 -14 17 -15Q12 -3 0 0Z" />
    <path fill="#ff8571" d="M-6 -35C-8 -48 8 -48 7 -35C19 -38 21 -24 10 -23C16 -11 2 -13 0 -20C-4 -10 -17 -16 -11 -25C-23 -29 -16 -41 -6 -35Z" />
    <circle cy="-30" r="5" fill="#ffdd55" />
  </>
}

export function Village() {
  return (
    <svg className="map-village" viewBox="0 0 1200 220" aria-hidden="true">
      <g transform="translate(12 78) scale(.86)"><Pine /></g>
      <g transform="translate(63 81) scale(.56)"><Pine /></g>
      <g transform="translate(385 62) scale(.75)"><Flowers /></g>
      <g transform="translate(416 63) scale(.52)"><Flowers /></g>
      <g transform="translate(808 64) scale(.62)"><Pine /></g>
      <g transform="translate(1145 75) scale(.72)"><Cottage /></g>
      <g transform="translate(1199 72) scale(.9)"><Pine /></g>
      <g transform="translate(74 211) scale(.82)"><Flowers /></g>
      <g transform="translate(111 205) scale(.49)"><Flowers /></g>
      <g transform="translate(1025 218) scale(.8)"><Flowers /></g>
      <g transform="translate(1057 217) scale(.62)"><Flowers /></g>
      <path d="M-18 81l-5 -7m16 9l3 -8M99 82l-4 -6m11 8l4 -7M330 210l-4 -8m12 8l3 -10M890 202l-5 -9m14 9l5 -11M1092 72l-5 -9m12 9l5 -9" stroke="#729548" />
    </svg>
  )
}

function Wheel({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} -1)`}>
      <g className="bus-wheel">
        <circle r="16" fill="#594439" />
        <circle r="9" fill="#fff8da" />
        <path d="M0 -8V-2M0 2V8M-8 0H8" strokeWidth="2.5" />
        <circle r="3" fill="#cd8d51" />
      </g>
    </g>
  )
}

export function SchoolBus() {
  return (
    <g className="school-bus">
      <ellipse cy="11" rx="94" ry="9" fill="#86522c" opacity=".22" stroke="none" />
      <g className="bus-body" strokeWidth="3.6">
        <path fill="#fffdf0" d="M-99 -7Q-110 -12 -112 -5C-129 -3 -125 -18 -117 -17C-128 -27 -110 -33 -104 -20L-97 -16" strokeWidth="2.5" />
        <path fill="#ffce32" d="M-91 -10L-91 -71Q-90 -87 -71 -87L39 -87Q58 -86 62 -68L70 -38Q90 -37 93 -24L94 -6Q92 2 83 2L-82 2Q-92 2 -91 -10Z" />
        <path d="M-75 -79L39 -79" stroke="#fff2a2" strokeWidth="5" />
        <path fill="#a4def6" d="M41 -67L56 -67L65 -36L42 -37Z" />
        <path d="M47 -49L54 -58" stroke="white" />
        {[-80,-52,-24].map((x, i) => (
          <g key={x} transform={`translate(${x} -67)`} strokeWidth="2.8">
            <rect width="23" height="29" rx="5" fill="#bce6ff" />
            <circle cx="11.5" cy="17" r="9.5" fill={['#ffcb97','#fff5cf','#ffb7a5'][i]} />
            <path d="M2 11Q10 -4 21 11Z" fill="#ffdd4c" />
            <path d="M8 17v1M15 17v1" />
          </g>
        ))}
        <rect x="7" y="-66" width="26" height="62" rx="5" fill="#ffea84" />
        <path d="M20 -66V-5M-88 -29H1M-88 -21H1" />
        <path fill="#ade0f8" strokeWidth="2" d="M11 -58H16V-31H11ZM24 -58H29V-31H24Z" />
        <path d="M52 -25v3m22 -2v3m-19 4q7 9 15 0" fill="none" />
        <circle cx="86" cy="-20" r="5" fill="#fffbe5" strokeWidth="2" />
        <path d="M-90 -13h-4v10h13M74 -6h23v8H74" fill="#f18b55" />
        <path fill="#fc604d" d="M-46 -88Q-46 -102 -37 -102Q-28 -102 -28 -88Z" />
      </g>
      <Wheel x={-58} /><Wheel x={55} />
    </g>
  )
}
