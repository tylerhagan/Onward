# Design boards

Exports of the "Final flow" page of the Onward design canvas, at 1440 × 960 (2160 × 1440 pixels). These are the visual source of truth for each screen; `CLAUDE.md` has the rules behind them.

| File               | Screen                             | Route                                   |
| ------------------ | ---------------------------------- | --------------------------------------- |
| 01-overview.png    | Overview                           | `/`                                     |
| 02-timeline.png    | Timeline: who leaves when          | `/timeline`                             |
| 03-focus.png       | Focus mode                         | `/cases/$caseId`                        |
| 04-review.png      | Full review                        | `/cases/$caseId/review`                 |
| 05-failure.png     | Partial failure (unreadable page)  | `/cases/schmidt`                        |
| 06-approve.png     | Final review and approval          | `/cases/$caseId/approve`                |
| 07-patterns.png    | Reusable patterns (for Storybook)  | none                                    |
| 08-recovery.png    | Wagner: closing the gap            | `/cases/wagner/placement`               |
| 09-withdrawn.png   | Offer withdrawn: the agent replans | `/cases/wagner/placement` (later state) |
| 10-permissions.png | What the agent may do              | `/agent`                                |

Match layout, hierarchy, copy and status colours closely. Example data in the boards matches `src/data/cases.ts`; where they differ, the data file wins.
