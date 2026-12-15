import { cases, NOW } from '../data/cases'
import type { Case, PlacementOption } from '../data/types'
import { AGENT_PERMISSIONS, permissionFor } from './permissions'
import { isAtRisk, placementOf } from './placement'
import { approveOption, optionOutcome, rankOptions, withdrawOffer } from './replan'

const wagner = (): Case => {
  const c = cases.find((x) => x.id === 'wagner')
  if (!c) throw new Error('wagner')
  return structuredClone(c)
}

const opt = (id: string, coversDischarge: boolean | null, moves: number, distanceKm: number | null) => ({
  id,
  coversDischarge,
  moves,
  distanceKm,
})

describe('ranking', () => {
  it('puts covering discharge day first, then fewest moves, then distance', () => {
    const ranked = rankOptions([
      opt('far-no-gap', true, 0, 28),
      opt('bridge', true, 1, 9),
      opt('near-no-gap', true, 0, 12),
      opt('gap', false, 0, 5),
    ])
    expect(ranked.map((o) => o.id)).toEqual(['near-no-gap', 'far-no-gap', 'bridge', 'gap'])
  })

  it('ranks options that depend on someone else last, and those without a place after those with one', () => {
    const ranked = rankOptions([
      opt('ask-ward', null, 0, null),
      opt('search-40', null, 0, 34),
      opt('gap', false, 2, 50),
    ])
    expect(ranked.map((o) => o.id)).toEqual(['gap', 'search-40', 'ask-ward'])
  })

  it("ranks Wagner's options: the switch covers discharge with no extra move, so it beats the bridge", () => {
    expect(rankOptions(wagner().placement?.options ?? []).map((o) => o.id)).toEqual([
      'switch-cardio-reha-sued',
      'bridge-haus-lindenhof',
      'search-40',
      'ask-ward',
    ])
  })
})

describe('permissions', () => {
  it('only lets options ask for actions the agent must ask about, never ones it may not do', () => {
    const plan = wagner().placement
    const all: PlacementOption[] = [...(plan?.options ?? []), ...(plan?.withdrawal?.found ?? [])]
    for (const o of all) for (const s of o.steps) expect(permissionFor(s.action), `${o.id}: ${s.action}`).toBe('ask')
  })

  it('refuses to carry out a step the agent may never take', () => {
    const c = wagner()
    const sneaky = c.placement?.options[0]
    if (sneaky) sneaky.steps = [{ action: 'Change a discharge date', text: 'Move discharge to 19.12.' }]
    expect(() => approveOption(c, sneaky?.id ?? '')).toThrow('The agent may never')
    expect(AGENT_PERMISSIONS.some((p) => p.action === 'Change a discharge date' && p.level === 'never')).toBe(true)
  })
})

describe('offer withdrawn', () => {
  const after = () => withdrawOffer(wagner())

  it('removes the offer and keeps Wagner at risk, as the rule says', () => {
    const c = after()
    expect(c.providers?.offers).toEqual([])
    expect(placementOf(c).kind).toBe('none')
    expect(c.status).toBe('atRisk')
    expect(isAtRisk(c, NOW)).toBe(true)
  })

  it('cancels its own drafts that relied on the offer, and says nothing was sent', () => {
    const trail = after().placement?.trail.map((t) => t.text) ?? []
    expect(trail).toContain('Herzreha Ost withdrew its offer for 19 Dec.')
    expect(trail).toContain(
      'Cancelled the bridging draft and the question to the ward. Nothing had been sent, so nothing to undo.',
    )
    expect(trail.at(-1)).toBe('Notified you. Sent nothing.')
  })

  it('re-checks and re-ranks: Cardio-Reha Süd, then Reha am Park, then the wider search', () => {
    const plan = after().placement
    expect(plan?.state).toBe('withdrawn')
    expect(plan?.options.map((o) => o.title)).toEqual(['Cardio-Reha Süd', 'Reha am Park', 'Search up to 40 km'])
    expect(plan?.trail.map((t) => t.text)).toContain('Re-checked 12 providers within 30 km and ranked the 2 that fit.')
  })

  it('records what changed', () => {
    expect(after().placement?.changes).toEqual([
      { label: 'Rehab offer', before: 'Herzreha Ost from 19.12.', after: 'Withdrawn at 15:18' },
      {
        label: 'Drafts',
        before: 'Bridge at Haus Lindenhof · Ask the ward',
        after: 'No longer needed. Nobody was contacted.',
      },
      { label: 'Gap', before: '2 days', after: 'No place yet, unless you choose below' },
    ])
  })

  it('cannot happen twice, or after a place is chosen', () => {
    expect(() => withdrawOffer(after())).toThrow()
    expect(() => withdrawOffer(approveOption(wagner(), 'switch-cardio-reha-sued'))).toThrow()
  })
})

describe('approving an option', () => {
  it('moves Wagner on: the switch declines the offer and Cardio-Reha Süd confirms a place on discharge day', () => {
    const c = approveOption(wagner(), 'switch-cardio-reha-sued')
    expect(c.status).toBe('placed')
    expect(isAtRisk(c, NOW)).toBe(false)
    expect(c.providers?.offers).toEqual([{ provider: 'Cardio-Reha Süd', admitOn: '2026-12-17', confirmed: true }])
    expect(c.summary).toBe('Place confirmed · Cardio-Reha Süd')
    expect(c.placement?.trail.map((t) => t.text)).toContain('You approved: decline the 19 Dec offer from Herzreha Ost.')
  })

  it('keeps the rehab offer when bridging', () => {
    const c = approveOption(wagner(), 'bridge-haus-lindenhof')
    expect(c.status).toBe('placed')
    expect(c.summary).toBe('Bridge confirmed · rehab offer 19.12.')
  })

  it('records a wider search without sending anything or placing Wagner', () => {
    const c = approveOption(wagner(), 'search-40')
    expect(c.status).toBe('atRisk')
    expect(c.placement?.done.map((d) => d.optionId)).toEqual(['search-40'])
    expect(c.placement?.trail.at(-1)?.text).toBe('Searching up to 40 km. Nothing is sent.')
  })
})

describe('outcome tags', () => {
  it('lead each option with the facts the ranking uses', () => {
    const labels = (wagner().placement?.options ?? []).map((o) => [o.title, optionOutcome(o).map((t) => t.label)])
    expect(Object.fromEntries(labels)).toMatchObject({
      'Switch to a rehab free from 17 Dec': ['No gap', '0 moves', '28 km'],
      'Bridge with short-term care': ['No gap', '1 move', '9 km'],
      'Search up to 40 km': ['Not known yet', '34 km'],
      'Ask the ward about moving discharge': ['Not known yet'],
    })
  })
})
