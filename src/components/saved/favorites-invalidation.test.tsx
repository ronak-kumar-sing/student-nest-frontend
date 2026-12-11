import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RoomRow } from "@/components/rooms/room-row";
import { RoomDetail } from "@/components/rooms/room-detail";
import { SavedRoomsList } from "@/components/saved/saved-rooms-list";
import type { FavoriteCard, PropertyPublic, RoomCard } from "@/lib/api";

const {
  mockAddFavorite,
  mockRemoveFavorite,
  mockGetFavorites,
  mockGetProperty,
  mockGetPropertyReviews,
} = vi.hoisted(() => ({
  mockAddFavorite: vi.fn(),
  mockRemoveFavorite: vi.fn(),
  mockGetFavorites: vi.fn(),
  mockGetProperty: vi.fn(),
  mockGetPropertyReviews: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/rooms",
  useSearchParams: () => new URLSearchParams("city=indore"),
}));

vi.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({
    status: "signed-in",
    role: "student",
    needsSignup: false,
    firebaseUser: { uid: "student-1" },
    me: { id: "student-1", role: "student" },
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
  addFavorite: (id: string) => mockAddFavorite(id),
  removeFavorite: (id: string) => mockRemoveFavorite(id),
  getFavorites: (params?: unknown) => mockGetFavorites(params),
  getProperty: (id: string) => mockGetProperty(id),
  getPropertyReviews: (id: string, params?: unknown) =>
    mockGetPropertyReviews(id, params),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const sampleRoom: RoomCard = {
  id: "prop_1",
  title: "Bright PG near IIPS",
  coverImageUrl: "",
  roomType: "pg",
  tenancyType: "per_bed",
  rentPaise: 750000,
  depositPaise: 1500000,
  genderPolicy: "any",
  locality: "Vijay Nagar",
  citySlug: "indore",
  publicLocation: { lat: 22.75, lng: 75.89 },
  ratingAvg: 4.5,
  ratingCount: 3,
  availableFrom: "2026-12-01T00:00:00.000Z",
  isFavorite: true,
};

const sampleProperty: PropertyPublic = {
  id: "prop_1",
  status: "published",
  title: "Bright PG near IIPS",
  roomType: "pg",
  tenancyType: "per_bed",
  capacity: 4,
  availableSlots: 2,
  genderPolicy: "any",
  rentPaise: 750000,
  depositPaise: 1500000,
  billsIncluded: ["wifi"],
  foodIncluded: "none",
  nearby: [],
  amenities: ["wifi"],
  houseRules: {
    smoking: false,
    drinking: false,
    pets: false,
    visitors: true,
    nonVeg: true,
  },
  minStayMonths: 1,
  noticePeriodDays: 30,
  images: [],
  ratingAvg: 4.5,
  ratingCount: 3,
  createdAt: "2026-10-01T00:00:00.000Z",
  updatedAt: "2026-10-01T00:00:00.000Z",
  address: {
    locality: "Vijay Nagar",
    city: "Indore",
    citySlug: "indore",
    state: "Madhya Pradesh",
    pincode: "452010",
  },
  publicLocation: { lat: 22.75, lng: 75.89 },
  addressRevealed: false,
  isFavorite: true,
};

const sampleFavorite: FavoriteCard = {
  id: "prop_1",
  title: "Bright PG near IIPS",
  coverImageUrl: "",
  roomType: "pg",
  rentPaise: 750000,
  locality: "Vijay Nagar",
  citySlug: "indore",
  available: true,
  savedAt: "2026-10-10T00:00:00.000Z",
  isFavorite: true,
};

describe("Cross-query favorite cache & stale heart state", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAddFavorite.mockResolvedValue({
      propertyId: "prop_1",
      createdAt: "2026-10-10T00:00:00.000Z",
    });
    mockRemoveFavorite.mockResolvedValue({ status: "deleted" });
    mockGetFavorites.mockResolvedValue({
      items: [sampleFavorite],
      hasMore: false,
      nextCursor: null,
    });
    mockGetProperty.mockResolvedValue(sampleProperty);
    mockGetPropertyReviews.mockResolvedValue({
      items: [],
      nextCursor: null,
      hasMore: false,
      summary: {
        avg: 0,
        count: 0,
        breakdown: {
          stars: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
          categories: {
            cleanliness: { avg: 0, count: 0 },
            safety: { avg: 0, count: 0 },
            value: { avg: 0, count: 0 },
            location: { avg: 0, count: 0 },
            owner: { avg: 0, count: 0 },
          },
        },
      },
    });
  });

  it("removing a favorite on /saved invalidates favorites, rooms, and property queries and updates cached rooms/property", async () => {
    const user = userEvent.setup();
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    // Seed cached ["rooms"] and ["property", "prop_1"] entries as saved
    queryClient.setQueryData(["rooms", { city: "indore" }, "student-1"], {
      pages: [
        {
          items: [sampleRoom],
          facets: {
            roomType: [],
            amenities: [],
            genderPolicy: [],
            rentHistogram: [],
          },
          nextCursor: null,
          hasMore: false,
          total: 1,
        },
      ],
      pageParams: [undefined],
    });
    queryClient.setQueryData(["property", "prop_1", "student-1"], sampleProperty);

    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    render(
      <QueryClientProvider client={queryClient}>
        <SavedRoomsList />
      </QueryClientProvider>
    );

    const removeBtn = await screen.findByRole("button", {
      name: "Remove Bright PG near IIPS from saved",
    });

    // After removal, /favorites returns empty
    mockGetFavorites.mockResolvedValueOnce({
      items: [],
      hasMore: false,
      nextCursor: null,
    });

    await user.click(removeBtn);

    await waitFor(() => {
      expect(mockRemoveFavorite).toHaveBeenCalledWith("prop_1");
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["favorites"] });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["rooms"] });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ["property", "prop_1"],
      });
    });

    // Cached ["rooms"] and ["property", "prop_1"] must already reflect isFavorite: false
    const updatedRooms = queryClient.getQueryData<{
      pages: Array<{ items: RoomCard[] }>;
    }>(["rooms", { city: "indore" }, "student-1"]);
    expect(updatedRooms?.pages[0].items[0].isFavorite).toBe(false);

    const updatedProperty = queryClient.getQueryData<PropertyPublic>([
      "property",
      "prop_1",
      "student-1",
    ]);
    expect(updatedProperty?.isFavorite).toBe(false);
  });

  it("RoomRow never traps stale local state when room.isFavorite prop changes", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <ul>
          <RoomRow room={{ ...sampleRoom, isFavorite: true }} />
        </ul>
      </QueryClientProvider>
    );

    expect(
      screen.getByRole("button", { name: "Remove from saved" })
    ).toHaveAttribute("aria-pressed", "true");

    // Simulate refetch after removing on /saved
    rerender(
      <QueryClientProvider client={queryClient}>
        <ul>
          <RoomRow room={{ ...sampleRoom, isFavorite: false }} />
        </ul>
      </QueryClientProvider>
    );

    expect(screen.getByRole("button", { name: "Save room" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("RoomDetail invalidates favorites, rooms, and property when saving a room", async () => {
    const user = userEvent.setup();
    const unsavedProperty = { ...sampleProperty, isFavorite: false };
    mockGetProperty.mockResolvedValue(unsavedProperty);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    render(
      <QueryClientProvider client={queryClient}>
        <RoomDetail id="prop_1" />
      </QueryClientProvider>
    );

    const saveBtn = await screen.findByRole("button", { name: "Save room" });
    mockGetProperty.mockResolvedValue({ ...sampleProperty, isFavorite: true });

    await user.click(saveBtn);

    await waitFor(() => {
      expect(mockAddFavorite).toHaveBeenCalledWith("prop_1");
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["favorites"] });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["rooms"] });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ["property", "prop_1"],
      });
    });
  });
});
