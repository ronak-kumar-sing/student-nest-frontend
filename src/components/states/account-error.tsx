"use client";

import { useAuth } from "@/lib/auth/auth-provider";
import { ErrorState } from "./error-state";

/** Shown when a page needs a student or owner account and the profile did not load. */
export function AccountError() {
  const { refreshMe } = useAuth();
  return (
    <ErrorState
      title="Could not load your account"
      message="Please check your connection and try again."
      onRetry={() => {
        // A failed retry leaves this state on screen, so there is nothing to add.
        refreshMe().catch(() => {});
      }}
    />
  );
}
