import { useRef, useState } from 'react'
import { gsap, motionQuery, useGSAP } from './motion'

export function ShiroGuide() {
  const guide = useRef<HTMLDivElement>(null)
  const [atEnd, setAtEnd] = useState(false)

  useGSAP(() => {
    const dog = guide.current!
    const page = dog.closest('main')!
    const media = gsap.matchMedia()
    media.add(motionQuery, () => {
      const head = dog.querySelector('.shiro-head')!
      const peek = gsap.quickTo(dog.querySelector('svg')!, 'y', { duration: .45, ease: 'back.out(2)' })
      const turn = gsap.quickTo(head, 'rotation', { duration: .25 })
      gsap.set(head, { svgOrigin: '114 98' })
      function look(event: PointerEvent) {
        const card = (event.target as Element).closest('[data-card]')
        if (!card) return turn(0)
        const rect = card.getBoundingClientRect()
        turn(rect.top + rect.height / 2 < innerHeight * .6 ? 12 : -6)
      }
      function scroll() { peek(4 * (Math.cos(scrollY / 105) - 1)) }
      scroll()
      page.addEventListener('pointerover', look)
      window.addEventListener('scroll', scroll)
      return () => {
        page.removeEventListener('pointerover', look)
        window.removeEventListener('scroll', scroll)
      }
    })
    function checkEnd() {
      setAtEnd(scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 3)
    }
    const observer = new ResizeObserver(checkEnd)
    observer.observe(page)
    window.addEventListener('scroll', checkEnd)
    return () => {
      media.revert()
      observer.disconnect()
      window.removeEventListener('scroll', checkEnd)
    }
  }, { scope: guide })

  return (
    <div className="shiro" ref={guide}>
      <svg aria-hidden="true" viewBox="0 0 216 174" fill="#fffaf0" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="111" cy="160" rx="71" ry="7" fill="currentColor" opacity=".13" stroke="none" />
        <path d="M78 145C64 151 39 149 41 138C42 126 56 120 64 123C68 125 56 129 59 136Q61 142 77 138Z" />
        <path d="M99 94Q99 115 86 121C69 130 63 149 76 151Q84 153 100 152Q100 157 108 156Q114 156 114 151L128 152Q128 158 135 157Q141 157 142 151Q166 157 161 145Q159 135 148 124Q154 99 143 85Z" />
        <path d="M99 134L100 152M114 151L115 141M127 141L128 152M142 151Q145 143 143 136" />
        <path fill="#bce4e9" d="M97 103Q82 105 72 116Q94 121 97 103Q111 114 131 122Q147 109 148 87L99 89Z" />
        <g className="shiro-head">
          <path d="M148 22Q164 2 180 20C196 28 210 45 205 53C198 64 181 52 174 38Z" />
          <path d="M42 70Q44 55 51 47M42 70C40 85 32 99 19 95C7 92 9 78 19 65C28 56 40 31 53 40Q64 26 81 22Q94 11 110 15Q119 11 131 11C155 8 175 30 180 53Q188 80 161 87Q148 93 136 95Q125 102 108 99C77 110 51 102 44 82Q42 76 42 70Z" />
          <path fill="none" strokeWidth="3.2" d="M55 68C51 45 73 34 88 54M131 39C126 14 145 9 160 31" />
          <path strokeWidth="6.5" d="M74 70L74.5 71.5M151 47L151.5 48.5" />
          <path fill="currentColor" strokeWidth="2" d="M108 80C111 77 114 80 119 77Q123 74 127 74C132 74 133 70 135 72Q137 75 129 77Q125 77 123 81L119 80Q108 86 108 80Z" />
        </g>
      </svg>
      {atEnd && <button type="button" className="jelly" onClick={() => {
        window.scrollTo({ top: 0, behavior: matchMedia(motionQuery).matches ? 'smooth' : 'instant' })
        document.querySelector('h1')?.focus({ preventScroll: true })
      }}>回到顶部 ↑</button>}
    </div>
  )
}
