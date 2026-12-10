import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { roomArtwork } from '../../pages/roomExhibits'
import { NotesStatus, usePublishedNotes } from '../PublishedNotes'

const batchSize = 7
const batchStorageKey = 'continue-room-notes-batch-v1'
const exitDuration = 270

function readBatchIndex() {
  try {
    const saved = Number(sessionStorage.getItem(batchStorageKey))
    if (Number.isSafeInteger(saved) && saved >= 0) return saved
  } catch {
    // The wall also works when session storage is unavailable.
  }
  return 0
}

function pickAngles() {
  return Array.from({ length: batchSize }, (_, index) => (0.5 + Math.random() * 1.65) * (index % 2 === 0 ? -1 : 1))
}

export function NotesWall({ compact, reducedMotion, onRead, onNewNote, onViewAll }: {
  compact: boolean
  reducedMotion: boolean
  onRead: (id: string) => void
  onNewNote: () => void
  onViewAll: () => void
}) {
  const { notes, pending } = usePublishedNotes()
  const [selectedBatch, setSelectedBatch] = useState(readBatchIndex)
  const [angles, setAngles] = useState(pickAngles)
  const [leaving, setLeaving] = useState(false)
  const exitTimer = useRef<number | undefined>(undefined)
  const batchCount = Math.ceil(notes.length / batchSize)
  const batchIndex = selectedBatch < batchCount ? selectedBatch : 0
  const batch = notes.slice(batchIndex * batchSize, (batchIndex + 1) * batchSize)
  const tileCount = batch.length + 2
  const columns = compact ? Math.min(3, tileCount) : tileCount <= 4 ? tileCount : Math.ceil(tileCount / 2)
  const rows = Math.ceil(tileCount / columns)

  useEffect(() => () => window.clearTimeout(exitTimer.current), [])

  function changeBatch() {
    if (pending || batchCount < 2 || exitTimer.current !== undefined) return
    const next = (batchIndex + 1) % batchCount
    function swap() {
      exitTimer.current = undefined
      setSelectedBatch(next)
      setAngles(pickAngles())
      setLeaving(false)
      try { sessionStorage.setItem(batchStorageKey, String(next)) } catch { /* Optional persistence */ }
    }

    if (reducedMotion) swap()
    else {
      setLeaving(true)
      exitTimer.current = window.setTimeout(swap, exitDuration)
    }
  }

  return (
    <section className="notes-wall sticker-edge" aria-labelledby="notes-wall-title" data-compact={compact || undefined}>
      <header className="notes-wall__heading">
        <div>
          <h2 id="notes-wall-title">笔记墙</h2>
          <p className="notes-wall__count" aria-live="polite">
            本批 {batch.length} 篇{batchCount > 0 && ` · 第 ${batchIndex + 1} / ${batchCount} 批`}
          </p>
        </div>
        <div className="notes-wall__actions">
          <button type="button" className="notes-wall__all" onClick={onViewAll}>全部笔记 ↗</button>
          <button
            type="button"
            className="notes-wall__change sticker-action sticker-edge"
            aria-disabled={pending || batchCount < 2 || leaving}
            onClick={changeBatch}
          >
            换一批 ↻
          </button>
        </div>
      </header>

      <NotesStatus />

      <div
        className="notes-wall__grid"
        data-full={!compact && batch.length === batchSize || undefined}
        data-sparse={rows === 1 || undefined}
        data-leaving={leaving || undefined}
        aria-busy={pending || leaving}
        style={{ '--note-columns': columns, '--note-rows': rows } as CSSProperties}
      >
        {batch.map((note, index) => (
          <div className="notes-wall__sheet" key={note.id} style={{
            '--note-tilt': `${angles[index]}deg`,
            '--note-delay': `${index * 15}ms`,
          } as CSSProperties}>
            <button
              type="button"
              className="notes-wall__note sticker-edge"
              disabled={leaving}
              onClick={() => onRead(note.id)}
              aria-label={`阅读笔记：${note.title}`}
            >
              <time dateTime={note.period}>{note.period}</time>
              <strong>{note.title}</strong>
              <span>翻开阅读 →</span>
            </button>
          </div>
        ))}
        <button type="button" className="notes-wall__new" onClick={onNewNote}>+ 新笔记</button>
        <div className="notes-wall__art sticker-edge">
          {roomArtwork.notesSticker ? <img src={roomArtwork.notesSticker} alt="Ethan 的插画" /> : <span>贴纸 / 插画位</span>}
        </div>
      </div>
    </section>
  )
}
