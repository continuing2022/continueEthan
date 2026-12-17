import { useLayoutEffect, useRef, useState } from 'react'
import { NoteDeleteConfirm, NoteEditor } from '../../components/NoteEditor'
import { NotesAuthBadge, PublishedNoteBody, usePublishedNotes } from '../../components/PublishedNotes'
import { gsap, motionQuery, useGSAP } from '../../components/crayon/motion'
import { Stickers } from '../../components/crayon/Sticker'
import { NOTE_CATEGORIES } from '../../services/publishedNotes'
import type { Entry } from '../content'
import { DiaryPicture, Weather } from './DiaryArt'

export type DiaryMode = 'read' | 'edit' | 'delete'

interface BookProps {
  entry?: Entry
  entries: Entry[]
  mode: DiaryMode
  setMode: (mode: DiaryMode) => void
  close: () => void
  select: (id: string) => void
  saved: (entry: Entry) => void
}

export function DiaryBook({ entry, entries, mode, setMode, close, select, saved }: BookProps) {
  const book = useRef<HTMLDialogElement>(null)
  const { deleteNote } = usePublishedNotes()
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const index = entry ? entries.indexOf(entry) : -1
  const prev = entries[index - 1]
  const next = entries[index + 1]
  const direction = useRef(1)
  const category = NOTE_CATEGORIES.find(c => c.value === entry?.category) ?? NOTE_CATEGORIES[0]
  const writing = !entry || mode === 'edit'

  useLayoutEffect(() => {
    const dialog = book.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  useGSAP(() => {
    const dialog = book.current!
    dialog.querySelectorAll('.diary-spread,.diary-info,.diary-text,.diary-writing').forEach(el => el.scrollTo(0, 0))
    const focus = mode === 'delete' ? '.note-delete-confirm button' : '.book-close'
    dialog.querySelector<HTMLButtonElement>(focus)?.focus({ preventScroll: mode !== 'delete' })
    if (writing || mode !== 'read' || !matchMedia(motionQuery).matches) return
    gsap.from('.diary-text', {
      transformPerspective: 1100, rotationY: direction.current * -43, transformOrigin: 'left center',
      opacity: .3, duration: .43, ease: 'power2.out', clearProps: 'transform,transformOrigin,opacity',
    })
  }, { scope: book, dependencies: [entry?.id, mode], revertOnUpdate: true })

  // Fragment navigation can return keyboard focus to the document after React commits.
  useLayoutEffect(() => {
    function keys(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.shiftKey || event.metaKey || writing ||
        (event.target instanceof Element && event.target.closest('input,select,textarea,[contenteditable],.note-auth-modal'))) return
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault()
        turn(event.key === 'ArrowRight' ? 1 : -1)
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })

  function turn(step: number) {
    const target = entries[index + step]
    if (!target || writing || mode !== 'read') return
    direction.current = step
    select(target.id)
  }
  function dismiss() {
    if (deleting || book.current?.querySelector('.note-editor [type=submit]:disabled,.note-auth-modal')) return
    close()
  }
  async function archive() {
    if (!entry || deleting) return
    setDeleting(true)
    setError('')
    try {
      if (await deleteNote(entry.id)) close()
    } catch (err) {
      setError((err as Error).message || '请稍后重试')
    } finally {
      setDeleting(false)
    }
  }

  return <dialog className="diary-book" data-notes-dialog="" ref={book} aria-label={entry?.title ?? '写新日记'}
    onCancel={event => { event.preventDefault(); dismiss() }}
    onClick={event => { if (event.target === event.currentTarget) dismiss() }}>
    <div className="diary-cover">
      <button className="jelly book-close" aria-label="关闭日记本" onClick={dismiss}>×</button>
      <div className="binding" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
      {writing ? <div className="diary-writing squared">
        <NoteEditor key={entry?.id} entry={entry} mode={entry ? 'edit' : 'create'} onSaved={saved}
          onCancel={entry ? () => setMode('read') : close} />
      </div> : <>
        <div className="diary-spread">
          <section className="diary-info">
            <header><time>{entry.period || entry.meta}</time><Weather id={entry.id} /><b>{category.label}</b></header>
            <DiaryPicture category={category.value} />
            <h2 aria-live="polite">{entry.title}</h2>
            <p>{entry.detail}</p>
            <Stickers tags={entry.tags} />
            {mode === 'delete'
              ? <NoteDeleteConfirm title={entry.title} deleting={deleting} error={error}
                  onConfirm={archive} onCancel={() => setMode('read')} />
              : <div className="book-actions">
                  <NotesAuthBadge />
                  <button className="jelly edit" onClick={() => setMode('edit')}>✎ 编辑这篇</button>
                  <button className="jelly erase" onClick={() => { setError(''); setMode('delete') }}>橡皮擦删除</button>
                </div>}
          </section>
          <section className="diary-text squared" tabIndex={0} aria-label="日记正文">
            <PublishedNoteBody key={entry.id} entry={entry} />
          </section>
        </div>
        <footer>
          <button disabled={!prev || mode !== 'read'} onClick={() => turn(-1)}>← 上一篇{prev && `：《${prev.title}》`}</button>
          <b>{index + 1} / {entries.length}</b>
          <button disabled={!next || mode !== 'read'} onClick={() => turn(1)}>下一篇{next && `：《${next.title}》`} →</button>
        </footer>
      </>}
    </div>
  </dialog>
}
