import { describe, it, expect } from 'vitest'
import stadiums from '../data/stadiums.json'
import schedule from '../data/schedule.json'
import transit from '../data/transit.json'
import faqs from '../data/faqs.json'

describe('stadiums.json', () => {
  it('has 4 stadiums', () => {
    expect(stadiums).toHaveLength(4)
  })

  it('each stadium has required fields', () => {
    for (const s of stadiums) {
      expect(s).toHaveProperty('id')
      expect(s).toHaveProperty('name')
      expect(s).toHaveProperty('city')
      expect(s).toHaveProperty('cityId')
      expect(s).toHaveProperty('capacity')
      expect(s).toHaveProperty('gates')
      expect(s).toHaveProperty('sections')
      expect(s).toHaveProperty('accessibleEntrances')
      expect(s).toHaveProperty('amenities')
    }
  })

  it('each stadium has at least one accessible entrance', () => {
    for (const s of stadiums) {
      expect(s.accessibleEntrances.length).toBeGreaterThan(0)
    }
  })

  it('each stadium has at least one accessible gate', () => {
    for (const s of stadiums) {
      const hasAccessibleGate = s.gates.some(g => g.accessible === true)
      expect(hasAccessibleGate).toBe(true)
    }
  })

  it('each stadium has an accessible seating section', () => {
    for (const s of stadiums) {
      const ada = s.sections.find(sec => sec.type === 'accessible')
      expect(ada).toBeDefined()
    }
  })

  it('each stadium has a first aid amenity', () => {
    for (const s of stadiums) {
      const fa = s.amenities.find(a => a.type === 'firstAid')
      expect(fa).toBeDefined()
    }
  })

  it('each stadium has water refill stations', () => {
    for (const s of stadiums) {
      const water = s.amenities.find(a => a.type === 'water')
      expect(water).toBeDefined()
    }
  })

  it('capacity is a positive number', () => {
    for (const s of stadiums) {
      expect(s.capacity).toBeGreaterThan(0)
    }
  })
})

describe('schedule.json', () => {
  it('has 12 matches', () => {
    expect(schedule).toHaveLength(12)
  })

  it('each match has required fields', () => {
    for (const m of schedule) {
      expect(m).toHaveProperty('matchId')
      expect(m).toHaveProperty('teams')
      expect(m).toHaveProperty('stadiumId')
      expect(m).toHaveProperty('datetime')
      expect(m).toHaveProperty('stage')
      expect(m.teams).toHaveLength(2)
    }
  })

  it('all stadiumIds reference valid stadiums', () => {
    const validIds = stadiums.map(s => s.id)
    for (const m of schedule) {
      expect(validIds).toContain(m.stadiumId)
    }
  })

  it('includes a Final match', () => {
    const final = schedule.find(m => m.stage === 'Final')
    expect(final).toBeDefined()
    expect(final.stadiumId).toBe('nyc-metlife')
  })

  it('match datetimes are valid ISO strings', () => {
    for (const m of schedule) {
      const d = new Date(m.datetime)
      expect(d.toString()).not.toBe('Invalid Date')
    }
  })
})

describe('transit.json', () => {
  it('has entries for all 4 cities', () => {
    const stadiumCities = stadiums.map(s => s.cityId)
    for (const cityId of stadiumCities) {
      expect(transit).toHaveProperty(cityId)
      expect(transit[cityId].length).toBeGreaterThan(0)
    }
  })

  it('each transit option has required fields', () => {
    for (const options of Object.values(transit)) {
      for (const opt of options) {
        expect(opt).toHaveProperty('mode')
        expect(opt).toHaveProperty('route')
        expect(opt).toHaveProperty('notes')
        expect(opt).toHaveProperty('co2Saving')
        expect(opt).toHaveProperty('costUSD')
      }
    }
  })

  it('each city has at least one high eco-saving option', () => {
    for (const [cityId, options] of Object.entries(transit)) {
      const green = options.filter(o => o.co2Saving === 'high' || o.co2Saving === 'highest')
      expect(green.length).toBeGreaterThan(0)
    }
  })

  it('each city has at least one accessible transit option', () => {
    for (const [cityId, options] of Object.entries(transit)) {
      const accessible = options.filter(o => o.accessible === true)
      expect(accessible.length).toBeGreaterThan(0)
    }
  })
})

describe('faqs.json', () => {
  it('has at least 10 FAQs', () => {
    expect(faqs.length).toBeGreaterThanOrEqual(10)
  })

  it('each FAQ has id, q, a, and tags', () => {
    for (const f of faqs) {
      expect(f).toHaveProperty('id')
      expect(f).toHaveProperty('q')
      expect(f).toHaveProperty('a')
      expect(f).toHaveProperty('tags')
      expect(Array.isArray(f.tags)).toBe(true)
    }
  })

  it('has a multilingual FAQ (non-English)', () => {
    const multilingual = faqs.filter(f =>
      f.tags.some(t => ['español', 'français', 'português', 'arabic'].includes(t))
    )
    expect(multilingual.length).toBeGreaterThan(0)
  })

  it('has an accessibility FAQ', () => {
    const ada = faqs.find(f => f.tags.includes('accessibility') || f.tags.includes('wheelchair'))
    expect(ada).toBeDefined()
  })

  it('has a transit FAQ', () => {
    const transit = faqs.find(f => f.tags.includes('transit') || f.tags.includes('train'))
    expect(transit).toBeDefined()
  })
})
