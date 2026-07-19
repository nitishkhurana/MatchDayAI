import { useState } from 'react'
import transit from '../data/transit.json'
import stadiums from '../data/stadiums.json'

const TIPS = [
  {
    icon: '🚇',
    title: 'Take Public Transit',
    body: 'Rail and bus options are available to every stadium — and many are free with your match ticket. Public transit cuts your journey-related carbon footprint by up to 90% vs driving alone.',
    tag: 'transit',
  },
  {
    icon: '♻️',
    title: 'Sort Your Waste',
    body: 'All stadiums have three-bin systems: Recycle (blue), Compost (green), and Trash (black). Food containers, cups, and napkins go in Compost. Plastic bottles go in Recycle.',
    tag: 'waste',
  },
  {
    icon: '💧',
    title: 'Use the Free Refill Stations',
    body: 'Bring a reusable bottle (up to 500 ml, empty at entry). Free cold water refill stations are on every concourse level. Each refill saves one single-use plastic bottle.',
    tag: 'water',
  },
  {
    icon: '🌱',
    title: 'Choose Plant-Based Food',
    body: 'All stadiums offer vegetarian and vegan menu options clearly labeled at food stands. Plant-based meals produce roughly 60% fewer greenhouse gas emissions than meat-based equivalents.',
    tag: 'food',
  },
  {
    icon: '🚶',
    title: 'Walk the Last Mile',
    body: "Transit stops are within 10-15 minutes' walk of every stadium. Walking the last mile keeps nearby roads clear, reduces local emissions, and is a great way to soak in the atmosphere.",
    tag: 'transit',
  },
  {
    icon: '☀️',
    title: 'SoFi Stadium Runs on Solar',
    body: 'SoFi Stadium in Los Angeles offsets 100% of its event-day energy consumption with solar power. Attending a match there is one of the greenest stadium experiences on the planet.',
    tag: 'energy',
  },
  {
    icon: '🎽',
    title: 'Buy Official Merchandise',
    body: "Official FIFA 2026 merchandise is produced to sustainability standards. Buying official items (and bringing your own bag) avoids fast-fashion waste and supports the tournament's sustainability commitments.",
    tag: 'waste',
  },
  {
    icon: '🚴',
    title: 'Bike to SoFi Stadium',
    body: 'SoFi Stadium offers secure bike parking at Gates A and C. Bike lanes run along Prairie Ave. Metro Bike Share docks are within 5 minutes of the venue.',
    tag: 'transit',
  },
]

const TAG_LABELS = {
  all: 'All Tips',
  transit: '🚇 Transit',
  waste: '♻️ Waste',
  water: '💧 Water',
  food: '🌱 Food',
  energy: '☀️ Energy',
}

export default function SustainabilityTips() {
  const [filter, setFilter] = useState('all')
  const [expandedCity, setExpandedCity] = useState(null)

  const filtered = filter === 'all' ? TIPS : TIPS.filter(t => t.tag === filter)

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-green-950 to-gray-900 rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-green-300 mb-1">🌍 Sustainability at FIFA World Cup 2026</h2>
        <p className="text-gray-400 text-sm">
          FIFA 2026 is committed to halving the tournament carbon footprint vs 2022.
          Here is how you can help from the stands.
        </p>
      </div>

      {/* Filter chips */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(TAG_LABELS).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === key
                ? 'bg-green-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tips grid */}
      <div className="grid sm:grid-cols-2 gap-4">
        {filtered.map((tip, i) => (
          <div key={i} className="bg-gray-900 rounded-2xl p-5 space-y-2 hover:bg-gray-800 transition-colors">
            <div className="text-2xl">{tip.icon}</div>
            <h3 className="text-white font-semibold text-sm">{tip.title}</h3>
            <p className="text-gray-400 text-sm leading-relaxed">{tip.body}</p>
          </div>
        ))}
      </div>

      {/* Eco transit comparison by city */}
      <div className="bg-gray-900 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Greenest Ways to Reach Each Stadium</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {stadiums.map(s => {
            const cityTransit = transit[s.cityId] || []
            const best = cityTransit.filter(t => t.co2Saving === 'high' || t.co2Saving === 'highest')
            const isOpen = expandedCity === s.id
            return (
              <div key={s.id} className="bg-gray-800 rounded-xl overflow-hidden">
                <button
                  onClick={() => setExpandedCity(isOpen ? null : s.id)}
                  className="w-full flex items-center justify-between px-4 py-3 text-left"
                >
                  <span className="text-sm font-medium text-white">{s.name}</span>
                  <span className="text-gray-400 text-xs">{isOpen ? '▲' : '▼'}</span>
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 space-y-2">
                    {best.length === 0 && (
                      <p className="text-gray-500 text-xs">No high-eco options found.</p>
                    )}
                    {best.map((t, i) => (
                      <div key={i} className="bg-green-950 rounded-lg px-3 py-2 text-xs text-green-300">
                        <span className="font-semibold">{t.mode}:</span> {t.route}
                        {t.costUSD === 0 && <span className="ml-2 bg-green-700 text-white px-1.5 py-0.5 rounded-full">Free</span>}
                        {t.costUSD > 0 && <span className="text-green-400 ml-2">${t.costUSD}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
