// Vercel serverless function — POST /api/ops-summary
// Accepts simulated crowd/transit metrics, returns prioritised alert list.

import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

function loadJSON(p) {
  return JSON.parse(readFileSync(join(__dirname, p), 'utf-8'))
}

const stadiums = loadJSON('../src/data/stadiums.json')

// Generate realistic simulated metrics for a given stadium
export function simulateMetrics(stadiumId) {
  const stadium = stadiums.find(s => s.id === stadiumId)
  const capacity = stadium?.capacity ?? 70000
  const fill = 0.72 + Math.random() * 0.26   // 72–98% full
  const occupied = Math.round(capacity * fill)

  return {
    stadiumId,
    stadiumName: stadium?.name ?? stadiumId,
    timestamp: new Date().toISOString(),
    crowd: {
      occupied,
      capacity,
      fillPercent: Math.round(fill * 100),
      gateQueues: {
        A: Math.round(200 + Math.random() * 800),
        B: Math.round(100 + Math.random() * 400),
        C: Math.round(150 + Math.random() * 600),
        D: Math.round(100 + Math.random() * 500),
      },
    },
    transit: {
      trainDelayMin: Math.random() < 0.3 ? Math.round(5 + Math.random() * 20) : 0,
      busDelayMin: Math.random() < 0.25 ? Math.round(3 + Math.random() * 15) : 0,
      rideshareWaitMin: Math.round(8 + Math.random() * 22),
      parkingLotsFull: Math.random() < 0.4,
    },
    safety: {
      medicalIncidents: Math.floor(Math.random() * 4),
      securityAlerts: Math.floor(Math.random() * 2),
      lostChildren: Math.floor(Math.random() * 3),
    },
    sustainability: {
      recyclingBinsFull: Math.floor(Math.random() * 8),
      waterRefillStationsActive: Math.round(18 + Math.random() * 6),
      plasticBottlesSaved: Math.round(500 + Math.random() * 2000),
    },
  }
}

function buildOpsPrompt(metrics) {
  return `You are the AI operations assistant for ${metrics.stadiumName} during a FIFA World Cup 2026 match.
Analyse the following real-time metrics and produce a prioritised alert list with recommended actions.

METRICS (${metrics.timestamp}):
Crowd:
  - Attendance: ${metrics.crowd.occupied.toLocaleString()} / ${metrics.crowd.capacity.toLocaleString()} (${metrics.crowd.fillPercent}% full)
  - Gate queue lengths: Gate A=${metrics.crowd.gateQueues.A}, Gate B=${metrics.crowd.gateQueues.B}, Gate C=${metrics.crowd.gateQueues.C}, Gate D=${metrics.crowd.gateQueues.D}

Transit:
  - Train delay: ${metrics.transit.trainDelayMin} min
  - Bus delay: ${metrics.transit.busDelayMin} min
  - Rideshare wait: ${metrics.transit.rideshareWaitMin} min
  - Parking lots full: ${metrics.transit.parkingLotsFull}

Safety:
  - Medical incidents: ${metrics.safety.medicalIncidents}
  - Security alerts: ${metrics.safety.securityAlerts}
  - Lost children reports: ${metrics.safety.lostChildren}

Sustainability:
  - Recycling bins full (need emptying): ${metrics.sustainability.recyclingBinsFull}
  - Water refill stations active: ${metrics.sustainability.waterRefillStationsActive}
  - Plastic bottles saved via refill: ${metrics.sustainability.plasticBottlesSaved}

Respond with a JSON object:
{
  "priority": "low" | "medium" | "high" | "critical",
  "alerts": [
    { "level": "info"|"warning"|"critical", "category": string, "message": string, "action": string }
  ],
  "summary": "one sentence overall status"
}
Only include alerts that need action. Sort by severity descending.`
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { stadiumId } = req.body || {}
  if (!stadiumId) return res.status(400).json({ error: 'stadiumId is required' })

  const apiKey = process.env.LLM_API_KEY
  if (!apiKey) return res.status(500).json({ error: 'LLM_API_KEY not configured' })

  const metrics = simulateMetrics(stadiumId)
  const prompt = buildOpsPrompt(metrics)

  try {
    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        max_tokens: 700,
        response_format: { type: 'json_object' },
      }),
    })

    if (!groqRes.ok) {
      const err = await groqRes.text()
      return res.status(502).json({ error: 'LLM request failed', detail: err })
    }

    const data = await groqRes.json()
    const raw = data.choices?.[0]?.message?.content ?? '{}'
    let parsed
    try { parsed = JSON.parse(raw) } catch { parsed = { summary: raw, alerts: [], priority: 'low' } }

    return res.status(200).json({ ...parsed, metrics })
  } catch (err) {
    console.error('ops-summary handler error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
