# Onward

A concept for AI-assisted discharge referrals. An agent reads the hospital discharge letter and prepares the referral; the discharge coordinator checks what matters and approves. **The agent proposes, people decide.**

Designed and built by [Tyler Hagan](https://tylerhagan.co.uk) as a portfolio piece. Not affiliated with any company or hospital. All patients, providers and documents are fictional.

**Live:** [onward-concept.vercel.app](https://onward-concept.vercel.app) _(placeholder until the first deploy)_

**Case study:** [tylerhagan.co.uk/work/onward](https://tylerhagan.co.uk/work/onward)

## How to try it

1. On the overview, **Start with Wagner**: the agent found a 2-day gap and ranked four ways to close it. Review one, or press **Simulate: offer withdrawn** to watch it replan.
2. Open **H. Muster** and decide the 3 open fields, by keyboard in focus mode or in the full review with the letter beside you.
3. **Continue to final review**, check the recipients and **Send referral**. **Reset demo** in the header starts over.

It is built for a desktop: every screen fits 1280×800 without page scroll. Below 900px wide it shows a short phone page instead (what it is, the core idea, a "Copy link" button to open it later on a bigger screen).

## What it explores

- **Field with source.** Every extracted value links to the exact passage in the letter it came from.
- **Review states, not scores.** Fields are confident, need a check, missing or on hold, each with a plain reason. No confidence percentages.
- **Time-to-discharge risk.** A timeline of who leaves when. An offer is not a place: if the earliest offer starts after discharge, the gap shows up in red.
- **Focus mode.** One case at a time, every choice on a key, the source following whatever you are looking at.
- **Approval gate.** Sending stays locked until everything is resolved, then shows exactly what the coordinator changed.
- **Graceful failure.** An unreadable page puts only the fields that depend on it on hold.
- **An agent that acts, within limits.** It spots a discharge gap on its own, prepares ranked options, and replans when an offer is withdrawn. It can search and draft alone; sending, booking and wider searches always need the coordinator; clinical decisions never move to the agent.

## Status

| Screen                      | State   |
| --------------------------- | ------- |
| Overview                    | Built   |
| Focus mode                  | Built   |
| Timeline                    | Built   |
| Approval gate               | Built   |
| Full review                 | Built   |
| Placement and replanning    | Built   |
| Agent permissions           | Built   |
| Pattern library (Storybook) | Planned |

## What is real and what is mocked

- The UI, routing, state, keyboard handling and rules (approval gate, at-risk logic) are real.
- Demo state (decisions, sent referrals) is kept in the browser's sessionStorage, so a refresh keeps it and a new tab starts clean. "Reset demo" in the header goes back to the example data.
- Sending is mocked: "Send referral" records the chosen providers on the case in memory and nothing leaves the browser. Provider matches are fictional example data. Withdrawing a referral is described but not built yet.
- Placement replanning is scripted. M. Wagner's options, the agent's trail and the providers it "re-checks" are example data in `src/data/placement.ts`; ranking and the replan itself are real functions in `src/lib/replan.ts`, checked against the agent's permissions. "Simulate: offer withdrawn" is a demo control, and providers confirm a place the moment you approve, so the overview and timeline update straight away.
- The audit log is example data (`agentEvents` in `src/data/cases.ts`) plus entries the demo adds as you go: sending a referral, approving a placement option, the agent's replan after a withdrawal. Every entry names an action from `AGENT_PERMISSIONS`, so the log shows the permission it acted under. It lives in sessionStorage with the rest of the demo state.
- The unreadable page is scripted. "Retry page 3" on E. Schmidt's letter always succeeds and returns example fields from `src/data/cases.ts`; "Upload clearer copy" is not built and says so.
- The AI extraction is **not** live. Extracted fields come from scripted example data, served through a mock API with realistic latency so loading, polling and failure states are exercised honestly.

## Stack

React 19, TypeScript, Vite, TanStack Router and Query, Tailwind v4, Radix primitives, Motion. Vitest, Playwright and axe for tests. Fonts are self-hosted.

## Running it

```bash
npm install
npm run dev
```

Checks: `npm run typecheck`, `npm run lint`, `npm run test:run`, `npm run test:e2e` (after `npx playwright install chromium`).

## Demo video

The phone page has a slot for a short screen recording. Put an MP4 at `public/demo.mp4` and it appears; without the file the slot stays hidden. There is none in the repo.

## Deploying

A static single-page app on Vercel. `vercel.json` sends every route to `index.html`, so deep links such as `/timeline` or `/cases/muster/review` work on refresh, and caches the hashed assets for a year. Social preview tags use absolute URLs from `SITE_URL`, or Vercel's production domain when that isn't set. `npm run og` rebuilds and re-renders the preview image (`public/og.png`, 1200×630) from the overview.
