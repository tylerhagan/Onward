import { agentEvents, cases as seed } from '../data/cases'
import type { AgentEvent, Case, Decision, OverrideReason } from '../data/types'
import { withOverrideReason } from '../lib/overrides'
import { formatTime } from '../lib/dates'
import { sendBlocker } from '../lib/decisions'
import { approveConfident, failedPage, rereadPage, skipPage } from '../lib/pages'
import { approvalEvents, approveOption, withdrawalEvents, withdrawOffer, type NewAgentEvent } from '../lib/replan'
import { demoNow } from '../lib/demoClock'

/**
 * A mock API with realistic latency, so the UI has to handle loading,
 * polling and failure the way it would against a real backend.
 * Swap this module for real fetch calls; the query hooks stay the same.
 */

const LATENCY_MS = import.meta.env.MODE === 'test' ? 0 : 350

const wait = (ms = LATENCY_MS) => new Promise((r) => setTimeout(r, ms))

/**
 * Demo state lives in sessionStorage, so a refresh keeps the coordinator's
 * decisions but a new tab starts clean. The key carries a hash of the seed
 * data, so changing the example data never loads a stale shape.
 */
const hash = (s: string) => {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}
export const STORAGE_KEY = `onward-demo:${hash(JSON.stringify([seed, agentEvents]))}`

interface DemoState {
  cases: Case[]
  /** The audit log, newest first. */
  events: AgentEvent[]
}

const seedState = (): DemoState => structuredClone({ cases: seed, events: agentEvents })

const isState = (v: unknown): v is DemoState =>
  typeof v === 'object' &&
  v !== null &&
  'cases' in v &&
  'events' in v &&
  Array.isArray(v.cases) &&
  Array.isArray(v.events) &&
  v.cases.every((c: unknown) => typeof c === 'object' && c !== null && 'id' in c)

const session = () => (typeof sessionStorage === 'undefined' ? null : sessionStorage)

function load(): DemoState {
  try {
    const raw = session()?.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    if (isState(parsed)) return parsed
  } catch {
    // Unreadable or blocked storage: start from the seed.
  }
  // Deep copy so mutations in the prototype never touch the seed data.
  return seedState()
}

function save() {
  try {
    session()?.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage full or blocked: the demo still works, it just won't survive a refresh.
  }
}

let state = load()

/** Add entries to the audit log, newest first. */
function log(entries: NewAgentEvent[]) {
  const n = state.events.length
  const added = entries.map((e, i): AgentEvent => ({ ...e, id: `e${n + i + 1}` }))
  state.events = [...added.reverse(), ...state.events]
}

/** Back to the example data, for the "Reset demo" link and for tests. */
export const resetStore = () => {
  state = seedState()
  try {
    session()?.removeItem(STORAGE_KEY)
  } catch {
    // Nothing stored.
  }
}

export class NotFoundError extends Error {}

export const api = {
  async listCases(): Promise<Case[]> {
    await wait()
    return structuredClone(state.cases)
  },

  async getCase(id: string): Promise<Case> {
    await wait()
    const found = state.cases.find((c) => c.id === id)
    if (!found) throw new NotFoundError(`Case ${id} not found`)
    return structuredClone(found)
  },

  async listEvents(): Promise<AgentEvent[]> {
    await wait()
    return structuredClone(state.events)
  },

  /** Record the coordinator's decision on a field. The extracted value is kept for the audit trail. */
  async decideField(caseId: string, fieldId: string, decision: Decision): Promise<Case> {
    await wait()
    const c = state.cases.find((x) => x.id === caseId)
    const field = c?.fields.find((f) => f.id === fieldId)
    if (!c || !field) throw new NotFoundError(`Field ${fieldId} not found`)
    field.decision = decision
    save()
    return structuredClone(c)
  },

  /** Why the coordinator overrode the agent's suggestion: saved on the decision and written to the audit log. */
  async setOverrideReason(caseId: string, fieldId: string, reason: OverrideReason): Promise<Case> {
    await wait()
    return replace(caseId, (c) => {
      const result = withOverrideReason(c, fieldId, reason, formatTime(demoNow(state.cases)))
      if (!result) throw new Error('Only a changed suggestion takes a reason.')
      log([result.event])
      return result.next
    })
  },

  /**
   * Approve and send to the providers the coordinator ticked. Only allowed once
   * nothing needs a person, and only to providers the agent matched.
   */
  async approveCase(caseId: string, recipientIds: string[]): Promise<Case> {
    await wait()
    const c = state.cases.find((x) => x.id === caseId)
    if (!c) throw new NotFoundError(`Case ${caseId} not found`)
    const blocker = sendBlocker(c)
    if (blocker) throw new Error(blocker)
    const matches = c.providers?.matches ?? []
    const recipients = matches.filter((p) => recipientIds.includes(p.id))
    if (recipients.length === 0) throw new Error('Choose at least one provider to send to.')
    if (recipients.length !== new Set(recipientIds).size) throw new Error('Only matched providers can receive it.')
    const n = recipients.length
    const sentTo = `Sent to ${n} ${n === 1 ? 'provider' : 'providers'}`
    c.status = 'sent'
    c.summary = sentTo
    c.providers = { contacted: n, replied: 0, matches, offers: c.providers?.offers ?? [] }
    c.steps = c.steps.map((s) => ({ ...s, state: 'done', detail: s.id === 'send' ? sentTo : s.detail }))
    log([
      {
        at: formatTime(demoNow(state.cases)),
        caseId,
        actor: 'Agent',
        action: 'Send a referral',
        text: `Sent ${c.patient.name}'s referral to ${n} ${n === 1 ? 'provider' : 'providers'}. You approved.`,
      },
    ])
    save()
    return structuredClone(c)
  },

  /** Carry out a placement option the coordinator approved. Checked against AGENT_PERMISSIONS. */
  async approvePlacementOption(caseId: string, optionId: string): Promise<Case> {
    await wait()
    return replace(caseId, (c) => {
      const next = approveOption(c, optionId)
      log(approvalEvents(c, optionId))
      return next
    })
  },

  /** Demo only: what happens later that day when the offer is withdrawn. The agent replans on its own. */
  async simulateOfferWithdrawn(caseId: string): Promise<Case> {
    await wait()
    return replace(caseId, (c) => {
      const next = withdrawOffer(c)
      log(withdrawalEvents(c))
      return next
    })
  },

  /** Demo only: the agent re-reads the failed page, and this time it can. */
  async retryPage(caseId: string): Promise<Case> {
    await wait(LATENCY_MS * 3)
    return replace(caseId, (c) => {
      const page = failedPage(c)
      const next = rereadPage(c)
      const back = next.fields.filter((f) => c.fields.find((x) => x.id === f.id)?.state === 'onHold')
      const open = back.filter((f) => f.state !== 'confident').length
      log([
        {
          at: formatTime(demoNow(state.cases)),
          caseId,
          actor: 'Agent',
          action: 'Read discharge letters',
          text: `Re-read page ${page} of ${c.patient.name}'s letter. ${back.length} held fields are back, ${open} for you to decide.`,
        },
      ])
      return next
    })
  },

  /** The coordinator goes on without the unreadable page. Nothing is guessed: the held fields stay open. */
  async skipPage(caseId: string): Promise<Case> {
    await wait()
    return replace(caseId, skipPage)
  },

  /** "Approve all": confirm the fields the agent was confident about. */
  async approveConfident(caseId: string): Promise<Case> {
    await wait()
    return replace(caseId, approveConfident)
  },
}

function replace(caseId: string, change: (c: Case) => Case): Case {
  const i = state.cases.findIndex((x) => x.id === caseId)
  const c = state.cases[i]
  if (!c) throw new NotFoundError(`Case ${caseId} not found`)
  const next = change(c)
  state.cases[i] = next
  save()
  return structuredClone(next)
}
