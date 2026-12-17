import { useRef } from 'react'
import { gsap, motionQuery, useGSAP } from './motion'

export function CrayonFilter() {
  const noise = useRef<SVGFETurbulenceElement>(null)
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add(motionQuery, () => {
      let seed = 0
      const timer = window.setInterval(() => {
        if (!document.hidden) noise.current?.setAttribute('seed', String(++seed % 5))
      }, 120)
      return () => clearInterval(timer)
    })
    return () => media.revert()
  })
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <defs>
        <filter id="crayon-line" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence ref={noise} type="fractalNoise" baseFrequency=".065" numOctaves="2" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  )
}
