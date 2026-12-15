import { cases } from './cases'

describe('example data', () => {
  it('gives every non-confident field a plain-language reason', () => {
    for (const c of cases) {
      for (const f of c.fields) {
        if (f.state !== 'confident') expect(f.reason, `${c.id}/${f.id}`).toBeTruthy()
      }
    }
  })

  it('links every confident value back to a source passage', () => {
    for (const c of cases) {
      for (const f of c.fields.filter((x) => x.state === 'confident')) {
        expect(f.sources.length, `${c.id}/${f.id}`).toBeGreaterThan(0)
      }
    }
  })

  it('uses unique case ids', () => {
    expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length)
  })
})

describe('review counts', () => {
  it('add up for H. Muster: 11 confident, 2 conflicting, 1 missing, 14 in total', async () => {
    const { fieldCounts } = await import('../lib/decisions')
    const muster = cases.find((c) => c.id === 'muster')!
    expect(fieldCounts(muster)).toEqual({ total: 14, confident: 11, conflicting: 2, missing: 1, onHold: 0 })
  })

  it('gives every conflicting field a suggestion with a reason', () => {
    for (const c of cases)
      for (const f of c.fields.filter((x) => x.state === 'check')) {
        expect(f.suggestion?.reason, `${c.id}/${f.id}`).toBeTruthy()
        expect(
          f.options?.some((o) => o.id === f.suggestion?.optionId),
          `${c.id}/${f.id}`,
        ).toBe(true)
      }
  })
})
