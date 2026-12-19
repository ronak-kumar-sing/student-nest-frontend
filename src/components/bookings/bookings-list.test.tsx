import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BookingsList } from "./bookings-list";
import type { Booking, Tour } from "@/lib/api";

const {
  mockSearchParams,
  mockGetMyBookings,
  mockBookingAction,
  mockGetTours,
  mockTourAction,
} = vi.hoisted(() => ({
  mockSearchParams: { current: new URLSearchParams() },
  mockGetMyBookings: vi.fn(),
  mockBookingAction: vi.fn(),
  mockGetTours: vi.fn(),
  mockTourAction: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
  useSearchParams: () => mockSearchParams.current,
}));

vi.mock("@/lib/auth/use-require-auth", () => ({
  useRequireAuth: () => ({
    ready: true,
    wrongRole: false,
    status: "signed-in",
  }),
}));

vi.mock("@/lib/api", () => ({
  getMyBookings: (p?: unknown) => mockGetMyBookings(p),
  getBooking: vi.fn(),
  bookingAction: (id: string, body: unknown) => mockBookingAction(id, body),
  getTours: (p?: unknown) => mockGetTours(p),
  getTour: vi.fn(),
  tourAction: (id: string, body: unknown) => mockTourAction(id, body),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const pendingBooking: Booking = {
  id: "bk_pending_1",
  status: "pending",
  propertyId: "prop_1",
  studentId: "stud_1",
  ownerId: "own_1",
  property: {
    id: "prop_1",
    title: "Pending Room near IIPS",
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
};

const approvedBooking: Booking = {
  ...pendingBooking,
  id: "bk_approved_1",
  status: "approved",
  property: {
    ...pendingBooking.property,
    title: "Approved Room in Palasia",
  },
};

const studentTour: Tour = {
  id: "tour_1",
  status: "requested",
  mode: "in_person",
  propertyId: "prop_1",
  studentId: "stud_1",
  ownerId: "own_1",
  property: {
    id: "prop_1",
    title: "Tour Room in Vijay Nagar",
    coverImage: "",
    locality: "Vijay Nagar",
    citySlug: "indore",
  },
  proposedSlots: ["2026-11-15T11:00:00.000Z"],
  proposedBy: "student",
  history: [],
  createdAt: "2026-11-01T10:00:00.000Z",
  updatedAt: "2026-11-01T10:00:00.000Z",
};

function renderWithQuery(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  );
}

describe("BookingsList actions and Tours tab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams.current = new URLSearchParams();
    mockGetMyBookings.mockResolvedValue({
      items: [pendingBooking, approvedBooking],
      hasMore: false,
      nextCursor: null,
    });
    mockBookingAction.mockResolvedValue({
      ...pendingBooking,
      status: "withdrawn",
    });
    mockGetTours.mockResolvedValue({
      items: [studentTour],
      hasMore: false,
      nextCursor: null,
    });
  });

  it("allows withdrawing a pending booking via POST /bookings/:id/actions", async () => {
    const user = userEvent.setup();
    renderWithQuery(<BookingsList />);

    const withdrawBtn = await screen.findByRole("button", {
      name: "Withdraw application",
    });
    await user.click(withdrawBtn);

    const confirmBtn = await screen.findByRole("button", {
      name: "Withdraw application",
    });
    // Dialog confirms withdrawal
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(mockBookingAction).toHaveBeenCalledWith("bk_pending_1", {
        action: "withdraw",
        reason: undefined,
        note: undefined,
      });
    });
  });

  it("allows cancelling an approved booking with required reason", async () => {
    const user = userEvent.setup();
    mockBookingAction.mockResolvedValue({
      ...approvedBooking,
      status: "cancelled",
    });

    renderWithQuery(<BookingsList />);

    const cancelBtn = await screen.findByRole("button", {
      name: "Cancel booking",
    });
    await user.click(cancelBtn);

    const confirmCancelBtn = await screen.findByRole("button", {
      name: "Confirm cancellation",
    });
    await user.click(confirmCancelBtn);

    await waitFor(() => {
      expect(mockBookingAction).toHaveBeenCalledWith("bk_approved_1", {
        action: "cancel",
        reason: "changed_plans",
        note: undefined,
      });
    });
  });

  it("renders Tours tab when ?tab=tours is active", async () => {
    mockSearchParams.current = new URLSearchParams("tab=tours");
    renderWithQuery(<BookingsList />);

    expect(
      await screen.findByText("Tour Room in Vijay Nagar")
    ).toBeInTheDocument();
    expect(mockGetTours).toHaveBeenCalledWith({
      role: "student",
      status: undefined,
    });
  });
});
