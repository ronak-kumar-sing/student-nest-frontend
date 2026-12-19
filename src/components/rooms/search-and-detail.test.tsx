import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FiltersForm } from "./filters-form";
import { RoomDetail } from "./room-detail";
import { isSeedSwatch, RoomPhoto } from "./room-photo";
import type { PropertyPublic, SearchFacets } from "@/lib/api";

const {
  mockPush,
  mockSearchCities,
  mockSearchSuggest,
  mockGetProperty,
  mockGetPropertyReviews,
} = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockSearchCities: vi.fn(),
  mockSearchSuggest: vi.fn(),
  mockGetProperty: vi.fn(),
  mockGetPropertyReviews: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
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

vi.mock("@/lib/api", () => ({
  searchCities: () => mockSearchCities(),
  searchSuggest: (q: string, city?: string) => mockSearchSuggest(q, city),
  getProperty: (id: string) => mockGetProperty(id),
  getPropertyReviews: (id: string, params?: unknown) =>
    mockGetPropertyReviews(id, params),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
  createBooking: vi.fn(),
  createTour: vi.fn(),
  markReviewHelpful: vi.fn(),
  unmarkReviewHelpful: vi.fn(),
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

describe("Dynamic cities, suggest autocomplete, facets, privacy banner & RoomPhoto fallback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchCities.mockResolvedValue([
      { slug: "indore", name: "Indore", state: "Madhya Pradesh", listingCount: 12 },
      { slug: "jaipur", name: "Jaipur", state: "Rajasthan", listingCount: 4 },
    ]);
    mockSearchSuggest.mockResolvedValue([
      { type: "locality", label: "Vijay Nagar", value: "Vijay Nagar" },
      { type: "college", label: "IIPS Indore", value: "IIPS Indore" },
      { type: "property", label: "Bright PG Room", value: "prop_99" },
    ]);
  });

  it("renders dynamic cities and backend facets in FiltersForm and fetches debounced search suggestions", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    const facets: SearchFacets = {
      roomType: [
        { value: "pg", count: 14 },
        { value: "1rk", count: 5 },
      ],
      genderPolicy: [
        { value: "any", count: 10 },
        { value: "female_only", count: 9 },
      ],
      amenities: [{ value: "wifi", count: 17 }],
      rentHistogram: [],
    };

    renderWithQuery(
      <FiltersForm
        filters={{ city: "indore", roomType: [], amenities: [] }}
        facets={facets}
        onChange={onChange}
        onClear={vi.fn()}
      />
    );

    // Dynamic city from GET /v1/search/cities
    expect(await screen.findByRole("option", { name: "Jaipur" })).toBeInTheDocument();

    // Facet counts rendered
    expect(screen.getByText("14")).toBeInTheDocument();
    expect(screen.getByText("17")).toBeInTheDocument();

    // Type into search suggest input
    const searchBox = screen.getByRole("combobox", { name: "College or locality" });
    await user.type(searchBox, "Vi");

    await waitFor(
      () => {
        expect(mockSearchSuggest).toHaveBeenCalledWith("Vi", "indore");
      },
      { timeout: 1500 }
    );

    const option = await screen.findByRole("option", {
      name: /Vijay Nagar/i,
    });
    expect(option).toBeInTheDocument();

    // Selecting a locality suggestion updates parent filter query
    await user.click(option);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ q: "Vijay Nagar" })
    );
  });

  it("renders privacy notice banner, Request tour action, and verified reviews on RoomDetail", async () => {
    const property: PropertyPublic = {
      id: "prop_1",
      status: "published",
      title: "Cozy PG near DAVV",
      roomType: "pg",
      tenancyType: "per_bed",
      capacity: 4,
      availableSlots: 2,
      genderPolicy: "any",
      rentPaise: 800000,
      depositPaise: 1600000,
      billsIncluded: ["wifi"],
      foodIncluded: "two_meals",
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
      ratingAvg: 4.8,
      ratingCount: 1,
      createdAt: "2026-10-01T00:00:00.000Z",
      updatedAt: "2026-10-01T00:00:00.000Z",
      address: {
        locality: "Bhanwar Kuan",
        city: "Indore",
        citySlug: "indore",
        state: "Madhya Pradesh",
        pincode: "452001",
      },
      publicLocation: { lat: 22.69, lng: 75.86 },
      addressRevealed: false,
      isFavorite: false,
    };

    mockGetProperty.mockResolvedValue(property);
    mockGetPropertyReviews.mockResolvedValue({
      items: [
        {
          id: "prop_1_s1",
          propertyId: "prop_1",
          propertyTitle: "Cozy PG near DAVV",
          ratings: { overall: 5, cleanliness: 5 },
          title: "Quiet and walkable",
          comment: "Very clean rooms near campus.",
          stayPeriod: { from: "2026-01-01", to: "2026-06-01" },
          author: { displayName: "Rohan S.", avatarUrl: null },
          helpfulCount: 2,
          isMine: false,
          helpedByMe: false,
          createdAt: "2026-07-01T00:00:00.000Z",
        },
      ],
      nextCursor: null,
      hasMore: false,
      summary: {
        avg: 4.8,
        count: 1,
        breakdown: {
          stars: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 },
          categories: {
            cleanliness: { avg: 5, count: 1 },
            safety: { avg: 0, count: 0 },
            value: { avg: 0, count: 0 },
            location: { avg: 0, count: 0 },
            owner: { avg: 0, count: 0 },
          },
        },
      },
    });

    renderWithQuery(<RoomDetail id="prop_1" />);

    expect(
      await screen.findByText(/Approximate area shown for owner & resident privacy/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/unlock automatically once your booking is approved or your tour is confirmed/i)
    ).toBeInTheDocument();

    expect(screen.getByRole("button", { name: /Request tour/i })).toBeInTheDocument();
    expect(await screen.findByText("Quiet and walkable")).toBeInTheDocument();
    expect(screen.getByText("Rohan S.")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "View on map" }));
    expect(screen.getByRole("link", { name: "Open in Google Maps" })).toHaveAttribute(
      "href",
      "https://www.google.com/maps/search/?api=1&query=22.69%2C75.86"
    );
    await user.click(screen.getByRole("button", { name: "Show photos" }));
    expect(screen.queryByText("Open in Google Maps")).not.toBeInTheDocument();
  });

  it("identifies seeded swatches without hiding owner photos", () => {
    expect(isSeedSwatch("https://storage.example/properties/seed_prop_12/images/3.jpg")).toBe(true);
    expect(isSeedSwatch("http://localhost:9199/o/properties%2Fseed_demo_prop_02%2Fimages%2F1.jpg?alt=media")).toBe(true);
    expect(isSeedSwatch("https://storage.example/properties/owner-id/images/1.jpg")).toBe(false);
    expect(isSeedSwatch("https://storage.example/properties/seed_prop_12/images/entry.jpg")).toBe(false);
  });

  it("renders architectural room-type placeholder badge when RoomPhoto src is empty", () => {
    render(<RoomPhoto src="" alt="Sample PG" roomType="pg" />);
    expect(screen.getByRole("img", { name: "Sample PG" })).toBeInTheDocument();
    expect(screen.getByText("PG")).toBeInTheDocument();
    expect(screen.getByText("Photo unavailable")).toBeInTheDocument();
  });
});
