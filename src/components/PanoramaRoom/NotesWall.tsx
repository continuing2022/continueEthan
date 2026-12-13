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

function NotebookSticker() {
  if (roomArtwork.notesSticker) return <img src={roomArtwork.notesSticker} alt="" />
  return (
    <svg viewBox="0 0 165 130" aria-hidden="true" stroke="#513324" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <g transform="rotate(-11 80 65)">
        <rect x="34" y="17" width="83" height="103" rx="9" fill="#bd5538" />
        <rect x="34" y="12" width="83" height="99" rx="9" fill="#fff3cd" />
        <rect x="34" y="7" width="83" height="97" rx="9" fill="#ee6048" />
        <path d="M49 9V102" stroke="#ad4935" strokeWidth="4" />
        <path d="M26 23H39M26 43H39M26 63H39M26 83H39" strokeWidth="7" />
        <path fill="#ffefbb" d="M60 25H104V49H60Z" strokeWidth="3.5" />
        <path d="M68 37H96" strokeWidth="3" />
      </g>
      <path fill="#ffca44" d="M82 111L88 86L144 24Q150 18 157 24Q164 31 158 38L103 100Z" />
      <path fill="#fff5ce" d="M82 111L88 86L103 100Z" strokeWidth="3" />
      <path d="M139 31L151 42M82 111L88 103M98 84L132 45" />
      <path d="M13 25L6 18M27 14L26 6M132 90L146 83M135 103L148 106" stroke="#d56c35" />
    </svg>
  )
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
  const [leaving, setLeaving] = useState(false)
  const exitTimer = useRef<number | undefined>(undefined)
  const batchCount = Math.ceil(notes.length / batchSize)
  const batchIndex = selectedBatch < batchCount ? selectedBatch : 0
  const batch = notes.slice(batchIndex * batchSize, (batchIndex + 1) * batchSize)
  const tileCount = batch.length + 1
  const columns = compact ? Math.min(2, tileCount) : tileCount <= 4 ? tileCount : Math.ceil(tileCount / 2)
  const rows = Math.ceil(tileCount / columns)

  useEffect(() => () => window.clearTimeout(exitTimer.current), [])

  function changeBatch() {
    if (pending || batchCount < 2 || exitTimer.current !== undefined) return
    const next = (batchIndex + 1) % batchCount
    function swap() {
      exitTimer.current = undefined
      setSelectedBatch(next)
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
    <section className="notes-wall" aria-labelledby="notes-wall-title" data-compact={compact || undefined}>
      <header className="notes-wall__heading">
        <h2 id="notes-wall-title">
          <svg viewBox="0 0 120 103" aria-hidden="true" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round">
            <g className="notes-wall__sun">
              <path d="M60 5V15M20 20L28 29M6 54H16M99 19L91 28M113 53H103M20 88L28 80M96 80L104 88" />
              <circle cx="60" cy="55" r="34" fill="#ffcb40" />
              <path d="M47 47V53M73 47V53M53 59Q60 69 67 59" fill="none" />
              <path d="M38 59H41M79 59H82" stroke="#ed7553" strokeWidth="6" />
            </g>
            <g className="notes-wall__moon" fill="#ffda54" strokeLinejoin="round">
              <path d="M61 9C-1 12 9 100 65 87Q86 84 95 59C56 69 39 35 61 9Z" />
              <path d="M86 5L91 20L105 25L91 29L86 43L81 29L69 25L81 20Z" fill="#fffad1" />
              <path d="M26 53Q32 62 38 53" fill="none" />
            </g>
            <path fill="#fffbee" d="M47 97C35 97 36 80 51 80C52 68 66 66 73 74C81 58 103 67 101 80C116 78 119 97 103 97Z" />
          </svg>
          笔记墙
        </h2>
        {notes.length > 0 && <span className="notes-wall__total">共 {notes.length} 篇</span>}
        <div className="notes-wall__actions">
          <button type="button" className="notes-wall__all" onClick={onViewAll}>全部笔记 ↗</button>
          {batchCount > 1 && <span className="notes-wall__count" aria-live="polite">{batchIndex + 1} / {batchCount}</span>}
          <button
            type="button"
            className="notes-wall__change"
            aria-disabled={pending || batchCount < 2 || leaving}
            onClick={changeBatch}
          >
            <svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 17A15 15 0 0 1 32 12L34 15M34 5V15H24M35 23A15 15 0 0 1 8 28L6 25M6 35V25H16" />
            </svg>
            换一批
          </button>
        </div>
      </header>

      <NotesStatus />

      <div
        className="notes-wall__grid"
        data-sparse={rows === 1 || undefined}
        data-leaving={leaving || undefined}
        aria-busy={pending || leaving}
        style={{ '--note-columns': columns, '--note-rows': rows } as CSSProperties}
      >
        {batch.map((note, index) => (
          <div className="notes-wall__sheet" key={note.id} style={{
            '--note-delay': `${index * 15}ms`,
          } as CSSProperties}>
            <button
              type="button"
              className="notes-wall__note"
              disabled={leaving}
              onClick={() => onRead(note.id)}
              aria-label={`阅读笔记：${note.title}`}
            >
              <time dateTime={note.period}>{note.period}</time>
              <strong>{note.title}</strong>
              <svg viewBox="0 0 50 44" aria-hidden="true">
                <path fill="var(--fold)" d="M1 43Q12 26 5 6Q29 10 49 1Z" />
                <path fill="none" stroke="currentColor" strokeWidth="3" d="M1 43Q12 26 5 6Q29 10 49 1" />
              </svg>
            </button>
          </div>
        ))}
        <button type="button" className="notes-wall__new" onClick={onNewNote}>
          <NotebookSticker />
          <span>＋ 新笔记</span>
        </button>
      </div>
    </section>
  )
}
