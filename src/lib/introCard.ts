import { useSyncExternalStore } from 'react'

/** The overview's intro card: open on a first visit, closed for good once dismissed. */
const KEY = 'onward-intro-dismissed'

function dismissedBefore() {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false // storage blocked: show it, it can still be closed for this visit
  }
}

let open = !dismissedBefore()
/** Set when the header reopens the card, so the card can take focus once it mounts. */
let focusRequested = false
const listeners = new Set<() => void>()

const subscribe = (onChange: () => void) => {
  listeners.add(onChange)
  return () => listeners.delete(onChange)
}

/** True once after a reopen: the card moves focus to itself. */
export function takeFocusRequest() {
  const asked = focusRequested
  focusRequested = false
  return asked
}

export const useIntroOpen = () => useSyncExternalStore(subscribe, () => open)

export function setIntroOpen(next: boolean) {
  open = next
  focusRequested = next
  if (!next) {
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      // Storage blocked: the card stays closed until the page reloads.
    }
  }
  listeners.forEach((l) => l())
}
