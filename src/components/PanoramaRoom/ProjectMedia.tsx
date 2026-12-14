import type { Entry } from '../../pages/content'

export function ProjectMedia({ entry }: { entry: Entry }) {
  return (
    <div className="project-media">
      {entry.recording ? (
        <video
          src={entry.recording.src}
          poster={entry.cover}
          aria-label={`${entry.title} 操作录屏`}
          preload="none"
          playsInline
          controls
        />
      ) : (
        <img src={entry.cover} alt={`${entry.title} 项目封面`} />
      )}
    </div>
  )
}
