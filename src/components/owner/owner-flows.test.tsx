import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SiteHeader } from "@/components/site/site-header";
import { OwnerRequests } from "./owner-requests";
import { OwnerAnalytics } from "./owner-analytics";
import type { OwnerAnalyticsSummary, OwnerBooking } from "@/lib/api";

const {
  mockGetOwnerBookings,
  mockBookingAction,
  mockGetOwnerAnalyticsSummary,
} = vi.hoisted(() => ({
  mockGetOwnerBookings: vi.fn(),
  mockBookingAction: vi.fn(),
  mockGetOwnerAnalyticsSummary: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
  usePathname: () => "/owner/listings",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({
    status: "signed-in",
    role: "owner",
    needsSignup: false,
    firebaseUser: { uid: "owner-1", displayName: "Sharma Homes" },
    me: {
      id: "owner-1",
      role: "owner",
      displayName: "Sharma Homes",
      kycStatus: "approved",
    },
    refreshMe: vi.fn(),
    signOut: vi.fn(),
  }),
}));

vi.mock("@/lib/auth/use-require-auth", () => ({
  useRequireAuth: () => ({
    ready: true,
    wrongRole: false,
    status: "signed-in",
  }),
}));

vi.mock("@/lib/api", () => ({
  getOwnerBookings: (p?: unknown) => mockGetOwnerBookings(p),
  bookingAction: (id: string, body: unknown) => mockBookingAction(id, body),
  getBooking: vi.fn(),
  getTours: vi.fn().mockResolvedValue({ items: [], hasMore: false, nextCursor: null }),
  getTour: vi.fn(),
  tourAction: vi.fn(),
  getOwnerAnalyticsSummary: (p?: unknown) => mockGetOwnerAnalyticsSummary(p),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

function renderWithQuery(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  );
}

describe("Owner navigation, requests, and analytics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows My listings, Requests, and Analytics links in SiteHeader for owners", () => {
    renderWithQuery(<SiteHeader />);
    expect(screen.getByRole("link", { name: "My listings" })).toHaveAttribute(
      "href",
      "/owner/listings"
    );
    expect(screen.getByRole("link", { name: "Requests" })).toHaveAttribute(
      "href",
      "/owner/requests"
    );
    expect(screen.getByRole("link", { name: "Analytics" })).toHaveAttribute(
      "href",
      "/owner/analytics"
    );
  });

  it("renders student verification signals and approves a pending booking in OwnerRequests", async () => {
    const user = userEvent.setup();
    const pendingReq: OwnerBooking = {
      id: "bk_owner_1",
      status: "pending",
      propertyId: "prop_1",
      studentId: "stud_1",
      ownerId: "owner-1",
      property: {
        id: "prop_1",
        title: "Single Room near IIPS",
        coverImage: "",
        locality: "Vijay Nagar",
        citySlug: "indore",
        roomType: "pg",
      },
      moveInDate: "2026-12-01",
      durationMonths: 6,
      endDate: "2027-06-01",
      occupants: 1,
      agreedRentPaise: 850000,
      agreedDepositPaise: 1700000,
      history: [],
      expiresAt: "2026-11-10T10:00:00.000Z",
      createdAt: "2026-11-01T10:00:00.000Z",
      updatedAt: "2026-11-01T10:00:00.000Z",
      student: {
        id: "stud_1",
        displayName: "Asha Verma",
        avatarUrl: null,
        role: "student",
        memberSince: "2026-01-01T00:00:00.000Z",
      },
      studentSignals: {
        phoneVerified: true,
        emailVerified: true,
        memberSince: "2026-01-01T00:00:00.000Z",
        completedBookings: 2,
      },
    };

    mockGetOwnerBookings.mockResolvedValue({
      items: [pendingReq],
      hasMore: false,
      nextCursor: null,
    });
    mockBookingAction.mockResolvedValue({ ...pendingReq, status: "approved" });

    renderWithQuery(<OwnerRequests />);

    expect(await screen.findByText("Asha Verma")).toBeInTheDocument();
    expect(screen.getByText("Phone verified")).toBeInTheDocument();
    expect(screen.getByText("Email verified")).toBeInTheDocument();
    expect(screen.getByText("2 completed stays")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Approve" }));
    const confirmBtn = await screen.findByRole("button", {
      name: "Confirm approval",
    });
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(mockBookingAction).toHaveBeenCalledWith("bk_owner_1", {
        action: "approve",
        agreedRentPaise: 850000,
        agreedDepositPaise: 1700000,
      });
    });
  });

  it("renders owner analytics KPIs, bps -> % conversion funnel, and daily table", async () => {
    const summary: OwnerAnalyticsSummary = {
      range: { from: "2026-10-01", to: "2026-10-30" },
      previousRange: { from: "2026-09-01", to: "2026-09-30" },
      listings: 2,
      totals: {
        views: 250,
        favorites: 18,
        inquiries: 10,
        tours: 6,
        bookingRequests: 5,
        bookingsApproved: 2,
      },
      previousTotals: {
        views: 200,
        favorites: 12,
        inquiries: 8,
        tours: 4,
        bookingRequests: 4,
        bookingsApproved: 1,
      },
      changeBps: {
        views: 2500,
        favorites: 5000,
        inquiries: 2500,
        tours: 5000,
        bookingRequests: 2500,
        bookingsApproved: 10000,
      },
      conversion: {
        viewToInquiryBps: 400,
        viewToTourBps: 240,
        viewToBookingRequestBps: 200,
        bookingRequestToApprovedBps: 4000,
        viewToBookingBps: 80,
      },
      response: {
        bookingResponseRateBps: 9500,
        bookingAvgResponseMins: 75,
        messageResponseRateBps: 9000,
        messageAvgResponseMins: 20,
      },
      series: [
        {
          date: "2026-10-30",
          views: 25,
          favorites: 2,
          inquiries: 1,
          tours: 1,
          bookingRequests: 1,
          bookingsApproved: 0,
        },
      ],
    };

    mockGetOwnerAnalyticsSummary.mockResolvedValue(summary);

    renderWithQuery(<OwnerAnalytics />);

    expect(await screen.findByText("250")).toBeInTheDocument();
    expect(screen.getByText("40.0%")).toBeInTheDocument();
    expect(screen.getByText("95.0%")).toBeInTheDocument();
    expect(screen.getByText("1 hr 15 min")).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });
});
