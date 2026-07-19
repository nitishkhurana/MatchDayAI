import { describe, it, expect } from 'vitest'
import { retrieve, buildContext } from '../lib/rag.js'

describe('retrieve()', () => {
  it('returns results for a stadium query', () => {
    const results = retrieve('MetLife Stadium')
    expect(results.length).toBeGreaterThan(0)
    const types = results.map(r => r.type)
    expect(types).toContain('stadium')
  })

  it('returns results for a transit query', () => {
    const results = retrieve('train New York NJ Transit')
    expect(results.length).toBeGreaterThan(0)
    const types = results.map(r => r.type)
    expect(types).toContain('transit')
  })

  it('returns results for a match query', () => {
    const results = retrieve('Brazil Germany match')
    expect(results.length).toBeGreaterThan(0)
    const types = results.map(r => r.type)
    expect(types).toContain('match')
  })

  it('returns FAQ results for accessibility query', () => {
    const results = retrieve('wheelchair accessible entrance disability')
    expect(results.length).toBeGreaterThan(0)
    const types = results.map(r => r.type)
    expect(types).toContain('faq')
  })

  it('respects the k limit', () => {
    const results = retrieve('stadium', 3)
    expect(results.length).toBeLessThanOrEqual(3)
  })

  it('sorts results by score descending', () => {
    const results = retrieve('SoFi Stadium Los Angeles accessible gate')
    for (let i = 1; i < results.length; i++) {
      expect(results[i].score).toBeLessThanOrEqual(results[i - 1].score)
    }
  })

  it('returns empty array for a nonsense query', () => {
    const results = retrieve('xyzxyzxyz123nonsense')
    expect(results).toEqual([])
  })

  it('handles multilingual query tokens', () => {
    // Spanish word for stadium
    const results = retrieve('estadio Dallas')
    // Dallas is a real token in the data — should find something
    expect(results.length).toBeGreaterThan(0)
  })
})

describe('buildContext()', () => {
  it('returns a non-empty string for valid chunks', () => {
    const chunks = retrieve('MetLife accessible gate', 3)
    const ctx = buildContext(chunks)
    expect(typeof ctx).toBe('string')
    expect(ctx.length).toBeGreaterThan(0)
  })

  it('includes [STADIUM] tag for stadium chunks', () => {
    const chunks = retrieve('MetLife Stadium New York', 5)
    const ctx = buildContext(chunks)
    expect(ctx).toContain('[STADIUM]')
  })

  it('includes [TRANSIT] tag for transit chunks', () => {
    const chunks = retrieve('train bus NJ Transit New York', 5)
    const ctx = buildContext(chunks)
    expect(ctx).toContain('[TRANSIT]')
  })

  it('includes [MATCH] tag for match chunks', () => {
    const chunks = retrieve('Brazil Germany group stage', 5)
    const ctx = buildContext(chunks)
    expect(ctx).toContain('[MATCH]')
  })

  it('includes [FAQ] tag for FAQ chunks', () => {
    const chunks = retrieve('halal food vegetarian dietary', 5)
    const ctx = buildContext(chunks)
    expect(ctx).toContain('[FAQ]')
  })

  it('returns empty string for empty chunks array', () => {
    expect(buildContext([])).toBe('')
  })

  it('marks accessible gates with [ACCESSIBLE]', () => {
    const chunks = retrieve('MetLife gate accessible entrance', 3)
    const ctx = buildContext(chunks)
    expect(ctx).toContain('[ACCESSIBLE]')
  })
})
