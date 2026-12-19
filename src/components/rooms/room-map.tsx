"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiExternalLinkLine,
  RiMapPinLine,
} from "@remixicon/react";
import type { PropertyPublic, RoomCard } from "@/lib/api";
import { formatRupees } from "@/lib/api/format";
import { buttonVariants } from "@/components/ui/button";

const GoogleRoomMap = dynamic(() => import("./google-room-map"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center" role="status">
      Loading map…
    </div>
  ),
});

type Point = RoomCard["publicLocation"];

export function validPoint(point?: Point): point is Point {
  return (
    !!point &&
    Number.isFinite(point.lat) &&
    Math.abs(point.lat) <= 90 &&
    Number.isFinite(point.lng) &&
    Math.abs(point.lng) <= 180
  );
}

export function propertyPoint(
  property: Pick<PropertyPublic, "publicLocation" | "exactLocation" | "addressRevealed">
) {
  if (property.addressRevealed && validPoint(property.exactLocation)) {
    return { position: property.exactLocation, exact: true };
  }
  if (validPoint(property.publicLocation)) {
    return { position: property.publicLocation, exact: false };
  }
}

function MapLink({ position }: { position: Point }) {
  return (
    <a
      href={`https://www.google.com/maps/search/?api=1&query=${position.lat}%2C${position.lng}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-ballpoint hover:underline"
    >
      Open in Google Maps
      <RiExternalLinkLine aria-hidden="true" className="size-4" />
    </a>
  );
}

export function PropertyMap({ property }: { property: PropertyPublic }) {
  const point = propertyPoint(property);
  if (!point) return null;
  return (
    <div className="overflow-hidden rounded-2xl border border-hairline bg-card">
      <div className="h-80 sm:aspect-video sm:h-auto">
        <GoogleRoomMap
          rooms={[
            {
              id: property.id,
              title: property.title,
              rentPaise: property.rentPaise,
              publicLocation: point.position,
            },
          ]}
          selectedId={property.id}
          exact={point.exact}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 px-4 py-1.5">
        <span className="text-sm font-medium">
          {point.exact ? "Exact location" : "Approximate area"}
        </span>
        <MapLink position={point.position} />
      </div>
    </div>
  );
}

export function RoomSearchMap({ rooms }: { rooms: RoomCard[] }) {
  const [selectedId, setSelectedId] = useState<string>();
  const mapped = useMemo(() => rooms.filter((room) => validPoint(room.publicLocation)), [rooms]);
  const index = Math.max(
    0,
    mapped.findIndex((room) => room.id === selectedId)
  );
  const room = mapped[index];

  if (!room) {
    return (
      <p role="status" className="rounded-2xl border border-hairline bg-card p-6 text-muted-ink">
        Map locations are unavailable for these rooms. Use the room list to see the results.
      </p>
    );
  }

  return (
    <section
      aria-label="Room map"
      className="overflow-hidden rounded-2xl border border-hairline bg-card"
    >
      <div className="flex items-center gap-2 px-4 py-3 text-caption text-muted-ink">
        <RiMapPinLine className="size-4 shrink-0" aria-hidden="true" />
        <span>
          Approximate locations for privacy
          {mapped.length !== rooms.length && ` · ${mapped.length} of ${rooms.length} rooms on map`}
        </span>
      </div>
      <div className="h-[clamp(15rem,calc(100dvh-29rem-env(safe-area-inset-bottom)),36rem)] border-y border-hairline md:h-[clamp(20rem,48dvh,36rem)]">
        <GoogleRoomMap rooms={mapped} selectedId={room.id} onSelect={setSelectedId} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4 sm:p-5">
        <div aria-live="polite" aria-atomic="true" className="min-w-0 basis-full sm:flex-1">
          <h2 className="font-heading text-lg font-semibold leading-tight tracking-tight wrap-anywhere">
            <Link href={`/rooms/${room.id}`} className="hover:underline">
              {room.title}
            </Link>
          </h2>
          <p className="mt-1 text-sm text-muted-ink">
            <strong className="text-ink">{formatRupees(room.rentPaise)}</strong>/month ·{" "}
            {room.locality}
          </p>
        </div>
        {mapped.length > 1 && (
          <div className="flex items-center gap-2" aria-label="Browse pins" role="group">
            <button
              type="button"
              aria-label="Previous room"
              className="grid size-11 cursor-pointer place-items-center rounded-full border border-hairline hover:bg-muted"
              onClick={() => setSelectedId(mapped[(index + mapped.length - 1) % mapped.length].id)}
            >
              <RiArrowLeftSLine aria-hidden="true" className="size-5" />
            </button>
            <span className="text-sm text-muted-ink tabular-nums">
              {index + 1} / {mapped.length}
            </span>
            <button
              type="button"
              aria-label="Next room"
              className="grid size-11 cursor-pointer place-items-center rounded-full border border-hairline hover:bg-muted"
              onClick={() => setSelectedId(mapped[(index + 1) % mapped.length].id)}
            >
              <RiArrowRightSLine aria-hidden="true" className="size-5" />
            </button>
          </div>
        )}
        <Link href={`/rooms/${room.id}`} className={buttonVariants({ variant: "sun", size: "lg", className: "min-h-11" })}>
          View room
        </Link>
      </div>
    </section>
  );
}
