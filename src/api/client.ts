import { agentEvents, cases as seed } from '../data/cases'
import type { AgentEvent, Case, Decision } from '../data/types'
import { sendBlocker } from '../lib/decisions'

/**
 * A mock API with realistic latency, so the UI has to handle loading,
 * polling and failure the way it would against a real backend.
 * Swap this module for real fetch calls; the query hooks stay the same.
 */

const LATENCY_MS = import.meta.env.MODE === 'test' ? 0 : 350

const wait = (ms = LATENCY_MS) => new Promise((r) => setTimeout(r, ms))

// Deep copy so mutations in the prototype never touch the seed data.
let store: Case[] = structuredClone(seed)

export const resetStore = () => {
  store = structuredClone(seed)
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
    return structuredClone(c)
  },
}
