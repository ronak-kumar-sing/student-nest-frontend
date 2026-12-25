"use client";

import { useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "./auth-provider";

export function useRequireAuth(requiredRole?: "student" | "owner") {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { status, role, needsSignup } = useAuth();

  useEffect(() => {
    if (status === "signed-out" || (status === "signed-in" && needsSignup)) {
      const search = searchParams?.toString();
      const currentPath = pathname + (search ? `?${search}` : "");
      router.replace(`/login?next=${encodeURIComponent(currentPath)}`);
    }
  }, [status, needsSignup, pathname, searchParams, router]);

  const signedIn = status === "signed-in" && !needsSignup;
  const ready = signedIn && (!requiredRole || role === requiredRole);
  // Check `accountError` and `wrongRole` before showing a loading state: in both
  // cases `ready` never becomes true.
  const wrongRole = Boolean(signedIn && requiredRole && role && role !== requiredRole);
  // Signed in, but the profile request failed, so the role is unknown.
  const accountError = Boolean(signedIn && requiredRole && !role);

  return { ready, wrongRole, accountError, status };
}
