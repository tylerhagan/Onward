/**
 * Design notes: the choices behind each screen, in one place so the wording can be edited here.
 * Each note says what was decided and what was rejected, in one or two sentences.
 * Turn them on with "Design notes" in the header. Up to three per screen, numbered in this order.
 */

export interface DesignNoteText {
  id: string
  title: string
  text: string
}

export const designNotes = {
  overview: [
    {
      id: 'urgency',
      title: 'Urgency ranked by discharge risk',
      text: 'A discharge at risk outranks any field check, so Wagner comes first and the hero says why. I rejected ordering by arrival or by how many fields are open, which hides the case that could actually go wrong.',
    },
    {
      id: 'tones',
      title: 'Four tones, no amber',
      text: 'A grey tag with a black dot means it needs you, red blocked or at risk, blue the agent, green done. I rejected amber: it reads as a generic warning, not as your turn.',
    },
    {
      id: 'log',
      title: 'Commentary in the margin',
      text: 'Work lives in tiles; the agent’s log sits outside them, so you can glance at it without it competing for attention. I tried it as a black tile, which drew the eye to the one thing that needs nothing from you.',
    },
  ],
  timeline: [
    {
      id: 'offer',
      title: 'An offer is not a place',
      text: 'An offer is a dashed circle and the days it leaves uncovered a dashed red line. I rejected showing offers as solid bars, because a case looks safe until the gap hits.',
    },
    {
      id: 'one-action',
      title: 'One risk, one action',
      text: 'The footer names the most urgent risk and the one thing to do about it. I rejected a list of alerts, which turns into noise.',
    },
  ],
  focus: [
    {
      id: 'reasons',
      title: 'Reasons instead of confidence scores',
      text: 'Every field the agent isn’t sure of says why, in plain words, next to its suggestion. I rejected confidence percentages: 82% tells a coordinator nothing about what to check.',
    },
    {
      id: 'evidence',
      title: 'Evidence on the right in both modes',
      text: 'The source passage sits on the right in focus mode and full review alike, so switching modes changes the detail, not the layout. I rejected a source modal, which hides the evidence while you decide.',
    },
    {
      id: 'defer',
      title: 'Deferring keeps sending locked',
      text: 'A missing field can be deferred to the ward, but it stays open and sending stays locked. I rejected letting “ask later” count as decided, because missing doesn’t mean none needed.',
    },
  ],
  review: [
    {
      id: 'groups',
      title: 'Grouped by what you have to do',
      text: 'Fields are grouped into needs your check, missing and ready, so the three decisions aren’t buried among fourteen. I rejected the letter’s own order, which mixes them.',
    },
    {
      id: 'source',
      title: 'Every value points to its passage',
      text: 'Each field links to the numbered passage it came from, and the passage links back. The coordinator is accountable for what’s sent, so they need to see where every value came from.',
    },
    {
      id: 'modes',
      title: 'Two modes, one state',
      text: 'Focus mode for experienced coordinators, full review for cautious ones, and a decision in either shows in both. I rejected forcing one level of oversight on everyone.',
    },
  ],
  approve: [
    {
      id: 'changes',
      title: 'Show what you changed',
      text: 'The table puts the agent’s suggestion beside your choice, marked Accepted, Changed or Added. I rejected a plain summary of final values, which hides where people and agent disagreed.',
    },
    {
      id: 'recipients',
      title: 'Recipients are visible and editable',
      text: 'Every matching provider is listed with why it matches, and one that can’t cover discharge day is left out with the reason. I rejected sending to all matches without showing them.',
    },
    {
      id: 'gate',
      title: 'Sending is gated, and says why',
      text: 'Until every field is decided, the panel says what is still open. I rejected a greyed-out button with no reason.',
    },
  ],
  placement: [
    {
      id: 'gap',
      title: 'An offer is not a place',
      text: 'The agent compares offers with discharge day and flags the gap itself. I rejected counting an offer as placed, which would have shown Wagner as on track.',
    },
    {
      id: 'options',
      title: 'Options with their costs',
      text: 'Each option leads with its outcome, then says what it costs and exactly what it needs from you. I rejected a single recommendation, because the trade-offs belong to the coordinator.',
    },
    {
      id: 'drafts',
      title: 'The agent may draft but never send',
      text: 'It searched and drafted on its own and sent nothing, so a withdrawn offer means cancelling its own drafts, with nothing to undo. I rejected letting it send a bridging referral by itself, even though it would be faster.',
    },
  ],
  agent: [
    {
      id: 'levels',
      title: 'Permission by consequence',
      text: 'Actions are sorted by whether a mistake is cheap to undo and whether data leaves the hospital. I rejected per-action confidence thresholds, which no ward lead can reason about.',
    },
    {
      id: 'never',
      title: 'Some things never move',
      text: 'Clinical and legal decisions stay with people whatever the setting. I rejected making everything configurable.',
    },
    {
      id: 'log',
      title: 'Earned, not assumed',
      text: 'The audit log is how a ward lead decides what the agent may do alone. I rejected granting autonomy up front.',
    },
  ],
} satisfies Record<string, DesignNoteText[]>

export type DesignNoteScreen = keyof typeof designNotes

/**
 * Notes that only apply in a certain state. Each takes the place of one of the screen's notes,
 * keeping its number, so a screen never shows more than three.
 */
export const stateNotes = {
  /** The open case has a failed page. Replaces review.groups in full review and focus.defer in focus mode. */
  failure: {
    id: 'failure',
    title: 'A failure never fails the case',
    text: 'An unreadable page holds only the fields that depend on it. I rejected failing the whole letter, which would block work the agent got right.',
  },
} satisfies Record<string, DesignNoteText>
