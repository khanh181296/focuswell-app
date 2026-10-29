import { CONSTELLATIONS, skyProgress, unlockedAt } from './constellations'

describe('constellations', () => {
  it('unlock in order with valid outlines', () => {
    const days = CONSTELLATIONS.map((item) => item.days)
    expect([...days].sort((a, b) => a - b)).toEqual(days)
    for (const item of CONSTELLATIONS) {
      for (const [a, b] of item.lines) {
        expect(item.stars[a]).toBeDefined()
        expect(item.stars[b]).toBeDefined()
      }
    }
  })

  it('reports progress and the next goal', () => {
    expect(skyProgress(0)).toMatchObject({ unlocked: [], next: { id: 'crux' } })
    expect(skyProgress(4).unlocked.map((item) => item.id)).toEqual(['crux', 'cassiopeia'])
    expect(skyProgress(500).next).toBeNull()
    expect(unlockedAt(3)?.id).toBe('cassiopeia')
    expect(unlockedAt(4)).toBeNull()
  })
})
