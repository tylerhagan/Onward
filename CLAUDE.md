# Onward: project brief

Onward is a portfolio prototype by Tyler Hagan for a Senior AI Product Designer application at a HealthTech company (Berlin HealthTech, discharge management). It is a concept, not affiliated with a HealthTech company. All data is fictional.

**The idea:** an agent reads hospital discharge letters and prepares aftercare referrals; a discharge coordinator stays in control. AI proposes, people decide. Nothing reaches a provider without the coordinator's approval.

The design source of truth is the "Final flow" page of the Onward design canvas (ten boards: 01 Overview, 02 Timeline, 03 Focus mode, 04 Full review, 05 Partial failure, 06 Final review and approval, 07 Patterns, 08 Wagner: closing the gap, 09 Offer withdrawn, 10 What the agent may do). Build screens to match it.

The board images in `docs/design/` (see its README) are the reference for layout and look: match layout, hierarchy and status colours closely. The code is the source of truth for wording: don't change working copy to match a board, just mention big differences. Where their example data differs from `src/data/cases.ts`, the data file wins.

## Why this stack

a HealthTech company's own job ads describe their frontend as React + TypeScript client-side SPAs, hooks, TanStack Query, Tailwind (Nativewind on mobile), Storybook, Jest/Cypress with visual regression. The prototype mirrors that so their engineers recognise it.

- React 19, TypeScript (strict, `noUncheckedIndexedAccess`), Vite
- TanStack Router (code-based routes in `src/router.tsx`), TanStack Query over a mock API
- Tailwind v4 with tokens in `src/styles/index.css` (`@theme`)
- Radix primitives where behaviour matters (Slot, Tooltip; add Dialog etc. as needed)
- Motion for transitions (approve-and-next, card stack, source panel)
- Vitest + Testing Library for units, Playwright + axe for flows and accessibility
- Self-hosted font (`@fontsource-variable/schibsted-grotesk`): no Google Fonts requests (GDPR)

## Commands

- `npm run dev`: local dev server
- `npm run typecheck`, `npm run lint`, `npm run test:run`: must pass before every commit
- `npm run test:e2e`: Playwright (run `npx playwright install chromium` once)
- `npm run build`: production build

## Structure

```
src/
  api/          client.ts (mock API, latency, rules), queries.ts (query options + mutations)
  data/         types.ts (domain model), cases.ts (fictional example data, fixed NOW)
  lib/          status.ts (tones + urgency), placement.ts (offer vs confirmed place),
                decisions.ts (what still needs a person, send gating, counts),
                permissions.ts (what the agent may do), caseLinks.ts, dates.ts
  components/
    ui/         Button, Tag, Kbd, Tile, Logo
    layout/     AppShell, AppHeader, CaseBar, StepChips, PagePlaceholder
  features/     one folder per screen: overview (built), timeline, focus, review, approve,
                placement, agent (placeholders)
  styles/       index.css (tokens)
e2e/            Playwright specs
```

## Routes

- `/`: Overview (built)
- `/timeline`: who leaves when
- `/cases`: redirects into focus mode on the most urgent case
- `/cases/$caseId`: Focus mode (the primary review experience)
- `/cases/$caseId/review`: Full review (letter + all fields)
- `/cases/$caseId/approve`: Final review and approval gate
- `/cases/$caseId/placement`: placement problems and the agent's replanning (boards 08 and 09)
- `/agent`: what the agent may do (board 10)

## Design rules (do not drift from these)

**Status colours: four tones, one meaning each, everywhere.** Defined in `src/lib/status.ts`.

- **Black (ink):** needs you. Solid black tag, white text.
- **Red:** blocked (a page failed) or at risk.
- **Blue:** the agent is working; also links and focus rings.
- **Green:** done or confident.
- Grey for neutral states that need nobody right now.
- **No amber or yellow.** It reads as a generic warning and was deliberately rejected.

**Status shape:** a coloured word on a soft tint (`<Tag>`). Never a confidence percentage. Every non-confident field carries a plain-language reason.

**Shape language:** soft rounded rectangles. Tiles 20px, cards 16px, controls 12px, tags 8px. Buttons are rounded rectangles, not pills.

**Tiles and cards:** tiles are the white panels the page is built from; content inside a panel is a card.

**Margin:** for commentary you glance at, never for work you act on. The overview's agent log sits straight on the canvas, outside the tiles.

**Type:** Schibsted Grotesk. Large, tight headlines and big numbers carry the editorial character; small labels are calm, sentence case, medium weight. No uppercase micro-labels. Font sizes come from the type tokens only: hero 184 (the one big number per screen, at most), display 104, title 52, heading 28 (page-level headings), subheading 22 (section and card titles), body 16, small 14, label 13, caption 12. No fixed pixel sizes. A size that fits no token rounds to the nearest one.

**Colour use:** flat surfaces. No pale blue-to-white gradients. Solid blue (`#1f5cff`) is used once per screen as an emphasis block (the overview hero, the approval panel). Black is for primary actions and the selected nav item; every tile is white. The rest of the product stays light; dark mode was rejected for hospital use.

**Primary action:** black, a shade lighter on hover (`ink-2`, about 85% ink). Never blue on hover: blue means the agent. Focus keeps the visible ring.

**Logo:** `src/components/ui/Logo.tsx` (mark + wordmark, designed by Tyler; the source SVGs are in the repo root). The mark alone is the favicon. Brand blue is `#245FFF` (`--color-blue`), matching the logo.

**Evidence on the right.** In both full review and focus mode the source document sits on the right and decisions on the left, so switching modes changes the level of detail, not the layout.

## Domain rules

- **Urgency: risk to a discharge outranks field checks.** Order: at risk, blocked, check, then the agent's own work, sent, placed; ties by soonest discharge. The overview says _why_ a case is first ("leaves Thursday, offer 19.12 · 2-day gap") and "Start with" goes to that case's next action (`nextActionRoute`).
- **The agent proposes, with reasons.** Conflicting fields carry a `suggestion` (option + reason). Actions are "Accept <value>" (marked Suggested), "Use <other>", "Edit". Every conflicting field must have a suggestion (data test).
- **Missing doesn't mean none.** Missing fields offer Add, Confirm none needed, and Defer ("Ask the ward · remind me at 16:00"). A deferred field is still open and still blocks sending (`needsDecision`).
- **Counts must add up.** H. Muster: 14 fields = 11 confident + 2 conflicting + 1 missing. Show "3 decisions remaining", never a mix of totals. Use `fieldCounts`.
- **Name buttons for what they do.** On the review screens the CTA is "Continue to final review" (disabled, with the reason, until nothing is open). "Send referral to N providers" appears only on the final screen.
- **Recipients are visible and editable before sending.** The final screen lists matching providers (name, distance, availability, why they match) with a checkbox each, and exactly what they will see. Providers that can't cover discharge day are left out by default, with the reason.
- **An offer is not a place.** `src/lib/placement.ts` keeps offers and confirmed places apart. A case is at risk when it has been sent to providers, discharge is within 3 days, and no confirmed place covers discharge day (including when the earliest offer starts after discharge: M. Wagner's 2-day gap). The data test enforces that `atRisk` matches this rule.
- **Sending is gated.** `api.approveCase` refuses while any field is `check` or `onHold`. The UI must show why sending is locked, not just disable the button.
- **A failed page never fails the whole case.** Fields that depend on it go `onHold`; everything else stays reviewable.
- **Source for everything.** Every value links to the exact passage it came from (`SourceRef`).
- Fixed clock: `NOW` in `src/data/cases.ts` is Tue 15 Dec 2026, 14:06.

## Screen notes (build in this order)

1. **Focus mode** (`features/focus`): page background `canvas-dim`; queue on the left with no tile; one case card with the next two stacked behind it. Each open field is a card with the suggestion and its reason, then options; every option has a key (1–4, E edit, A add, N none needed, D defer). Source panel on the right shows the passage for the field in focus and follows focus. J/K move between cases; Enter approves and moves to the next case, but only once every field is decided (show "2 decisions left" otherwise). Announce field changes politely to screen readers.
2. **Timeline** (`features/timeline`): one row per case, bar from admission to discharge. Bars clipped at the range start say so ("← since 06.12"). Weekends tinted. Black = time so far, grey = remaining stay, node on discharge date, blue "Now" line. Offers show as a dashed red circle on their admit date with a dashed red line across the gap. Counts tiles: at risk, needs you, on track. Footer names the most urgent risk with one action.
3. **Final review** (`features/approve`): "Check your 3 decisions." table (agent suggested · you chose, with Accepted / Changed / Added · source); checklist; blue panel with the recipient list (checkboxes, one left out with the reason), what they'll see, and "Send referral to 3 providers".
4. **Placement and replanning** (`features/placement`): board 08, the agent found a gap itself and offers ranked options, each with its cost and exactly what it needs from you; a trail of what the agent did (and that it sent nothing); its permissions on this case. Board 09, the offer is withdrawn: the agent cancels its own draft (nothing to undo), re-checks providers and re-ranks.
5. **Agent permissions** (`features/agent`): three columns from `AGENT_PERMISSIONS`: On its own, Asks you first, Never.
6. **Full review** (`features/review`): case bar; fields on the left (Needs your check, Missing, Ready to approve), letter on the right with numbered highlights (selected = blue outline, unsure = dashed grey, others quiet).
7. **Storybook** for the six patterns: field with source, review states, agent status, approval gate, time-to-discharge risk, focus queue.

## Quality bar

- Keyboard first. Real buttons and links, visible focus, no click handlers on divs.
- axe must report zero violations (the e2e test checks the overview; extend it to each screen). Text contrast at least 4.5:1: use `text-muted` or `text-subtle` (both pass), never lighter.
- Respect `prefers-reduced-motion` (already global in `index.css`).
- White text on the brand blue must be full white (semi-transparent white drops below 4.5:1).
- Loading and error states for every query; the mock API has latency on purpose.

## Writing and git conventions

- British English in UI copy, docs and commits. No em dashes in copy.
- Plain, specific UI copy. Patients appear as initial + surname only.
- Small, descriptive commits. **No tool sign-offs:** no "Generated with" lines, no co-author trailers, no session links in commits or PRs.
- Keep the README honest about what is mocked.
