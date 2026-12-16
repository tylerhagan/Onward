import type { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  lazyRouteComponent,
  notFound,
  redirect,
} from '@tanstack/react-router'
import { NotFoundError } from './api/client'
import { casesQuery, caseQuery, eventsQuery } from './api/queries'
import { AppShell } from './components/layout/AppShell'
import { NotFoundPage } from './features/notFound/NotFoundPage'

// Each screen is its own chunk, loaded when its route is first visited or hovered.
const page = {
  overview: lazyRouteComponent(() => import('./features/overview/OverviewPage'), 'OverviewPage'),
  timeline: lazyRouteComponent(() => import('./features/timeline/TimelinePage'), 'TimelinePage'),
  agent: lazyRouteComponent(() => import('./features/agent/AgentPermissionsPage'), 'AgentPermissionsPage'),
  focus: lazyRouteComponent(() => import('./features/focus/FocusPage'), 'FocusPage'),
  review: lazyRouteComponent(() => import('./features/review/ReviewPage'), 'ReviewPage'),
  approve: lazyRouteComponent(() => import('./features/approve/ApprovePage'), 'ApprovePage'),
  patterns: lazyRouteComponent(() => import('./features/patterns/PatternsPage'), 'PatternsPage'),
  placement: lazyRouteComponent(() => import('./features/placement/PlacementPage'), 'PlacementPage'),
}

const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: AppShell,
  notFoundComponent: NotFoundPage,
})

const overviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  loader: ({ context: { queryClient } }) =>
    Promise.all([queryClient.ensureQueryData(casesQuery()), queryClient.ensureQueryData(eventsQuery())]),
  component: page.overview,
})

const timelineRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/timeline',
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(casesQuery()),
  component: page.timeline,
})

const agentRoute = createRoute({ getParentRoute: () => rootRoute, path: '/agent', component: page.agent })
// The system behind the screens, for reviewers. Linked from the intro card and the 404 page, not the main nav.
const patternsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/patterns', component: page.patterns })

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
  loader: async ({ context: { queryClient }, params }) => {
    try {
      return await queryClient.ensureQueryData(caseQuery(params.caseId))
    } catch (error) {
      // A case that doesn't exist is a missing page, not a crash.
      if (error instanceof NotFoundError) throw notFound()
      throw error
    }
  },
})

const focusRoute = createRoute({
  getParentRoute: () => caseRoute,
  path: '/',
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(casesQuery()),
  component: page.focus,
})
const reviewRoute = createRoute({ getParentRoute: () => caseRoute, path: '/review', component: page.review })
const approveRoute = createRoute({ getParentRoute: () => caseRoute, path: '/approve', component: page.approve })
/** Placement problems (gaps, withdrawn offers) and the agent's replanning. */
const placementRoute = createRoute({ getParentRoute: () => caseRoute, path: '/placement', component: page.placement })

const routeTree = rootRoute.addChildren([
  overviewRoute,
  timelineRoute,
  agentRoute,
  patternsRoute,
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
