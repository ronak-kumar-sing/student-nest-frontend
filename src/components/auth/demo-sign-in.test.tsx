import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DemoSignIn } from "./demo-sign-in";

const { mockReplace, mockSearchParams, mockGetDemoConfig, mockSignInAsDemo } =
  vi.hoisted(() => ({
    mockReplace: vi.fn(),
    mockSearchParams: { current: new URLSearchParams() },
    mockGetDemoConfig: vi.fn(),
    mockSignInAsDemo: vi.fn(),
  }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: vi.fn(),
  }),
  useSearchParams: () => mockSearchParams.current,
}));

vi.mock("@/lib/api/demo", () => ({
  getDemoConfig: () => mockGetDemoConfig(),
}));

vi.mock("@/lib/auth/demo-sign-in", () => ({
  signInAsDemo: (persona: "student" | "owner", next?: string | null) =>
    mockSignInAsDemo(persona, next),
}));

function renderDemo(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  );
}

describe("DemoSignIn", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetDemoConfig.mockResolvedValue({
      enabled: true,
      personas: ["student", "owner"],
    });
  });

  it("redirects student demo login to ?next= path when provided", async () => {
    const user = userEvent.setup();
    mockSearchParams.current = new URLSearchParams(
      "next=%2Frooms%2Fseed_demo_prop_05"
    );
    mockSignInAsDemo.mockResolvedValue({
      persona: "student",
      destination: "/rooms/seed_demo_prop_05",
    });

    renderDemo(<DemoSignIn variant="login" />);

    const studentBtn = await screen.findByRole("button", {
      name: "Try as a student",
    });
    await user.click(studentBtn);

    await waitFor(() => {
      expect(mockSignInAsDemo).toHaveBeenCalledWith(
        "student",
        "/rooms/seed_demo_prop_05"
      );
      expect(mockReplace).toHaveBeenCalledWith("/rooms/seed_demo_prop_05");
    });
  });

  it("uses owner default fallback when ?next= is absent", async () => {
    const user = userEvent.setup();
    mockSearchParams.current = new URLSearchParams();
    mockSignInAsDemo.mockResolvedValue({
      persona: "owner",
      destination: "/owner/listings",
    });

    renderDemo(<DemoSignIn variant="login" />);

    const ownerBtn = await screen.findByRole("button", {
      name: "Try as an owner",
    });
    await user.click(ownerBtn);

    await waitFor(() => {
      expect(mockSignInAsDemo).toHaveBeenCalledWith("owner", null);
      expect(mockReplace).toHaveBeenCalledWith("/owner/listings");
    });
  });
});
