import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MobileNav } from "./mobile-nav";

const route = vi.hoisted(() => ({ path: "/", params: "", role: "" }));
vi.mock("next/navigation", () => ({
  usePathname: () => route.path,
  useSearchParams: () => new URLSearchParams(route.params),
}));
vi.mock("@/lib/auth/auth-provider", () => ({ useAuth: () => ({ role: route.role }) }));

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});
const link = (name: string) => screen.getByRole("link", { name });

it("switches from map to list without discarding the room filters", () => {
  Object.assign(route, {
    path: "/rooms",
    params: "city=pune&maxRent=9000&view=map",
    role: "student",
  });
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
  render(<MobileNav />);
  expect(link("Map")).toHaveAttribute("aria-current", "page");
  expect(link("Messages")).toHaveAttribute("href", "/messages");
  fireEvent.click(link("Rooms"));
  expect(window.location.pathname + window.location.search).toBe("/rooms?city=pune&maxRent=9000");
});
it("points guests to the Android download", () => {
  Object.assign(route, { path: "/", params: "", role: "" });
  render(<MobileNav />);
  expect(link("Get app")).toHaveAttribute("href", "/#download");
  expect(link("Map")).toHaveAttribute("href", "/rooms?view=map");
});
it("shows owners their requests and their conversations", () => {
  Object.assign(route, { path: "/owner/requests", params: "", role: "owner" });
  render(<MobileNav />);
  expect(link("Requests")).toHaveAttribute("aria-current", "page");
  expect(link("Messages")).toHaveAttribute("href", "/messages");
  expect(screen.queryByRole("link", { name: "Saved" })).toBeNull();
});
it.each(["/checkout", "/rooms/room1", "/messages"])(
  "keeps the bottom of %s free for its own actions",
  (path) => {
    Object.assign(route, { path, params: "", role: "student" });
    render(<MobileNav />);
    expect(screen.queryByRole("navigation")).toBeNull();
  }
);
