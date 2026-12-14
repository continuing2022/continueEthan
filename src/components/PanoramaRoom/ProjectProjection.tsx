import { useCallback, useEffect, useRef, useState } from 'react'
import { content, type Entry } from '../../pages/content'
import { ProjectShowcase } from './ProjectShowcase'

const posterDuration = 12_000
const { projects } = content

export function ProjectProjection({ active, onViewProject }: {
  active: boolean
  onViewProject: (id: string) => void
}) {
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null)
  const project = projects[index]
  const advance = useCallback(() => setIndex(current => (current + 1) % projects.length), [])

  return (
    <>
      <section
        className="project-projection"
        aria-label="项目放映"
        onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true) }}
        onPointerLeave={event => { if (event.pointerType === 'mouse') setHovered(false) }}
      >
        <div className="project-projection__tabs" role="group" aria-label="切换放映项目">
          {projects.map((item, itemIndex) => (
            <button type="button" className="sticker-edge" key={item.id} aria-pressed={itemIndex === index}
              title={item.shortTitle ? item.title : undefined} onClick={() => setIndex(itemIndex)}>
              {item.shortTitle ?? item.title}
            </button>
          ))}
        </div>
        <div className="project-projection__paper sticker-edge">
          <ProjectionSlide
            key={project.id}
            project={project}
            number={index + 1}
            active={active && !trigger}
            hold={hovered}
            onAdvance={advance}
            onViewProject={onViewProject}
            onShowcase={setTrigger}
          />
        </div>
      </section>
      {trigger && <ProjectShowcase project={project.showcase} trigger={trigger} onClose={() => setTrigger(null)} />}
    </>
  )
}

function ProjectionSlide({ project, number, active, hold, onAdvance, onViewProject, onShowcase }: {
  project: Entry
  number: number
  active: boolean
  hold: boolean
  onAdvance: () => void
  onViewProject: (id: string) => void
  onShowcase: (trigger: HTMLButtonElement) => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const progressRef = useRef<HTMLProgressElement>(null)
  const posterElapsed = useRef(0)
  const [mediaState, setMediaState] = useState<'poster' | 'playing' | 'ended'>('poster')
  const [failed, setFailed] = useState(false)
  const [muted, setMuted] = useState(true)
  const poster = project.cover
  const source = failed ? undefined : project.recording?.src

  useEffect(() => {
    const video = videoRef.current
    if (!video || !source || !active) return
    if (!video.ended) void video.play().catch(() => {})
    return () => video.pause()
  }, [active, source])

  useEffect(() => {
    if (!active || hold) return
    if (mediaState === 'ended') {
      onAdvance()
      return
    }
    if (mediaState !== 'poster') return

    let lastFrame = performance.now()
    let frame: number
    function draw(now: number) {
      posterElapsed.current += now - lastFrame
      lastFrame = now
      const progress = Math.min(1, posterElapsed.current / posterDuration)
      if (progressRef.current) progressRef.current.value = progress
      if (progress === 1) onAdvance()
      else frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [active, hold, mediaState, onAdvance])

  function updateVideoProgress(video: HTMLVideoElement) {
    if (progressRef.current && Number.isFinite(video.duration) && video.duration > 0) {
      progressRef.current.value = video.currentTime / video.duration
    }
  }

  function toggleSound() {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setMuted(video.muted)
    if (video.paused && !video.ended) void video.play().catch(() => {})
  }

  const playbackFrame = (
    <>
      {source ? (
        <video
          ref={videoRef}
          src={source}
          poster={poster}
          preload={active ? 'metadata' : 'none'}
          playsInline
          muted={muted}
          onPlaying={event => {
            updateVideoProgress(event.currentTarget)
            setMediaState('playing')
          }}
          onTimeUpdate={event => updateVideoProgress(event.currentTarget)}
          onEnded={() => setMediaState('ended')}
          onError={() => {
            setFailed(true)
            posterElapsed.current = 0
            setMediaState('poster')
          }}
        />
      ) : poster && <img src={poster} alt={`${project.title}封面`} />}
      {(!source && !poster || failed) && (
        <span className="project-projection__media-status">{failed ? '演示视频暂不可用' : '演示素材待添加'}</span>
      )}
    </>
  )

  return (
    <div className="project-projection__slide">
      <div className="project-projection__player">
        {source ? (
          <button
            type="button"
            className="project-projection__media sticker-edge"
            aria-label={`${project.title}视频声音`}
            aria-pressed={!muted}
            title={muted ? '开启声音' : '静音'}
            onClick={toggleSound}
          >
            {playbackFrame}
          </button>
        ) : <div className="project-projection__media sticker-edge">{playbackFrame}</div>}
        <progress className="project-projection__progress" max={1} value={0} ref={progressRef} aria-label="放映进度" />
      </div>

      <div className="project-projection__info">
        <span className="sticker-pill project-projection__number">
          项目 {String(number).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
        </span>
        <h2 className={project.shortTitle ? 'project-projection__long-title' : undefined}>{project.title}</h2>
        <ul className="project-projection__tags" aria-label="项目标签">
          {(project.tags ?? project.meta.split(' · ')).map(tag => <li className="sticker-pill" key={tag}>{tag}</li>)}
        </ul>
        <p>{project.detail}</p>
        <div className="project-projection__actions">
          {project.linkUrl ? (
            <a className="sticker-action sticker-edge" href={project.linkUrl} target="_blank" rel="noreferrer">查看项目 ↗</a>
          ) : (
            <button className="sticker-action sticker-edge" type="button" onClick={() => onViewProject(project.id)}>查看项目 ↗</button>
          )}
          <button className="sticker-action project-projection__showcase" type="button" aria-haspopup="dialog"
            onClick={event => onShowcase(event.currentTarget)}>
            <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <path d="M12 17v4m-5 0h10" />
            </svg>
            项目展示
          </button>
        </div>
      </div>
    </div>
  )
}
