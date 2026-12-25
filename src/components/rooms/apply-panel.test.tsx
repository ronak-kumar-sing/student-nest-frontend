import React from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApplyPanel } from "./apply-panel";
import type { PropertyPublic } from "@/lib/api";

vi.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({ status: "signed-in", role: "student" }),
}));
vi.mock("@/lib/api", () => ({ createBooking: vi.fn() }));
vi.mock("@/components/messages/negotiate", () => ({ Negotiate: () => null }));
vi.mock("./tour-request-dialog", () => ({ TourRequestDialog: () => null }));

const property = { id: "p1", rentPaise: 850000, tenancyType: "per_bed" } as PropertyPublic;

// The API counts booking days in India time (UTC+05:30).
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  // 01:30 on 25 December in India, still 24 December in UTC.
  vi.setSystemTime(new Date("2026-12-24T20:00:00Z"));
});
afterEach(() => {
  vi.useRealTimers();
});

it("defaults the move-in date to today in India, not yesterday", () => {
  render(<ApplyPanel property={property} />);
  const input = screen.getByLabelText("Move-in date");
  expect(input).toHaveValue("2026-12-25");
  expect(input).toHaveAttribute("min", "2026-12-25");
  expect(input).toHaveAttribute("max", "2027-04-24");
});

it("starts from the India date the room becomes available", () => {
  render(
    <ApplyPanel property={{ ...property, availableFrom: "2026-12-31T18:30:00.000Z" }} />
  );
  expect(screen.getByLabelText("Move-in date")).toHaveAttribute("min", "2027-01-01");
});
