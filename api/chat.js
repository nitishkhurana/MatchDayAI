// Vercel serverless function — POST /api/chat
// Reads query, runs RAG over bundled JSON, calls Groq (llama-3 free tier).
// LLM_API_KEY must be set in Vercel environment variables.

import { createRequire } from 'module'
import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

// Load data at cold-start (bundled with serverless function at build time)
function loadJSON(relPath) {
  return JSON.parse(readFileSync(join(__dirname, relPath), 'utf-8'))
}

const stadiums = loadJSON('../src/data/stadiums.json')
const schedule = loadJSON('../src/data/schedule.json')
const transit  = loadJSON('../src/data/transit.json')
const faqs     = loadJSON('../src/data/faqs.json')

// ── Minimal RAG (duplicated from src/lib/rag.js so serverless is self-contained) ──
function tokenise(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean)
}

function scoreDoc(docText, queryTokens, rawQuery) {
  const docLower = docText.toLowerCase()
  const docTokens = tokenise(docText)
  let hits = queryTokens.filter(t => docTokens.includes(t)).length
  return hits + (docLower.includes(rawQuery.toLowerCase()) ? 2 : 0)
}

function retrieve(query, k = 6) {
  const tokens = tokenise(query)
  const chunks = []

  for (const s of stadiums) {
    const text = [s.name, s.city,
      ...s.gates.map(g => `${g.label} ${g.nearestTransit}`),
      ...s.amenities.map(a => `${a.type} ${a.location || ''} ${(a.locations||[]).join(' ')}`),
      s.accessibleEntrances.join(' ')
    ].join(' ')
    const sc = scoreDoc(text, tokens, query)
    if (sc > 0) chunks.push({ type: 'stadium', score: sc, data: s })
  }

  for (const m of schedule) {
    const text = `${m.teams.join(' vs ')} ${m.stage} ${m.stadiumId} ${m.localTime}`
    const sc = scoreDoc(text, tokens, query)
    if (sc > 0) chunks.push({ type: 'match', score: sc, data: m })
  }

  for (const [cityId, options] of Object.entries(transit)) {
    const text = options.map(o => `${cityId} ${o.mode} ${o.route} ${o.notes}`).join(' ')
    const sc = scoreDoc(text, tokens, query)
    if (sc > 0) chunks.push({ type: 'transit', score: sc, data: { cityId, options } })
  }

  for (const f of faqs) {
    const text = `${f.q} ${f.a} ${f.tags.join(' ')}`
    const sc = scoreDoc(text, tokens, query)
    if (sc > 0) chunks.push({ type: 'faq', score: sc, data: f })
  }

  return chunks.sort((a, b) => b.score - a.score).slice(0, k)
}

function buildContext(chunks) {
  return chunks.map(c => {
    if (c.type === 'stadium') {
      const s = c.data
      const gates = s.gates.map(g =>
        `  - ${g.label}${g.accessible ? ' [ACCESSIBLE]' : ''} (transit: ${g.nearestTransit})`
      ).join('\n')
      const amenities = s.amenities.map(a =>
        `  - ${a.type}: ${a.location || (a.locations||[]).join(', ')}`
      ).join('\n')
      return `[STADIUM] ${s.name}, ${s.city}\nGates:\n${gates}\nAccessible entrances: ${s.accessibleEntrances.join(', ')}\nAmenities:\n${amenities}`
    }
    if (c.type === 'match') {
      const m = c.data
      return `[MATCH] ${m.teams.join(' vs ')} — ${m.stage}\nVenue: ${m.stadiumId} | Kickoff: ${m.localTime}`
    }
    if (c.type === 'transit') {
      const { cityId, options } = c.data
      return `[TRANSIT] ${cityId}:\n` + options.map(o =>
        `  - ${o.mode}: ${o.route} | ${o.notes} | cost: $${o.costUSD} | eco: ${o.co2Saving}`
      ).join('\n')
    }
    if (c.type === 'faq') return `[FAQ] Q: ${c.data.q}\nA: ${c.data.a}`
    return ''
  }).filter(Boolean).join('\n\n')
}

// ── System prompt ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are MatchDay AI, the official fan assistant for the FIFA World Cup 2026.
You help fans navigate stadiums, find amenities, understand transit options, and enjoy the tournament.

RULES:
1. Answer ONLY using the facts in the CONTEXT block below. Never invent stadium facts from memory.
2. Detect the user's language automatically and reply in that same language.
3. When giving directions or routes, always mention accessible (step-free) options.
4. Keep answers concise, friendly, and practical.
5. If the context does not contain enough information to answer, say so honestly and suggest the fan contact stadium guest services.
6. You may use emojis sparingly to make responses feel welcoming.`

// ── Handler ──────────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { message, history = [] } = req.body || {}
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Missing message field' })
  }

  const apiKey = process.env.LLM_API_KEY
  if (!apiKey) {
    return res.status(500).json({ error: 'LLM_API_KEY not configured on server' })
  }

  // Retrieve relevant context
  const chunks = retrieve(message)
  const context = buildContext(chunks)

  const systemWithContext = context
    ? `${SYSTEM_PROMPT}\n\nCONTEXT:\n${context}`
    : SYSTEM_PROMPT

  // Build messages array (last 6 turns for brevity)
  const recentHistory = history.slice(-6)
  const messages = [
    ...recentHistory,
    { role: 'user', content: message },
  ]

  try {
    // Groq API (free tier) — llama-3.3-70b-versatile
    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemWithContext },
          ...messages,
        ],
        temperature: 0.4,
        max_tokens: 512,
        stream: false,
      }),
    })

    if (!groqRes.ok) {
      const err = await groqRes.text()
      console.error('Groq error:', err)
      return res.status(502).json({ error: 'LLM request failed', detail: err })
    }

    const data = await groqRes.json()
    const reply = data.choices?.[0]?.message?.content ?? ''
    return res.status(200).json({ reply, contextChunks: chunks.length })
  } catch (err) {
    console.error('chat handler error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
