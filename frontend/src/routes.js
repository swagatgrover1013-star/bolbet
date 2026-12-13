import HomePage from "./pages/HomePage";
import { lazyWithPreload } from "./utils/lazyWithPreload";

/*
 * Route-based code splitting.
 * The home page is part of the main bundle (it is the first thing most people
 * see). Every other page is its own JavaScript file, downloaded the first time
 * it is visited, or earlier if its link is hovered (see Navbar).
 */
export const ROUTES = [
  { path: "/",            component: HomePage },
  { path: "/bets",        component: lazyWithPreload(() => import("./pages/BetsPage")) },
  { path: "/dashboard",   component: lazyWithPreload(() => import("./pages/DashboardPage")) },
  { path: "/discover",    component: lazyWithPreload(() => import("./pages/DiscoverPage")) },
  { path: "/wall",        component: lazyWithPreload(() => import("./pages/WallPage")) },
  { path: "/leaderboard", component: lazyWithPreload(() => import("./pages/LeaderboardPage")) },
  { path: "/profile",     component: lazyWithPreload(() => import("./pages/ProfilePage")) },
  { path: "/join",        component: lazyWithPreload(() => import("./pages/JoinPage")) },
  { path: "/login",       component: lazyWithPreload(() => import("./pages/LoginPage")) },
  { path: "/how",         component: lazyWithPreload(() => import("./pages/HowPage")) },
  { path: "/lab",         component: lazyWithPreload(() => import("./pages/LabPage")) },
  { path: "/performance", component: lazyWithPreload(() => import("./pages/RenderLabPage")) }
];

/*
 * Opt in to React Router v7 behaviour now (removes the deprecation warnings).
 * v7_startTransition wraps navigation in React.startTransition, so while a lazy
 * page's chunk downloads React keeps showing the current page instead of
 * flashing the Suspense spinner.
 */
export const ROUTER_FUTURE = { v7_startTransition: true, v7_relativeSplatPath: true };

export const NotFoundPage = lazyWithPreload(() => import("./pages/NotFoundPage"));

/* Start downloading a page's code before it is needed. Safe to call repeatedly. */
export function preloadRoute(path) {
  const route = ROUTES.find(r => r.path === path);
  if (route && route.component.preload) route.component.preload().catch(() => {});
}
