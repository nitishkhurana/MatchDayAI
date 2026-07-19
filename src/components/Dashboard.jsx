import { useState, useCallback } from 'react'
import stadiums from '../data/stadiums.json'

const LEVEL_STYLES = {
  critical: 'bg-red-950 border-red-700 text-red-200',
  warning:  'bg-amber-950 border-amber-700 text-amber-200',
  info:     'bg-blue-950 border-blue-800 text-blue-200',
}

const LEVEL_ICON = { critical: '🚨', warning: '⚠️', info: 'ℹ️' }

const PRIORITY_BADGE = {
  critical: 'bg-red-600 text-white',
  high:     'bg-orange-600 text-white',
  medium:   'bg-amber-500 text-black',
  low:      'bg-green-700 text-white',
}

function MetricTile({ label, value, sub, accent }) {
  return (
    <div className={`bg-gray-900 rounded-xl p-4 border-l-4 ${accent}`}>
      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-2xl font-bold text-white">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

export default function Dashboard() {
  const [stadiumId, setStadiumId] = useState(stadiums[0].id)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [lastRefresh, setLastRefresh] = useState(null)

  const refresh = useCallback(async (id) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/ops-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stadiumId: id ?? stadiumId }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Request failed')
      setData(json)
      setLastRefresh(new Date().toLocaleTimeString())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [stadiumId])

  function handleStadiumChange(e) {
    setStadiumId(e.target.value)
    setData(null)
  }

  const m = data?.metrics

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="bg-gray-900 rounded-2xl p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-end">
        <div className="flex-1 space-y-1.5">
          <label className="text-xs text-gray-400 font-medium uppercase tracking-wide">Stadium</label>
          <select
            value={stadiumId}
            onChange={handleStadiumChange}
            className="w-full bg-gray-800 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            {stadiums.map(s => (
              <option key={s.id} value={s.id}>{s.name} — {s.city}</option>
            ))}
          </select>
        </div>
        <button
          onClick={() => refresh()}
          disabled={loading}
          className="bg-red-600 hover:bg-red-500 disabled:bg-gray-700 text-white rounded-xl px-6 py-2.5 font-semibold text-sm transition-colors whitespace-nowrap"
        >
          {loading ? 'Refreshing…' : '🔄 Refresh Metrics'}
        </button>
      </div>

      {error && (
        <div className="bg-red-950 border border-red-800 rounded-2xl p-4 text-red-300 text-sm">{error}</div>
      )}

      {!data && !loading && (
        <div className="text-center py-16 text-gray-500">
          <div className="text-4xl mb-3">📊</div>
          <p>Select a stadium and click Refresh Metrics to load live ops data.</p>
        </div>
      )}

      {m && (
        <>
          {/* Status bar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-white font-semibold">{m.stadiumName}</span>
              {data.priority && (
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${PRIORITY_BADGE[data.priority] ?? PRIORITY_BADGE.low}`}>
                  {data.priority}
                </span>
              )}
            </div>
            <span className="text-xs text-gray-500">Updated {lastRefresh}</span>
          </div>

          {data.summary && (
            <p className="text-gray-300 text-sm bg-gray-900 rounded-xl px-4 py-3">{data.summary}</p>
          )}

          {/* Metric tiles */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <MetricTile
              label="Attendance"
              value={`${m.crowd.fillPercent}%`}
              sub={`${m.crowd.occupied.toLocaleString()} / ${m.crowd.capacity.toLocaleString()}`}
              accent={m.crowd.fillPercent >= 95 ? 'border-red-500' : m.crowd.fillPercent >= 80 ? 'border-amber-500' : 'border-green-600'}
            />
            <MetricTile
              label="Train Delay"
              value={m.transit.trainDelayMin > 0 ? `${m.transit.trainDelayMin} min` : 'On time'}
              sub="Rail service"
              accent={m.transit.trainDelayMin > 10 ? 'border-red-500' : m.transit.trainDelayMin > 0 ? 'border-amber-500' : 'border-green-600'}
            />
            <MetricTile
              label="Medical"
              value={m.safety.medicalIncidents}
              sub="Incidents"
              accent={m.safety.medicalIncidents > 2 ? 'border-red-500' : m.safety.medicalIncidents > 0 ? 'border-amber-500' : 'border-green-600'}
            />
            <MetricTile
              label="Bottles Saved"
              value={m.sustainability.plasticBottlesSaved.toLocaleString()}
              sub="Via refill stations"
              accent="border-green-600"
            />
          </div>

          {/* Gate queue bars */}
          <div className="bg-gray-900 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Gate Queue Lengths</h3>
            {Object.entries(m.crowd.gateQueues).map(([gate, count]) => {
              const pct = Math.min(100, Math.round((count / 1000) * 100))
              const color = pct > 75 ? 'bg-red-500' : pct > 40 ? 'bg-amber-500' : 'bg-green-500'
              return (
                <div key={gate} className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 w-12">Gate {gate}</span>
                  <div className="flex-1 bg-gray-800 rounded-full h-2">
                    <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs text-gray-300 w-16 text-right">{count} fans</span>
                </div>
              )
            })}
          </div>

          {/* Alerts */}
          {data.alerts?.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Active Alerts</h3>
              {data.alerts.map((alert, i) => (
                <div key={i} className={`rounded-xl border px-4 py-3 text-sm space-y-1 ${LEVEL_STYLES[alert.level] ?? LEVEL_STYLES.info}`}>
                  <div className="flex items-center gap-2 font-semibold">
                    <span>{LEVEL_ICON[alert.level] ?? 'ℹ️'}</span>
                    <span className="capitalize">{alert.category}</span>
                  </div>
                  <p>{alert.message}</p>
                  {alert.action && <p className="opacity-80">→ {alert.action}</p>}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
