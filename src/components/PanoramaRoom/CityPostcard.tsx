function Cloud({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return <path fill="#fffbed" transform={`translate(${x} ${y}) scale(${size})`}
    d="M0 0Q-4-12 12-12C18-36 48-34 53-15Q72-21 77-7Q90-9 91 0Z" />
}

function Guangzhou() {
  return <>
    <path fill="#87cdf1" d="M0 0H400V160H0Z" />
    <circle cx="60" cy="44" r="26" fill="#ffe17b" />
    <Cloud x={70} y={56} /><Cloud x={295} y={36} size={0.72} />
    <path fill="#65ac9e" d="M0 98Q55 48 150 93T330 77Q355 61 400 82V130H0Z" />
    <path fill="#b3dfdc" stroke="#527a88" strokeWidth="2" d="M89 118V89H107V78H119V118H160V70H176V91H196V82H207V119H286V76H302V115H319V58H337V118" />
    <g stroke="#4b5061" strokeWidth="3">
      <path fill="#6d9cca" d="M133 120V54L150 45V120M349 120V73H368V120" />
      <path stroke="#f8f8d1" d="M139 63V96M145 57V90M355 80V97" />
    </g>
    <g stroke="#663f46" strokeWidth="3" strokeLinejoin="round">
      <path d="M249 49V6" />
      <path fill="#fff5ce" d="M230 114Q254 72 239 40H260Q243 70 270 114Z" />
      <path stroke="#e46e51" d="M237 108L257 42L243 59L261 103L239 98L256 82L243 75" />
      <path fill="#f17452" d="M237 37H262V44H237ZM242 33H257V37H242Z" />
    </g>
    <path fill="#599258" d="M0 110Q22 86 40 105Q53 85 79 105Q98 92 120 108Q170 95 206 109T284 106Q315 92 337 105Q367 86 400 103V127H0Z" />
    <path fill="#4caccb" d="M0 118H400V160H0Z" />
    <path fill="none" stroke="#fffcdf" strokeWidth="3" d="M27 146H158M75 138H113M220 143H285M303 131H364M340 151H395" />
    <g stroke="#644134" strokeWidth="3" strokeLinejoin="round">
      <path fill="#ffedba" d="M0 124Q87 60 169 124H149Q84 81 18 124Z" />
      <path fill="#ed6044" d="M0 112H203V119H0ZM185 132H265L252 143H194Z" />
      <path fill="#fff8d7" d="M198 132L203 121H239L248 132Z" />
      <path d="M211 124V131M221 124V131M231 124V131" />
    </g>
  </>
}

function Hangzhou() {
  return <>
    <path fill="#a0dace" d="M0 0H400V160H0Z" />
    <circle cx="132" cy="53" r="29" fill="#fff0a2" />
    <Cloud x={151} y={51} size={0.8} /><Cloud x={320} y={40} />
    <path fill="#7db8ac" d="M0 90Q79 32 191 88Q285 21 400 66V145H0Z" />
    <path fill="#479782" d="M0 95Q58 62 149 92T310 76Q363 59 400 82V127H0Z" />
    <g stroke="#593c2e" strokeWidth="2.7" strokeLinejoin="round">
      <path d="M281 30V7" /><circle cx="281" cy="14" r="3" fill="#ffbd52" />
      {[0, 1, 2, 3, 4].map(i =>
        <g key={i} transform={`translate(281 ${26 + i * 14}) scale(${.73 + i * .09} 1)`}>
          <path fill="#f7b465" d="M-16 5H16V22H-16Z" />
          <path d="M-9 9V19M0 9V19M9 9V19" stroke="#ac4c36" strokeWidth="4" />
          <path fill="#376863" d="M-27 5Q-9 3 0-6Q9 3 27 5L21 10H-21Z" />
        </g>)}
    </g>
    <path fill="#6fa74a" d="M0 103Q90 83 153 103Q200 89 227 98Q249 74 276 95Q308 73 333 95Q368 79 400 92V144H0Z" />
    <path fill="#77c4be" d="M0 110H400V160H0Z" />
    <path fill="none" stroke="#fff0bf" strokeWidth="3" d="M0 147H122M37 140H80M175 137H221M277 148H362M235 123H288M110 132H140" />
    <g stroke="#59432d" strokeWidth="3" strokeLinejoin="round">
      <path fill="#ffedb9" d="M10 126Q86 49 179 126H145C132 85 67 83 51 126Z" />
      <path fill="none" d="M12 115Q86 38 180 115M50 85V96M86 76V88M124 82V93M157 98V109" />
      <path fill="#bc6942" d="M210 136Q254 146 302 136L294 147H221Z" />
      <path fill="#ffbc59" d="M233 139V129H268V140M247 130V139M225 129Q252 111 278 129Z" />
    </g>
    <path fill="none" stroke="#374f36" strokeWidth="4" d="M-4 26Q34 9 72 0M18 18V77M35 12V50M57 4V62M82 0V28" />
    <path fill="#528248" d="M0 0H97Q84 17 51 14Q33 30 0 34ZM12 45Q31 61 17 88ZM31 33Q51 37 35 68ZM54 43Q73 61 57 72ZM82 15Q99 23 82 41Z" />
  </>
}

function Shenzhen() {
  return <>
    <path fill="#ffc289" d="M0 0H400V160H0Z" />
    <circle cx="278" cy="66" r="43" fill="#fff2ad" />
    <Cloud x={6} y={46} /><Cloud x={304} y={59} size={0.9} />
    <path fill="#e99b77" d="M0 88Q110 42 191 88T400 69V130H0Z" />
    <path fill="#9d91a1" d="M0 111V87H54V70H72V108H110V74H132V89H163V57H174V107H217V66H242V95H265V82H282V111H316V73H334V65H351V111Z" />
    <g stroke="#544058" strokeWidth="3" strokeLinejoin="round">
      <path fill="#6585a0" d="M75 112V57L93 44V112M121 112V68H146V112M217 112V81H234V112M294 112Q286 65 308 44Q306 77 315 112Z" />
      <path fill="#ffe9a8" d="M174 113L178 52L193 23L205 52L211 113Z" />
      <path fill="#5a83a2" d="M184 113L186 52L193 23L198 52L202 113Z" />
      <path stroke="#ffe3a1" d="M82 62V88M129 76V92M138 76V92M276 101H260M299 86V97" />
    </g>
    <path fill="#498672" d="M0 111Q17 85 61 103Q94 91 133 109Q160 101 187 107Q244 91 268 108Q323 88 400 109V130H0Z" />
    <path fill="#689eb6" d="M0 116H400V160H0Z" />
    <path fill="none" stroke="#ffeda8" strokeWidth="4" d="M74 147H119M225 126H314M252 137H294M232 149H282M135 130H164" />
    <g stroke="#604538" strokeWidth="2.8" strokeLinejoin="round">
      <path fill="#fff7da" d="M183 141L204 114V141ZM210 125L219 141H210Z" />
      <path fill="#dd543e" d="M177 144H223L216 152H186Z" />
      <path fill="#c98047" d="M39 160Q35 123 48 85Q44 126 51 160ZM366 160Q373 83 351 57Q366 96 351 160Z" />
      <path fill="#397757" d="M350 58Q304 46 310 84Q324 65 349 62Q320 76 335 100Q340 80 354 63Q372 87 389 79Q379 59 356 57Q373 44 398 56Q389 32 354 51Q370 17 347 15L350 51Q322 16 303 39Q330 36 350 58ZM45 89Q4 83 8 116Q21 97 42 96Q49 117 69 122Q64 98 52 90Q75 80 91 99Q87 64 51 84Q60 56 42 54V82Q22 58 5 77Q23 74 45 89Z" />
    </g>
  </>
}

const landscapes: Record<string, typeof Guangzhou> = { jiawei: Guangzhou, hikvision: Hangzhou, weigou: Shenzhen }

export function CityPostcard({ id }: { id: string }) {
  const Landscape = landscapes[id]
  if (!Landscape) return null
  return (
    <svg className="experience-timeline__print" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <Landscape />
      <path d="M103 26q8-2 14 6q2-9 13-11M142 15q7-1 10 4q2-6 9-7" transform={id === 'jiawei' ? 'translate(40 6)' : undefined}
        fill="none" stroke="#574844" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
