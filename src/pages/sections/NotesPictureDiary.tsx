import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { GoldStar } from '../../components/crayon/GoldStar'
import { Flip, gsap, motionQuery, useGSAP } from '../../components/crayon/motion'
import { Sticker, Stickers } from '../../components/crayon/Sticker'
import { Tape } from '../../components/crayon/Tape'
import { NotesAuthBadge, NotesStatus, usePublishedNotes } from '../../components/PublishedNotes'
import { useBounceTitle } from '../../hooks/useBounceTitle'
import { useEntryHash } from '../../hooks/useEntryHash'
import { NOTE_CATEGORIES, type NoteCategory } from '../../services/publishedNotes'
import type { Entry } from '../content'
import { BoxLid, DiaryPicture, Notebook, wax, WaxStick, Weather } from './DiaryArt'
import { DiaryBook, type DiaryMode } from './DiaryBook'
import './diary.css'

const categories = [{ value: 'all', label: '全部' } as const, ...NOTE_CATEGORIES]
type Filter = NoteCategory | 'all'
const categoryOf = (entry: Entry) => NOTE_CATEGORIES.find(c => c.value === entry.category) ?? NOTE_CATEGORIES[0]
const dateOf = (entry: Entry) => entry.period || entry.meta
const tint = (category: Filter) => ({ '--color': wax[category] } as CSSProperties)

function Attendance({ notes }: { notes: Entry[] }) {
  const days = useMemo(() => {
    const counts = new Map<string, number>()
    for (const note of notes) {
      const date = dateOf(note)
      if (Number.isFinite(Date.parse(date))) counts.set(date, (counts.get(date) ?? 0) + 1)
    }
    const latest = [...counts.keys()].sort().pop()
    if (!latest) return []
    return Array.from({ length: 14 }, (_, i) => {
      const date = new Date(Date.parse(latest) - (13 - i) * 86400000).toISOString().slice(0, 10)
      return { date, count: counts.get(date) ?? 0 }
    })
  }, [notes])
  if (!days.length) return null
  return <aside className="attendance">
    <Tape />
    <strong>双叶幼稚园出勤卡</strong>
    <small>{days[0].date.slice(5).replace('-', '.')} — {days[13].date.slice(5).replace('-', '.')}</small>
    <div>{days.map(({ date, count }) => <span key={date} title={`${date} · ${count} 篇`} aria-label={`${date}，${count} 篇`}>
      {count > 0 && <GoldStar />}{date.slice(-2)}
    </span>)}</div>
  </aside>
}

function highlight(text: string, term: string) {
  if (!term) return text
  const pattern = new RegExp('(' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi')
  return text.split(pattern).map((part, i) => i % 2 ? <mark key={i}>{part}</mark> : part)
}

function DiaryCard({ entry, term, open }: {
  entry: Entry
  term: string
  open: (mode: DiaryMode, button: HTMLButtonElement) => void
}) {
  const category = categoryOf(entry)
  function read(event: MouseEvent<HTMLElement>) {
    if (!(event.target as Element).closest('button') && !window.getSelection()?.toString()) {
      open('read', event.currentTarget.querySelector('button')!)
    }
  }
  return <article className="diary-slot" id={entry.id} data-flip-id={entry.id} style={tint(category.value)}>
    <div className="diary-card" data-card="" onClick={read}>
      <Tape />
      <header><time>{dateOf(entry)}</time><Weather id={entry.id} /><Sticker>{category.label}</Sticker></header>
      <DiaryPicture category={category.value} />
      <div className="squared">
        <h2>{highlight(entry.title, term)}</h2>
        <p>{highlight(entry.detail, term)}</p>
      </div>
      {term && entry.tags?.length
        ? <div className="stickers">{entry.tags.map(tag => <Sticker key={tag}>{highlight(tag, term)}</Sticker>)}</div>
        : <Stickers tags={entry.tags} />}
      <footer>
        <button className="jelly" aria-haspopup="dialog" aria-label={`翻开日记 · ${entry.title}`}
          onClick={e => open('read', e.currentTarget)}>翻开日记 📖</button>
        <button className="jelly edit" onClick={e => open('edit', e.currentTarget)}>✎ 编辑</button>
        <button className="jelly erase" onClick={e => open('delete', e.currentTarget)}>删除</button>
      </footer>
    </div>
  </article>
}

export function NotesPictureDiary() {
  const { notes } = usePublishedNotes()
  const heading = useBounceTitle()
  const navigate = useNavigate()
  const location = useLocation()
  const hash = useEntryHash()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [creating, setCreating] = useState(false)
  const [mode, setMode] = useState<DiaryMode>('read')
  const trigger = useRef<HTMLButtonElement | null>(null)
  const wall = useRef<HTMLDivElement>(null)
  const tray = useRef<HTMLDivElement>(null)
  const start = useRef<Flip.FlipState | null>(null)
  const term = search.trim().toLowerCase()
  const entries = useMemo(() => notes.filter(entry =>
    (filter === 'all' || categoryOf(entry).value === filter) &&
    (!term || [entry.title, entry.detail, ...(entry.tags ?? [])].some(text => text.toLowerCase().includes(term)))
  ), [notes, term, filter])
  const current = notes.find(entry => entry.id === hash)

  useGSAP(() => {
    const before = start.current
    start.current = null
    if (!before || !matchMedia(motionQuery).matches || !entries.length) return
    Flip.from(before, {
      targets: wall.current!.querySelectorAll('.diary-slot'), duration: .46, ease: 'power3.out', scale: true,
      onEnter: cards => gsap.from(cards, { opacity: 0, scale: .88, duration: .32, ease: 'back.out(1.8)' }),
    })
  }, { scope: wall, dependencies: [filter], revertOnUpdate: true })

  function reset() {
    setSearch('')
    setFilter('all')
  }

  useLayoutEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      heading.current?.focus({ preventScroll: true })
    }
  }, [])

  useLayoutEffect(() => {
    if (current) {
      if (!entries.includes(current)) {
        reset()
        return
      }
      if (!trigger.current) {
        const card = document.getElementById(current.id)
        card?.scrollIntoView({ block: 'center' })
        trigger.current = card?.querySelector('button') ?? null
      }
    } else if (!creating && trigger.current) {
      const target = trigger.current.isConnected ? trigger.current : heading.current
      target?.focus({ preventScroll: true })
      trigger.current = null
      setMode('read')
    }
  }, [current, entries, creating])

  function select(id = '') {
    void navigate({ search: location.search, hash: encodeURIComponent(id) }, { replace: true, state: location.state })
  }

  return <section className="notes-shelf">
    <div className="diary-heading">
      <div className="diary-name section-title">
        <Notebook /><h1 ref={heading} tabIndex={-1}>小新的绘日记</h1><Weather />
        <b>共 {notes.length} 篇</b>
      </div>
      <Attendance notes={notes} />
    </div>
    <div className="diary-tools">
      <div className="notes-filter">
        <svg width="31" height="31" aria-hidden="true" viewBox="0 0 34 34" strokeWidth="3">
          <circle cx="13" cy="13" r="10" fill="#afe0ff" />
          <path d="M7 13Q7 8 12 7" stroke="white" fill="none" />
          <path d="M20 20L30 30" strokeWidth="6" /><path d="M22 22L30 30" stroke="#ff7461" />
        </svg>
        <input type="search" placeholder="搜索标题、摘要或标签…" aria-label="搜索笔记" value={search}
          onChange={event => setSearch(event.target.value)} />
        <small role="status">{entries.length} / {notes.length} 篇</small>
        {search && <button aria-label="清空搜索" onClick={() => setSearch('')}>×</button>}
      </div>
      <NotesAuthBadge />
      <button className="jelly" aria-haspopup="dialog" aria-expanded={creating}
        onClick={event => { trigger.current = event.currentTarget; setCreating(true) }}>＋ 写新日记</button>
    </div>
    <NotesStatus />
    <div className="diary-layout">
      <nav className="crayon-box" aria-label="日记分类">
        <BoxLid />
        <div ref={tray}>{categories.map(({ value, label }) => <button key={value} style={tint(value)}
          aria-pressed={filter === value} onClick={event => {
            if (value === filter) return
            if (matchMedia(motionQuery).matches && entries.length) {
              start.current = Flip.getState(wall.current!.querySelectorAll('.diary-slot'))
            }
            setFilter(value)
            event.currentTarget.scrollIntoView({ inline: 'nearest', block: 'nearest' })
            if (wall.current!.getBoundingClientRect().top < 0) wall.current?.scrollIntoView()
          }}>
          <WaxStick color={wax[value]} />{label}
          <b>{value === 'all' ? notes.length : notes.filter(n => categoryOf(n).value === value).length}</b>
        </button>)}</div>
        <button className="more-colors" aria-label="滑动查看更多分类" onClick={() => {
          const strip = tray.current!
          const atEnd = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2
          strip.scrollTo({
            left: atEnd ? 0 : strip.scrollLeft + strip.clientWidth - 18,
            behavior: matchMedia(motionQuery).matches ? 'smooth' : 'instant',
          })
        }}>›</button>
      </nav>
      <div className="diary-wall" ref={wall}>
        {entries.map(entry => <DiaryCard key={entry.id} entry={entry} term={term}
          open={(action, button) => { trigger.current = button; setMode(action); select(entry.id) }} />)}
        {!!notes.length && !entries.length && <p role="status">这里还没有日记。 <button className="jelly" onClick={reset}>查看全部</button></p>}
      </div>
    </div>
    {(creating || current) && <DiaryBook entry={current} entries={entries} mode={mode} setMode={setMode}
      close={() => { setCreating(false); select() }}
      select={select} saved={entry => {
        if (creating) reset()
        setCreating(false)
        setMode('read')
        select(entry.id)
      }} />}
  </section>
}
