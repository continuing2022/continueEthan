import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  isRealApiConfigured,
  QUICK_PROMPTS,
  type ChatMessage,
  type CompanionMood,
  type CompanionRoomAction,
} from '../../services/companionApi'

export function CompanionChat({
  open,
  mood,
  messages,
  streamingText,
  busy,
  onSend,
  onCancelStream,
  onRunAction,
  onFocusBoy,
  onClear,
  onClose,
}: {
  open: boolean
  mood: CompanionMood
  messages: ChatMessage[]
  streamingText: string | null
  busy: boolean
  onSend: (text: string) => void
  onCancelStream: () => void
  onRunAction: (action: CompanionRoomAction) => void
  onFocusBoy: () => void
  onClear: () => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const apiReady = isRealApiConfigured()

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true })
    }, 120)
    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    if (!open || !listRef.current) return
    listRef.current.scrollTop = listRef.current.scrollHeight
  }, [open, messages, streamingText])

  if (!open) return null

  function submit(e: FormEvent) {
    e.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed || busy) return
    setDraft('')
    onSend(trimmed)
  }

  const moodLabel =
    mood === 'thinking'
      ? '正在想怎么回答你…'
      : mood === 'talking'
        ? '正在和你说话…'
        : apiReady
          ? '已连接真实 API · 随时畅聊'
          : '演示导览模式 · 可接真实 API'

  return (
    <aside className="companion-chat" aria-label="与房间小男孩对话">
      <header className="companion-chat__header">
        <button
          type="button"
          className="companion-chat__persona"
          onClick={onFocusBoy}
          title="将镜头转向角落里的小男孩"
        >
          <span className="companion-chat__avatar">
            <img src={`${import.meta.env.BASE_URL}character/poster.png`} alt="" />
            <i className="companion-chat__dot" data-busy={busy || undefined} />
          </span>
          <span className="companion-chat__meta">
            <strong>小男孩 · 房间分身</strong>
            <small>{moodLabel}</small>
          </span>
        </button>

        <div className="companion-chat__tools">
          <button
            type="button"
            className="companion-chat__icon-btn"
            onClick={onFocusBoy}
            title="镜头对准小男孩"
          >
            寻他
          </button>
          <button
            type="button"
            className="companion-chat__icon-btn"
            onClick={onClear}
            title="重置对话记录"
          >
            重置
          </button>
          <button
            type="button"
            className="companion-chat__close-btn"
            onClick={onClose}
            aria-label="收起对话窗口"
          >
            ✕
          </button>
        </div>
      </header>

      <div ref={listRef} className="companion-chat__messages" role="log" aria-live="polite">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`chat-bubble chat-bubble--${msg.role}`}
          >
            <p>{msg.content}</p>
            {msg.actionLabels && msg.actionLabels.length > 0 && (
              <div className="chat-bubble__actions">
                {msg.actionLabels.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className="chat-action-chip"
                    onClick={() => onRunAction(item.action)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {busy && (
          <div className="chat-bubble chat-bubble--assistant chat-bubble--streaming">
            {streamingText ? (
              <p>{streamingText}<span className="chat-caret" aria-hidden="true" /></p>
            ) : (
              <span className="chat-typing" aria-label="小男孩正在思考">
                <i /><i /><i />
              </span>
            )}
          </div>
        )}
      </div>

      <div className="companion-chat__prompts" aria-label="快捷对话话题">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp.id}
            type="button"
            className="chat-prompt-pill"
            disabled={busy}
            onClick={() => onSend(qp.prompt)}
          >
            {qp.label}
          </button>
        ))}
      </div>

      <form className="companion-chat__form" onSubmit={submit}>
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="问问我的项目、实习经历，或让我帮你关灯放歌…"
          aria-label="输入给小男孩的消息"
          maxLength={300}
        />
        {busy ? (
          <button
            type="button"
            className="companion-chat__stop"
            onClick={onCancelStream}
          >
            停止
          </button>
        ) : (
          <button
            type="submit"
            className="companion-chat__send"
            disabled={!draft.trim()}
          >
            发送
          </button>
        )}
      </form>
    </aside>
  )
}
