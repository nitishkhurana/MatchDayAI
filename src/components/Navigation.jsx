import { useState } from 'react'
import stadiums from '../data/stadiums.json'

const SECTIONS = [
  { id: '100', label: 'Section 100 — Field / Lower Bowl' },
  { id: '200', label: 'Section 200 — Club / Suite Level' },
  { id: '300', label: 'Section 300 — Upper Deck' },
  { id: 'ADA-100', label: 'Section ADA-100 — Accessible Seating' },
]

export default function Navigation() {
  const [stadiumId, setStadiumId] = useState(stadiums[0].id)
  const [section, setSection] = useState('100')
  const [accessible, setAccessible] = useState(false)
  const [route, setRoute] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const stadium = stadiums.find(s => s.id === stadiumId)

  async function getRoute() {
    setLoading(true)
    setError(null)
    setRoute(null)
    try {
      const res = await fetch('/api/navigate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stadiumId, section, accessible }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Request failed')
      setRoute(data.route)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-gray-900 rounded-2xl p-6 space-y-5">
        <h2 className="text-lg font-semibold text-white">🗺️ Stadium Navigator</h2>

        {/* Stadium picker */}
        <div className="space-y-1.5">
          <label htmlFor="stadium-select" className="text-xs text-gray-400 font-medium uppercase tracking-wide">Stadium</label>
          <select
            id="stadium-select"
            value={stadiumId}
            onChange={e => setStadiumId(e.target.value)}
            className="w-full bg-gray-800 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            {stadiums.map(s => (
              <option key={s.id} value={s.id}>{s.name} — {s.city}</option>
            ))}
          </select>
        </div>

        {/* Section picker */}
        <div className="space-y-1.5">
          <label className="text-xs text-gray-400 font-medium uppercase tracking-wide">Destination Section</label>
          <select
            value={section}
            onChange={e => setSection(e.target.value)}
            className="w-full bg-gray-800 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            {SECTIONS.map(s => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>

        {/* Accessible toggle */}
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <div
            onClick={() => setAccessible(a => !a)}
            className={`w-11 h-6 rounded-full transition-colors relative ${accessible ? 'bg-blue-500' : 'bg-gray-700'}`}
          >
            <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${accessible ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </div>
          <span className="text-sm text-gray-300">
            ♿ Step-free / wheelchair-accessible route
          </span>
        </label>

        <button
          onClick={getRoute}
          disabled={loading}
          className="w-full bg-red-600 hover:bg-red-500 disabled:bg-gray-700 text-white rounded-xl py-3 font-semibold text-sm transition-colors"
        >
          {loading ? 'Planning route…' : 'Get My Route'}
        </button>
      </div>

      {/* Stadium quick-info card */}
      {stadium && (
        <div className="bg-gray-900 rounded-2xl p-5 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Accessible Gates</p>
            <p className="text-white font-medium">{stadium.accessibleEntrances.join(', ')}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Capacity</p>
            <p className="text-white font-medium">{stadium.capacity.toLocaleString()}</p>
          </div>
          <div className="col-span-2">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Address</p>
            <p className="text-gray-300">{stadium.address}</p>
          </div>
          {stadium.amenities.filter(a => a.type === 'sensoryRoom').map((a, i) => (
            <div key={i} className="col-span-2 bg-blue-950 rounded-xl px-4 py-2">
              <span className="text-blue-300 text-xs font-medium">🔇 Sensory Room — </span>
              <span className="text-blue-200 text-xs">{a.location}</span>
            </div>
          ))}
        </div>
      )}

      {/* Route result */}
      {error && (
        <div className="bg-red-950 border border-red-800 rounded-2xl p-4 text-red-300 text-sm">{error}</div>
      )}
      {route && (
        <div className="bg-gray-900 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-green-400 font-semibold text-sm">
            <span>✅</span>
            <span>Route to Section {section}{accessible ? ' — Accessible' : ''}</span>
          </div>
          <pre className="text-gray-200 text-sm leading-relaxed whitespace-pre-wrap font-sans">{route}</pre>
        </div>
      )}
    </div>
  )
}
