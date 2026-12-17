import { useLayoutEffect, useRef, useState } from 'react'
import { GoldStar } from '../../components/crayon/GoldStar'
import { Draggable, gsap, motionQuery, useGSAP } from '../../components/crayon/motion'
import { CrayonLink } from '../../components/crayon/ScribbleTransition'
import { Sticker } from '../../components/crayon/Sticker'
import { Tape } from '../../components/crayon/Tape'
import { useBounceTitle } from '../../hooks/useBounceTitle'
import { useEntryHash } from '../../hooks/useEntryHash'
import { content, resumeProfile as profile } from '../content'
import { Cloud, DiplomaRoll, Flower, Hat, Plane, Puppy, Tulip } from './ResumeArt'
import './resume.css'

function NameBadge() {
  const badge = useRef<HTMLElement>(null)
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add(motionQuery, () => {
      gsap.timeline({ delay: .28 })
        .from('.yellow-hat', { y: -290, rotation: -25, duration: .52, ease: 'power2.in' })
        .to('.yellow-hat', { y: -42, rotation: 10, repeat: 1, yoyo: true, duration: .16, ease: 'sine.out' })
        .to('.yellow-hat', { y: -12, rotation: -4, repeat: 1, yoyo: true, duration: .11, ease: 'sine.out' })
    })
    media.add(`(hover: hover) and (pointer: fine) and ${motionQuery}`, () => {
      const card = badge.current!
      const [drag] = Draggable.create(card, {
        type: 'x,y', zIndexBoost: false, dragClickables: false,
        bounds: { minX: -22, maxX: 22, minY: -22, maxY: 22 }, edgeResistance: 1,
        onDrag() { gsap.set(card, { rotation: -this.x * .16 }) },
        onRelease() {
          gsap.to(card, { x: 0, y: 0, rotation: 0, ease: 'elastic.out(1, 0.4)', duration: 1.15 })
        },
      })
      return () => { drag.kill(); gsap.killTweensOf(card) }
    })
    return () => media.revert()
  }, { scope: badge })

  return <section className="name-badge" ref={badge} data-card="" id="resume-overview" aria-label="郁金香名牌">
    <Tulip />
    <div className="status-flag">{profile.status}</div>
    <Hat />
    <div className="badge-paper">
      <div className="badge-name"><strong>{profile.name}</strong><span>{profile.englishName}</span><Puppy /></div>
      <h2>{profile.role}</h2>
      <Sticker>{profile.location}</Sticker>
      <p>{profile.summary}</p>
      <div className="print-contact">{profile.email} {profile.github}</div>
    </div>
  </section>
}

function ReportCard() {
  const report = useRef<HTMLElement>(null)
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add(motionQuery, () => {
      gsap.from('.gold-star,.well-done', {
        scale: 0, rotation: -28, duration: .42, stagger: .025, ease: 'back.out(3)',
        scrollTrigger: { trigger: report.current, start: 'top 85%', once: true },
      })
    })
    return () => media.revert()
  }, { scope: report })

  return <section className="report-card" ref={report} id="resume-skills" data-card="">
    <Tape /><Tape />
    <h2>能力通知表 <small>つうちひょう</small></h2>
    {profile.skillGroups.map(group => <section key={group.label} className="subject">
      <h3>{group.label}</h3>
      <div className="skill-list">
        {group.items.map(item => <div key={item}>
          {item}
          <span>{Array.from({ length: 5 }, (_, i) => <GoldStar key={i} />)}</span>
        </div>)}
      </div>
      <Flower />
    </section>)}
  </section>
}

function Education() {
  const diploma = useRef<HTMLElement>(null)
  const { school, degree, period, note } = profile.education
  const details = content.resume.find(entry => entry.id === 'resume-edu')
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add(motionQuery, () => {
      gsap.timeline({ scrollTrigger: { trigger: diploma.current, start: 'top 83%', once: true } })
        .from('.diploma-copy', { scaleY: .06, transformOrigin: 'top', duration: .68, ease: 'power2.out' })
        .from('.principal', { scale: 2, opacity: 0, rotation: 22, duration: .24, ease: 'back.out(2)' })
    })
    return () => media.revert()
  }, { scope: diploma })

  return <section id="resume-edu" className="diploma" ref={diploma} data-card="">
    <DiplomaRoll />
    <div className="diploma-copy">
      <h2>毕业证书</h2>
      <strong>{school}　{degree}　{period}</strong>
      <p>{note}</p>
      <ul>{details?.highlights?.map(item => <li key={item}>{item}</li>)}</ul>
      <span className="principal" aria-label="双叶园长印">双叶<br />园长</span>
    </div>
  </section>
}

function IndexCard({ route }: { route: 'experience' | 'projects' }) {
  const entries = content[route]
  const work = route === 'experience'
  return <section className="file-index" data-card="">
    <Tape />
    <h2>{work ? `🚌 ${entries.length} 段实习与工作足迹` : `🎬 ${entries.length} 部代表剧场版作品`}</h2>
    {entries.map(entry => <CrayonLink key={entry.id} to={`/${route}#${entry.id}`}>
      <strong>{entry.title}</strong>
      <span>{work ? `${entry.period} · ${entry.role}` : entry.meta}</span>
      <p>{entry.detail}</p>
    </CrayonLink>)}
  </section>
}

async function copyAddress() {
  try {
    await navigator.clipboard.writeText(profile.githubUrl)
    return true
  } catch {
    const field = document.createElement('textarea')
    field.value = profile.githubUrl
    field.style.cssText = 'position:fixed;left:-9999px;top:0'
    const active = document.activeElement
    document.body.append(field)
    try {
      field.select()
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      field.remove()
      if (active instanceof HTMLElement) active.focus({ preventScroll: true })
    }
  }
}

function Contact() {
  const launch = useRef<HTMLDivElement>(null)
  const [message, setMessage] = useState('')
  const { contextSafe } = useGSAP({ scope: launch })
  const fly = contextSafe(() => {
    if (!matchMedia(motionQuery).matches) return
    const stage = launch.current!
    const plane = stage.querySelector('.flight .letter-plane')!
    const path = stage.querySelector<SVGPathElement>('.flight path')!
    gsap.killTweensOf([plane, path])
    gsap.timeline()
      .fromTo(path, { clipPath: 'inset(0 100% 0 0)', opacity: 1 }, { clipPath: 'inset(0 0% 0 0)', duration: 1.6, ease: 'power1.inOut' })
      .fromTo(plane, { opacity: 1 }, {
        duration: 1.6, ease: 'power1.inOut',
        motionPath: { path, align: path, alignOrigin: [.5, .5], autoRotate: 21 },
      }, 0)
      .to([plane, path], { opacity: 0, duration: .24 }, 1.48)
  })

  async function send() {
    fly()
    if (profile.email) {
      window.location.href = 'mailto:' + profile.email
      setMessage('✈ 写信给 ' + profile.email)
    } else {
      setMessage(await copyAddress() ? '✈ 纸飞机已送达！GitHub 地址已复制 ✓' : '请手动复制 ' + profile.githubUrl)
    }
  }

  return <div ref={launch} className="contact-desk">
    <div className="flight" aria-hidden="true">
      <svg viewBox="0 0 900 220" preserveAspectRatio="none">
        <path d="M55 215 C155 9 472 64 415 137 C349 219 300 53 539 73 Q765 104 925 0" fill="none" strokeWidth="3" />
      </svg>
      <Plane />
    </div>
    <button className="jelly launch-plane" onClick={send}><Plane />折架纸飞机联系我 ✈</button>
    <a className="jelly" href={profile.githubUrl} target="_blank" rel="noreferrer">GitHub ↗</a>
    <button className="jelly print-file" onClick={() => window.print()}>交作业 📄（打印 / 导出 PDF）</button>
    <span role="status">{message}</span>
  </div>
}

export function ResumeKinderFile() {
  const heading = useBounceTitle()
  const hash = useEntryHash()
  useLayoutEffect(() => {
    const target = hash && document.getElementById(hash)
    if (target) target.scrollIntoView({ block: 'center' })
    else {
      window.scrollTo(0, 0)
      heading.current?.focus({ preventScroll: true })
    }
  }, [hash])
  return <section className="kinder">
    <div className="section-title file-heading">
      <Cloud /><GoldStar />
      <h1 ref={heading} tabIndex={-1}>双叶幼稚园 · 学生档案</h1>
      <GoldStar /><Cloud />
    </div>
    <div className="file-top"><NameBadge /><ReportCard /></div>
    <Education />
    <div className="indexes"><IndexCard route="experience" /><IndexCard route="projects" /></div>
    <Contact />
  </section>
}
