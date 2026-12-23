import { QueryClient } from "@tanstack/react-query";

function shouldRetryQuery(failureCount, error) {
  if ([400, 401, 403, 404, 409, 429].includes(error?.status)) return false;
  return failureCount < 1;
}

export function createAppQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: shouldRetryQuery,
        refetchOnWindowFocus: false,
      },
      mutations: { retry: false },
    },
  });
}

export const appQueryClient = createAppQueryClient();
