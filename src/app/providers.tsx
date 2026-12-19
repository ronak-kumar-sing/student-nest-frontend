"use client";

import React, { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/lib/auth/auth-provider";
import { Toaster } from "@/components/ui/sonner";
import { isApiError } from "@/lib/api/errors";
import { env } from "@/lib/env";

let didWarmBackend = false;

function warmBackendOnce() {
  if (didWarmBackend || typeof window === "undefined") return;
  if (process.env.NODE_ENV === "test") return;
  const baseUrl = env.apiUrl.replace(/\/+$/, "");
  if (!baseUrl) return;
  didWarmBackend = true;
  fetch(`${baseUrl}/health`, {
    method: "GET",
    mode: "cors",
    cache: "no-store",
  }).catch(() => {
    // Non-blocking warm-up ping; ignore errors when offline or local server stopped.
  });
}

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    warmBackendOnce();
  }, []);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: (failureCount, error) => {
              if (
                isApiError(error) &&
                error.status >= 400 &&
                error.status < 500 &&
                error.status !== 408 &&
                error.status !== 429
              ) {
                return false;
              }
              return failureCount < 3;
            },
            retryDelay: (attempt) => Math.min(2000 * 2 ** attempt, 8000),
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {children}
        <Toaster theme="system" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
