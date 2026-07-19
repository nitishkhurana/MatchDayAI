import stadiums from '../data/stadiums.json'
import schedule from '../data/schedule.json'
import transit from '../data/transit.json'
import faqs from '../data/faqs.json'

// ── Tokenise a string into lowercase words ──────────────────────────────────
function tokenise(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean)
}

// Score a document string against query tokens (token overlap + bonus for exact phrase)
function score(docText, queryTokens, rawQuery) {
  const docLower = docText.toLowerCase()
  const docTokens = tokenise(docText)
  let hits = 0
  for (const t of queryTokens) {
    if (docTokens.includes(t)) hits++
  }
  // bonus for exact phrase match
  const phraseBonus = docLower.includes(rawQuery.toLowerCase()) ? 2 : 0
  return hits + phraseBonus
}

// ── Build searchable text for each data type ────────────────────────────────
function stadiumText(s) {
  const gateText = s.gates.map(g => `${g.label} ${g.nearestTransit}`).join(' ')
  const amenityText = s.amenities.map(a => `${a.type} ${a.location || ''} ${(a.locations || []).join(' ')}`).join(' ')
  return `${s.name} ${s.city} ${gateText} ${amenityText} ${s.accessibleEntrances.join(' ')}`
}

function matchText(m) {
  return `${m.teams.join(' vs ')} ${m.stage} ${m.stadiumId} ${m.datetime} ${m.localTime}`
}

function transitText(cityId, options) {
  return options.map(o => `${cityId} ${o.mode} ${o.route} ${o.notes}`).join(' ')
}

function faqText(f) {
  return `${f.q} ${f.a} ${f.tags.join(' ')}`
}

// ── Retrieve top-k relevant chunks ──────────────────────────────────────────
export function retrieve(query, k = 5) {
  const tokens = tokenise(query)
  const chunks = []

  // Stadiums
  for (const s of stadiums) {
    const text = stadiumText(s)
    const s_ = score(text, tokens, query)
    if (s_ > 0) chunks.push({ type: 'stadium', score: s_, data: s })
  }

  // Matches
  for (const m of schedule) {
    const text = matchText(m)
    const s_ = score(text, tokens, query)
    if (s_ > 0) chunks.push({ type: 'match', score: s_, data: m })
  }

  // Transit — flatten city→options
  for (const [cityId, options] of Object.entries(transit)) {
    const text = transitText(cityId, options)
    const s_ = score(text, tokens, query)
    if (s_ > 0) chunks.push({ type: 'transit', score: s_, data: { cityId, options } })
  }

  // FAQs
  for (const f of faqs) {
    const text = faqText(f)
    const s_ = score(text, tokens, query)
    if (s_ > 0) chunks.push({ type: 'faq', score: s_, data: f })
  }

  // Sort by score descending, take top k
  chunks.sort((a, b) => b.score - a.score)
  return chunks.slice(0, k)
}

// ── Serialise chunks into a compact context string for the prompt ────────────
export function buildContext(chunks) {
  return chunks.map(c => {
    if (c.type === 'stadium') {
      const s = c.data
      const gates = s.gates.map(g => `  - ${g.label}${g.accessible ? ' [ACCESSIBLE]' : ''} (transit: ${g.nearestTransit})`).join('\n')
      const amenities = s.amenities.map(a => `  - ${a.type}: ${a.location || (a.locations || []).join(', ')}`).join('\n')
      return `[STADIUM] ${s.name}, ${s.city} (capacity ${s.capacity.toLocaleString()})
Gates:\n${gates}
Accessible entrances: ${s.accessibleEntrances.join(', ')}
Amenities:\n${amenities}`
    }
    if (c.type === 'match') {
      const m = c.data
      return `[MATCH] ${m.matchId}: ${m.teams.join(' vs ')} — ${m.stage}
Venue: ${m.stadiumId} | Kickoff: ${m.localTime} (${m.datetime})`
    }
    if (c.type === 'transit') {
      const { cityId, options } = c.data
      const opts = options.map(o =>
        `  - ${o.mode}: ${o.route} | ${o.notes} | cost: $${o.costUSD} | eco: ${o.co2Saving}`
      ).join('\n')
      return `[TRANSIT] City: ${cityId}\n${opts}`
    }
    if (c.type === 'faq') {
      const f = c.data
      return `[FAQ] Q: ${f.q}\nA: ${f.a}`
    }
    return ''
  }).filter(Boolean).join('\n\n')
}
