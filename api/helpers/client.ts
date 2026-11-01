/**
 * Frisby setup shared by every API spec: base URL, JSON content negotiation and a
 * timeout long enough for a cold container, short enough to fail fast on a hang.
 */
import frisby from 'frisby';
import { apiUrl } from './bank.ts';

frisby.globalSetup({
  request: {
    // Trailing slash + relative paths: `new URL('/x', base)` would drop the base path.
    baseUrl: `${apiUrl}/`,
    headers: { Accept: 'application/json' },
    timeout: 15_000,
  },
});

export { frisby };

/**
 * For /transfer, /deposit and /withdraw. They answer plain text labelled as JSON
 * (DEFECTS.md, PB-10), which Frisby cannot parse. Asking for any type makes ParaBank
 * label it differently, so Frisby keeps the text for `bodyContains`.
 */
export const textEndpoint = (): ReturnType<typeof frisby.setup> =>
  frisby.setup({ request: { headers: { Accept: '*/*' } } });

/** Builds a query string from a plain object, so specs read like the API docs. */
export const query = (params: Record<string, number | string>): string =>
  new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
