import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { RoomCard } from "@/lib/api";
import { propertyPoint, RoomSearchMap, validPoint } from "./room-map";

vi.mock("./google-room-map", () => ({
  default: ({ rooms, onSelect }: { rooms: RoomCard[]; onSelect: (id: string) => void }) =>
    rooms.map((room) => (
      <button key={room.id} onClick={() => onSelect(room.id)}>
        Pin for {room.title}
      </button>
    )),
}));

const publicLocation = { lat: 22.719, lng: 75.858 };
const exactLocation = { lat: 22.721, lng: 75.856 };
const room: RoomCard = {
  id: "near-campus",
  title: "Campus PG",
  coverImageUrl: "",
  roomType: "pg",
  tenancyType: "per_bed",
  genderPolicy: "any",
  rentPaise: 500000,
  depositPaise: 1000000,
  citySlug: "indore",
  locality: "Vijay Nagar",
  ratingAvg: 0,
  ratingCount: 0,
  availableFrom: "2026-02-01T00:00:00.000Z",
  publicLocation,
};

describe("Room maps", () => {
  it("requires an explicit address reveal before showing an exact location", () => {
    const property = { publicLocation, exactLocation, addressRevealed: false };
    expect(propertyPoint(property)).toEqual({ position: publicLocation, exact: false });
    expect(propertyPoint({ ...property, addressRevealed: true })).toEqual({
      position: exactLocation,
      exact: true,
    });
    expect(propertyPoint({ ...property, publicLocation: { lat: NaN, lng: 0 } })).toBeUndefined();
  });

  it("keeps rooms without valid coordinates out of the map", () => {
    expect(validPoint(undefined)).toBe(false);
    expect(validPoint({ lat: 1, lng: 181 })).toBe(false);
    const missing = { ...room, publicLocation: { lat: NaN, lng: NaN } };
    render(<RoomSearchMap rooms={[missing]} />);
    expect(screen.getByRole("status")).toHaveTextContent("Map locations are unavailable");
  });

  it("opens the selected pin, cycles through overlapping rooms, and handles new filters", async () => {
    const user = userEvent.setup();
    const other = { ...room, id: "central", title: "Central PG" };
    const { rerender } = render(<RoomSearchMap rooms={[room, other]} />);
    const link = () => screen.getByRole("link", { name: "View room" });
    expect(link()).toHaveAttribute("href", "/rooms/near-campus");
    await user.click(await screen.findByRole("button", { name: "Pin for Central PG" }));
    expect(link()).toHaveAttribute("href", "/rooms/central");
    await user.click(screen.getByRole("button", { name: "Next room" }));
    expect(link()).toHaveAttribute("href", "/rooms/near-campus");
    await user.click(screen.getByRole("button", { name: "Previous room" }));
    expect(link()).toHaveAttribute("href", "/rooms/central");
    rerender(<RoomSearchMap rooms={[room]} />);
    expect(link()).toHaveAttribute("href", "/rooms/near-campus");
    expect(screen.queryByRole("button", { name: "Next room" })).not.toBeInTheDocument();
  });
});
