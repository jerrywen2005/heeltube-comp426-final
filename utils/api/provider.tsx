"use client";

/**
 * React Query caches API responses so pages share data (e.g. the header and
 * the upload page both read /api/me) and refetch after mutations via
 * `queryClient.invalidateQueries`. Query keys mirror API paths, e.g.
 * ["/api/videos", id], so invalidating a path is easy to reason about.
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { ApiClientError } from "./client";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            // 4xx answers (not found, not logged in) will not change on retry.
            retry: (count, error) =>
              !(error instanceof ApiClientError && error.status < 500) && count < 2,
          },
        },
      }),
  );
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
