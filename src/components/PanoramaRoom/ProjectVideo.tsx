import type { Entry } from '../../pages/content'

export function ProjectVideo({ entry }: { entry: Entry }) {
  if (!entry.recording) return null

  return (
    <div className="project-video">
      <video
        src={entry.recording.src}
        poster={entry.recording.poster}
        aria-label={`${entry.title} 操作录屏`}
        preload="none"
        playsInline
        controls
      />
    </div>
  )
}
