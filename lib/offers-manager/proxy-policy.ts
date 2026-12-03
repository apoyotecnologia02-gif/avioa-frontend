/** Explicit same-origin transport allowlist. Catalogue's current legacy routes remain available. */
export function offersProxyRouteAllowed(method: string, route: string) {
  const get = /^(runtime|session|state|history|history\/\d+|export-full|hunter\/status|native\/(catalog|session|state|history|history-page|history\/\d+|gallery(?:\/p_[A-Za-z0-9_-]{1,2046})?))$/;
  const post = /^(hunter\/sync|native\/catalog\/(message|derived-offer)|approve|initialize|workbook-sync|product-import\/(preview|commit)|native\/offers\/(diagnostics|message))$/;
  return method === 'GET' ? get.test(route) : method === 'PUT' ? ['state', 'native/state'].includes(route) : method === 'POST' ? post.test(route) : false;
}
export function offersBackendUrl(base: string, route: string, search = '') {
  const url = new URL(base); const path = url.pathname.replace(/\/+$/, '');
  url.pathname = (path.endsWith('/api/v1') ? path : path + '/api/v1') + '/offers-manager/' + route;
  url.search = search; return url;
}
/** Next's internal hostname may differ from the incoming Host (e.g. localhost vs127.0.0.1). */
export function offersSameOrigin(origin: string | null, host: string | null, protocol: string) {
  if (!origin) return true;
  if (!host) return false;
  try { return origin === new URL(protocol + '//' + host).origin; } catch { return false; }
}
