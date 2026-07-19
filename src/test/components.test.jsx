import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import Chat from '../components/Chat.jsx'
import Navigation from '../components/Navigation.jsx'
import SustainabilityTips from '../components/SustainabilityTips.jsx'
import Dashboard from '../components/Dashboard.jsx'

// ── Chat ────────────────────────────────────────────────────────────────────
describe('Chat component', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('renders welcome message', () => {
    render(<Chat />)
    expect(screen.getByText(/Welcome to MatchDay AI/i)).toBeInTheDocument()
  })

  it('renders suggested prompt chips', () => {
    render(<Chat />)
    expect(screen.getByText('Where is the nearest accessible entrance?')).toBeInTheDocument()
    expect(screen.getByText('¿Cómo llego al estadio en tren?')).toBeInTheDocument()
  })

  it('renders the Send button disabled when input is empty', () => {
    render(<Chat />)
    expect(screen.getByRole('button', { name: /send/i })).toBeDisabled()
  })

  it('enables Send button when input has text', () => {
    render(<Chat />)
    const textarea = screen.getByPlaceholderText(/Ask anything/i)
    fireEvent.change(textarea, { target: { value: 'Hello' } })
    expect(screen.getByRole('button', { name: /send/i })).not.toBeDisabled()
  })

  it('appends user message and calls /api/chat on send', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ reply: 'Test reply from AI', contextChunks: 2 }),
    })

    render(<Chat />)
    const textarea = screen.getByPlaceholderText(/Ask anything/i)
    fireEvent.change(textarea, { target: { value: 'Where is Gate B?' } })
    fireEvent.click(screen.getByRole('button', { name: /send/i }))

    expect(screen.getByText('Where is Gate B?')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('Test reply from AI')).toBeInTheDocument())
    expect(fetch).toHaveBeenCalledWith('/api/chat', expect.objectContaining({ method: 'POST' }))
  })

  it('shows error message when API call fails', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'LLM_API_KEY not configured' }),
    })

    render(<Chat />)
    const textarea = screen.getByPlaceholderText(/Ask anything/i)
    fireEvent.change(textarea, { target: { value: 'Test question' } })
    fireEvent.click(screen.getByRole('button', { name: /send/i }))

    await waitFor(() =>
      expect(screen.getByText(/LLM_API_KEY not configured/i)).toBeInTheDocument()
    )
  })

  it('sends message on Enter key', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ reply: 'Enter key reply', contextChunks: 1 }),
    })

    render(<Chat />)
    const textarea = screen.getByPlaceholderText(/Ask anything/i)
    fireEvent.change(textarea, { target: { value: 'Enter test' } })
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false })

    await waitFor(() => expect(fetch).toHaveBeenCalled())
  })
})

// ── Navigation ───────────────────────────────────────────────────────────────
describe('Navigation component', () => {
  it('renders the stadium selector', () => {
    render(<Navigation />)
    expect(screen.getByText('🗺️ Stadium Navigator')).toBeInTheDocument()
    expect(screen.getByLabelText(/stadium/i)).toBeInTheDocument()
  })

  it('renders all 4 stadiums in the dropdown', () => {
    render(<Navigation />)
    expect(screen.getByText('MetLife Stadium — New York / New Jersey')).toBeInTheDocument()
    expect(screen.getByText('AT&T Stadium — Dallas')).toBeInTheDocument()
    expect(screen.getByText('SoFi Stadium — Los Angeles')).toBeInTheDocument()
    expect(screen.getByText('Hard Rock Stadium — Miami')).toBeInTheDocument()
  })

  it('renders accessible toggle', () => {
    render(<Navigation />)
    expect(screen.getByText(/Step-free \/ wheelchair-accessible route/i)).toBeInTheDocument()
  })

  it('renders stadium info card with capacity', () => {
    render(<Navigation />)
    expect(screen.getByText('82,500')).toBeInTheDocument()
  })

  it('shows accessible gate info', () => {
    render(<Navigation />)
    expect(screen.getByText('Gate B')).toBeInTheDocument()
  })

  it('calls /api/navigate on button click', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ route: '1. Take NJ Transit\n2. Enter Gate B\n3. Go to section 100' }),
    })

    render(<Navigation />)
    fireEvent.click(screen.getByRole('button', { name: /Get My Route/i }))

    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith('/api/navigate', expect.objectContaining({ method: 'POST' }))
    )
    await waitFor(() =>
      expect(screen.getByText(/Take NJ Transit/i)).toBeInTheDocument()
    )
  })
})

// ── SustainabilityTips ───────────────────────────────────────────────────────
describe('SustainabilityTips component', () => {
  it('renders the section heading', () => {
    render(<SustainabilityTips />)
    expect(screen.getByText(/Sustainability at FIFA World Cup 2026/i)).toBeInTheDocument()
  })

  it('renders all 8 tips by default', () => {
    render(<SustainabilityTips />)
    expect(screen.getByText('Take Public Transit')).toBeInTheDocument()
    expect(screen.getByText('Sort Your Waste')).toBeInTheDocument()
    expect(screen.getByText('Use the Free Refill Stations')).toBeInTheDocument()
    expect(screen.getByText('Choose Plant-Based Food')).toBeInTheDocument()
    expect(screen.getByText('SoFi Stadium Runs on Solar')).toBeInTheDocument()
  })

  it('filters tips by tag', () => {
    render(<SustainabilityTips />)
    fireEvent.click(screen.getByRole('button', { name: /♻️ Waste/i }))
    expect(screen.getByText('Sort Your Waste')).toBeInTheDocument()
    expect(screen.queryByText('Use the Free Refill Stations')).not.toBeInTheDocument()
  })

  it('renders per-city greenest route section', () => {
    render(<SustainabilityTips />)
    expect(screen.getByText('Greenest Ways to Reach Each Stadium')).toBeInTheDocument()
    expect(screen.getByText('MetLife Stadium')).toBeInTheDocument()
    expect(screen.getByText('SoFi Stadium')).toBeInTheDocument()
  })

  it('expands city accordion on click', () => {
    render(<SustainabilityTips />)
    fireEvent.click(screen.getByText('SoFi Stadium'))
    expect(screen.getByText('Metro C Line (Green) — Fairview Heights Station')).toBeInTheDocument()
  })
})

// ── Dashboard ────────────────────────────────────────────────────────────────
describe('Dashboard component', () => {
  it('renders the stadium selector', () => {
    render(<Dashboard />)
    expect(screen.getByRole('button', { name: /Refresh Metrics/i })).toBeInTheDocument()
  })

  it('shows empty state before first fetch', () => {
    render(<Dashboard />)
    expect(screen.getByText(/Select a stadium and click Refresh Metrics/i)).toBeInTheDocument()
  })

  it('calls /api/ops-summary on refresh click', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        priority: 'medium',
        summary: 'Operations running smoothly.',
        alerts: [],
        metrics: {
          stadiumName: 'MetLife Stadium',
          crowd: { occupied: 70000, capacity: 82500, fillPercent: 85, gateQueues: { A: 300, B: 150, C: 200, D: 100 } },
          transit: { trainDelayMin: 0, busDelayMin: 0, rideshareWaitMin: 12, parkingLotsFull: false },
          safety: { medicalIncidents: 1, securityAlerts: 0, lostChildren: 0 },
          sustainability: { recyclingBinsFull: 2, waterRefillStationsActive: 22, plasticBottlesSaved: 1400 },
        },
      }),
    })

    render(<Dashboard />)
    fireEvent.click(screen.getByRole('button', { name: /Refresh Metrics/i }))

    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith('/api/ops-summary', expect.objectContaining({ method: 'POST' }))
    )
    await waitFor(() => expect(screen.getByText('85%')).toBeInTheDocument())
    expect(screen.getByText('Operations running smoothly.')).toBeInTheDocument()
    expect(screen.getByText('1,400')).toBeInTheDocument()
  })

  it('shows error message when API fails', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'LLM_API_KEY not configured' }),
    })

    render(<Dashboard />)
    fireEvent.click(screen.getByRole('button', { name: /Refresh Metrics/i }))

    await waitFor(() =>
      expect(screen.getByText(/LLM_API_KEY not configured/i)).toBeInTheDocument()
    )
  })
})
