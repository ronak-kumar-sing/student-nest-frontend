"use client";

import React from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { RiHeartLine, RiHeartFill, RiMapPinLine, RiStarFill } from "@remixicon/react";
import { RoomPhoto } from "./room-photo";
import { formatRupees, formatRoomType, formatGenderPolicy, formatDate } from "@/lib/api/format";
import { cityName } from "@/lib/search-params";
import { useAuth } from "@/lib/auth/auth-provider";
import { useFavoriteMutation } from "@/hooks/use-favorite-mutation";
import { type RoomCard } from "@/lib/api";
import { toast } from "sonner";

export interface RoomRowProps {
  room: RoomCard;
  isFavorite?: boolean;
  onFavoriteChange?: (roomId: string, nextSaved: boolean) => void;
}

export function RoomRow({ room, isFavorite = false, onFavoriteChange }: RoomRowProps) {
  const headingId = React.useId();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { status, role } = useAuth();
  const favoriteMutation = useFavoriteMutation({ onFavoriteChange });

  const isMutatingThisRoom =
    favoriteMutation.isPending && favoriteMutation.variables?.propertyId === room.id;
  const saved = isMutatingThisRoom
    ? favoriteMutation.variables.nextSaved
    : (room.isFavorite ?? isFavorite);

  const handleToggleFavorite = () => {
    if (status !== "signed-in") {
      const search = searchParams?.toString();
      const currentUrl = pathname + (search ? `?${search}` : "");
      router.push(`/login?next=${encodeURIComponent(currentUrl)}`);
      return;
    }

    if (role === "owner") {
      toast.error("Owner accounts cannot save rooms.");
      return;
    }

    favoriteMutation.mutate({
      propertyId: room.id,
      nextSaved: !saved,
    });
  };

  const tenancyLabel = room.tenancyType === "per_bed" ? "Per bed" : "Whole unit";

  return (
    <li className="relative flex flex-col gap-4 rounded-2xl border border-hairline bg-card p-2.5 sm:flex-row sm:gap-5">
      <div className="relative aspect-video shrink-0 overflow-hidden rounded-xl bg-paper sm:aspect-auto sm:w-[34%]">
        <RoomPhoto
          src={room.coverImageUrl}
          alt={room.title}
          roomType={room.roomType}
          className="isolate"
          fill
        />
        <button
          type="button"
          onClick={handleToggleFavorite}
          disabled={isMutatingThisRoom}
          aria-pressed={saved}
          aria-describedby={headingId}
          aria-label={saved ? "Remove from saved" : "Save room"}
          className="absolute right-2.5 top-2.5 z-10 grid size-11 cursor-pointer place-items-center rounded-full bg-card text-ink shadow-sm hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
        >
          {saved ? (
            <RiHeartFill className="size-5 text-destructive" aria-hidden="true" />
          ) : (
            <RiHeartLine className="size-5" aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3 px-1.5 pb-2 sm:py-3 sm:pl-0 sm:pr-3">
        <div>
          <h2
            id={headingId}
            className="font-heading text-lead font-semibold leading-tight tracking-tight text-ink wrap-anywhere"
          >
            {room.title}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-muted-ink">
            <p className="flex min-w-0 items-center gap-1 wrap-anywhere">
              <RiMapPinLine className="size-4 shrink-0" aria-hidden="true" />
              {room.locality}, {cityName(room.citySlug)}
            </p>
            {room.ratingCount > 0 && (
              <p className="flex items-center gap-1 font-medium text-ink">
                <RiStarFill className="size-4 text-star-amber" aria-hidden="true" />
                {room.ratingAvg.toFixed(1)}
                <span className="text-muted-ink">({room.ratingCount})</span>
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1 text-caption text-muted-ink">
          <ul className="flex flex-wrap items-center gap-y-1 divide-x divide-hairline font-medium text-ink">
            <li className="pr-3">{formatRoomType(room.roomType)}</li>
            <li className="px-3">{tenancyLabel}</li>
            <li className="pl-3">{formatGenderPolicy(room.genderPolicy)}</li>
          </ul>
          {room.availableFrom && <p>Available from {formatDate(room.availableFrom)}</p>}
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
          <div className="text-caption text-muted-ink">
            <p>
              <span className="font-heading text-2xl font-bold tracking-tight text-ink">
                {formatRupees(room.rentPaise)}
              </span>{" "}
              /month
            </p>
            {room.depositPaise !== undefined && room.depositPaise > 0 && (
              <p>Deposit {formatRupees(room.depositPaise)}</p>
            )}
          </div>
          {/* Stretch the detail link over the row, below the separate save control. */}
          <Link
            href={`/rooms/${room.id}`}
            aria-label={`View room, ${room.title}`}
            className="inline-flex min-h-11 items-center rounded-full bg-sun px-4 text-sm font-semibold text-midnight after:absolute after:inset-0 after:rounded-2xl hover:bg-sun/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ballpoint sm:px-5"
          >
            View room
          </Link>
        </div>
      </div>
    </li>
  );
}
