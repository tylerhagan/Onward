import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, createRoute, createRouter, Link, redirect } from '@tanstack/react-router'
import { casesQuery, caseQuery, eventsQuery } from './api/queries'
import { AppShell } from './components/layout/AppShell'
import { AgentPermissionsPage } from './features/agent/AgentPermissionsPage'
import { ApprovePage } from './features/approve/ApprovePage'
import { FocusPage } from './features/focus/FocusPage'
import { OverviewPage } from './features/overview/OverviewPage'
import { PlacementPage } from './features/placement/PlacementPage'
import { ReviewPage } from './features/review/ReviewPage'
import { TimelinePage } from './features/timeline/TimelinePage'

const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: AppShell,
  notFoundComponent: () => (
    <p className="p-10 text-lg">
      Page not found. <Link to="/">Back to the overview</Link>
    </p>
  ),
})

const overviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  loader: ({ context: { queryClient } }) =>
    Promise.all([queryClient.ensureQueryData(casesQuery()), queryClient.ensureQueryData(eventsQuery())]),
  component: OverviewPage,
})

const timelineRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/timeline',
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(casesQuery()),
  component: TimelinePage,
})

const agentRoute = createRoute({ getParentRoute: () => rootRoute, path: '/agent', component: AgentPermissionsPage })

/** /cases goes straight into focus mode on the most urgent case. */
const casesIndexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/cases',
  beforeLoad: () => {
    throw redirect({ to: '/cases/$caseId', params: { caseId: 'muster' } })
  },
})

const caseRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/cases/$caseId',
  loader: ({ context: { queryClient }, params }) => queryClient.ensureQueryData(caseQuery(params.caseId)),
})

const focusRoute = createRoute({
  getParentRoute: () => caseRoute,
  path: '/',
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(casesQuery()),
  component: FocusPage,
})
const reviewRoute = createRoute({ getParentRoute: () => caseRoute, path: '/review', component: ReviewPage })
const approveRoute = createRoute({ getParentRoute: () => caseRoute, path: '/approve', component: ApprovePage })
/** Placement problems (gaps, withdrawn offers) and the agent's replanning. */
const placementRoute = createRoute({ getParentRoute: () => caseRoute, path: '/placement', component: PlacementPage })

const routeTree = rootRoute.addChildren([
  overviewRoute,
  timelineRoute,
  agentRoute,
  casesIndexRoute,
  caseRoute.addChildren([focusRoute, reviewRoute, approveRoute, placementRoute]),
])

export const createAppRouter = (queryClient: QueryClient) =>
  createRouter({
    routeTree,
    context: { queryClient },
    defaultPreload: 'intent',
    defaultPendingMs: 200,
    defaultPendingComponent: () => <p className="p-10 text-muted">Loading…</p>,
    defaultErrorComponent: ({ error }) => (
      <p className="p-10 text-red">Something went wrong: {error instanceof Error ? error.message : String(error)}</p>
    ),
  })

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
