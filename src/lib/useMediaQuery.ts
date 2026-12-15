import { useCallback, useSyncExternalStore } from 'react'

/** True while the media query matches. Read on first render, so there is no flash of the wrong layout. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}

/** Below this width the prototype shows a phone page instead of the app: its screens are built for desktop. */
export const SMALL_SCREEN = '(max-width: 899.98px)'
