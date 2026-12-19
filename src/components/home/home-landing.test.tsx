import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HomeHero } from "./home-hero";
import { SiteFooter } from "@/components/site/site-footer";

const {
  mockPush,
  mockSearchCities,
  mockSearchRooms,
  mockSearchSuggest,
  mockGetDemoAccounts,
} = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockSearchCities: vi.fn(),
  mockSearchRooms: vi.fn(),
  mockSearchSuggest: vi.fn(),
  mockGetDemoAccounts: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({
    status: "signed-out",
    role: null,
    needsSignup: false,
    firebaseUser: null,
    me: null,
    refreshMe: vi.fn(),
    signOut: vi.fn(),
  }),
}));

vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return {
    ...actual,
    searchCities: () => mockSearchCities(),
    searchRooms: (params: unknown) => mockSearchRooms(params),
    searchSuggest: (q: string, city?: string) => mockSearchSuggest(q, city),
    getDemoAccounts: () => mockGetDemoAccounts(),
  };
});

function renderWithQuery(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  );
}

describe("Landing page explainer & footer navigation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchCities.mockResolvedValue([
      {
        slug: "indore",
        name: "Indore",
        state: "Madhya Pradesh",
        listingCount: 7,
      },
      {
        slug: "bhopal",
        name: "Bhopal",
        state: "Madhya Pradesh",
        listingCount: 7,
      },
      {
        slug: "pune",
        name: "Pune",
        state: "Maharashtra",
        listingCount: 7,
      },
    ]);
    mockSearchRooms.mockResolvedValue({
      items: [
        {
          id: "prop-1",
          title: "1RK near campus in Vijay Nagar",
          locality: "Vijay Nagar",
          citySlug: "indore",
          rentPaise: 1180000,
          roomType: "1rk",
          genderPolicy: "any",
        },
      ],
      total: 1,
    });
    mockSearchSuggest.mockResolvedValue([]);
    mockGetDemoAccounts.mockResolvedValue({ enabled: false, accounts: [] });
  });

  it("renders city directory with live listing counts and campus corridor links", async () => {
    renderWithQuery(<HomeHero />);

    expect(
      screen.getByRole("heading", { name: /Explore by city/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText("7 open listings").length).toBeGreaterThanOrEqual(1);
    });

    const vijayNagarLink = screen.getByRole("link", { name: "Vijay Nagar" });
    expect(vijayNagarLink).toHaveAttribute(
      "href",
      "/rooms?city=indore&q=Vijay%20Nagar"
    );

    expect(
      screen.getByRole("link", { name: /Explore rooms in Pune/i })
    ).toHaveAttribute("href", "/rooms?city=pune");
  });

  it("switches role workflow tabs between student and owner guides", async () => {
    const user = userEvent.setup();
    renderWithQuery(<HomeHero />);

    const studentTab = screen.getByRole("tab", { name: "Looking for a room" });
    const ownerTab = screen.getByRole("tab", { name: "Listing a property" });

    expect(studentTab).toHaveAttribute("aria-selected", "true");
    expect(
      screen.getByRole("heading", {
        name: /What unlocks after the owner approves/i,
      })
    ).toBeInTheDocument();

    await user.click(ownerTab);

    expect(ownerTab).toHaveAttribute("aria-selected", "true");
    expect(studentTab).toHaveAttribute("aria-selected", "false");
    expect(
      screen.getByRole("heading", {
        name: /Full control over seats, visits, and privacy/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Open owner inbox/i })
    ).toHaveAttribute("href", "/owner/requests");
  });

  it("toggles FAQ accordion items cleanly", async () => {
    const user = userEvent.setup();
    renderWithQuery(<HomeHero />);

    const brokerageQuestion = screen.getByRole("button", {
      name: /Does Student Nest charge brokerage/i,
    });
    const privacyQuestion = screen.getByRole("button", {
      name: /Why is the exact street address hidden/i,
    });

    expect(brokerageQuestion).toHaveAttribute("aria-expanded", "true");
    expect(privacyQuestion).toHaveAttribute("aria-expanded", "false");

    await user.click(privacyQuestion);

    expect(privacyQuestion).toHaveAttribute("aria-expanded", "true");
    expect(brokerageQuestion).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.getByText(/map shows an approximate area/i)
    ).toBeInTheDocument();
  });

  it("submits hero room search with selected city", async () => {
    const user = userEvent.setup();
    renderWithQuery(<HomeHero />);

    await user.click(screen.getByRole("button", { name: "Search rooms" }));

    expect(mockPush).toHaveBeenCalledWith("/rooms?city=indore");
  });

  it("updates previews and clears the previous locality when the city changes", async () => {
    const user = userEvent.setup();
    renderWithQuery(<HomeHero />);
    await screen.findByText("1RK near campus in Vijay Nagar");
    const locality = screen.getByRole("combobox", { name: "College or locality" });
    await user.type(locality, "Vijay Nagar");
    await user.type(screen.getByLabelText(/Max rent/i), "9500");

    mockSearchRooms.mockResolvedValue({ items: [], total: 0 });
    await user.selectOptions(screen.getByLabelText("City"), "pune");

    expect(await screen.findByText(/No rooms listed in Pune/)).toBeInTheDocument();
    expect(screen.queryByText("1RK near campus in Vijay Nagar")).not.toBeInTheDocument();
    expect(mockSearchRooms).toHaveBeenLastCalledWith({
      city: "pune", sort: "newest", limit: 3,
    });
    expect(locality).toHaveValue("");
    await user.type(locality, "Viman Nagar");
    await user.click(screen.getByRole("button", { name: "Search rooms" }));
    expect(mockPush).toHaveBeenCalledWith("/rooms?city=pune&q=Viman+Nagar&maxRent=9500");
  });

  it("renders expanded SiteFooter links and zero-brokerage notice", () => {
    render(<SiteFooter />);

    expect(
      screen.getByText(
        "Rooms are listed by their owners. Student Nest does not charge brokerage."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Browse rooms" })
    ).toHaveAttribute("href", "/rooms");
    expect(
      screen.getByRole("link", { name: "Owner portal" })
    ).toHaveAttribute("href", "/owner/listings");
  });

  it("renders SSR/ISR initialCities and initialFeaturedRooms immediately while client query is pending", () => {
    mockSearchCities.mockImplementation(() => new Promise(() => {}));
    mockSearchRooms.mockImplementation(() => new Promise(() => {}));

    renderWithQuery(
      <HomeHero
        initialCities={[
          {
            slug: "indore",
            name: "Indore",
            state: "Madhya Pradesh",
            listingCount: 7,
          },
        ]}
        initialFeaturedRooms={{
          items: [
            {
              id: "isr-room-1",
              title: "Instant ISR Handbill Room",
              coverImageUrl: "",
              locality: "Bhawarkuan",
              citySlug: "indore",
              rentPaise: 900000,
              roomType: "1rk",
              genderPolicy: "any",
              tenancyType: "whole_unit",
              depositPaise: 1800000,
              publicLocation: { lat: 22.69, lng: 75.87 },
              ratingAvg: 0,
              ratingCount: 0,
              availableFrom: "2026-02-01T00:00:00.000Z",
            },
          ],
          facets: {
            roomType: [],
            amenities: [],
            genderPolicy: [],
            rentHistogram: [],
          },
          nextCursor: null,
          total: 1,
          hasMore: false,
        }}
      />
    );

    expect(screen.getAllByText("Instant ISR Handbill Room").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("7 open listings")).toBeInTheDocument();
  });
});
