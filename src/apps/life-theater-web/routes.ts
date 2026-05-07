export type LifeTheaterRoute = 'home' | 'store' | 'settings' | 'about';

const VALID_ROUTES: LifeTheaterRoute[] = ['home', 'store', 'settings', 'about'];

export const normalizeRoute = (value: string | null): LifeTheaterRoute => {
  if (!value) return 'home';
  const cleaned = value.replace('#', '');
  return (
    VALID_ROUTES.includes(cleaned as LifeTheaterRoute) ? cleaned : 'home'
  ) as LifeTheaterRoute;
};

export const getRouteFromHash = (): LifeTheaterRoute => {
  return normalizeRoute(window.location.hash);
};

export const setRouteHash = (route: LifeTheaterRoute) => {
  const base = `${window.location.pathname}${window.location.search}`;
  const nextUrl = route === 'home' ? base : `${base}#${route}`;
  window.history.replaceState(null, '', nextUrl);
};
