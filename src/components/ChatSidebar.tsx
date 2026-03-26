import { useState, type FormEvent } from 'react'

export type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  text: string
}

type Props = {
  messages: ChatMessage[]
  onSend: (text: string) => void
  status: string
  disabled?: boolean
}

export function ChatSidebar({
  messages,
  onSend,
  status,
  disabled,
}: Props) {
  const [input, setInput] = useState('')

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const t = input.trim()
    if (!t) return
    onSend(t)
    setInput('')
  }

  return (
    <aside className="chat">
      <header className="chat__header">
        <h2 className="chat__title">Chat with Graph</h2>
        <p className="chat__subtitle">
          Ask about orders, deliveries, billing, and payments (backend wiring optional).
        </p>
      </header>
      <div className="chat__messages" role="log" aria-live="polite">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`chat__bubble chat__bubble--${m.role}`}
          >
            <span className="chat__role">
              {m.role === 'user' ? 'You' : 'Dodge AI — Graph Agent'}
            </span>
            <p>{m.text}</p>
          </div>
        ))}
      </div>
      <form className="chat__form" onSubmit={handleSubmit}>
        <input
          className="chat__input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about the Order-to-Cash graph…"
          disabled={disabled}
          aria-label="Message"
        />
        <button type="submit" className="chat__send" disabled={disabled}>
          Send
        </button>
      </form>
      <p className="chat__status">{status}</p>
    </aside>
  )
}
