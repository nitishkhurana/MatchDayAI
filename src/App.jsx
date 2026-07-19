import { useState } from 'react'
import Chat from './components/Chat.jsx'
import Navigation from './components/Navigation.jsx'
import Dashboard from './components/Dashboard.jsx'
import SustainabilityTips from './components/SustainabilityTips.jsx'

const TABS = [
  { id: 'chat',           label: 'Fan Assistant', icon: '💬' },
  { id: 'navigate',       label: 'Navigate',      icon: '🗺️' },
  { id: 'dashboard',      label: 'Ops Dashboard', icon: '📊' },
  { id: 'sustainability', label: 'Sustainability', icon: '🌱' },
]

export default function App() {
  const [tab, setTab] = useState('chat')

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      {/* Header */}
      <header className="bg-gradient-to-r from-red-800 via-red-600 to-amber-500 shadow-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight leading-tight">
              ⚽ MatchDay AI
            </h1>
            <p className="text-xs text-red-100 mt-0.5">FIFA World Cup 2026 — Stadium Operations Platform</p>
          </div>
          <nav className="flex flex-wrap gap-1.5">
            {TABS.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all ${
                  tab === t.id
                    ? 'bg-white text-red-700 shadow'
                    : 'text-white/80 hover:text-white hover:bg-white/20'
                }`}
              >
                <span>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6">
        {tab === 'chat'           && <Chat />}
        {tab === 'navigate'       && <Navigation />}
        {tab === 'dashboard'      && <Dashboard />}
        {tab === 'sustainability' && <SustainabilityTips />}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800 text-center py-3 text-xs text-gray-600">
        MatchDay AI · FIFA World Cup 2026 · Powered by Groq + Llama 3 · All stadium data is mock/demo
      </footer>
    </div>
  )
}
