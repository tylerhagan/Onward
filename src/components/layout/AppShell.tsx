import { Outlet } from '@tanstack/react-router'
import { AppHeader } from './AppHeader'

/** Fixed desktop frame. Coordinators work on large ward screens. */
export function AppShell() {
  return (
    <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col gap-3.5 p-5">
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
