import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Checkout } from "@/app/checkout/checkout";
import { BookingsList } from "@/components/bookings/bookings-list";
import { CreateListingForm } from "@/components/owner/create-listing-form";
import { OwnerAnalytics } from "@/components/owner/owner-analytics";
import { OwnerListings } from "@/components/owner/owner-listings";
import { OwnerRequests } from "@/components/owner/owner-requests";
import { SavedRoomsList } from "@/components/saved/saved-rooms-list";

// These tests use the real useRequireAuth hook, so a page cannot get stuck on
// its loading skeleton when the signed-in account is not the one it needs.
const { auth, refreshMe } = vi.hoisted(() => {
  const refreshMe = vi.fn().mockResolvedValue(undefined);
  return { refreshMe, auth: { current: {} as Record<string, unknown> } };
});

vi.mock("@/lib/auth/auth-provider", () => ({ useAuth: () => auth.current }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/saved",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/api", () => {
  const never = vi.fn(() => new Promise(() => {}));
  return new Proxy(
    { api: { request: never } },
    { get: (target, key) => (key === "then" ? undefined : key in target ? target[key as "api"] : never), has: () => true }
  );
});

function signedInAs(role: "student" | "owner" | null) {
  auth.current = {
    status: "signed-in",
    role,
    me: role ? { id: "u1", role, displayName: "Asha", kycStatus: "none" } : null,
    needsSignup: false,
    firebaseUser: { uid: "u1" },
    refreshMe,
    signOut: vi.fn(),
  };
}

function renderPage(page: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{page}</QueryClientProvider>);
}

const pages = [
  { name: "saved rooms", page: <SavedRoomsList />, wrong: "owner", message: "Student account needed" },
  { name: "bookings", page: <BookingsList />, wrong: "owner", message: "Student account needed" },
  { name: "owner listings", page: <OwnerListings />, wrong: "student", message: "Owner account needed" },
  { name: "new listing", page: <CreateListingForm />, wrong: "student", message: "Owner account needed" },
  { name: "owner requests", page: <OwnerRequests />, wrong: "student", message: "Owner account needed" },
  { name: "owner analytics", page: <OwnerAnalytics />, wrong: "student", message: "Owner account needed" },
  {
    name: "test checkout",
    page: <Checkout />,
    wrong: "owner",
    message: "Open an approved booking with the student account that made it.",
  },
] as const;

describe.each(pages)("$name page", ({ page, wrong, message }) => {
  beforeEach(() => refreshMe.mockClear());

  it("explains that a different account type is needed", () => {
    signedInAs(wrong);
    renderPage(page);
    expect(screen.getByText(message)).toBeInTheDocument();
  });

  it("offers a retry when the account could not be loaded", async () => {
    signedInAs(null);
    renderPage(page);
    expect(screen.getByText("Could not load your account")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refreshMe).toHaveBeenCalledOnce();
  });
});
