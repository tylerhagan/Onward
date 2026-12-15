import { useSyncExternalStore } from 'react'

/** Whether Design notes are showing. Off by default, kept for this visit only. */
let on = false
const listeners = new Set<() => void>()

const subscribe = (onChange: () => void) => {
  listeners.add(onChange)
  return () => listeners.delete(onChange)
}

export const useDesignNotes = () => useSyncExternalStore(subscribe, () => on)

export function setDesignNotes(next: boolean) {
  on = next
  listeners.forEach((l) => l())
}

export const toggleDesignNotes = () => setDesignNotes(!on)
