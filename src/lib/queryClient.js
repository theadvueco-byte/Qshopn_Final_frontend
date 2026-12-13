import { QueryClient } from "@tanstack/react-query"

/** Shared TanStack Query client with 5-minute cache hit window. */
export function createAppQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        gcTime: 30 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  })
}

export const queryClient = createAppQueryClient()

