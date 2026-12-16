/**
 * The patterns page: when to use each component and when not to, two lines each,
 * drawn from the design rules in CLAUDE.md. Edit the wording here.
 */

export interface PatternText {
  id: string
  name: string
  use: string
  dont: string
}

export const patterns = [
  {
    id: 'tag',
    name: 'Tag',
    use: 'Use for status: one coloured word on a soft tint.',
    dont: 'Don’t use for actions; those are buttons.',
  },
  {
    id: 'button',
    name: 'Button',
    use: 'Use for actions, named for what they do. Black for the one primary action, a shade lighter on hover.',
    dont: 'Don’t turn it blue on hover; blue means the agent.',
  },
  {
    id: 'tile',
    name: 'Tile',
    use: 'Use as the flat white panel every screen is built from.',
    dont: 'Don’t use for content inside a panel; that’s a card.',
  },
  {
    id: 'steps',
    name: 'Step chips',
    use: 'Use to show where a case is in the referral.',
    dont: 'Don’t use for your own progress; that’s the decisions count.',
  },
  {
    id: 'decision',
    name: 'Decision card',
    use: 'Use when a person must choose: suggestion, reason, then every option on a key.',
    dont: 'Don’t use for confident fields; those are rows.',
  },
  {
    id: 'option',
    name: 'Placement option',
    use: 'Use when the agent offers ways forward, outcome first, then cost.',
    dont: 'Don’t use for a single recommendation; options come ranked.',
  },
  {
    id: 'source',
    name: 'Source link',
    use: 'Use beside every value the agent extracted.',
    dont: 'Don’t show a value without one; the coordinator signs for what’s sent.',
  },
  {
    id: 'reason',
    name: 'Override reason',
    use: 'Use after a person goes against the agent’s suggestion.',
    dont: 'Don’t make it required; it never blocks progress.',
  },
  {
    id: 'permission',
    name: 'Permission tag',
    use: 'Use to say what the agent may do alone, ask first, or never.',
    dont: 'Don’t use for case status; that’s a status tag.',
  },
] as const satisfies readonly PatternText[]

export type PatternId = (typeof patterns)[number]['id']

/** Rules that hold on every screen. */
export const everywhereRules = [
  'No amber. It reads as a generic warning, not as your turn.',
  'No confidence scores. An unsure field says why instead.',
  'Reasons in plain words, next to the suggestion they explain.',
  'Evidence on the right, decisions on the left, in every mode.',
  'Sentence-case labels in medium weight. No uppercase micro-labels.',
  'Margin: for commentary you glance at, never for work you act on.',
  'Type from the scale only: hero 184 once per screen at most, heading 28 for pages, subheading 22 for sections and cards.',
]
