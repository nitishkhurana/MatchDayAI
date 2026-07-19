// Vercel serverless function — POST /api/navigate
// Given stadiumId + section + accessibility needs, returns a step-by-step route.

import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

function loadJSON(p) {
  return JSON.parse(readFileSync(join(__dirname, p), 'utf-8'))
}

const stadiums = loadJSON('../src/data/stadiums.json')
const transit  = loadJSON('../src/data/transit.json')

function buildNavPrompt(stadium, section, accessible, cityTransit) {
  const sectionData = stadium.sections.find(s => s.id === section)
  const gateOptions = accessible
    ? stadium.gates.filter(g => g.accessible)
    : stadium.gates

  const transitOpts = cityTransit
    ? cityTransit.map(t => `  - ${t.mode}: ${t.route} (eco: ${t.co2Saving}, $${t.costUSD})`).join('\n')
    : '  - No transit data available'

  const accessNote = accessible
    ? 'The fan requires a STEP-FREE, WHEELCHAIR-ACCESSIBLE route. Highlight elevators and ramps.'
    : 'Standard route is fine, but always mention the accessible alternative.'

  return `You are MatchDay AI navigation assistant for FIFA World Cup 2026.
${accessNote}

STADIUM: ${stadium.name}, ${stadium.city}
DESTINATION SECTION: ${sectionData ? `${sectionData.id} — ${sectionData.level} (${sectionData.type})${sectionData.notes ? ' | ' + sectionData.notes : ''}` : section}
RECOMMENDED GATES: ${gateOptions.map(g => g.label).join(', ')}
ACCESSIBLE ENTRANCES: ${stadium.accessibleEntrances.join(', ')}

TRANSIT OPTIONS FROM CITY:
${transitOpts}

NEARBY AMENITIES (first aid, restrooms, food):
${stadium.amenities.map(a => `  - ${a.type}: ${a.location || (a.locations||[]).join(', ')}`).join('\n')}

Provide:
1. Best transit option to reach the stadium (highlight eco-friendly and accessible choices).
2. Which gate to enter and why.
3. Step-by-step route from gate to section ${section}, including elevator/ramp locations if accessible mode is on.
4. Nearest restroom and food stand to that section.
Keep it concise and practical. Use numbered steps for the route.`
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { stadiumId, section = '100', accessible = false } = req.body || {}
  if (!stadiumId) return res.status(400).json({ error: 'stadiumId is required' })

  const stadium = stadiums.find(s => s.id === stadiumId)
  if (!stadium) return res.status(404).json({ error: 'Stadium not found' })

  const cityTransit = transit[stadium.cityId] || null
  const apiKey = process.env.LLM_API_KEY
  if (!apiKey) return res.status(500).json({ error: 'LLM_API_KEY not configured' })

  const prompt = buildNavPrompt(stadium, section, accessible, cityTransit)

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
        temperature: 0.3,
        max_tokens: 600,
      }),
    })

    if (!groqRes.ok) {
      const err = await groqRes.text()
      return res.status(502).json({ error: 'LLM request failed', detail: err })
    }

    const data = await groqRes.json()
    const route = data.choices?.[0]?.message?.content ?? ''
    return res.status(200).json({ route, stadium: stadium.name, section, accessible })
  } catch (err) {
    console.error('navigate handler error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
