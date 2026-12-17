import { Fragment, useLayoutEffect, useRef } from 'react'
import { ProjectMedia } from '../../components/PanoramaRoom/ProjectMedia'
import { Flip, gsap, motionQuery, useGSAP } from '../../components/crayon/motion'
import { Sticker } from '../../components/crayon/Sticker'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { content, type ProjectShowcaseData } from '../content'
import { Projector, Reel } from './CinemaArt'

const films = content.projects
const beats = ['起', '承', '转', '合']
const wrap = gsap.utils.wrap(0, films.length)

export function StackStickers({ stack, grouped = false }: { stack: ProjectShowcaseData['stack']; grouped?: boolean }) {
  return <div className={grouped ? 'credits' : 'stickers'}>
    {stack.map(({ layer, items, color }) => {
      const labels = items.map(item => <span data-color={color} key={item}><Sticker>{item}</Sticker></span>)
      return grouped
        ? <div key={layer}><strong>{layer}</strong><div className="stickers">{labels}</div></div>
        : <Fragment key={layer}>{labels}</Fragment>
    })}
  </div>
}

interface RoomProps {
  index: number
  start: Flip.FlipState | null
  close: () => void
  select: (index: number) => void
}

export function ScreeningRoom({ index, start, close, select }: RoomProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const moving = useMediaQuery(motionQuery)
  const entry = films[index]
  const prev = wrap(index - 1)
  const next = wrap(index + 1)

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  useGSAP(() => {
    if (!moving) return
    const options = { duration: .52, ease: 'back.out(1.15)' }
    if (start) Flip.from(start, { targets: dialog.current!, scale: true, ...options })
    else gsap.from(dialog.current, { scale: .82, opacity: 0, ...options })
  }, { scope: dialog })

  useGSAP(() => {
    const room = dialog.current!
    room.scrollTop = 0
    if (!moving) return
    gsap.from('.koma', { y: 18, scale: .77, opacity: 0, stagger: .095, delay: .18, duration: .45, ease: 'back.out(1.8)' })
    gsap.from('.screen', { opacity: 0, scaleY: .9, duration: .36, ease: 'power2.out' })
  }, { scope: dialog, dependencies: [entry.id, moving], revertOnUpdate: true })

  function dismiss() {
    // Release the top layer before the router starts its asynchronous update.
    dialog.current!.close()
    close()
  }

  return <dialog className="screening" ref={dialog} data-flip-id={entry.id} aria-labelledby="screening-name"
    onCancel={event => { event.preventDefault(); dismiss() }}
    onClick={event => { if (event.target === event.currentTarget) dismiss() }}>
    <div className="room-paper">
      <header>
        <span>春日部第一放映厅</span>
        <h2 id="screening-name" aria-live="polite">{entry.title}</h2>
        {!entry.recording && <Projector />}
        <button type="button" className="jelly" aria-label="关闭放映厅" onClick={dismiss}>×</button>
      </header>
      <div className="screening-body">
        <div className="screen" data-portrait={entry.id === 'foodnote' || entry.id === 'dailo' || undefined}>
          <ProjectMedia key={entry.id} entry={entry} autoPlay={moving} />
        </div>
        <div className="storyboard">
          {entry.showcase.features.map(({ title, desc }, i) =>
            <section key={title} className="koma">
              <div><b>{beats[i]}</b> 第 {i + 1} 格 <Reel beat={i} /></div>
              <h3>{title}</h3>
              <p>{desc}</p>
            </section>)}
        </div>
        <section className="cast">
          <h3>演职员表</h3>
          <StackStickers stack={entry.showcase.stack} grouped />
          <a href={entry.linkUrl} target="_blank" rel="noreferrer" className="jelly">查看 GitHub 源码 ↗</a>
        </section>
        <footer>
          <button type="button" className="jelly" onClick={() => select(prev)}>← 上一部：《{films[prev].title}》</button>
          <button type="button" className="jelly" onClick={() => select(next)}>下一部连映：《{films[next].title}》 →</button>
        </footer>
      </div>
    </div>
  </dialog>
}
