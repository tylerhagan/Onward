import { agentEvents, cases } from '../data/cases'
import type { Case } from '../data/types'
import { AGENT_PERMISSIONS, PERMISSION_LEVELS, permissionFor, type Permission } from './permissions'
import { approvalEvents, approveOption, casePermissions, withdrawalEvents, withdrawOffer } from './replan'

const wagner = (): Case => {
  const c = cases.find((x) => x.id === 'wagner')
  if (!c) throw new Error('wagner')
  return structuredClone(c)
}

/** Look the action up by name at runtime, so a typo or a renamed permission fails here, not in front of a user. */
const listedAt = (action: string): Permission | undefined => AGENT_PERMISSIONS.find((p) => p.action === action)?.level

describe('AGENT_PERMISSIONS', () => {
  it('names every action once, and every level has a column', () => {
    const names = AGENT_PERMISSIONS.map((p) => p.action)
    expect(new Set(names).size).toBe(names.length)
    expect(PERMISSION_LEVELS.map((l) => l.level)).toEqual(['own', 'ask', 'never'])
    for (const { level } of PERMISSION_LEVELS) expect(AGENT_PERMISSIONS.some((p) => p.level === level)).toBe(true)
  })
})

describe('every action the placement screen can take appears in AGENT_PERMISSIONS at the level the UI enforces', () => {
  const gap = wagner()
  const plan = gap.placement
  if (!plan?.withdrawal) throw new Error('Wagner has no scripted withdrawal')
  const withdrawn = withdrawOffer(gap)
  const everyOption = [...plan.options, ...plan.withdrawal.found]

  it('option steps are things the agent must ask you about, and approving runs them', () => {
    for (const option of everyOption)
      for (const step of option.steps)
        expect([option.id, step.action, listedAt(step.action)]).toEqual([option.id, step.action, 'ask'])
    for (const option of plan.options) expect(() => approveOption(gap, option.id)).not.toThrow()
    for (const option of withdrawn.placement?.options ?? [])
      expect(() => approveOption(withdrawn, option.id)).not.toThrow()
  })

  it('the permission box shows each action at its own level', () => {
    for (const p of [plan, withdrawn.placement]) {
      if (!p) throw new Error('no plan')
      for (const row of casePermissions(p))
        for (const a of row.actions) expect([a, listedAt(a)]).toEqual([a, row.level])
    }
  })

  it('the replan after a withdrawal is all work it may do on its own', () => {
    const events = withdrawalEvents(gap)
    expect(events.length).toBeGreaterThan(0)
    for (const e of events) expect([e.action, listedAt(e.action)]).toEqual([e.action, 'own'])
  })

  it('what it logs after you approve is what it had to ask', () => {
    for (const option of plan.options)
      for (const e of approvalEvents(gap, option.id)) expect([e.action, listedAt(e.action)]).toEqual([e.action, 'ask'])
  })

  it('refuses an option with a step the agent may never take, or one it should not have asked about', () => {
    const forbidden = wagner()
    const first = forbidden.placement?.options[0]
    if (!first) throw new Error('no option')
    first.steps = [{ action: 'Change a discharge date', text: 'Move discharge to 19.12.' }]
    expect(() => approveOption(forbidden, first.id)).toThrow('The agent may never: change a discharge date.')
    first.steps = [{ action: 'Draft referrals and questions', text: 'Draft a referral' }]
    expect(() => approveOption(forbidden, first.id)).toThrow('does not need your approval')
  })
})

describe('the audit log', () => {
  it('records only actions that exist, newest first', () => {
    for (const e of agentEvents) expect(listedAt(e.action)).toBeDefined()
    const times = agentEvents.map((e) => e.at)
    expect(times).toEqual([...times].sort().reverse())
    expect(agentEvents.every((e) => permissionFor(e.action) !== 'never')).toBe(true)
  })
})
