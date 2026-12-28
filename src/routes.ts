export const AUTH_ROUTES = ["/signin"];
export const PUBLIC_ROUTES = ["/", "/demo", "/results"];
/** Prefixes that never require auth (e.g. public shared dashboards). */
export const PUBLIC_PREFIXES = ["/share/"];
export const DEFAULT_LOGIN_REDIRECT = "/projects";

export const isPublicRoute = (path: string) =>
  PUBLIC_ROUTES.includes(path) ||
  PUBLIC_PREFIXES.some((prefix) => path.startsWith(prefix));
