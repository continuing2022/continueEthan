import { useRef } from 'react'
import { gsap, motionQuery, SplitText, useGSAP } from '../components/crayon/motion'

export function useBounceTitle() {
  const heading = useRef<HTMLHeadingElement>(null)
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add(motionQuery, () => {
      const split = SplitText.create(heading.current!, { type: 'chars', tag: 'span' })
      gsap.timeline({ delay: 0.2 })
        .from(split.chars, {
          yPercent: 120, opacity: 0, rotation: () => gsap.utils.random(-12, 12),
          duration: 0.53, stagger: 0.065, ease: 'back.out(2.5)',
        })
        .to(split.chars, {
          scaleY: 0.85, transformOrigin: '50% 95%',
          duration: 0.1, stagger: { each: 0.065, repeat: 1, yoyo: true },
        }, 0.54)
      return () => split.revert()
    })
    return () => media.revert()
  })
  return heading
}
