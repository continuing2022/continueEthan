import type { ExhibitSelection } from './WallExhibits'

const apps = [
  {
    id: 'projects', label: '项目', color: '#FFC642',
    symbol: <path d="M8 46V15Q8 11 13 11H25L32 18H51Q56 18 56 23V45Q56 51 51 51H13Q8 51 8 46ZM9 27H55" />,
  },
  {
    id: 'resume', label: '简历', color: '#74B7EC',
    symbol: <>
      <path d="M13 11Q13 7 18 7H39L51 19V52Q51 57 46 57H18Q13 57 13 52ZM38 8V20H50" />
      <circle cx="32" cy="30" r="6" />
      <path d="M21 47Q24 39 32 39T43 47" fill="none" />
    </>,
  },
  {
    id: 'notes', label: '笔记', color: '#FFF2C2',
    symbol: <>
      <path d="M49 33V50Q49 55 44 55H17Q12 55 12 50V14Q12 9 17 9H34M6 19H17M6 32H17M6 45H17" fill="none" />
      <path d="M27 36L29 27L48 8Q51 5 55 9Q59 13 56 16L37 35Z" />
    </>,
  },
  {
    id: 'game', label: '游戏', color: '#E85A44',
    symbol: <>
      <path d="M5 43Q9 14 19 15H45Q56 14 59 43Q59 57 48 48L41 40H23L16 48Q5 57 5 43Z" />
      <path d="M16 28H28M22 22V34M41 31H42M48 25H49" fill="none" />
    </>,
  },
] as const

const flowers = [
  [55, 455], [140, 423], [240, 467], [367, 411], [487, 451], [587, 409],
  [708, 447], [829, 415], [962, 456], [1085, 416], [1192, 470], [1260, 427],
  [96, 546], [170, 621], [372, 532], [618, 577], [864, 516], [1119, 605], [1230, 541],
]

function Hillside() {
  return (
    <svg className="desk-wallpaper" viewBox="0 0 1280 720" aria-hidden="true">
      <defs>
        <linearGradient id="desktop-sky" x2="0" y2="1">
          <stop stopColor="var(--zenith)"/><stop offset=".65" stopColor="var(--horizon)"/>
        </linearGradient>
        <g id="desk-cloud" fill="var(--cloud)">
          <path d="M0 55Q-5 33 24 32Q32 -3 64 14C99 -65 171 -24 177 17Q227 -2 238 38Q284 33 276 59Q268 65 247 65H21Q4 64 0 55Z"/>
        </g>
        <g id="desk-poplar">
          <path stroke="#804331" strokeWidth="13" d="M0 0V-82"/>
          <ellipse cx="0" cy="-109" rx="43" ry="76" fill="var(--leaves)" stroke="#396546" strokeWidth="4"/>
          <path d="M-35 -82Q-44 -165 12 -177Q-24 -144 -18 -79Z" fill="#FFF08F" opacity=".35"/>
        </g>
      </defs>
      <path fill="url(#desktop-sky)" d="M0 0H1280V720H0Z"/>
      <circle cx="215" cy="155" r="113" fill="#FFF4A5" opacity=".28"/>
      <circle cx="215" cy="155" r="92" fill="var(--sun)"/>
      <use href="#desk-cloud" x="257" y="152"/>
      <use href="#desk-cloud" transform="translate(1050 63) scale(.82)"/>
      <use href="#desk-cloud" transform="translate(-79 218) scale(.69)"/>
      <g className="desk-stars" fill="#FFF5AE">
        {[45, 120, 355, 518, 624, 700, 869, 993, 1174, 1230].map((x,i) =>
          <path key={x} transform={`translate(${x} ${43 + i * 83 % 175})`} d="M0 -14L4 -3L12 0L4 3L0 14L-4 3L-12 0L-4 -3Z" />)}
      </g>
      <path className="desk-birds" d="M577 106q21 -7 35 9q11 -23 32 -22 M657 83q14 -4 24 7q7 -15 22 -16" fill="none" stroke="#456886" strokeWidth="6" strokeLinecap="round"/>
      <path d="M0 329Q244 204 561 344Q974 115 1280 239V720H0Z" fill="var(--distant)"/>
      <path d="M0 265Q305 249 614 362Q887 267 1280 326V720H0Z" fill="var(--meadow)"/>
      <use href="#desk-poplar" transform="translate(1068 366) scale(.78)"/>
      <use href="#desk-poplar" transform="translate(1003 367) scale(1.1)"/>
      <g stroke="#773F2D" strokeLinejoin="round" strokeWidth="5">
        <path d="M707 263H929V389H707Z" fill="var(--house)"/>
        <path d="M870 263H929V389H870Z" fill="#A15537" opacity=".35" stroke="none"/>
        <path d="M865 225V160H898V224Z" fill="#B36643"/>
        <path d="M674 273L741 176H893L955 273Z" fill="var(--roof)"/>
        <path d="M826 176H893L955 273H888Z" fill="#772F29" opacity=".32" stroke="none"/>
        <path d="M746 390V310H790V390" fill="#9E5941"/>
        <path d="M818 303H872V346H818ZM845 303V346" fill="var(--pane)"/>
      </g>
      <path fill="var(--lawn)" d="M0 410Q327 344 649 370T1280 366V720H0Z"/>
      <g fill="#FFF1A1">
        {flowers.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="6" ry="4" />)}
      </g>
    </svg>
  )
}

export function DeskDesktop({ onOpen, onGame }: {
  onOpen: (sel: ExhibitSelection) => void
  onGame: () => void
}) {
  return <>
    <Hillside />
    <nav aria-label="书桌菜单">
      {apps.map(({ id, label, symbol, color }) => (
        <button key={id} type="button" onClick={() => id === 'game' ? onGame() : onOpen({ section: id })}>
          <span style={{ backgroundColor: color }}>
            <svg viewBox="0 0 64 64" aria-hidden="true" stroke="#503625" fill="#FFF9DD99" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">{symbol}</svg>
          </span>
          {label}
        </button>
      ))}
    </nav>
  </>
}
