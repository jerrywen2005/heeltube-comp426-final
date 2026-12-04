/**
 * The browser's only way to talk to our API. Every page calls
 * `apiFetch("/api/...")` (usually inside a React Query hook), gets typed JSON
 * back, and receives an `ApiClientError` carrying the server's `{ error }`
 * message when a request fails, ready to show to the user.
 *
 * Response types come from `server/models/responses.ts`, the same types the
 * route handlers return, so the two sides cannot drift apart silently.
 */

export class ApiClientError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";

export async function apiFetch<T>(
  path: string,
  options: { method?: Method; body?: unknown } = {},
): Promise<T> {
  const response = await fetch(path, {
    method: options.method ?? "GET",
    headers: options.body === undefined ? undefined : { "Content-Type": "application/json" },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiClientError(response.status, data.error ?? "Request failed.");
  }
  return data as T;
}

/** Builds a query string, skipping empty values. */
export function withQuery(path: string, params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}
