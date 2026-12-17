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
      const peek = gsap.quickTo(dog, 'y', { duration: .45, ease: 'back.out(2)' })
      const turn = gsap.quickTo(dog.querySelector('g')!, 'rotation', { duration: .25 })
      gsap.set(dog.querySelector('g'), { svgOrigin: '62 80' })
      function look(event: PointerEvent) {
        const card = (event.target as Element).closest('[data-card]')
        if (!card) return turn(0)
        const rect = card.getBoundingClientRect()
        turn(rect.top + rect.height / 2 < innerHeight * .6 ? 13 : -10)
      }
      function scroll() { peek(18 * Math.cos(scrollY / 105) - 8) }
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
      <svg aria-hidden="true" viewBox="0 0 126 120" fill="white" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M33 185L33 120Q24 58 71 59Q111 58 98 120L98 185" />
        <path fill="#ef5547" d="M30 76Q64 98 97 75L90 92L64 111L37 94Z" />
        <g>
          <path d="M32 30Q41 12 56 16Q62 6 75 15Q94 12 99 34Q117 69 88 79Q62 91 32 77Q9 65 32 30Z" />
          <path d="M42 22Q22 15 8 46Q0 70 26 58L33 43M87 26Q105 13 118 52Q120 68 101 61L94 47" />
          <path stroke="#fcbaae" strokeWidth="6" d="M24 34L15 49M102 34L110 50" />
          <path d="M38 40Q42 36 46 38M70 37Q75 34 79 40" fill="none" />
          <path strokeWidth="5" d="M42 49V51M73 49V51" />
          <path stroke="#ffae94" strokeWidth="6" d="M34 60H40M75 60H81" />
          <path fill="#fe8275" d="M49 65Q55 84 65 65" />
          <path fill="none" d="M45 64Q51 69 56 62Q62 70 68 63" />
          <path d="M53 57Q56 55 59 57L56 60Z" fill="currentColor" />
        </g>
      </svg>
      {atEnd && <button type="button" className="jelly" onClick={() => {
        window.scrollTo({ top: 0, behavior: matchMedia(motionQuery).matches ? 'smooth' : 'instant' })
        document.querySelector('h1')?.focus({ preventScroll: true })
      }}>回到顶部 ↑</button>}
    </div>
  )
}
