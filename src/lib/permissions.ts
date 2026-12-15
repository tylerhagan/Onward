/**
 * What the agent may do. The single source of truth for the permissions screen
 * and for any guard in the UI. Rule of thumb: it acts alone only where a
 * mistake is cheap to undo and no patient data leaves the hospital.
 */
export type Permission = 'own' | 'ask' | 'never'

export const AGENT_PERMISSIONS = [
  { action: 'Read discharge letters', why: 'Including re-reading pages after a new upload.', level: 'own' },
  { action: 'Extract and check fields', why: 'Flags conflicts and gaps with a plain reason.', level: 'own' },
  { action: 'Search providers within 30 km', why: 'Checks availability against discharge day.', level: 'own' },
  { action: 'Draft referrals and questions', why: 'Drafts are never sent without you.', level: 'own' },
  { action: 'Watch for changes', why: 'Replies, withdrawals and new risks, around the clock.', level: 'own' },
  { action: 'Send a referral', why: 'You see recipients and exactly what they’ll receive.', level: 'ask' },
  { action: 'Accept or decline an offer', why: 'Including bridging places.', level: 'ask' },
  { action: 'Search beyond 30 km', why: 'Wider searches mean longer trips for family.', level: 'ask' },
  { action: 'Contact the ward or family', why: 'The agent drafts, you send.', level: 'ask' },
  { action: 'Defer a missing field', why: 'With a reminder, so it can’t be forgotten.', level: 'ask' },
  { action: 'Change a discharge date', why: 'Only a doctor can. The agent can ask.', level: 'never' },
  { action: 'Decide care level or diagnosis', why: 'It only reports what the letter says.', level: 'never' },
  { action: 'Share the full letter', why: 'Providers get the fields they need, nothing more.', level: 'never' },
  { action: 'Cancel a confirmed place', why: 'Even when a better one appears.', level: 'never' },
] as const satisfies readonly { action: string; why: string; level: Permission }[]

/** Every action the agent knows about, by name. */
export type AgentAction = (typeof AGENT_PERMISSIONS)[number]['action']

export const permissionFor = (action: AgentAction): Permission => {
  const found = AGENT_PERMISSIONS.find((p) => p.action === action)
  if (!found) throw new Error(`Unknown agent action: ${action}`)
  return found.level
}

/** Plain words for each level, as tags show them. */
export const permissionLabel: Record<Permission, string> = { own: 'On its own', ask: 'Asks you', never: 'Never' }

/** The three columns of the permissions screen, in order, with what each level means. */
export const PERMISSION_LEVELS = [
  { level: 'own', title: 'On its own', intro: 'Work that is reversible and shares nothing outside the hospital.' },
  {
    level: 'ask',
    title: 'Asks you first',
    intro: 'Anything that shares patient data, commits the patient or can’t be quietly undone.',
  },
  { level: 'never', title: 'Never', intro: 'Clinical and legal decisions stay with people, whatever the setting.' },
] as const satisfies readonly { level: Permission; title: string; intro: string }[]

/** Status tone for each level: blue is the agent working, ink needs you, red is a hard stop. */
export const permissionTone = { own: 'blue', ask: 'ink', never: 'red' } as const satisfies Record<Permission, string>

export const actionsAt = (level: Permission) => AGENT_PERMISSIONS.filter((p) => p.level === level)
