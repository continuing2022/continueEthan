import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import type { ProjectShowcaseData } from '../../pages/content'
import './projectShowcase.css'

export function ProjectShowcase({ project, trigger, onClose }: {
  project: ProjectShowcaseData
  trigger: HTMLButtonElement
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const githubRef = useRef<HTMLAnchorElement>(null)
  const pressedOutside = useRef(false)
  const [closing, setClosing] = useState(false)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = dialogRef.current!
    const body = document.body
    const previousOverflow = body.style.overflow
    body.style.overflow = 'hidden'
    dialog.showModal()
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      dialog.close()
      body.style.overflow = previousOverflow
      trigger.focus({ preventScroll: true })
    }
  }, [trigger])

  function dismiss() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) onClose()
    else setClosing(true)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    event.stopPropagation() // Keep room shortcuts from moving the wall behind the dialog.
    if (event.key !== 'Tab') return
    const first = closeRef.current
    const last = githubRef.current
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first?.focus()
    }
  }

  return createPortal(
    <dialog ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId}
      className="project-showcase" data-closing={closing || undefined}
      onKeyDown={handleKeyDown}
      onCancel={event => { event.preventDefault(); dismiss() }}
      onPointerDown={event => { pressedOutside.current = event.target === event.currentTarget }}
      onClick={event => { if (pressedOutside.current && event.target === event.currentTarget) dismiss() }}
    >
      <div className="project-showcase__card" onAnimationEnd={event => {
        if (event.animationName === 'showcase-out' && event.target === event.currentTarget) onClose()
      }}>
        <button ref={closeRef} className="project-showcase__dismiss" type="button"
          aria-label="关闭项目展示" onClick={dismiss}>×</button>
        <div className="project-showcase__scroll">
          <header className="project-showcase__header">
            <img src={project.cover} width="150" height="96" alt={`${project.title} 项目截图`} />
            <div>
              <span className="project-showcase__index">
                项目 {String(project.index).padStart(2, '0')} / {String(project.total).padStart(2, '0')}
              </span>
              <h2 id={titleId}>{project.title}</h2>
              <p>{project.subtitle}</p>
            </div>
          </header>
          <section>
            <h3><span aria-hidden="true">🛠</span> 技术栈</h3>
            <dl className="project-showcase__stack">
              {project.stack.map(({ layer, color, items }) => (
                <div key={layer} data-color={color}>
                  <dt>{layer}</dt>
                  <dd>{items.map(item => <span key={item}>{item}</span>)}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <h3><span aria-hidden="true">✨</span> 核心功能</h3>
            <ol className="project-showcase__features">
              {project.features.map(({ title, desc }, index) => (
                <li key={title}>
                  <span aria-hidden="true">{index + 1}</span>
                  <div><h4>{title}</h4><p>{desc}</p></div>
                </li>
              ))}
            </ol>
          </section>
          <footer>
            <button type="button" onClick={dismiss}>关闭</button>
            <a ref={githubRef} href={project.githubUrl} target="_blank" rel="noreferrer">查看 GitHub ↗</a>
          </footer>
        </div>
      </div>
    </dialog>, document.body,
  )
}
