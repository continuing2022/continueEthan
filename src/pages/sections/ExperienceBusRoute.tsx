import { useLayoutEffect, useRef, useState } from 'react'
import { CrayonLink } from '../../components/crayon/ScribbleTransition'
import { CityPostcard } from '../../components/PanoramaRoom/CityPostcard'
import { gsap, motionQuery, ScrollTrigger, useGSAP } from '../../components/crayon/motion'
import { Stamp } from '../../components/crayon/Stamp'
import { Stickers } from '../../components/crayon/Sticker'
import { Tape } from '../../components/crayon/Tape'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { content, resumeProfile, type Entry } from '../content'
import { useEntryHash } from '../../hooks/useEntryHash'
import { experienceMetrics } from './experienceMetrics'
import { SchoolBus, Sky, Village } from './RouteArt'
import { SectionTitle } from './SectionTitle'
import './experience.css'

const stops = [...content.experience].sort((a, b) => a.meta.localeCompare(b.meta))
const stackedQuery = '(max-width: 979px)'
const horizontal = 'C360 166 444 115 600 115S840 166 1000 128'
const vertical = 'C65 420 13 542 39 750S13 1070 39 1260'

function Road({ stacked }: { stacked: boolean }) {
  const route = stacked ? 'M39 240' + vertical : 'M200 128' + horizontal
  const road = stacked
    ? 'M39 -4Q18 110 39 240' + vertical + 'Q65 1370 39 1504'
    : 'M-1000 62H-155Q-28 62 200 128' + horizontal + 'Q1220 79 1350 79H2200'
  const width = stacked ? 38 : 68
  return (
    <div className="road">
      <svg className="road-map" viewBox={stacked ? '0 0 78 1500' : '0 0 1200 220'} aria-hidden="true"
        preserveAspectRatio={stacked ? 'none' : 'xMidYMid meet'}>
        <g fill="none">
          <path d={road} stroke="#624631" strokeWidth={width + 6} />
          <path d={road} stroke="#efd7ab" strokeWidth={width} />
          <path d={road} stroke="#fff1d1" strokeWidth={width - 10} />
          <path d={road} stroke="#f2dbb7" strokeWidth={width - 15} />
          <path d={route} className="driven" stroke="#ffbf35" strokeWidth={stacked ? 14 : 22} />
          <path d={road} stroke="#947257" strokeWidth="4" strokeDasharray={stacked ? '14 15' : '20 23'} />
        </g>
        <g className="bus-position">
          <g transform={stacked ? 'scale(.31)' : 'scale(.86)'}><SchoolBus /></g>
        </g>
      </svg>
      {!stacked && <Village />}
    </div>
  )
}

function FlipArrow() {
  return (
    <svg aria-hidden="true" width="22" height="20" viewBox="0 0 24 22">
      <path d="M4 12Q3 3 14 4L21 5M17 1L22 5L17 10M21 12Q20 20 10 19L3 18M7 14L2 18L6 22" fill="none" strokeWidth="2.6" />
    </svg>
  )
}

function Count({ value }: { value: string }) {
  return <span data-value={value}>{value}</span>
}

function Postcard({ entry, index, highlighted }: { entry: Entry; index: number; highlighted: boolean }) {
  const [open, setOpen] = useState(highlighted)
  const card = useRef<HTMLElement>(null)
  const { primary, decrease, sizes, bundle, badge } = experienceMetrics(entry)
  const city = entry.title.slice(0, 2)

  useLayoutEffect(() => {
    if (highlighted) setOpen(true)
  }, [highlighted])

  useGSAP(() => {
    const media = gsap.matchMedia()
    const face = card.current!.querySelector(open ? '.card-back' : '.card-front')!
    const numbers = face.querySelectorAll<HTMLElement>('[data-value]')
    media.add(motionQuery, () => {
      if (open) {
        gsap.from(face.querySelectorAll('mark'), {
          '--fill': 0, delay: .28, stagger: .09, duration: .32, ease: 'power1.out',
        })
      }
      if (!numbers.length) return
      const count = gsap.timeline({
        delay: open ? .28 : .38,
        scrollTrigger: { trigger: card.current, start: 'top 92%', once: true },
      })
      numbers.forEach(number => {
        const value = number.dataset.value!
        const digits = value.split('.')[1]?.length ?? 0
        number.textContent = (0).toFixed(digits)
        const counter = { n: 0 }
        count.to(counter, {
          n: Number(value), duration: .95, ease: 'power2.out',
          onUpdate: () => { number.textContent = counter.n.toFixed(digits) },
        }, 0)
      })
      return () => numbers.forEach(number => { number.textContent = number.dataset.value! })
    })
    return () => media.revert()
  }, { scope: card, dependencies: [open], revertOnUpdate: true })

  function flip() {
    setOpen(!open)
    card.current?.querySelector('.work-list')?.scrollTo(0, 0)
  }

  return (
    <article ref={card} className="station" id={entry.id} data-card="" data-highlighted={highlighted || undefined}>
      <div className="postcard">
        <div className="station-sign" aria-hidden="true">
          <span>0{index + 1}</span>{city}
          {entry.current && <i />}
        </div>
        <button type="button" className="flip-card" aria-expanded={open}
          aria-label={`${entry.title}，${open ? '翻回正面' : '翻看工作要点'}`} onClick={flip}>
          {open && <>翻回正面 <FlipArrow /></>}
        </button>
        <div className="card-fold" data-open={open}>
          <div className="card-face card-front" aria-hidden={open}>
            <Tape />
            <CityPostcard id={entry.id} />
            <div className="card-info">
              <div className="job-date">{entry.period}<span>{entry.role}</span></div>
              <h2>{entry.title}</h2>
              <p>{entry.detail}</p>
              <div className="job-result">
                {primary ? (
                  <div className="metric">
                    <strong>{decrease && '−'}<Count value={primary.number} />{decrease && '%'}</strong>
                    <span>{primary.label}</span>
                  </div>
                ) : badge && <Stamp>{badge}</Stamp>}
                <span className="flip-hint" aria-hidden="true">翻一翻 <FlipArrow /></span>
              </div>
              <Stickers tags={entry.tags} />
            </div>
          </div>
          <div className="card-face card-back" aria-hidden={!open} inert={!open}
            onClick={() => { if (!window.getSelection()?.toString()) flip() }}>
            <h2>{entry.shortTitle} · 工作要点</h2>
            <div className="work-list" tabIndex={open ? 0 : -1} role="region" aria-label={`${city}工作要点`}>
              {sizes && <div className="job-numbers">
                <span>新增仓库页面 JS 体积</span>
                <strong><Count value={sizes[0]} /> MB → <Count value={sizes[1]} /> MB</strong>
              </div>}
              {bundle && <div className="job-numbers">
                <span>共享版小程序主包</span>
                <strong>−<Count value={bundle} />%</strong>
              </div>}
              <ul>
                {entry.highlights?.map(line => {
                  const [keyword, ...rest] = line.split('：')
                  return <li key={line}><mark>{keyword}</mark>{rest.length > 0 && '：' + rest.join('：')}</li>
                })}
              </ul>
            </div>
            <span className="work-count">共 {entry.highlights?.length} 条要点</span>
          </div>
        </div>
      </div>
    </article>
  )
}

export function ExperienceBusRoute() {
  const wrapper = useRef<HTMLElement>(null)
  const hash = useEntryHash()
  const stacked = useMediaQuery(stackedQuery)

  useGSAP(() => {
    const root = wrapper.current!
    const cards = Array.from(root.querySelectorAll<HTMLElement>('.station'))
    const bus = root.querySelector('.bus-position')!
    const path = root.querySelector<SVGPathElement>('.driven')!
    const media = gsap.matchMedia()
    media.add({ motion: motionQuery, reduced: '(prefers-reduced-motion: reduce)' }, context => {
      const moving = context.conditions!.motion
      // Keep the axle midpoint at the path coordinates, independent of the vehicle's SVG bounding box.
      const point = path.getPointAtLength(moving ? 0 : path.getTotalLength())
      const position = { x: point.x, y: point.y, rotation: 0 }
      function placeBus() {
        bus.setAttribute('transform', `translate(${position.x} ${position.y}) rotate(${position.rotation})`)
      }
      placeBus()
      if (!moving) return
      const pops = cards.map((card, i) => gsap.fromTo(card, {
        scale: .93, y: 9,
      }, { scale: 1, y: 0, duration: .55, ease: 'back.out(2.3)', delay: i ? 0 : .27, paused: true }))
      let active = -1
      function arrive(progress: number) {
        const next = Math.min(cards.length - 1, Math.floor(progress * (cards.length - 1) + .23))
        if (active === next) return
        active = next
        cards.forEach((card, i) => {
          card.toggleAttribute('data-here', i === active)
          if (i <= active) pops[i].play()
          else pops[i].reverse()
        })
      }
      arrive(0)
      const drive = gsap.timeline({
        defaults: { duration: 1, ease: 'none' },
        onUpdate() { arrive(this.progress()) },
        scrollTrigger: { trigger: root, start: 0, end: 'max', scrub: stacked ? true : .35, invalidateOnRefresh: true },
      })
      drive.fromTo(path, { drawSVG: '0%' }, { drawSVG: '100%' }, 0)
        .to(position, { motionPath: { path, autoRotate: !stacked }, onUpdate: placeBus }, 0)
        .to('.bus-wheel', { rotation: 1080, svgOrigin: '0 0' }, 0)
      if (!stacked) drive.to('.bus-body', { y: -3, duration: .025, yoyo: true, repeat: 39, ease: 'sine.inOut' }, 0)
      return () => cards.forEach(card => card.removeAttribute('data-here'))
    })
    const frame = requestAnimationFrame(() => ScrollTrigger.refresh())
    return () => {
      cancelAnimationFrame(frame)
      media.revert()
    }
  }, { scope: wrapper, dependencies: [stacked], revertOnUpdate: true })

  useLayoutEffect(() => {
    const index = stops.findIndex(stop => stop.id === hash)
    if (index < 0) return
    const station = document.getElementById(hash)!
    const frame = requestAnimationFrame(() => {
      if (stacked) station.scrollIntoView({ block: 'center' })
      else window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * index / (stops.length - 1))
      station.querySelector('button')?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [hash, stacked])

  return (
    <section className="journey" ref={wrapper}>
      <div className="map-board">
        <div className="route-heading">
          <Sky />
          <SectionTitle id="experience" />
        </div>
        <div className="route-map">
          <Road stacked={stacked} />
          <div className="stations">
            {stops.map((entry, index) =>
              <Postcard key={entry.id} entry={entry} index={index} highlighted={hash === entry.id} />)}
          </div>
        </div>
        <footer className="route-end">
          <span className="bus-hint"><span>春日部出发 · 向下滚动 ↓</span><span>深圳到啦！</span></span>
          <CrayonLink className="jelly" to="/resume">完整履历 ↗</CrayonLink>
          <a className="jelly" href={resumeProfile.email ? `mailto:${resumeProfile.email}` : resumeProfile.githubUrl}>
            联系我 ✉
          </a>
        </footer>
      </div>
    </section>
  )
}
