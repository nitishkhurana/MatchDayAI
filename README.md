# MatchDay AI — GenAI Stadium Operations Platform

> FIFA World Cup 2026 · Fan assistant, smart navigation, ops dashboard, and sustainability nudges — all powered by Groq + Llama 3, running entirely on free tiers.

---

## Live Demo

Deploy to Vercel (see [Deployment](#deployment) below) — the app runs at `https://<your-project>.vercel.app`.

---

## Architecture

```
Browser (React + Vite + Tailwind)
        │
        │  POST /api/chat          → RAG retrieval → Groq LLM → reply
        │  POST /api/navigate      → RAG + route prompt → Groq LLM → steps
        │  POST /api/ops-summary   → simulated metrics → Groq LLM → alerts JSON
        │
Vercel Serverless Functions (Node 18, stateless)
        │
        └── LLM_API_KEY (env var, never sent to client)
```

All stadium facts are grounded in `/src/data` JSON files — the LLM is forbidden from using its own memory for stadium specifics (RAG-enforced).

```
/src
  /components     Chat · Navigation · Dashboard · SustainabilityTips
  /data           stadiums.json · schedule.json · transit.json · faqs.json
  /lib            rag.js  — keyword retrieval + context builder
/api
  chat.js         POST — multilingual fan chatbot
  navigate.js     POST — step-free / standard wayfinding
  ops-summary.js  POST — crowd/transit metrics → prioritised alerts
```

---

## Features

| Tab | What it does |
|---|---|
| **Fan Assistant** | Multilingual chatbot (auto-detects language). RAG-grounded on stadium, schedule, transit, and FAQ data. Suggested prompts in EN / ES / FR. |
| **Navigate** | Pick stadium + section + accessibility toggle → LLM returns step-by-step route including gate, transit, elevator/ramp locations, nearest amenities. |
| **Ops Dashboard** | Simulated live metrics (crowd fill %, gate queues, transit delays, safety) → LLM summarises into prioritised alert list with recommended actions. |
| **Sustainability** | Tips on transit, waste sorting, water refill, plant-based food. Collapsible per-city greenest-route cards. |

---

## Data — 4 Host Cities

| Stadium | City | Capacity |
|---|---|---|
| MetLife Stadium | New York / New Jersey | 82,500 |
| AT&T Stadium | Dallas | 80,000 |
| SoFi Stadium | Los Angeles | 70,240 |
| Hard Rock Stadium | Miami | 65,326 |

Each stadium entry includes gates, sections, accessible entrances, amenities (first aid, sensory rooms, halal food, water refills), and linked matches.

---

## Tech Stack (all free tier)

| Layer | Service |
|---|---|
| Frontend | React 19 + Vite 8 + Tailwind CSS v4 |
| Hosting | Vercel (static build + serverless functions) |
| LLM | Groq API — `llama-3.3-70b-versatile` (free tier) |
| Data | Static JSON bundled in repo |
| DB | None required |

---

## Setup

### 1. Clone and install

```bash
git clone https://github.com/<your-username>/matchday-ai
cd matchday-ai
npm install
```

### 2. Get a free Groq API key

Sign up at [console.groq.com](https://console.groq.com) — free tier, no credit card required.

### 3. Run locally

Create `.env.local`:

```
LLM_API_KEY=gsk_...your_groq_key...
```

Then:

```bash
npm run dev          # Vite dev server on http://localhost:5173
```

> Note: `/api/*` routes require Vercel CLI for local serverless emulation:
> ```bash
> npm i -g vercel
> vercel dev           # runs both frontend + serverless on http://localhost:3000
> ```

---

## Deployment

1. Push to GitHub.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your repo.
3. In **Environment Variables**, add:
   ```
   LLM_API_KEY = gsk_...your_groq_key...
   ```
4. Click **Deploy**. Vercel auto-detects the Vite framework and uses `vercel.json` for routing.

Every push to `main` triggers an automatic redeploy.

---

## GenAI Implementation

- **RAG**: `src/lib/rag.js` tokenises the query, scores all JSON entries by keyword overlap + exact-phrase bonus, and injects the top-k chunks into the system prompt. The LLM is instructed to answer only from the provided context.
- **Multilingual**: The system prompt instructs the model to detect the user's language and reply in kind — no separate translation service needed.
- **Accessibility**: The navigation prompt explicitly requires step-free route alternatives when the accessibility toggle is on.
- **Ops summaries**: Structured simulated metrics are fed as a structured block; the model returns a typed JSON alert list (`critical / warning / info`) with recommended actions.

---

## Environment Variables

| Variable | Where | Description |
|---|---|---|
| `LLM_API_KEY` | Vercel dashboard / `.env.local` | Groq API key — server-side only |

API keys are **never** sent to the browser.
