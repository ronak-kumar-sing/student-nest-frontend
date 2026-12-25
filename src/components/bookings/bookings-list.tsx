"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useRequireAuth } from "@/lib/auth/use-require-auth";
import { AccountError } from "@/components/states/account-error";
import {
  bookingAction,
  getBooking,
  getMyBookings,
  getTour,
  getTours,
  tourAction,
  type Booking,
  type Tour,
} from "@/lib/api";
import {
  formatCancellationReason,
  formatDate,
  formatDateTimeIst,
  formatRejectionReason,
  formatRupees,
} from "@/lib/api/format";
import { friendlyMessage } from "@/lib/api/errors";
import { StatusChip } from "@/components/handbill/status-chip";
import { LoadingState } from "@/components/states/loading-state";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  RiArrowRightLine,
  RiCalendarScheduleLine,
  RiExternalLinkLine,
  RiMailLine,
  RiMapPinLine,
  RiPhoneLine,
  RiTimeLine,
  RiVideoOnLine,
} from "@remixicon/react";

const STATUS_FILTERS = [
  { value: "all", label: "All applications" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "checked_in", label: "Checked in" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "withdrawn", label: "Withdrawn" },
];

const TOUR_STATUS_FILTERS = [
  { value: "all", label: "All tours" },
  { value: "requested", label: "Requested" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "declined", label: "Declined" },
  { value: "cancelled", label: "Cancelled" },
];

const CANCEL_REASONS = [
  { value: "changed_plans", label: "Changed plans" },
  { value: "found_another_place", label: "Found another place" },
  { value: "dates_changed", label: "Move-in dates changed" },
  { value: "price_disagreement", label: "Rent or deposit disagreement" },
  { value: "owner_unavailable", label: "Owner unavailable" },
  { value: "listing_issue", label: "Issue with listing" },
  { value: "safety_concern", label: "Safety concern" },
  { value: "other", label: "Other" },
];

export function BookingsList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { ready, wrongRole, accountError } = useRequireAuth("student");

  const activeTab = searchParams.get("tab") === "tours" ? "tours" : "applications";
  const currentStatus = searchParams.get("status") || "all";
  const currentTourStatus = searchParams.get("tourStatus") || "all";

  const [withdrawTarget, setWithdrawTarget] = useState<Booking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState("changed_plans");
  const [cancelNote, setCancelNote] = useState("");
  const [bookingDetailsMap, setBookingDetailsMap] = useState<Record<string, Booking>>({});
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);

  const [confirmTourTarget, setConfirmTourTarget] = useState<Tour | null>(null);
  const [selectedTourSlot, setSelectedTourSlot] = useState<string>("");
  const [cancelTourTarget, setCancelTourTarget] = useState<Tour | null>(null);
  const [tourCancelReason, setTourCancelReason] = useState("");
  const [tourDetailsMap, setTourDetailsMap] = useState<Record<string, Tour>>({});
  const [loadingTourDetailId, setLoadingTourDetailId] = useState<string | null>(null);

  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["bookings", "mine", currentStatus],
    queryFn: async () => {
      return await getMyBookings({
        status: currentStatus === "all" ? undefined : currentStatus,
      });
    },
    enabled: ready && !wrongRole && activeTab === "applications",
  });

  const {
    data: toursData,
    isLoading: isToursLoading,
    isError: isToursError,
    refetch: refetchTours,
  } = useQuery({
    queryKey: ["tours", "student", currentTourStatus],
    queryFn: async () => {
      return await getTours({
        role: "student",
        status: currentTourStatus === "all" ? undefined : currentTourStatus,
      });
    },
    enabled: ready && !wrongRole && activeTab === "tours",
  });

  const bookingActionMutation = useMutation({
    mutationFn: async ({
      booking,
      action,
      reason,
      note,
    }: {
      booking: Booking;
      action: "withdraw" | "cancel";
      reason?: string;
      note?: string;
    }) => {
      return await bookingAction(booking.id, { action, reason, note });
    },
    onSuccess: (updated, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
      void queryClient.invalidateQueries({
        queryKey: ["property", updated.propertyId],
      });
      setWithdrawTarget(null);
      setCancelTarget(null);
      setCancelNote("");
      toast.success(
        variables.action === "withdraw"
          ? "Application withdrawn"
          : "Booking cancelled"
      );
    },
    onError: (err) => {
      toast.error(friendlyMessage(err));
    },
  });

  const tourActionMutation = useMutation({
    mutationFn: async ({
      tour,
      action,
      slot,
      reason,
    }: {
      tour: Tour;
      action: "confirm" | "cancel";
      slot?: string;
      reason?: string;
    }) => {
      return await tourAction(tour.id, { action, slot, reason });
    },
    onSuccess: (_updated, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["tours"] });
      setConfirmTourTarget(null);
      setCancelTourTarget(null);
      setTourCancelReason("");
      toast.success(
        variables.action === "confirm" ? "Tour confirmed" : "Tour cancelled"
      );
    },
    onError: (err) => {
      toast.error(friendlyMessage(err));
    },
  });

  const handleTabChange = (nextTab: "applications" | "tours") => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextTab === "tours") {
      params.set("tab", "tours");
    } else {
      params.delete("tab");
    }
    router.replace(`/bookings${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const handleTabKeyDown = (
    e: React.KeyboardEvent,
    current: "applications" | "tours"
  ) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const next = current === "applications" ? "tours" : "applications";
      handleTabChange(next);
      document.getElementById(`bookings-tab-${next}`)?.focus();
    }
  };

  const handleFilterChange = (status: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (status === "all") {
      params.delete("status");
    } else {
      params.set("status", status);
    }
    router.push(`/bookings?${params.toString()}`);
  };

  const handleTourFilterChange = (status: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", "tours");
    if (status === "all") {
      params.delete("tourStatus");
    } else {
      params.set("tourStatus", status);
    }
    router.push(`/bookings?${params.toString()}`);
  };

  const handleLoadBookingDetails = async (bookingId: string) => {
    setLoadingDetailId(bookingId);
    try {
      const full = await getBooking(bookingId);
      setBookingDetailsMap((prev) => ({ ...prev, [bookingId]: full }));
    } catch (err) {
      toast.error(friendlyMessage(err));
    } finally {
      setLoadingDetailId(null);
    }
  };

  const handleLoadTourDetails = async (tourId: string) => {
    setLoadingTourDetailId(tourId);
    try {
      const full = await getTour(tourId);
      setTourDetailsMap((prev) => ({ ...prev, [tourId]: full }));
    } catch (err) {
      toast.error(friendlyMessage(err));
    } finally {
      setLoadingTourDetailId(null);
    }
  };

  if (accountError) {
    return <AccountError />;
  }

  if (wrongRole) {
    return (
      <div className="bg-card border border-border rounded-lg p-6 max-w-lg mx-auto text-center space-y-3">
        <h2 className="font-heading text-title font-semibold text-ink">
          Student account needed
        </h2>
        <p className="text-body text-muted-ink">
          Room bookings and applications are for student accounts.
        </p>
        <div className="pt-2">
          <Link
            href="/owner/listings"
            className="inline-flex items-center gap-1.5 text-body font-medium text-ballpoint hover:underline"
          >
            Go to your owner listings
            <RiArrowRightLine className="size-4" />
          </Link>
        </div>
      </div>
    );
  }

  if (!ready || (activeTab === "applications" && isLoading)) {
    return <LoadingState message="Loading your bookings..." />;
  }

  const items = data?.items ?? [];
  const tours = toursData?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="space-y-4 border-b border-border pb-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-heading text-title font-semibold text-ink">
              Your bookings
            </h1>
            <p className="text-body text-muted-ink mt-0.5">
              Track your room applications, tours, and unlocked owner contact details
            </p>
          </div>

          {activeTab === "applications" ? (
            <div className="flex items-center gap-2">
              <label htmlFor="status-filter" className="text-caption text-muted-ink shrink-0">
                Filter:
              </label>
              <select
                id="status-filter"
                value={currentStatus}
                onChange={(e) => handleFilterChange(e.target.value)}
                className="h-9 px-3 text-caption font-medium rounded-md bg-paper border border-[var(--control-border)] text-ink outline-none focus:border-ballpoint"
              >
                {STATUS_FILTERS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <label htmlFor="tour-status-filter" className="text-caption text-muted-ink shrink-0">
                Filter:
              </label>
              <select
                id="tour-status-filter"
                value={currentTourStatus}
                onChange={(e) => handleTourFilterChange(e.target.value)}
                className="h-9 px-3 text-caption font-medium rounded-md bg-paper border border-[var(--control-border)] text-ink outline-none focus:border-ballpoint"
              >
                {TOUR_STATUS_FILTERS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Booking sections"
          className="flex gap-6 border-t border-hairline pt-3"
        >
          <button
            type="button"
            role="tab"
            id="bookings-tab-applications"
            aria-selected={activeTab === "applications"}
            aria-controls="bookings-panel"
            tabIndex={activeTab === "applications" ? 0 : -1}
            onClick={() => handleTabChange("applications")}
            onKeyDown={(e) => handleTabKeyDown(e, "applications")}
            className={`pb-2 text-body font-medium border-b-2 transition-colors cursor-pointer ${
              activeTab === "applications"
                ? "border-ballpoint text-ink font-semibold"
                : "border-transparent text-muted-ink hover:text-ink"
            }`}
          >
            Applications
          </button>
          <button
            type="button"
            role="tab"
            id="bookings-tab-tours"
            aria-selected={activeTab === "tours"}
            aria-controls="bookings-panel"
            tabIndex={activeTab === "tours" ? 0 : -1}
            onClick={() => handleTabChange("tours")}
            onKeyDown={(e) => handleTabKeyDown(e, "tours")}
            className={`pb-2 text-body font-medium border-b-2 transition-colors cursor-pointer ${
              activeTab === "tours"
                ? "border-ballpoint text-ink font-semibold"
                : "border-transparent text-muted-ink hover:text-ink"
            }`}
          >
            Tours
          </button>
        </div>
      </div>

      <div
        id="bookings-panel"
        role="tabpanel"
        aria-labelledby={`bookings-tab-${activeTab}`}
      >
        {activeTab === "applications" ? (
          isError ? (
            <ErrorState
              title="Could not load applications"
              message="Could not reach Student Nest. Check your connection and try again."
              onRetry={() => refetch()}
            />
          ) : items.length === 0 ? (
            <EmptyState
              title="No applications found"
              body={
                currentStatus === "all"
                  ? "You have not applied for any rooms yet."
                  : `No applications with status "${currentStatus}".`
              }
              action={
                <Link
                  href="/rooms?city=indore"
                  className={buttonVariants({ variant: "default" })}
                >
                  Find a room in Indore
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {items.map((rawBooking) => {
                const booking = bookingDetailsMap[rawBooking.id] ?? rawBooking;
                const propertyId = booking.property?.id || booking.propertyId;
                const propertyTitle = booking.property?.title || "Room application";
                const locality = booking.property?.locality;
                const revealedAddress = booking.property?.address;
                const isApprovedLike =
                  booking.status === "approved" ||
                  booking.status === "checked_in" ||
                  booking.status === "completed";

                return (
                  <div
                    key={booking.id}
                    className="bg-card border border-border rounded-lg p-5 sm:p-6 space-y-4 shadow-sm"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
                      <div>
                        <Link
                          href={`/rooms/${propertyId}`}
                          className="font-heading text-lead font-semibold text-ink hover:text-ballpoint hover:underline"
                        >
                          {propertyTitle}
                        </Link>
                        {locality && (
                          <p className="text-caption text-muted-ink mt-0.5">
                            {locality}
                          </p>
                        )}
                      </div>
                      <div className="shrink-0">
                        <StatusChip status={booking.status} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-caption">
                      <div>
                        <span className="text-muted-ink block">Move-in date</span>
                        <span className="font-medium text-ink block mt-0.5">
                          {formatDate(booking.moveInDate)}
                        </span>
                      </div>

                      <div>
                        <span className="text-muted-ink block">Stay duration</span>
                        <span className="font-medium text-ink block mt-0.5">
                          {booking.durationMonths} months
                        </span>
                      </div>

                      <div>
                        <span className="text-muted-ink block">Agreed rent</span>
                        <span className="font-medium text-ink block mt-0.5">
                          {formatRupees(booking.agreedRentPaise)} / mo
                        </span>
                      </div>

                      <div>
                        <span className="text-muted-ink block">Occupants</span>
                        <span className="font-medium text-ink block mt-0.5">
                          {booking.occupants}{" "}
                          {booking.occupants === 1 ? "student" : "students"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                      <span>Deposit <strong>{formatRupees(booking.agreedDepositPaise)}</strong></span>
                    </div>

                    {booking.status === "pending" && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded border border-hairline bg-paper text-caption text-ink">
                        <div className="flex items-center gap-2">
                          <RiTimeLine className="size-4 shrink-0 text-ink" />
                          <span>
                            Awaiting owner response. Expires on{" "}
                            <strong>{formatDate(booking.expiresAt)}</strong>.
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setWithdrawTarget(booking)}
                          className="border-control-border text-ink hover:text-destructive hover:border-destructive/50 shrink-0"
                        >
                          Withdraw application
                        </Button>
                      </div>
                    )}

                    {isApprovedLike && (
                      <div className="p-4 rounded-md border border-[var(--mint-slip-border)] bg-mint-slip text-[var(--mint-slip-ink)] text-caption space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-semibold text-body">
                            {booking.status === "approved"
                              ? "Approved. Owner contact & exact address unlocked."
                              : "Stay details unlocked"}
                          </p>
                          {!booking.contact && (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              disabled={loadingDetailId === booking.id}
                              onClick={() => handleLoadBookingDetails(booking.id)}
                              className="border-current/40 text-inherit bg-transparent hover:bg-current/10"
                            >
                              {loadingDetailId === booking.id
                                ? "Loading..."
                                : "View contact & address"}
                            </Button>
                          )}
                        </div>

                        {booking.contact && (
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 pt-1">
                            <span className="font-medium">{booking.contact.name}</span>
                            {booking.contact.phone && (
                              <a
                                href={`tel:${booking.contact.phone}`}
                                className="flex items-center gap-1.5 underline underline-offset-2"
                              >
                                <RiPhoneLine className="size-4" />
                                {booking.contact.phone}
                              </a>
                            )}
                            {booking.contact.email && (
                              <a
                                href={`mailto:${booking.contact.email}`}
                                className="flex items-center gap-1.5 underline underline-offset-2"
                              >
                                <RiMailLine className="size-4" />
                                {booking.contact.email}
                              </a>
                            )}
                          </div>
                        )}

                        {revealedAddress?.line1 && (
                          <p className="flex items-start gap-1.5 pt-1">
                            <RiMapPinLine className="size-4 shrink-0 mt-0.5" />
                            <span>
                              {revealedAddress.line1}
                              {revealedAddress.line2 ? `, ${revealedAddress.line2}` : ""},{" "}
                              {revealedAddress.locality}, {revealedAddress.city}{" "}
                              {revealedAddress.pincode}
                            </span>
                          </p>
                        )}
                      </div>
                    )}

                    {booking.status === "approved" && (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <Link
                          href={`/checkout?booking=${encodeURIComponent(booking.id)}`}
                          className="inline-flex min-h-11 items-center rounded-full bg-sun px-4 text-sm font-semibold text-midnight hover:bg-[#ffda77]"
                        >
                          Try Razorpay · Test only
                        </Link>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setCancelReason("changed_plans");
                            setCancelNote("");
                            setCancelTarget(booking);
                          }}
                          className="border-destructive/40 text-destructive hover:bg-destructive/10"
                        >
                          Cancel booking
                        </Button>
                      </div>
                    )}

                    {booking.status === "rejected" && booking.rejection && (
                      <div className="p-3 rounded bg-destructive/10 border border-destructive/20 text-caption text-ink">
                        <span className="font-medium">Application not accepted:</span>{" "}
                        <span>{formatRejectionReason(booking.rejection.reason)}</span>
                        {booking.rejection.note && (
                          <p className="mt-1 text-muted-ink">
                            &ldquo;{booking.rejection.note}&rdquo;
                          </p>
                        )}
                      </div>
                    )}

                    {booking.status === "cancelled" && booking.cancellation && (
                      <div className="p-3 rounded bg-destructive/10 border border-destructive/20 text-caption text-ink">
                        <span className="font-medium">
                          Cancelled by {booking.cancellation.by}:
                        </span>{" "}
                        <span>
                          {formatCancellationReason(booking.cancellation.reason)}
                        </span>
                        {booking.cancellation.note && (
                          <p className="mt-1 text-muted-ink">
                            &ldquo;{booking.cancellation.note}&rdquo;
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between text-caption text-muted-ink pt-2 border-t border-border">
                      <span>Applied on {formatDate(booking.createdAt)}</span>
                      <Link
                        href={`/rooms/${propertyId}`}
                        className="text-ballpoint hover:underline font-medium inline-flex items-center gap-1"
                      >
                        View room listing
                        <RiArrowRightLine className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : isToursLoading ? (
          <LoadingState message="Loading your tours..." />
        ) : isToursError ? (
          <ErrorState
            title="Could not load tours"
            message="Could not reach Student Nest. Check your connection and try again."
            onRetry={() => refetchTours()}
          />
        ) : tours.length === 0 ? (
          <EmptyState
            title="No tours requested yet"
            body="Visit any room page and click Request tour to schedule an in-person or video visit."
            action={
              <Link
                href="/rooms?city=indore"
                className={buttonVariants({ variant: "default" })}
              >
                Browse rooms in Indore
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {tours.map((rawTour) => {
              const tour = tourDetailsMap[rawTour.id] ?? rawTour;
              const propertyId = tour.property?.id || tour.propertyId;
              const canConfirmCounterProposal =
                tour.status === "requested" && tour.proposedBy === "owner";
              const canCancel =
                tour.status === "requested" || tour.status === "confirmed";

              return (
                <div
                  key={tour.id}
                  className="bg-card border border-border rounded-lg p-5 sm:p-6 space-y-4 shadow-sm"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
                    <div>
                      <Link
                        href={`/rooms/${propertyId}`}
                        className="font-heading text-lead font-semibold text-ink hover:text-ballpoint hover:underline"
                      >
                        {tour.property?.title || "Room tour"}
                      </Link>
                      <p className="text-caption text-muted-ink mt-0.5 flex items-center gap-2">
                        <span>{tour.property?.locality}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          {tour.mode === "video" ? (
                            <>
                              <RiVideoOnLine className="size-3.5" />
                              Video tour
                            </>
                          ) : (
                            <>
                              <RiCalendarScheduleLine className="size-3.5" />
                              In-person visit
                            </>
                          )}
                        </span>
                      </p>
                    </div>
                    <StatusChip status={tour.status} />
                  </div>

                  {tour.status === "confirmed" && tour.scheduledAt ? (
                    <div className="p-4 rounded-md border border-[var(--mint-slip-border)] bg-mint-slip text-[var(--mint-slip-ink)] text-caption space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-body">
                          Confirmed for {formatDateTimeIst(tour.scheduledAt)}
                        </p>
                        {!tour.contact && (
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            disabled={loadingTourDetailId === tour.id}
                            onClick={() => handleLoadTourDetails(tour.id)}
                            className="border-current/40 text-inherit bg-transparent hover:bg-current/10"
                          >
                            {loadingTourDetailId === tour.id
                              ? "Loading..."
                              : tour.mode === "video"
                                ? "View video link & contact"
                                : "View address & contact"}
                          </Button>
                        )}
                      </div>

                      {tour.contact && (
                        <div className="flex flex-wrap items-center gap-4">
                          <span className="font-medium">{tour.contact.name}</span>
                          {tour.contact.phone && (
                            <a
                              href={`tel:${tour.contact.phone}`}
                              className="inline-flex items-center gap-1 underline underline-offset-2"
                            >
                              <RiPhoneLine className="size-4" />
                              {tour.contact.phone}
                            </a>
                          )}
                        </div>
                      )}

                      {tour.mode === "video" && tour.meetingLink && (
                        <a
                          href={tour.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-2"
                        >
                          Join video tour
                          <RiExternalLinkLine className="size-4" />
                        </a>
                      )}

                      {tour.mode === "in_person" &&
                        tour.property?.address?.line1 && (
                          <p className="flex items-start gap-1.5">
                            <RiMapPinLine className="size-4 shrink-0 mt-0.5" />
                            <span>
                              {tour.property.address.line1}
                              {tour.property.address.line2
                                ? `, ${tour.property.address.line2}`
                                : ""}
                              , {tour.property.address.locality},{" "}
                              {tour.property.address.city}{" "}
                              {tour.property.address.pincode}
                            </span>
                          </p>
                        )}
                    </div>
                  ) : (
                    <div className="space-y-1.5 text-caption">
                      <p className="text-muted-ink">
                        {tour.proposedBy === "owner"
                          ? "Owner proposed times:"
                          : "Proposed times:"}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {tour.proposedSlots.map((slot) => (
                          <span
                            key={slot}
                            className="rounded-sm border border-hairline bg-paper px-2.5 py-1 text-ink font-medium"
                          >
                            {formatDateTimeIst(slot)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {tour.note && (
                    <p className="text-caption text-muted-ink">
                      Note: &ldquo;{tour.note}&rdquo;
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
                    <span className="text-caption text-muted-ink">
                      Requested on {formatDate(tour.createdAt)}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {canConfirmCounterProposal && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setSelectedTourSlot(tour.proposedSlots[0] || "");
                            setConfirmTourTarget(tour);
                          }}
                        >
                          Choose time & confirm
                        </Button>
                      )}
                      {canCancel && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setTourCancelReason("");
                            setCancelTourTarget(tour);
                          }}
                          className="border-control-border text-ink hover:text-destructive"
                        >
                          Cancel tour
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Withdraw Pending Booking Dialog */}
      <Dialog
        open={Boolean(withdrawTarget)}
        onOpenChange={(open) => {
          if (!open) setWithdrawTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Withdraw application?</DialogTitle>
            <DialogDescription>
              You are about to withdraw your application for{" "}
              <strong>{withdrawTarget?.property?.title}</strong>. You can apply
              again later if slots remain open.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setWithdrawTarget(null)}
              disabled={bookingActionMutation.isPending}
            >
              Keep application
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={bookingActionMutation.isPending}
              onClick={() => {
                if (!withdrawTarget) return;
                bookingActionMutation.mutate({
                  booking: withdrawTarget,
                  action: "withdraw",
                });
              }}
            >
              {bookingActionMutation.isPending
                ? "Withdrawing..."
                : "Withdraw application"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Approved Booking Dialog */}
      <Dialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel approved booking?</DialogTitle>
            <DialogDescription>
              Cancelling frees up the slot for {cancelTarget?.property?.title}.
              Please share why you are cancelling.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!cancelTarget) return;
              bookingActionMutation.mutate({
                booking: cancelTarget,
                action: "cancel",
                reason: cancelReason,
                note: cancelNote.trim() || undefined,
              });
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="booking-cancel-reason" className="text-caption font-medium text-ink">
                Reason
              </Label>
              <select
                id="booking-cancel-reason"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                required
                className="h-9 w-full rounded-sm border border-control-border bg-paper px-3 text-caption text-ink focus-visible:outline-2 focus-visible:outline-ballpoint"
              >
                {CANCEL_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="booking-cancel-note" className="text-caption font-medium text-ink">
                Note for owner (optional)
              </Label>
              <Textarea
                id="booking-cancel-note"
                value={cancelNote}
                onChange={(e) => setCancelNote(e.target.value)}
                maxLength={300}
                placeholder="Any helpful context for the owner..."
                className="border-control-border text-caption min-h-20"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCancelTarget(null)}
                disabled={bookingActionMutation.isPending}
              >
                Keep booking
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={bookingActionMutation.isPending}
              >
                {bookingActionMutation.isPending
                  ? "Cancelling..."
                  : "Confirm cancellation"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Owner-Proposed Tour Slot Dialog */}
      <Dialog
        open={Boolean(confirmTourTarget)}
        onOpenChange={(open) => {
          if (!open) setConfirmTourTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm tour time</DialogTitle>
            <DialogDescription>
              Pick one of the owner&apos;s proposed times for{" "}
              {confirmTourTarget?.property?.title}.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!confirmTourTarget || !selectedTourSlot) return;
              tourActionMutation.mutate({
                tour: confirmTourTarget,
                action: "confirm",
                slot: selectedTourSlot,
              });
            }}
            className="space-y-4"
          >
            <fieldset className="space-y-2">
              <legend className="text-caption font-medium text-ink">
                Available slots
              </legend>
              <div className="space-y-2">
                {confirmTourTarget?.proposedSlots.map((slot) => (
                  <label
                    key={slot}
                    className="flex items-center gap-2.5 rounded-sm border border-control-border bg-paper p-2.5 text-caption text-ink cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="confirm-tour-slot"
                      value={slot}
                      checked={selectedTourSlot === slot}
                      onChange={() => setSelectedTourSlot(slot)}
                      className="accent-[var(--ballpoint)]"
                    />
                    <span>{formatDateTimeIst(slot)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmTourTarget(null)}
                disabled={tourActionMutation.isPending}
              >
                Back
              </Button>
              <Button
                type="submit"
                disabled={tourActionMutation.isPending || !selectedTourSlot}
              >
                {tourActionMutation.isPending ? "Confirming..." : "Confirm tour"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Cancel Tour Dialog */}
      <Dialog
        open={Boolean(cancelTourTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTourTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this tour?</DialogTitle>
            <DialogDescription>
              Cancel your tour request for {cancelTourTarget?.property?.title}.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!cancelTourTarget) return;
              tourActionMutation.mutate({
                tour: cancelTourTarget,
                action: "cancel",
                reason: tourCancelReason.trim() || undefined,
              });
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="tour-cancel-reason" className="text-caption font-medium text-ink">
                Reason (optional)
              </Label>
              <Textarea
                id="tour-cancel-reason"
                value={tourCancelReason}
                onChange={(e) => setTourCancelReason(e.target.value)}
                maxLength={200}
                placeholder="e.g. Schedule changed"
                className="border-control-border text-caption min-h-16"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCancelTourTarget(null)}
                disabled={tourActionMutation.isPending}
              >
                Keep tour
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={tourActionMutation.isPending}
              >
                {tourActionMutation.isPending ? "Cancelling..." : "Cancel tour"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
