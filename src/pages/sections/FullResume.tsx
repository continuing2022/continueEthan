import { useRef } from 'react'
import { content, resumeProfile as profile, type Entry } from '../content'
import { resumeDetails as details } from './resumeDetails'

const sections = ['教育经历', '实习经历', '项目经历', '个人优势']
const internships = ['weigou', 'hikvision', 'jiawei'] as const
const foliora = content.projects.find(project => project.id === 'foliora')!

function Points({ items }: { items: readonly (readonly [string, string])[] }) {
  return <ul>{items.map(([title, text]) => (
    <li key={title}><strong>{title}</strong>{text}</li>
  ))}</ul>
}

function EntryHeading({ entry }: { entry: Entry }) {
  return <header>
    <h4>{entry.title}</h4>
    <span>{entry.role}</span>
    <span>{entry.period}</span>
  </header>
}

export function FullResume() {
  const dialog = useRef<HTMLDialogElement>(null)
  const { school, degree, period, honors, note } = profile.education

  function open() {
    const reader = dialog.current!
    reader.showModal()
    reader.querySelector('article')!.scrollTop = 0
  }

  function jump(index: number) {
    const heading = dialog.current!.querySelectorAll<HTMLElement>('section > h3')[index]
    heading.focus({ preventScroll: true })
    heading.scrollIntoView({ block: 'start' })
  }

  return <>
    <button type="button" className="jelly open-resume" aria-haspopup="dialog" onClick={open}>查看完整简历</button>
    <dialog ref={dialog} className="resume-reader" aria-labelledby="full-resume-title"
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close() }}>
      <div className="reader-bar">
        <h2 id="full-resume-title">{profile.name}的完整简历</h2>
        <nav aria-label="简历目录">
          {sections.map((title, i) => <button type="button" key={title} onClick={() => jump(i)}>{title}</button>)}
        </nav>
        <button type="button" className="reader-close" aria-label="关闭完整简历" onClick={() => dialog.current?.close()}>×</button>
      </div>
      <article tabIndex={0} aria-label="简历正文">
        <header>
          <h3 className="reader-name">{profile.name}</h3>
          <span>男 · 23 岁</span>
          <b>{profile.role}</b>
        </header>
        <div className="reader-links">
          <a href={`mailto:${details.email}`}>{details.email}</a>
          <a href={details.website} target="_blank" rel="noreferrer">个人主页 ↗</a>
          <a href={profile.githubUrl} target="_blank" rel="noreferrer">GitHub ↗</a>
        </div>
        <section>
          <h3 tabIndex={-1}>{sections[0]}</h3>
          <header><h4>{school}</h4><span>{degree}</span><span>{period}</span></header>
          <p>{honors.join(' · ')}<br />{note}</p>
        </section>
        <section>
          <h3 tabIndex={-1}>{sections[1]}</h3>
          {internships.map(id => <div key={id}>
            <EntryHeading entry={content.experience.find(entry => entry.id === id)!} />
            <Points items={details[id]} />
          </div>)}
        </section>
        <section>
          <h3 tabIndex={-1}>{sections[2]}</h3>
          <EntryHeading entry={foliora} />
          <a href={foliora.linkUrl} target="_blank" rel="noreferrer">{foliora.linkUrl.replace('https://', '')} ↗</a>
          <p>Vue 3 · Express · Spring Boot · MySQL · LlamaIndex · LangChain · LangGraph</p>
          <p>Foliora 是一款支持多模型、个人知识库和多模态的 AI 助手，覆盖流式对话、多轮上下文、联网搜索及用户管理。</p>
          <Points items={details.foliora} />
        </section>
        <section>
          <h3 tabIndex={-1}>{sections[3]}</h3>
          <Points items={details.strengths} />
        </section>
      </article>
    </dialog>
  </>
}
