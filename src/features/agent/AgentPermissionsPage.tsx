import { DesignNote } from '../../components/ui/DesignNote'
import { useSuspenseQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { casesQuery, eventsQuery } from '../../api/queries'
import { Button } from '../../components/ui/Button'
import { Tile } from '../../components/ui/Tile'
import { cn } from '../../lib/cn'
import { actionsAt, PERMISSION_LEVELS, type Permission } from '../../lib/permissions'
import { AuditLogDialog } from './AuditLogDialog'
import { usePageTitle } from '../../lib/usePageTitle'

/** The square marker before each column title: the same tone the level carries everywhere else. */
const marker: Record<Permission, string> = { own: 'bg-blue', ask: 'bg-ink', never: 'bg-red' }

/** One closing line per column: a firm bottom edge that says what the level means in practice. */
const closing: Record<Permission, (n: number) => string> = {
  own: (n) => `${n} actions. Logged, and each can be undone.`,
  ask: (n) => `${n} actions. Nothing happens until you say yes.`,
  never: (n) => `${n} actions. No ward setting turns these on.`,
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

/** Board 10: what the agent may do, rendered from AGENT_PERMISSIONS, with the audit log behind it. */
export function AgentPermissionsPage() {
  const { data: events } = useSuspenseQuery(eventsQuery())
  const { data: cases } = useSuspenseQuery(casesQuery())
  usePageTitle('What the agent may do')
  const [logOpen, setLogOpen] = useState(false)
  const agentEntries = events.filter((e) => e.actor === 'Agent')
  const latest = agentEntries[0]

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5">
      <Tile className="relative flex shrink-0 items-center justify-between gap-12 px-8 py-7 short:py-3">
        <DesignNote screen="agent" id="levels" />
        <div className="flex flex-col gap-1">
          <p className="text-[14px] text-muted">
            Ward 4B settings · set by the ward lead, reviewed with data protection
          </p>
          <h1 className="text-[60px] leading-[0.95] font-bold tracking-[-0.05em] whitespace-nowrap short:text-[48px]">
            What the agent may do.
          </h1>
        </div>
        <p className="max-w-[520px] text-[17px] leading-normal text-body short:text-[16px]">
          The rule of thumb: the agent prepares, people decide. It works alone only where a mistake is cheap to undo and
          no data leaves the hospital.
        </p>
      </Tile>

      <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-[minmax(0,1fr)] gap-3.5">
        {PERMISSION_LEVELS.map(({ level, title, intro }) => (
          <Tile
            key={level}
            aria-labelledby={`level-${level}`}
            className="flex min-h-0 flex-col relative overflow-y-auto px-6 pt-7 pb-6 short:pt-4 short:pb-3"
          >
            {level === 'never' && <DesignNote screen="agent" id="never" />}
            <h2
              id={`level-${level}`}
              className="flex items-center gap-3 text-[26px] leading-tight font-bold tracking-[-0.035em] short:text-[23px]"
            >
              <span aria-hidden className={cn('size-3 shrink-0 rounded-[3px]', marker[level])} />
              {title}
            </h2>
            <p className="pt-3 pb-4 text-[15px] leading-snug text-body short:pt-1.5 short:pb-2.5">{intro}</p>
            <ul className="flex flex-col">
              {actionsAt(level).map((p) => (
                <li key={p.action} className="flex flex-col gap-0.5 border-t border-line py-3 short:py-1.5">
                  <span className="text-[16px] font-semibold">{p.action}</span>
                  <span className="text-[14.5px] text-muted short:text-[14px]">{p.why}</span>
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-4 short:pt-2">
              <p className="border-t-2 border-ink pt-3 text-[15px] font-medium text-ink short:pt-2">
                {closing[level](actionsAt(level).length)}
              </p>
              {level === 'ask' && (
                <p className="pt-1.5 text-[13px] leading-snug text-muted">
                  A ward lead can move one to On its own after four weeks with almost no drafts changed. Never can’t
                  move.
                </p>
              )}
            </div>
          </Tile>
        ))}
      </div>

      <Tile className="relative flex shrink-0 items-center justify-between gap-6 px-6 py-3.5" aria-label="Audit log">
        <DesignNote screen="agent" id="log" className="-top-2 -left-2" />
        <p className="text-[15px] text-body">
          <b className="font-semibold text-ink">Every action is logged.</b>{' '}
          {latest ? `Latest: ${latest.at}, the agent ${lowerFirst(latest.text)}` : 'Nothing logged yet today.'}
        </p>
        <Button onClick={() => setLogOpen(true)} className="whitespace-nowrap">
          Open the audit log
        </Button>
      </Tile>

      <AuditLogDialog open={logOpen} events={events} cases={cases} onClose={() => setLogOpen(false)} />
    </div>
  )
}
