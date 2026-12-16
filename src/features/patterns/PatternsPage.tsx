import { useState, type ReactNode } from 'react'
import { StepChips } from '../../components/layout/StepChips'
import { Button } from '../../components/ui/Button'
import { Tag } from '../../components/ui/Tag'
import { Tile } from '../../components/ui/Tile'
import { everywhereRules, patterns, type PatternId } from '../../content/patterns'
import { cases } from '../../data/cases'
import { wagnerPlacement } from '../../data/placement'
import type { ExtractedField, OverrideReason } from '../../data/types'
import { PERMISSION_LEVELS } from '../../lib/permissions'
import { rankOptions } from '../../lib/replan'
import { cn } from '../../lib/cn'
import { caseStatusMeta, type Tone } from '../../lib/status'
import { usePageTitle } from '../../lib/usePageTitle'
import { PermissionTag } from '../agent/PermissionTag'
import { FieldCard, ReasonRow } from '../focus/FieldCard'
import { caseActions } from '../focus/fieldActions'
import { OptionCard } from '../placement/OptionCard'
import { SourceLink } from '../review/SourceLink'

// Real example data, so every component here renders exactly as it does on its screen.
const muster = cases.find((c) => c.id === 'muster')
const mobility = muster?.fields.find((f) => f.id === 'mobility')
const confidentField = muster?.fields.find((f) => f.state === 'confident' && f.sources[0])
const topOption = rankOptions(wagnerPlacement.options)[0]

/** One example per tone, taken from the case statuses, with the one thing each tone means. */
const TONES: { tone: Tone; meaning: string }[] = [
  { tone: 'ink', meaning: 'Needs you' },
  { tone: 'red', meaning: 'Blocked or at risk' },
  { tone: 'blue', meaning: 'The agent is working' },
  { tone: 'green', meaning: 'Done or confident' },
  { tone: 'grey', meaning: 'Neutral, needs nobody now' },
]
const exampleLabel = (tone: Tone) => Object.values(caseStatusMeta).find((m) => m.tone === tone)?.label ?? tone

const RADII = ['tile', 'card', 'control', 'tag'] as const
const TYPE_SCALE = [
  { name: 'Hero', token: '--text-hero', sample: '3', weight: 'font-bold', note: 'One per screen, at most.' },
  { name: 'Display', token: '--text-display', sample: '14', weight: 'font-bold' },
  { name: 'Title', token: '--text-title', sample: 'Check 3.', weight: 'font-bold' },
  { name: 'Heading', token: '--text-heading', sample: 'Discharge queue', weight: 'font-bold' },
  { name: 'Subheading', token: '--text-subheading', sample: 'Mobility', weight: 'font-bold' },
  { name: 'Body', token: '--text-body', sample: 'Page 3 was written later.', weight: '' },
  { name: 'Small', token: '--text-small', sample: 'Bed confirmed free at 15:19.', weight: '' },
  { name: 'Label', token: '--text-label', sample: 'Places by discharge day', weight: 'font-medium' },
  { name: 'Caption', token: '--text-caption', sample: 'Ward 4B settings', weight: '' },
] as const

/** A token's value as the stylesheet defines it, so this page can't drift from index.css. */
const readToken = (name: string) =>
  typeof document === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/** rem to px, for labels: "6.5rem" → "104px". */
const asPx = (v: string) => (v.endsWith('rem') ? `${parseFloat(v) * 16}px` : v)

/** The system behind Onward, as a reviewer would read it: tokens, components with when to use them, and the rules. */
export function PatternsPage() {
  usePageTitle('Patterns')

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5">
      <Tile className="flex shrink-0 items-end justify-between gap-12 px-8 py-6 short:py-4">
        <div className="flex flex-col gap-1">
          <p className="text-small text-muted">How it’s built</p>
          <h1 className="text-title leading-[0.95] font-bold tracking-[-0.05em]">Patterns.</h1>
        </div>
        <p className="max-w-[560px] text-body leading-normal text-copy">
          The tokens, components and rules every screen is made from. Each component below is the real one, with real
          example data.
        </p>
      </Tile>

      <div className="grid min-h-0 flex-1 grid-cols-[340px_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-3.5">
        <Tokens />
        <Tile aria-labelledby="components-title" className="relative flex min-h-0 flex-col overflow-y-auto px-8 pt-6 pb-8">
          <h2 id="components-title" className="text-heading font-bold tracking-[-0.035em]">
            Components
          </h2>
          <div className="grid grid-cols-2 gap-x-8">
            {patterns.map((p) => (
              <article
                key={p.id}
                aria-labelledby={`pattern-${p.id}`}
                data-testid={`pattern-${p.id}`}
                className={cn(
                  'flex flex-col gap-2 border-t border-line pt-4 pb-5',
                  (p.id === 'decision' || p.id === 'option') && 'col-span-2',
                )}
              >
                <h3 id={`pattern-${p.id}`} className="text-body font-semibold">
                  {p.name}
                </h3>
                <div className="flex flex-col items-start gap-2 py-1">{demos[p.id]()}</div>
                <p className="text-small leading-snug text-copy">
                  {p.use}
                  <br />
                  <span className="text-muted">{p.dont}</span>
                </p>
              </article>
            ))}
          </div>

          <section aria-labelledby="rules-title" className="mt-6 rounded-card bg-surface-2 px-6 py-5">
            <h2 id="rules-title" className="text-body font-bold tracking-[-0.03em]">
              Everywhere
            </h2>
            <ul className="flex flex-col gap-1.5 pt-2 text-body leading-snug text-ink">
              {everywhereRules.map((r) => (
                <li key={r} className="flex gap-2.5">
                  <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-ink" />
                  {r}
                </li>
              ))}
            </ul>
          </section>
        </Tile>
      </div>
    </div>
  )
}

function Tokens() {
  return (
    <Tile aria-labelledby="tokens-title" className="relative flex min-h-0 flex-col gap-5 overflow-y-auto px-7 pt-6 pb-7">
      <h2 id="tokens-title" className="text-heading font-bold tracking-[-0.035em]">
        Tokens
      </h2>

      <TokenGroup title="Four tones, plus neutral">
        <ul className="flex flex-col gap-2">
          {TONES.map(({ tone, meaning }) => (
            <li key={tone} className="grid grid-cols-[96px_1fr] items-center gap-3 text-small text-copy">
              <span>
                <Tag tone={tone}>{exampleLabel(tone)}</Tag>
              </span>
              {meaning}
            </li>
          ))}
        </ul>
      </TokenGroup>

      <TokenGroup title="Black is for primary actions only">
        <div className="flex items-center gap-3">
          <Button variant="primary">Send referral</Button>
          <span className="text-small text-copy">A shade lighter on hover, never blue.</span>
        </div>
      </TokenGroup>

      <TokenGroup title="Radius">
        <ul className="grid grid-cols-4 gap-2">
          {RADII.map((r) => {
            const value = readToken(`--radius-${r}`)
            return (
              <li key={r} className="flex flex-col items-center gap-1.5 text-label text-copy">
                <span
                  aria-hidden
                  className="size-12 border-2 border-ink bg-surface-2"
                  style={{ borderRadius: `var(--radius-${r})` }}
                />
                <span className="flex flex-col items-center leading-tight">
                  <span className="font-semibold text-ink capitalize">{r}</span>
                  <span className="tabular">{value}</span>
                </span>
              </li>
            )
          })}
        </ul>
      </TokenGroup>

      <TokenGroup title="Type: Schibsted Grotesk">
        <ul className="flex flex-col gap-2">
          {TYPE_SCALE.map((t) => (
            <li key={t.name} className="flex flex-col">
              <span className="text-label text-muted">
                {t.name} · {asPx(readToken(t.token))}
                {'note' in t && `. ${t.note}`}
              </span>
              <span
                className={`truncate leading-[1.05] tracking-[-0.03em] ${t.weight}`}
                style={{ fontSize: `var(${t.token})` }}
              >
                {t.sample}
              </span>
            </li>
          ))}
        </ul>
      </TokenGroup>
    </Tile>
  )
}

function TokenGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 border-t border-line pt-4">
      <h3 className="text-body font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function DecisionDemo() {
  const [field, setField] = useState<ExtractedField | undefined>(mobility)
  if (!field || !muster) return null
  const actions = caseActions({ ...muster, fields: [field] }).get(field.id) ?? []
  return (
    <div className="w-full max-w-[720px]">
      <FieldCard
        field={field}
        actions={actions}
        active={false}
        inputOpen={null}
        cardRef={null}
        onActivate={() => {}}
        onAction={(a) => a.kind === 'decide' && setField({ ...field, decision: a.decision })}
        onSubmitInput={() => {}}
        onCancelInput={() => {}}
        onPreviewSource={() => {}}
        onReason={(reason) =>
          field.decision &&
          (field.decision.kind === 'chose' || field.decision.kind === 'edited') &&
          setField({ ...field, decision: { ...field.decision, reason } })
        }
      />
    </div>
  )
}

function OptionDemo() {
  const [opened, setOpened] = useState(false)
  if (!topOption) return null
  return (
    <>
      <ol aria-label="Example option" className="w-full">
        <OptionCard option={topOption} rank={1} suggested still onOpen={() => setOpened(true)} />
      </ol>
      {opened && (
        <p role="status" className="text-small text-muted">
          On its screen, this opens exactly what approval will do.
        </p>
      )}
    </>
  )
}

function ReasonDemo() {
  const [chosen, setChosen] = useState<OverrideReason | undefined>('Ward told me')
  return <ReasonRow chosen={chosen} onReason={setChosen} />
}

function SourceDemo() {
  const [shown, setShown] = useState(false)
  if (!confidentField?.sources[0]) return null
  return (
    <p className="flex items-baseline gap-3 text-body">
      <span className="font-semibold">{confidentField.label}</span>
      <span className="text-copy">{confidentField.value}</span>
      <SourceLink label={confidentField.label} source={confidentField.sources[0]} onSelect={() => setShown((s) => !s)} />
      {shown && <span className="text-small text-muted">On its screen, the letter scrolls to this passage.</span>}
    </p>
  )
}

const demos: Record<PatternId, () => ReactNode> = {
  tag: () => (
    <div className="flex flex-wrap gap-1.5">
      {TONES.map(({ tone }) => (
        <Tag key={tone} tone={tone}>
          {exampleLabel(tone)}
        </Tag>
      ))}
    </div>
  ),
  button: () => (
    <div className="flex flex-wrap gap-2">
      <Button variant="primary">Continue to final review</Button>
      <Button>Open full review</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="quiet">See all</Button>
    </div>
  ),
  tile: () => (
    <div className="w-full rounded-card bg-canvas p-3">
      <Tile className="px-5 py-4 text-body text-copy">A tile on the canvas: flat white, no shadow.</Tile>
    </div>
  ),
  steps: () => (muster ? <StepChips steps={muster.steps.slice(0, 3)} /> : null),
  decision: () => <DecisionDemo />,
  option: () => <OptionDemo />,
  source: () => <SourceDemo />,
  reason: () => <ReasonDemo />,
  permission: () => (
    <div className="flex flex-wrap gap-1.5">
      {PERMISSION_LEVELS.map(({ level }) => (
        <PermissionTag key={level} level={level} />
      ))}
    </div>
  ),
}
