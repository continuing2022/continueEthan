import type { NoteCategory } from '../../services/publishedNotes'

export const wax = {
  all: '#ffcf39', frontend: '#7bc6ff', engineering: '#ff8875', architecture: '#9cdd87',
  agent: '#bea0fd', question: '#ffb059', inspiration: '#ff9ec2', life: '#6edbcc',
}

function Sun() {
  return <g stroke="#ac4826">
    <circle cx="24" cy="24" r="14" fill="#ffd43c" />
    <path d="M23 2V6M24 42V46M2 25H6M42 23H46M8 9L11 12M36 36L40 40M8 40L11 36M37 11L40 8" />
    <path stroke="#4c301d" fill="none" d="M18 21V22M29 20V21M20 27Q24 32 28 26" />
  </g>
}

export function Weather({ id = '' }: { id?: string }) {
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  const kind = hash % 4
  return <svg viewBox="0 0 48 48" role="img" aria-label={['晴', '多云', '小雨', '彩虹'][kind]} strokeWidth="2.6">
    {kind === 0 && <Sun />}
    {kind === 1 && <g transform="translate(15 0) scale(.68)"><Sun /></g>}
    {kind === 3 && <g fill="none" strokeWidth="5">
      <path stroke="#f66859" d="M5 31C5 1 43 1 43 31" />
      <path stroke="#ffc531" d="M10 31C10 8 38 8 38 31" />
      <path stroke="#59b99a" d="M15 31C15 15 33 15 33 31" />
    </g>}
    {kind > 0 && <path fill={kind === 2 ? '#a8c8e8' : 'white'} transform={kind === 2 ? 'translate(1 -9)' : kind === 3 ? 'translate(0 18) scale(.6)' : ''}
      d="M11 39C-1 39 0 25 10 25C11 12 28 12 30 24C43 21 45 39 33 39Z" />}
    {kind === 2 && <path stroke="#217ecf" d="M12 35L10 40M23 37L20 44M34 35L31 40" />}
  </svg>
}

export function Notebook() {
  return <svg viewBox="0 0 92 80" fill="#ff7661" aria-hidden="true" strokeWidth="3.4">
    <g transform="rotate(-11 40 42)">
      <rect x="15" y="10" width="52" height="63" rx="6" fill="white" />
      <rect x="15" y="5" width="52" height="62" rx="5" />
      <path d="M10 16H21M10 29H21M10 43H21M10 56H21M27 6V66" />
      <path fill="#fffbed" d="M34 17H60V34H34Z" />
      <path d="M41 25H53" />
    </g>
    <path fill="#ffd23f" d="M43 65L49 48L77 15Q84 12 88 24L59 56Z" />
    <path fill="white" d="M43 65L49 48L59 56Z" />
    <path d="M47 57L51 61M71 22L81 30" />
  </svg>
}

export function BoxLid() {
  return <svg className="box-lid" viewBox="0 0 220 134" aria-hidden="true" strokeWidth="3">
    <path fill="#e9b36d" d="M23 107L7 34Q4 20 18 18L185 5Q201 5 201 18L209 108Z" />
    <path fill="#ffdf9f" d="M10 40Q7 25 20 25L185 12Q196 11 197 22L199 37L13 54Z" />
    <path fill="#bd7845" d="M15 57L205 40L204 107H23Z" />
    {Object.values(wax).slice(1).map((color, i) => <g key={color} transform={`translate(${17 + i * 27} ${[43,31,39,25,35,22,35][i]}) rotate(${i * 4 - 12} 12 72)`}>
      <path fill={color} d="M0 88V25L8 3Q12 -2 16 3L24 25V88Z" />
      <path d="M1 29H23M1 36H23M1 61H23" strokeWidth="4" />
      <path d="M6 22L11 8M6 43V53" stroke="white" opacity=".7" />
    </g>)}
    <path fill="#ffda58" d="M3 84L63 80Q106 130 159 80L217 77L216 133H4Z" stroke="none" />
    <path fill="none" d="M4 134L3 84L63 80Q106 130 159 80L217 77L216 134" />
    <path d="M8 89L58 86M164 86L211 83" stroke="#fff49d" />
  </svg>
}

export function WaxStick({ color }: { color: string }) {
  return <svg viewBox="0 0 204 46" preserveAspectRatio="none" strokeWidth="3" fill={color} aria-hidden="true">
    <path d="M6 4L171 3L199 18Q205 23 199 28L171 43L6 42Q1 24 6 4Z" />
    <path d="M16 5Q13 23 16 41M23 5Q20 23 23 41M161 4Q157 22 161 41M170 4Q166 23 170 42" strokeWidth="4" />
    <path d="M30 9L152 8M176 12L191 20" stroke="white" opacity=".65" />
    <path d="M28 38L154 37" opacity=".15" />
  </svg>
}

function Smile() {
  return <g fill="none">
    <path d="M-14 -4V-1M14 -4V-1M-6 4Q0 13 6 4" strokeWidth="4" />
    <path d="M-22 4H-17M17 4H22" stroke="#ff9c88" strokeWidth="5" />
  </g>
}

const drawings = {
  frontend: <g>
    <path fill="#538ec6" d="M128 93L123 114H170L164 93" />
    <rect x="80" y="13" width="139" height="86" rx="9" fill="#80beff" />
    <rect x="88" y="21" width="123" height="68" rx="4" fill="#fffdf4" />
    <path fill="#ffdd6c" d="M89 36V25Q89 21 94 21H207Q211 21 211 25V36Z" />
    <path d="M97 28H98M106 28H107M115 28H116" strokeWidth="5" />
    <path fill="none" stroke="#ea5c4d" d="M114 49L101 61L115 72M184 51L196 61L185 73" strokeWidth="5" />
    <g transform="translate(149 61)"><Smile /></g>
    <path fill="#c2e8fe" d="M114 110H177L182 117H109Z" />
    <path fill="white" d="M198 76L207 110L213 102L225 115L232 108L219 96L231 92Z" />
    <path fill="#7fce75" d="M53 97Q56 66 32 65Q30 82 52 83Q52 59 72 58Q73 75 53 80Z" />
    <path fill="#ff8b65" d="M35 91H69L65 116H41Z" />
  </g>,
  engineering: <g transform="rotate(-4 144 75)">
    <path fill="#b6cde2" d="M111 77L78 48C46 61 36 28 46 20L60 34L74 21L62 8Q95 0 91 37L132 67Z" />
    <path fill="#ffca40" d="M188 69L226 20Q236 14 242 31L204 82Z" />
    <path fill="#e05140" d="M86 88V51H135V25Q135 20 142 20H175Q182 20 182 27V51H227V96Z" />
    <path fill="#fff8d3" d="M146 51V31H171V51Z" />
    <rect fill="#ff8460" x="78" y="48" width="153" height="52" rx="8" />
    <path d="M79 64H230M91 54H132" />
    <path fill="#ffe17c" d="M144 58H167V75H144Z" />
    {[110,199].map(x => <g key={x}>
      <circle cx={x} cy="101" r="19" fill="#578bc6" />
      <circle cx={x} cy="101" r="9" fill="#fff5d7" />
      <path d={`M${x} 81v5m0 30v5m-20 -20h5m30 0h5`} />
    </g>)}
    <path d="M34 85H64M45 97H70" stroke="#d04f31" />
  </g>,
  architecture: <g>
    <path fill="#ff695b" d="M151 33V6L179 14L151 21" />
    <path fill="#fbd252" d="M107 113V58H193V113Z" />
    <path fill="#ff8768" d="M98 59L151 24L202 59Z" />
    <path fill="#ffeeb4" d="M130 114V95C130 68 172 68 172 95V114Z" />
    {[59,195].map((x,i) => <g key={x} transform={`translate(${x} 0)`}>
      <rect x="0" y="52" width="46" height="62" rx="3" fill={i ? '#8dd885' : '#7ebeff'} />
      <path fill={i ? '#599fea' : '#fd9e46'} d="M-6 54L22 15L52 54Z" />
      <path fill="white" d="M15 82V72Q23 57 31 72V82Z" />
      <path d="M1 93H45M23 94V114" />
    </g>)}
    <g transform="translate(151 69) scale(.55)"><Smile /></g>
  </g>,
  agent: <g>
    <path fill="none" d="M150 36L144 13M193 100Q242 127 245 80" strokeWidth="5" />
    <circle fill="#ff6059" cx="144" cy="11" r="7" />
    <path fill="#9783ed" d="M102 37Q67 18 65 74Q68 101 105 71M194 36Q229 16 236 69Q236 97 197 74" />
    <rect x="108" y="69" width="84" height="48" rx="19" fill="#7fbef7" />
    <rect x="91" y="26" width="119" height="65" rx="27" fill="#fffef5" />
    <rect x="105" y="39" width="91" height="36" rx="17" fill="#373354" />
    <path fill="none" stroke="#87fff2" strokeWidth="5" d="M121 58Q126 46 131 58M169 58Q174 46 179 58" />
    <path fill="#ff8f86" d="M140 58H160Q150 81 140 58" />
    <path fill="#ffda48" d="M153 91L141 105H149L145 116L161 101H153L157 91Z" />
    <path fill="white" d="M98 117C89 89 136 89 128 117ZM172 117C164 89 211 89 203 117Z" />
    <path stroke="#9062de" fill="none" d="M117 16L110 8M170 16L178 6" />
  </g>,
  question: <g transform="rotate(-9 145 67)">
    <path fill="#f57765" d="M170 85L183 73L225 111Q230 125 210 125Z" />
    <path d="M191 97L202 90" />
    <circle cx="142" cy="57" r="50" fill="#ffcb41" />
    <circle cx="142" cy="57" r="41" fill="#ade4ff" />
    <path fill="none" d="M127 48C126 22 176 36 151 53Q141 58 141 64M141 77V78" strokeWidth="8" />
    <path fill="none" stroke="white" strokeWidth="6" d="M109 53Q111 37 126 28M165 82L172 74" />
    <path fill="none" d="M57 65L73 69M74 43L85 54M72 98L84 90" />
  </g>,
  inspiration: <g>
    <path fill="#ffcc36" d="M133 93C130 80 107 77 107 47C107 -4 193 -5 193 47C193 74 172 80 168 93Z" />
    <path fill="#9bcaff" d="M132 91H169L165 111Q150 126 136 111Z" />
    <path d="M133 100L167 97M136 109L165 106" />
    <path fill="none" stroke="#ffef9f" strokeWidth="6" d="M119 42Q121 25 141 19" />
    <g transform="translate(150 55)"><Smile /></g>
    <path d="M87 47L64 46M97 23L83 11M96 76L78 87M210 29L225 14M216 52H241M205 79L227 92" stroke="#f37b31" strokeWidth="5" />
  </g>,
  life: <g>
    <path d="M163 58C228 29 214 100 161 92" fill="#fff3d1" />
    <path d="M175 67C208 52 194 84 173 81" fill="#ffdfc3" />
    <path fill="#ff907e" d="M62 48H178Q180 116 137 116H105Q64 116 62 48Z" />
    <ellipse cx="120" cy="47" rx="58" ry="13" fill="#fff9ed" />
    <ellipse cx="120" cy="50" rx="48" ry="8" fill="#a96940" />
    <g transform="translate(119 82)"><Smile /></g>
    <path d="M103 31Q111 26 102 20T104 7M129 27Q138 23 127 17T129 5" fill="none" stroke="#b67f60" />
    {[208,234].map((x,i) => <g key={x} transform={`translate(${x} ${86+i*10}) rotate(${i * 65})`}>
      <circle r="24" fill="#edb461" /><path strokeWidth="6" d="M-12 -8H-11M5 -12L6 -10M-2 6H-3M12 8V10M-13 12H-12" />
    </g>)}
  </g>,
}

export function DiaryPicture({ category }: { category: NoteCategory }) {
  return <svg className="diary-picture" style={{ color: wax[category] }} viewBox="0 0 300 130" aria-hidden="true" strokeWidth="3.1">
    <ellipse cx="151" cy="115" rx="108" ry="8" fill="#713912" opacity=".15" stroke="none" />
    <path fill="#ffda42" d="M27 26Q29 39 39 40Q29 42 27 54Q24 42 15 40Q25 38 27 26ZM256 9Q259 21 268 22Q259 24 256 34Q254 24 245 22Q254 20 256 9Z" />
    <path fill="#ff8375" d="M274 62L278 71L288 72L280 79L282 89L274 83L265 88L267 78L260 72L270 71Z" />
    {drawings[category]}
  </svg>
}
