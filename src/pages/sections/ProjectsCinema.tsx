import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Flip, gsap, motionQuery, ScrollTrigger, useGSAP } from '../../components/crayon/motion'
import { Stamp } from '../../components/crayon/Stamp'
import { Tape } from '../../components/crayon/Tape'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { content } from '../content'
import { Marquee, PhoneArt } from './CinemaArt'
import { useEntryHash } from '../../hooks/useEntryHash'
import { ScreeningRoom, StackStickers } from './ScreeningRoom'
import './cinema.css'

const films = content.projects
const last = films.length - 1
const wrap = gsap.utils.wrap(0, films.length)
const scrollRange = () => document.documentElement.scrollHeight - innerHeight
const number = (index: number) => String(index + 1).padStart(2, '0')

function Poster({ index, active, open }: { index: number; active: boolean; open: (button: HTMLButtonElement) => void }) {
  const entry = films[index]
  const phone = entry.id === 'foodnote' || entry.id === 'dailo'
  return <article id={entry.id} className="movie" data-card="" data-active={active || undefined}
    data-flip-id={entry.id} aria-label={entry.title}>
    <div className="poster" onClick={event => {
      if ((event.target as Element).closest('a,button') || window.getSelection()?.toString()) return
      open(event.currentTarget.querySelector<HTMLButtonElement>('.admit')!)
    }}>
      <Tape />
      <header>
        <span className="show-number">NO.{number(index)} / {number(last)}</span>
        <h2>{entry.title}</h2>
        <span className="movie-type">{entry.meta}</span>
      </header>
      <div className={phone ? 'preview phone' : 'preview'}>
        {phone && <PhoneArt food={entry.id === 'foodnote'} />}
        <img src={entry.cover} alt={`${entry.title} 项目封面`} loading={active ? 'eager' : 'lazy'} />
        {entry.recording && <span className="has-film">▶ 含实机放映</span>}
        <Stamp>好评上映 ★</Stamp>
      </div>
      <div className="ticket-stub">
        <p>{entry.detail}</p>
        <StackStickers stack={entry.showcase.stack} />
        <div className="ticket-actions">
          <button type="button" className="jelly admit" aria-haspopup="dialog" aria-label={`进入放映厅 · ${entry.title}`}
            onClick={event => open(event.currentTarget)}>进入放映厅 ▶</button>
          <a className="jelly" href={entry.linkUrl} target="_blank" rel="noreferrer">GitHub ↗</a>
        </div>
        <i className="barcode" aria-hidden="true" />
      </div>
    </div>
  </article>
}

function FilmStrip({ current, select }: { current: number; select: (index: number) => void }) {
  return <footer className="film-controls">
    <button type="button" className="jelly" onClick={() => select(wrap(current - 1))}>← 上一部</button>
    <div className="film-strip">
      <div className="frames" aria-hidden="true"><i /></div>
      <span aria-live="polite" aria-atomic="true">{number(current)} / {number(last)} · 正在放映 {films[current].title}</span>
    </div>
    <button type="button" className="jelly" onClick={() => select(wrap(current + 1))}>下一部 →</button>
  </footer>
}

export function ProjectsCinema() {
  const root = useRef<HTMLElement>(null)
  const [current, setCurrent] = useState(0)
  const horizontal = useMediaQuery(`(min-width: 980px) and ${motionQuery}`)
  const location = useLocation()
  const navigate = useNavigate()
  const hash = useEntryHash()
  const showing = films.findIndex(entry => entry.id === hash)
  const returnTo = useRef<HTMLButtonElement | null>(null)
  const start = useRef<Flip.FlipState | null>(null)

  const select = useCallback((index: number, instant = false) => {
    const behavior = instant || !matchMedia(motionQuery).matches ? 'instant' : 'smooth'
    if (horizontal) {
      window.scrollTo({ top: scrollRange() * index / last, behavior })
    } else {
      document.getElementById(films[index].id)?.scrollIntoView({ block: 'center', behavior })
    }
  }, [horizontal])

  useLayoutEffect(() => {
    if (showing < 0) {
      window.scrollTo(0, 0)
      root.current!.querySelector('h1')!.focus({ preventScroll: true })
    }
  }, [])

  useGSAP(() => {
    const cards = Array.from(root.current!.querySelectorAll<HTMLElement>('.movie'))
    if (!horizontal) {
      function track() {
        const distances = cards.map(card => {
          const rect = card.getBoundingClientRect()
          return Math.abs(rect.top + rect.height / 2 - innerHeight / 2)
        })
        setCurrent(distances.indexOf(Math.min(...distances)))
      }
      track()
      window.addEventListener('scroll', track)
      window.addEventListener('resize', track)
      return () => {
        window.removeEventListener('scroll', track)
        window.removeEventListener('resize', track)
      }
    }

    // Wrap offstage so the first and last screenings also have two neighbours.
    const offset = gsap.utils.wrap(-films.length / 2, films.length / 2)
    const playhead = { frame: 0 }
    const progress = root.current!.querySelector<HTMLElement>('.frames i')!
    let previous = -1
    function project(frame = playhead.frame) {
      const nearest = Math.round(frame)
      progress.style.transform = `scaleX(${(1 + frame) / films.length})`
      cards.forEach((card, i) => {
        const delta = offset(i - frame)
        const distance = Math.abs(delta)
        const side = Math.min(1, distance)
        card.style.transform = `translate3d(${delta * 103}%, ${side * 3}%, 0) scale(${1 - side * .135}) rotate(${delta * 2}deg)`
        card.style.opacity = String(gsap.utils.clamp(0, 1, (1.85 - distance) * 1.5))
        if (previous !== nearest) card.inert = Math.abs(offset(i - nearest)) > 1
      })
      if (previous !== nearest) setCurrent(nearest)
      previous = nearest
    }
    project()
    gsap.to(playhead, {
      frame: last, ease: 'none', onUpdate: project,
      scrollTrigger: {
        trigger: root.current, start: 0, end: scrollRange, scrub: .32, invalidateOnRefresh: true,
        // A refresh can seek silently on direct entry at a non-zero scroll position.
        onRefresh: trigger => project(trigger.progress * last),
      },
    })
    const refresh = requestAnimationFrame(() => ScrollTrigger.refresh())
    return () => {
      cancelAnimationFrame(refresh)
      cards.forEach(card => {
        card.inert = false
        card.style.removeProperty('transform')
        card.style.removeProperty('opacity')
      })
      progress.style.removeProperty('transform')
    }
  }, { scope: root, dependencies: [horizontal], revertOnUpdate: true })

  useLayoutEffect(() => {
    if (showing >= 0) {
      // Browser fragment navigation can scroll the card and blur the modal after React commits.
      function align() {
        select(showing, true)
        root.current?.querySelector<HTMLButtonElement>('.screening header button')?.focus({ preventScroll: true })
      }
      align()
      returnTo.current = document.getElementById(films[showing].id)!.querySelector('.admit')
      window.addEventListener('hashchange', align)
      return () => window.removeEventListener('hashchange', align)
    }
  }, [showing, select])

  useLayoutEffect(() => {
    if (showing >= 0) return
    // Wait for React to unmount the modal and for the destination card to become interactive.
    if (returnTo.current && !returnTo.current.closest('[inert]')) {
      const target = returnTo.current
      requestAnimationFrame(() => target.focus({ preventScroll: true }))
      returnTo.current = null
      start.current = null
    }
    function keys(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      const index = wrap(current + (event.key === 'ArrowLeft' ? -1 : 1))
      select(index)
      root.current!.querySelectorAll<HTMLButtonElement>('.picks button')[index].focus({ preventScroll: true })
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [showing, select, current])

  function screen(index: number) {
    void navigate({ search: location.search, hash: films[index]?.id ?? '' }, { replace: true, state: location.state })
  }

  return <section className="cinema" ref={root}>
    <div className="cinema-stage">
      <Marquee />
      <nav className="picks" aria-label="快速选片">
        {films.map((entry, index) => <button type="button" key={entry.id} aria-current={index === current || undefined}
          onClick={() => select(index)}><b>{number(index)}</b>{entry.title}</button>)}
      </nav>
      <div className="posters">
        {films.map((entry, index) => <Poster key={entry.id} index={index} active={index === current}
          open={button => {
            if (matchMedia(motionQuery).matches) start.current = Flip.getState(button.closest('.movie')!)
            screen(index)
          }} />)}
      </div>
      <FilmStrip current={current} select={select} />
    </div>
    {showing >= 0 && <ScreeningRoom index={showing} start={start.current} close={() => screen(-1)} select={screen} />}
  </section>
}
