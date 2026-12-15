import { agentEvents, cases as seed } from '../data/cases'
import type { AgentEvent, Case, Decision } from '../data/types'
import { sendBlocker } from '../lib/decisions'
import { approveOption, withdrawOffer } from '../lib/replan'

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
export const STORAGE_KEY = `onward-demo:${hash(JSON.stringify(seed))}`

const session = () => (typeof sessionStorage === 'undefined' ? null : sessionStorage)

function load(): Case[] {
  try {
    const raw = session()?.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    if (Array.isArray(parsed) && parsed.every((c) => typeof c === 'object' && c && 'id' in c)) return parsed as Case[]
  } catch {
    // Unreadable or blocked storage: start from the seed.
  }
  // Deep copy so mutations in the prototype never touch the seed data.
  return structuredClone(seed)
}

function save() {
  try {
    session()?.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Storage full or blocked: the demo still works, it just won't survive a refresh.
  }
}

let store: Case[] = load()

/** Back to the example data, for the "Reset demo" link and for tests. */
export const resetStore = () => {
  store = structuredClone(seed)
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
    return structuredClone(store)
  },

  async getCase(id: string): Promise<Case> {
    await wait()
    const found = store.find((c) => c.id === id)
    if (!found) throw new NotFoundError(`Case ${id} not found`)
    return structuredClone(found)
  },

  async listEvents(): Promise<AgentEvent[]> {
    await wait()
    return structuredClone(agentEvents)
  },

  /** Record the coordinator's decision on a field. The extracted value is kept for the audit trail. */
  async decideField(caseId: string, fieldId: string, decision: Decision): Promise<Case> {
    await wait()
    const c = store.find((x) => x.id === caseId)
    const field = c?.fields.find((f) => f.id === fieldId)
    if (!c || !field) throw new NotFoundError(`Field ${fieldId} not found`)
    field.decision = decision
    save()
    return structuredClone(c)
  },

  /**
   * Approve and send to the providers the coordinator ticked. Only allowed once
   * nothing needs a person, and only to providers the agent matched.
   */
  async approveCase(caseId: string, recipientIds: string[]): Promise<Case> {
    await wait()
    const c = store.find((x) => x.id === caseId)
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
    save()
    return structuredClone(c)
  },

  /** Carry out a placement option the coordinator approved. Checked against AGENT_PERMISSIONS. */
  async approvePlacementOption(caseId: string, optionId: string): Promise<Case> {
    await wait()
    return replace(caseId, (c) => approveOption(c, optionId))
  },

  /** Demo only: what happens later that day when the offer is withdrawn. The agent replans on its own. */
  async simulateOfferWithdrawn(caseId: string): Promise<Case> {
    await wait()
    return replace(caseId, withdrawOffer)
  },
}

function replace(caseId: string, change: (c: Case) => Case): Case {
  const i = store.findIndex((x) => x.id === caseId)
  const c = store[i]
  if (!c) throw new NotFoundError(`Case ${caseId} not found`)
  const next = change(c)
  store[i] = next
  save()
  return structuredClone(next)
}
