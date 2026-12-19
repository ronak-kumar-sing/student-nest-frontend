"use client";

import React, { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { getProperty, type PropertyPublic } from "@/lib/api";
import {
  formatRupees,
  formatRoomType,
  formatGenderPolicy,
  formatAmenity,
  formatFood,
  formatDate,
} from "@/lib/api/format";
import { isApiError } from "@/lib/api/errors";
import { cityName } from "@/lib/search-params";
import { useAuth } from "@/lib/auth/auth-provider";
import { useFavoriteMutation } from "@/hooks/use-favorite-mutation";
import { RoomPhoto, isSeedSwatch } from "./room-photo";
import { PropertyMap, propertyPoint, validPoint } from "./room-map";
import { Negotiate } from "@/components/messages/negotiate";
import { ApplyPanel } from "./apply-panel";
import { RoomReviews } from "./room-reviews";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import {
  RiShieldCheckFill,
  RiMap2Line,
  RiImageLine,
  RiShieldKeyholeLine,
  RiMapPinLine,
  RiHeartLine,
  RiHeartFill,
  RiArrowLeftLine,
} from "@remixicon/react";
import { toast } from "sonner";

export interface RoomDetailProps {
  id: string;
}

export function RoomDetail({ id }: RoomDetailProps) {
  const router = useRouter();
  const { status, role, firebaseUser } = useAuth();

  const {
    data: property,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery<PropertyPublic, unknown>({
    // isFavorite is only returned to signed-in callers, so key by user and wait
    // until Firebase has restored the session before fetching.
    queryKey: ["property", id, firebaseUser?.uid ?? "guest"],
    queryFn: async () => {
      return await getProperty(id);
    },
    enabled: status !== "loading",
  });

  const [showMap, setShowMap] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const favoriteMutation = useFavoriteMutation();

  if (isPending || status === "loading") {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-4">
              <Skeleton className="aspect-16/9 w-full rounded-2xl" />
              <Skeleton className="h-10 w-3/4" />
              <Skeleton className="h-6 w-1/2" />
            </div>
            <div className="lg:col-span-4">
              <Skeleton className="h-80 w-full rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    if (isApiError(error) && error.status === 404) {
      return (
        <div className="mx-auto max-w-2xl px-4 py-20 text-center">
          <h1 className="font-heading text-title font-bold text-ink">
            This room is no longer listed.
          </h1>
          <p className="mt-3 text-body text-muted-ink">
            The property may have been filled, paused, or withdrawn by the owner.
          </p>
          <div className="mt-6">
            <Link href="/rooms" className={buttonVariants({ variant: "default" })}>
              Browse rooms
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <ErrorState
          title="Could not load room details"
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!property) return null;

  const point = propertyPoint(property);
  const images = (property.images ?? []).filter((image) => !isSeedSwatch(image.url));
  const activeImage = images[selectedPhotoIndex] || images[0];
  const isMutatingThisProperty =
    favoriteMutation.isPending &&
    favoriteMutation.variables?.propertyId === property.id;
  const saved = isMutatingThisProperty
    ? favoriteMutation.variables.nextSaved
    : (property.isFavorite ?? false);

  const handleToggleFavorite = () => {
    if (status !== "signed-in") {
      router.push(`/login?next=/rooms/${id}`);
      return;
    }
    if (role === "owner") {
      toast.error("Owner accounts cannot save rooms.");
      return;
    }

    favoriteMutation.mutate({
      propertyId: property.id,
      nextSaved: !saved,
    });
  };

  const isOwnerVerified = property.owner?.ownerBadge?.verified;
  const resolvedCity = cityName(
    property.address.citySlug || property.address.city
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      {/* Back button */}
      <div className="mb-4">
        <button
          type="button"
          onClick={() => {
            if (window.history.length > 1) {
              router.back();
            } else {
              router.push("/rooms");
            }
          }}
          className="inline-flex min-h-9 items-center gap-1.5 text-caption font-medium text-muted-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-ballpoint cursor-pointer"
        >
          <RiArrowLeftLine className="size-4" />
          <span>Back to results</span>
        </button>
      </div>

      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="min-w-0 wrap-anywhere">
          <h1 className="font-heading text-title font-semibold leading-tight tracking-tight text-ink sm:text-display">
            {property.title}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
            <p className="flex items-center gap-1.5 text-muted-ink">
              <RiMapPinLine className="size-4 shrink-0" aria-hidden="true" />
              {property.address.locality}, {resolvedCity}
            </p>
            {point && (
              <button
                type="button"
                aria-pressed={showMap}
                onClick={() => setShowMap(!showMap)}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 text-sm font-semibold text-ballpoint underline underline-offset-4 hover:text-ink"
              >
                {showMap ? (
                  <RiImageLine className="size-4" aria-hidden="true" />
                ) : (
                  <RiMap2Line className="size-4" aria-hidden="true" />
                )}
                {showMap ? "Show photos" : "View on map"}
              </button>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={handleToggleFavorite}
          disabled={isMutatingThisProperty}
          aria-pressed={saved}
          aria-label={saved ? "Remove from saved" : "Save room"}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-hairline bg-card text-ink hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
        >
          {saved ? (
            <RiHeartFill className="size-5 text-destructive" aria-hidden="true" />
          ) : (
            <RiHeartLine className="size-5" aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="min-w-0 space-y-6 lg:col-span-8">
          {showMap && point ? (
            <PropertyMap property={property} />
          ) : (
            <div className="space-y-3">
              <div className="relative aspect-16/9 w-full overflow-hidden rounded-2xl border border-hairline bg-card">
                <RoomPhoto
                  src={activeImage?.url}
                  alt={`${property.title} photo ${selectedPhotoIndex + 1} of ${images.length || 1}`}
                  roomType={property.roomType}
                  fill
                  priority
                />
              </div>

              {images.length > 1 && (
                <div className="flex items-center gap-3 overflow-x-auto p-1">
                  {images.map((img, idx) => (
                    <button
                      key={img.url || idx}
                      type="button"
                      onClick={() => setSelectedPhotoIndex(idx)}
                      aria-label={`View photo ${idx + 1} of ${images.length}`}
                      aria-pressed={idx === selectedPhotoIndex}
                      className={`relative aspect-4/3 w-20 shrink-0 cursor-pointer overflow-hidden rounded-lg border transition-colors ${
                        idx === selectedPhotoIndex
                          ? "border-ballpoint ring-2 ring-ballpoint/30"
                          : "border-hairline hover:border-muted-ink"
                      }`}
                    >
                      <RoomPhoto
                        src={img.url}
                        alt={`${property.title} thumbnail ${idx + 1}`}
                        roomType={property.roomType}
                        fill
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 lg:hidden">
            <p className="text-caption text-muted-ink">
              <span className="font-heading text-2xl font-bold tracking-tight text-ink">
                {formatRupees(property.rentPaise)}
              </span>{" "}
              /month
            </p>
            {role !== "owner" && (
              <a
                href="#booking"
                className={cn(buttonVariants({ variant: "sun" }), "h-11 px-5")}
              >
                Booking options
              </a>
            )}
          </div>

          <div className="lg:hidden"><Negotiate id={property.id} rent={property.rentPaise} /></div>
          {/* Location Privacy Notice / Revealed Address */}
          {property.addressRevealed && property.address.line1 ? (
            <section
              aria-label="Exact property address"
              className="rounded-xl border border-[var(--mint-slip-border)] bg-mint-slip p-4 text-[var(--mint-slip-ink)] space-y-1"
            >
              <div className="flex items-center gap-2 font-semibold text-body">
                <RiMapPinLine className="size-4 shrink-0" aria-hidden="true" />
                <span>Exact address unlocked</span>
              </div>
              <p className="text-caption">
                {property.address.line1}
                {property.address.line2 ? `, ${property.address.line2}` : ""},{" "}
                {property.address.locality}, {resolvedCity}{" "}
                {property.address.pincode}
              </p>
              {validPoint(property.exactLocation) && (
                <p className="text-xs opacity-90 tabular-nums">
                  Coordinates: {property.exactLocation.lat.toFixed(4)},{" "}
                  {property.exactLocation.lng.toFixed(4)}
                </p>
              )}
            </section>
          ) : (
            <div
              role="note"
              className="flex items-start gap-3 rounded-xl bg-sun/15 p-4 text-ink"
            >
              <RiShieldKeyholeLine
                className="size-5 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-0.5 text-caption">
                <p className="font-semibold">
                  Approximate area shown for owner &amp; resident privacy
                </p>
                <p>
                  Exact street address and pin coordinates unlock automatically
                  once your booking is approved or your tour is confirmed.
                </p>
              </div>
            </div>
          )}

          {/* Owner Block */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-card p-4 wrap-anywhere">
            <div>
              <span className="text-caption text-muted-ink">Listed by owner</span>
              <p className="font-heading text-lead font-semibold tracking-tight text-ink">
                {property.owner?.displayName || "Owner"}
              </p>
            </div>
            {isOwnerVerified && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--mint-slip-border)] bg-mint-slip px-2.5 py-1 text-caption font-semibold text-[var(--mint-slip-ink)]">
                <RiShieldCheckFill className="size-4 text-[var(--jade-accent)]" aria-hidden="true" />
                <span>Verified owner</span>
              </span>
            )}
          </div>

          {/* Rent & Bills */}
          <div className="space-y-2 border-t border-hairline pt-6">
            <h2 className="font-heading text-lead font-semibold tracking-tight text-ink">
              Rent & charges
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div>
                <span className="text-caption text-muted-ink">Monthly rent</span>
                <p className="text-lead font-bold text-ink">
                  {formatRupees(property.rentPaise)}
                </p>
              </div>
              <div>
                <span className="text-caption text-muted-ink">Security deposit</span>
                <p className="text-lead font-bold text-ink">
                  {property.depositPaise ? formatRupees(property.depositPaise) : "None"}
                </p>
              </div>
              {property.maintenancePaise !== undefined && property.maintenancePaise > 0 && (
                <div>
                  <span className="text-caption text-muted-ink">Maintenance</span>
                  <p className="text-lead font-bold text-ink">
                    {formatRupees(property.maintenancePaise)}
                  </p>
                </div>
              )}
            </div>

            {property.billsIncluded && property.billsIncluded.length > 0 && (
              <p className="text-caption text-muted-ink mt-2">
                Bills included: {property.billsIncluded.join(", ")}
              </p>
            )}
          </div>

          {/* Facts list as DL */}
          <div className="border-t border-hairline pt-6 space-y-3">
            <h2 className="font-heading text-lead font-semibold tracking-tight text-ink">
              Overview
            </h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 text-caption">
              <div>
                <dt className="text-muted-ink">Room type</dt>
                <dd className="font-medium text-ink mt-0.5">
                  {formatRoomType(property.roomType)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-ink">Tenancy</dt>
                <dd className="font-medium text-ink mt-0.5">
                  {property.tenancyType === "per_bed" ? "Per bed" : "Whole unit"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-ink">Gender policy</dt>
                <dd className="font-medium text-ink mt-0.5">
                  {formatGenderPolicy(property.genderPolicy)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-ink">Availability</dt>
                <dd className="font-medium text-ink mt-0.5">
                  {property.availableSlots} of {property.capacity} free
                </dd>
              </div>
              <div>
                <dt className="text-muted-ink">Available from</dt>
                <dd className="font-medium text-ink mt-0.5">
                  {property.availableFrom ? formatDate(property.availableFrom) : "Immediate"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-ink">Minimum stay</dt>
                <dd className="font-medium text-ink mt-0.5">
                  {property.minStayMonths} {property.minStayMonths === 1 ? "month" : "months"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-ink">Notice period</dt>
                <dd className="font-medium text-ink mt-0.5">
                  {property.noticePeriodDays} days
                </dd>
              </div>
              <div>
                <dt className="text-muted-ink">Food</dt>
                <dd className="font-medium text-ink mt-0.5">
                  {formatFood(property.foodIncluded)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Amenities */}
          {property.amenities && property.amenities.length > 0 && (
            <div className="border-t border-hairline pt-6 space-y-3">
              <h2 className="font-heading text-lead font-semibold tracking-tight text-ink">
                Amenities
              </h2>
              <ul className="flex flex-wrap gap-2">
                {property.amenities.map((am) => (
                  <li
                    key={am}
                    className="rounded-full border border-hairline bg-card px-3 py-1.5 text-caption font-medium text-ink"
                  >
                    {formatAmenity(am)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* House Rules */}
          {property.houseRules && (
            <div className="border-t border-hairline pt-6 space-y-3">
              <h2 className="font-heading text-lead font-semibold tracking-tight text-ink">
                House rules
              </h2>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 text-caption">
                <div>
                  <dt className="text-muted-ink">Smoking</dt>
                  <dd className="font-medium text-ink">
                    {property.houseRules.smoking ? "Allowed" : "Not allowed"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-ink">Drinking</dt>
                  <dd className="font-medium text-ink">
                    {property.houseRules.drinking ? "Allowed" : "Not allowed"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-ink">Pets</dt>
                  <dd className="font-medium text-ink">
                    {property.houseRules.pets ? "Allowed" : "Not allowed"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-ink">Visitors</dt>
                  <dd className="font-medium text-ink">
                    {property.houseRules.visitors ? "Allowed" : "Not allowed"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-ink">Food preference</dt>
                  <dd className="font-medium text-ink">
                    {property.houseRules.nonVeg ? "Non-veg allowed" : "Veg only"}
                  </dd>
                </div>
                {property.houseRules.curfew && (
                  <div>
                    <dt className="text-muted-ink">Curfew</dt>
                    <dd className="font-medium text-ink">
                      {property.houseRules.curfew}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          {/* Nearby places */}
          {property.nearby && property.nearby.length > 0 && (
            <div className="border-t border-hairline pt-6 space-y-3">
              <h2 className="font-heading text-lead font-semibold tracking-tight text-ink">
                Nearby places
              </h2>
              <ul className="divide-y divide-hairline">
                {property.nearby.map((place, idx) => (
                  <li key={idx} className="py-2 flex items-center justify-between text-caption">
                    <span className="font-medium text-ink">{place.name}</span>
                    <span className="text-muted-ink">
                      {place.distanceKm} km ({place.kind})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Description */}
          {property.description && (
            <div className="border-t border-hairline pt-6 space-y-3">
              <h2 className="font-heading text-lead font-semibold tracking-tight text-ink">
                About this room
              </h2>
              <p className="text-body text-ink max-w-[70ch] whitespace-pre-line leading-relaxed">
                {property.description}
              </p>
            </div>
          )}

          {/* Tenant Reviews */}
          <RoomReviews propertyId={property.id} />
        </div>

        {/* Right Column: Sticky Apply Panel (cols 9-12) */}
        <section
          id="booking"
          aria-label="Booking options"
          className="min-w-0 scroll-mt-24 lg:sticky lg:top-24 lg:col-span-4"
        >
          <ApplyPanel property={property} />
        </section>
      </div>
    </div>
  );
}
