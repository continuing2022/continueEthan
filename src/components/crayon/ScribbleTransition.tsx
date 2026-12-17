import { createContext, useContext, useRef, type MouseEvent, type PropsWithChildren } from 'react'
import { Link, useLocation, useNavigate, type LinkProps } from 'react-router-dom'
import { gsap, motionQuery, useGSAP } from './motion'

// A single continuous stroke lets DrawSVG erase from the tail as the next route mounts.
const stroke = 'M-70 -80L-30 1120L140 -135L100 1130L270 -120L240 1130L415 -140L370 1120L540 -140L510 1140L672 -130L650 1130L804 -140L782 1150L951 -140L916 1130L1080 -130L1070 1120'

const Follow = createContext<(event: MouseEvent, path: string) => void>(() => {})

export function CrayonLink({ to, ...props }: Omit<LinkProps, 'to' | 'onClick'> & { to: string }) {
  const follow = useContext(Follow)
  return <Link {...props} to={to} onClick={event => follow(event, to)} />
}

export function ScribbleTransition({ children }: PropsWithChildren) {
  const navigate = useNavigate()
  const location = useLocation()
  const line = useRef<SVGPathElement>(null)
  const page = useRef<HTMLElement>(null)
  const cover = useRef<gsap.core.Tween | null>(null)
  const pending = useRef<(() => void) | null>(null)

  function finish() {
    const go = pending.current
    pending.current = null
    go?.()
  }

  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add(motionQuery, () => {
      gsap.fromTo(line.current, { drawSVG: '0% 100%' }, { drawSVG: '100% 100%', duration: .4, ease: 'power2.inOut' })
      cover.current = gsap.fromTo(line.current, { drawSVG: '0% 0%' }, {
        paused: true, immediateRender: false, drawSVG: '0% 100%', duration: .36,
        ease: 'power2.inOut', overwrite: 'auto', onComplete: finish,
      })
      return () => { cover.current = null }
    })
    media.add('(prefers-reduced-motion: reduce)', () => {
      finish()
      gsap.from(page.current, { opacity: 0, duration: .16, clearProps: 'opacity' })
    })
    return () => media.revert()
  }, { scope: page })

  function follow(event: MouseEvent, path: string) {
    if (event.defaultPrevented || event.button || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    if (pending.current) return
    const [pathname] = path.split('#')
    if (location.pathname.replace(/\/+$/, '') === pathname.replace(/\/+$/, '')) {
      if (location.hash || path.includes('#')) void navigate(path, { replace: true, state: location.state })
      if (!path.includes('#')) window.scrollTo(0, 0)
      return
    }
    const home = pathname === '/'
    pending.current = () => {
      if (home && location.state?.fromHome) void navigate(-1)
      else void navigate(path, { replace: home })
    }
    if (cover.current) cover.current.restart()
    else finish()
  }

  return (
    <main ref={page} className="section-page">
      <Follow.Provider value={follow}>{children}</Follow.Provider>
      <svg className="scribble" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        <path ref={line} d={stroke} fill="none" stroke="var(--kinder-yellow)" strokeWidth="222" strokeLinecap="round" />
      </svg>
    </main>
  )
}
