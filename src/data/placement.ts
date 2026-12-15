import { proseDate } from '../lib/dates'
import type { PlacementOption, PlacementPlan } from './types'

/**
 * M. Wagner's placement problem, as the agent works it. Fictional example
 * data. Wagner leaves on Thursday 17 Dec; the only offer, from Herzreha Ost,
 * starts on Saturday 19 Dec. Provider replies (a bed confirmed, a place
 * confirmed) are scripted for the demo.
 */

const HERZREHA = 'Herzreha Ost'

const bridge: PlacementOption = {
  id: 'bridge-haus-lindenhof',
  kind: 'referral',
  title: 'Bridge with short-term care',
  detail: `Haus Lindenhof, 9 km: a short-term bed from ${proseDate('2026-12-17')}, then the rehab place from ${proseDate('2026-12-19')}.`,
  cost: 'Keeps the offer, adds one move.',
  needs: 'You approve 1 referral.',
  steps: [
    {
      action: 'Send a referral',
      text: `Send a referral to Haus Lindenhof for a short-term bed, ${proseDate('2026-12-17')} to ${proseDate('2026-12-19')}`,
    },
  ],
  openLabel: 'Review referral',
  confirmLabel: 'Approve and send',
  coversDischarge: true,
  moves: 1,
  distanceKm: 9,
  reliesOn: HERZREHA,
  draft: { label: 'the bridging draft', plan: 'Bridge at Haus Lindenhof' },
  places: [{ provider: 'Haus Lindenhof', admitOn: '2026-12-17', confirmed: true }],
}

const switchToSued: PlacementOption = {
  id: 'switch-cardio-reha-sued',
  kind: 'referral',
  title: `Switch to a rehab free from ${proseDate('2026-12-17')}`,
  detail: `Cardio-Reha Süd, 28 km, can admit on ${proseDate('2026-12-17')}. No gap, no extra move.`,
  cost: `Further from family; declines the ${proseDate('2026-12-19')} offer.`,
  needs: 'You approve the referral and the decline.',
  steps: [
    {
      action: 'Send a referral',
      text: `Send a referral to Cardio-Reha Süd for admission on ${proseDate('2026-12-17')}`,
    },
    {
      action: 'Accept or decline an offer',
      text: `Decline the ${proseDate('2026-12-19')} offer from Herzreha Ost`,
      provider: HERZREHA,
    },
  ],
  openLabel: 'Review referral',
  confirmLabel: 'Approve and send',
  coversDischarge: true,
  moves: 0,
  distanceKm: 28,
  draft: { label: 'the referral to Cardio-Reha Süd', plan: 'Switch to Cardio-Reha Süd' },
  places: [{ provider: 'Cardio-Reha Süd', admitOn: '2026-12-17', confirmed: true }],
}

const search40: PlacementOption = {
  id: 'search-40',
  kind: 'widenSearch',
  title: 'Search up to 40 km',
  detail: 'Two more cardiac rehab providers sit between 30 and 40 km. Searching sends nothing.',
  cost: 'Within 30 km the agent searches alone.',
  needs: 'You allow the wider search.',
  steps: [{ action: 'Search beyond 30 km', text: 'Let the agent search up to 40 km. It sends nothing.' }],
  openLabel: 'Allow 40 km',
  confirmLabel: 'Allow 40 km',
  // Unknown until searched: their availability isn't known within the agent's own limits.
  coversDischarge: null,
  moves: 0,
  distanceKm: 34,
  onApproved: 'Searching up to 40 km. Nothing is sent.',
}

const askWard: PlacementOption = {
  id: 'ask-ward',
  kind: 'askWard',
  title: 'Ask the ward about moving discharge',
  detail: `Moving discharge to ${proseDate('2026-12-19')} closes the gap. Only a doctor can decide that.`,
  cost: 'Slowest; keeps a bed for 2 more days.',
  needs: 'You send it to the ward doctor.',
  steps: [{ action: 'Contact the ward or family', text: 'Send the drafted question to the ward doctor' }],
  openLabel: 'Review question',
  confirmLabel: 'Send to the ward doctor',
  // Depends on the doctor's answer.
  coversDischarge: null,
  moves: 0,
  distanceKm: null,
  onApproved: 'Sent the question to the ward doctor. Waiting for an answer.',
  reliesOn: HERZREHA,
  draft: { label: 'the question to the ward', plan: 'Ask the ward' },
}

/** What the agent's re-check finds once the offer is withdrawn. */
const sued: PlacementOption = {
  ...switchToSued,
  id: 'cardio-reha-sued',
  replaces: switchToSued.id,
  title: 'Cardio-Reha Süd',
  detail: `Cardiac rehab, 28 km, can admit on ${proseDate('2026-12-17')}. Covers discharge day, no bridging.`,
  cost: 'Bed confirmed free at 15:19.',
  needs: 'You approve 1 referral.',
  steps: [
    {
      action: 'Send a referral',
      text: `Send a referral to Cardio-Reha Süd for admission on ${proseDate('2026-12-17')}`,
    },
  ],
}

const rehaAmPark: PlacementOption = {
  id: 'reha-am-park',
  kind: 'referral',
  title: 'Reha am Park',
  detail: `Cardiac rehab, 22 km, can admit on ${proseDate('2026-12-18')}. Closer to family.`,
  cost: 'Leaves a 1-day gap to bridge.',
  needs: 'You approve 2 referrals.',
  steps: [
    { action: 'Send a referral', text: `Send a referral to Reha am Park for admission on ${proseDate('2026-12-18')}` },
    {
      action: 'Send a referral',
      text: `Send a referral to Haus Lindenhof for a short-term bed, ${proseDate('2026-12-17')} to ${proseDate('2026-12-18')}`,
    },
  ],
  openLabel: 'Review referrals',
  confirmLabel: 'Approve and send both',
  coversDischarge: false,
  moves: 1,
  distanceKm: 22,
  places: [
    { provider: 'Haus Lindenhof', admitOn: '2026-12-17', confirmed: true },
    { provider: 'Reha am Park', admitOn: '2026-12-18', confirmed: true },
  ],
}

export const wagnerPlacement: PlacementPlan = {
  state: 'gap',
  foundAt: '14:04',
  clock: '14:06',
  options: [bridge, switchToSued, search40, askWard],
  trail: [
    { at: '13:40', tone: 'grey', text: `Received an offer from Herzreha Ost for ${proseDate('2026-12-19')}.` },
    {
      at: '14:04',
      tone: 'red',
      text: `Compared it with discharge on ${proseDate('2026-12-17')} and flagged a 2-day gap.`,
    },
    {
      at: '14:04',
      tone: 'blue',
      text: `Checked 12 providers within 30 km: 1 rehab and 1 short-term care can cover ${proseDate('2026-12-17')}.`,
    },
    { at: '14:05', tone: 'blue', text: 'Ranked them: covers discharge day, fewest moves, distance. Sent nothing.' },
  ],
  changes: [],
  done: [],
  withdrawal: {
    provider: HERZREHA,
    at: '15:18',
    rechecked: 12,
    recheckedAt: '15:18',
    found: [sued, rehaAmPark, { ...search40 }],
    notes: [
      { at: '15:19', tone: 'blue', text: 'Confirmed Cardio-Reha Süd still shows a free bed.' },
      { at: '15:20', tone: 'ink', text: 'Notified you. Sent nothing.' },
    ],
  },
}
