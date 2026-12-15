import { Outlet } from '@tanstack/react-router'
import { PhonePage } from '../../features/phone/PhonePage'
import { SMALL_SCREEN, useMediaQuery } from '../../lib/useMediaQuery'
import { AppHeader } from './AppHeader'

/** Fixed desktop frame. Coordinators work on large ward screens; below 900px wide a phone page stands in. */
export function AppShell() {
  const small = useMediaQuery(SMALL_SCREEN)
  if (small) return <PhonePage />

  return (
    <div className="mx-auto flex h-dvh max-w-[1440px] flex-col gap-3.5 p-5">
      <a href="#main" className="sr-only focus:not-sr-only">
        Skip to content
      </a>
      <AppHeader />
      <main id="main" className="flex min-h-0 flex-1 flex-col gap-3.5">
        <Outlet />
      </main>
    </div>
  )
}
