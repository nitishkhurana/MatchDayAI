import { useState, useRef, useEffect } from 'react'

const SUGGESTED = [
  'Where is the nearest accessible entrance?',
  '¿Cómo llego al estadio en tren?',
  'What food options are available?',
  'Where is the first aid station?',
  'What time does the USA vs England match start?',
  'Quels transports pour SoFi Stadium?',
]

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm flex-shrink-0 ${
        isUser ? 'bg-red-600' : 'bg-amber-500'
      }`}>
        {isUser ? '👤' : '⚽'}
      </div>
      <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
        isUser
          ? 'bg-red-600 text-white rounded-tr-sm'
          : 'bg-gray-800 text-gray-100 rounded-tl-sm'
      }`}>
        {msg.content}
      </div>
    </div>
  )
}

export default function Chat() {
  const [history, setHistory] = useState([
    {
      role: 'assistant',
      content: "👋 Welcome to MatchDay AI! I'm here to help you navigate FIFA World Cup 2026 stadiums, find amenities, plan your journey, and more.\n\nAsk me anything — in any language!",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [history, loading])

  async function send(text) {
    const message = text ?? input.trim()
    if (!message || loading) return
    setInput('')
    setError(null)

    const newHistory = [...history, { role: 'user', content: message }]
    setHistory(newHistory)
    setLoading(true)

    // Build conversation history to send (exclude initial greeting)
    const apiHistory = newHistory.slice(1, -1).map(m => ({
      role: m.role,
      content: m.content,
    }))

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history: apiHistory }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || `Server error ${res.status}`)
      setHistory(h => [...h, { role: 'assistant', content: data.reply }])
    } catch (err) {
      setError(err.message)
      setHistory(h => [...h, {
        role: 'assistant',
        content: `⚠️ Error: ${err.message}. Check that LLM_API_KEY is set in Vercel environment variables.`,
      }])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-9rem)]">
      {/* Message list */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 pb-2">
        {history.map((msg, i) => <Message key={i} msg={msg} />)}
        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center text-sm">⚽</div>
            <div className="bg-gray-800 rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1 items-center">
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggested prompts */}
      <div className="flex gap-2 flex-wrap py-3 border-t border-gray-800">
        {SUGGESTED.map(s => (
          <button
            key={s}
            onClick={() => send(s)}
            disabled={loading}
            className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-full transition-colors disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Input row */}
      <div className="flex gap-2">
        <textarea
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Ask anything about stadiums, matches, transit… (any language)"
          rows={2}
          disabled={loading}
          className="flex-1 bg-gray-800 text-white placeholder-gray-500 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-60"
        />
        <button
          onClick={() => send()}
          disabled={loading || !input.trim()}
          className="bg-red-600 hover:bg-red-500 disabled:bg-gray-700 text-white px-5 rounded-xl font-medium text-sm transition-colors"
        >
          Send
        </button>
      </div>
    </div>
  )
}
