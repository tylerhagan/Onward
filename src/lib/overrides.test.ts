import { cases, NOW } from '../data/cases'
import type { Case } from '../data/types'
import { decisionRows } from '../features/approve/finalReview'
import { formatTime } from './dates'
import { isOverride, withOverrideReason } from './overrides'

const muster = (): Case => {
  const c = structuredClone(cases.find((x) => x.id === 'muster'))
  if (!c) throw new Error('muster missing')
  return c
}

/** Muster with the mobility suggestion overridden: the coordinator chose "with assistance". */
function overridden() {
  const c = muster()
  const mobility = c.fields.find((f) => f.id === 'mobility')
  if (!mobility) throw new Error('mobility missing')
  mobility.decision = { kind: 'chose', value: 'With assistance' }
  return c
}

describe('override reason', () => {
  it('only applies when the coordinator went against the suggestion', () => {
    const c = muster()
    const date = c.fields.find((f) => f.id === 'discharge-date')
    if (!date) throw new Error('discharge date missing')
    date.decision = { kind: 'accepted', value: '22.12.2026' }
    expect(isOverride(date)).toBe(false)
    expect(withOverrideReason(c, 'discharge-date', 'Ward told me', '14:06')).toBeNull()
  })

  it('flows to final review, next to Changed', () => {
    const result = withOverrideReason(overridden(), 'mobility', 'Ward told me', formatTime(NOW))
    const row = decisionRows(result?.next as Case).find((r) => r.field.id === 'mobility')
    expect(row).toMatchObject({ outcome: 'Changed', chosen: 'With assistance', reason: 'Ward told me' })
  })

  it('is recorded in the audit log, without blocking anything', () => {
    const before = overridden()
    const result = withOverrideReason(before, 'mobility', 'Newer info by phone', '14:06')
    expect(result?.event).toEqual({
      at: '14:06',
      caseId: 'muster',
      action: 'Extract and check fields',
      text: 'Logged your change to H. Muster’s mobility: With assistance. Reason: newer info by phone.',
    })
    // Skipping the reason is fine: the decision is already final either way.
    const rowWithout = decisionRows(before).find((r) => r.field.id === 'mobility')
    expect(rowWithout).toMatchObject({ outcome: 'Changed', reason: undefined })
  })
})
