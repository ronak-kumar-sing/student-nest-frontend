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
  getOwnerBookings,
  getTour,
  getTours,
  tourAction,
  type BookingActionInput,
  type OwnerBooking,
  type Tour,
} from "@/lib/api";
import {
  formatCancellationReason,
  formatDate,
  formatDateTimeIst,
  formatRejectionReason,
  formatRoomType,
  formatRupees,
} from "@/lib/api/format";
import { friendlyMessage } from "@/lib/api/errors";
import { StatusChip } from "@/components/handbill/status-chip";
import { LoadingState } from "@/components/states/loading-state";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  RiCheckLine,
  RiExternalLinkLine,
  RiMailCheckLine,
  RiMailLine,
  RiPhoneLine,
  RiShieldCheckFill,
  RiVideoOnLine,
} from "@remixicon/react";

const BOOKING_STATUS_FILTERS = [
  { value: "all", label: "All requests" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "checked_in", label: "Checked in" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
  { value: "withdrawn", label: "Withdrawn" },
  { value: "expired", label: "Expired" },
];

const TOUR_STATUS_FILTERS = [
  { value: "all", label: "All tours" },
  { value: "requested", label: "Requested" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "declined", label: "Declined" },
  { value: "cancelled", label: "Cancelled" },
  { value: "no_show", label: "No show" },
];

const REJECT_REASONS = [
  { value: "room_filled", label: "Room already filled" },
  { value: "dates_unsuitable", label: "Move-in dates unsuitable" },
  { value: "profile_mismatch", label: "Profile mismatch" },
  { value: "gender_policy", label: "Gender policy mismatch" },
  { value: "other", label: "Other" },
];

const CANCEL_REASONS = [
  { value: "owner_unavailable", label: "Owner / room unavailable" },
  { value: "listing_issue", label: "Issue with listing" },
  { value: "dates_changed", label: "Dates changed" },
  { value: "price_disagreement", label: "Rent or deposit disagreement" },
  { value: "changed_plans", label: "Changed plans" },
  { value: "other", label: "Other" },
];

export function OwnerRequests() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { ready, wrongRole, accountError } = useRequireAuth("owner");

  const activeTab = searchParams.get("tab") === "tours" ? "tours" : "bookings";
  const bookingStatus = searchParams.get("status") || "all";
  const tourStatus = searchParams.get("tourStatus") || "all";

  // Booking dialogs state
  const [approveTarget, setApproveTarget] = useState<OwnerBooking | null>(null);
  const [approveRentRupees, setApproveRentRupees] = useState("");
  const [approveDepositRupees, setApproveDepositRupees] = useState("");
  const [approveNote, setApproveNote] = useState("");

  const [rejectTarget, setRejectTarget] = useState<OwnerBooking | null>(null);
  const [rejectReason, setRejectReason] = useState("room_filled");
  const [rejectNote, setRejectNote] = useState("");

  const [cancelTarget, setCancelTarget] = useState<OwnerBooking | null>(null);
  const [cancelReason, setCancelReason] = useState("owner_unavailable");
  const [cancelNote, setCancelNote] = useState("");

  const [bookingContactMap, setBookingContactMap] = useState<
    Record<string, NonNullable<OwnerBooking["contact"]>>
  >({});
  const [loadingContactId, setLoadingContactId] = useState<string | null>(null);

  // Tour dialogs state
  const [confirmTourTarget, setConfirmTourTarget] = useState<Tour | null>(null);
  const [selectedTourSlot, setSelectedTourSlot] = useState("");
  const [meetingLink, setMeetingLink] = useState("");

  const [declineTourTarget, setDeclineTourTarget] = useState<Tour | null>(null);
  const [declineReason, setDeclineReason] = useState("");

  const [tourDetailsMap, setTourDetailsMap] = useState<Record<string, Tour>>({});
  const [loadingTourId, setLoadingTourId] = useState<string | null>(null);

  const {
    data: bookingsData,
    isLoading: isBookingsLoading,
    isError: isBookingsError,
    refetch: refetchBookings,
  } = useQuery({
    queryKey: ["owners", "bookings", bookingStatus],
    queryFn: () =>
      getOwnerBookings({
        status: bookingStatus === "all" ? undefined : bookingStatus,
      }),
    enabled: ready && !wrongRole && activeTab === "bookings",
  });

  const {
    data: toursData,
    isLoading: isToursLoading,
    isError: isToursError,
    refetch: refetchTours,
  } = useQuery({
    queryKey: ["tours", "owner", tourStatus],
    queryFn: () =>
      getTours({
        role: "owner",
        status: tourStatus === "all" ? undefined : tourStatus,
      }),
    enabled: ready && !wrongRole && activeTab === "tours",
  });

  const bookingMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: BookingActionInput }) =>
      bookingAction(id, body),
    onSuccess: (updated, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["owners", "bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["properties", "mine"] });
      void queryClient.invalidateQueries({
        queryKey: ["property", updated.propertyId],
      });
      if (updated.contact) {
        setBookingContactMap((prev) => ({
          ...prev,
          [updated.id]: updated.contact!,
        }));
      }
      setApproveTarget(null);
      setRejectTarget(null);
      setCancelTarget(null);
      const msgs: Record<BookingActionInput["action"], string> = {
        approve: "Booking approved",
        reject: "Application rejected",
        check_in: "Student marked as checked in",
        complete: "Stay marked completed",
        cancel: "Booking cancelled",
        withdraw: "Application withdrawn",
      };
      toast.success(msgs[variables.body.action]);
    },
    onError: (err) => {
      toast.error(friendlyMessage(err));
    },
  });

  const tourMutation = useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: Parameters<typeof tourAction>[1];
    }) => tourAction(id, body),
    onSuccess: (_updated, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["tours", "owner"] });
      setConfirmTourTarget(null);
      setDeclineTourTarget(null);
      setMeetingLink("");
      setDeclineReason("");
      const msgs: Record<string, string> = {
        confirm: "Tour confirmed",
        decline: "Tour declined",
        cancel: "Tour cancelled",
        mark_no_show: "Marked as no-show",
      };
      toast.success(msgs[variables.body.action] || "Tour updated");
    },
    onError: (err) => {
      toast.error(friendlyMessage(err));
    },
  });

  const handleTabChange = (nextTab: "bookings" | "tours") => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextTab === "tours") {
      params.set("tab", "tours");
    } else {
      params.delete("tab");
    }
    router.replace(
      `/owner/requests${params.toString() ? `?${params.toString()}` : ""}`
    );
  };

  const handleTabKeyDown = (
    e: React.KeyboardEvent,
    current: "bookings" | "tours"
  ) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const next = current === "bookings" ? "tours" : "bookings";
      handleTabChange(next);
      document.getElementById(`owner-tab-${next}`)?.focus();
    }
  };

  const handleFetchContact = async (bookingId: string) => {
    setLoadingContactId(bookingId);
    try {
      const full = await getBooking(bookingId);
      if (full.contact) {
        setBookingContactMap((prev) => ({
          ...prev,
          [bookingId]: full.contact!,
        }));
      }
    } catch (err) {
      toast.error(friendlyMessage(err));
    } finally {
      setLoadingContactId(null);
    }
  };

  const handleFetchTourDetail = async (tourId: string) => {
    setLoadingTourId(tourId);
    try {
      const full = await getTour(tourId);
      setTourDetailsMap((prev) => ({ ...prev, [tourId]: full }));
    } catch (err) {
      toast.error(friendlyMessage(err));
    } finally {
      setLoadingTourId(null);
    }
  };

  if (accountError) {
    return <AccountError />;
  }

  if (wrongRole) {
    return (
      <div className="bg-card border border-border rounded-lg p-6 max-w-lg mx-auto text-center space-y-3">
        <h2 className="font-heading text-title font-semibold text-ink">
          Owner account needed
        </h2>
        <p className="text-body text-muted-ink">
          Booking requests and tour schedules are managed from owner accounts.
        </p>
        <div className="pt-2">
          <Link
            href="/rooms"
            className="inline-flex items-center gap-1.5 text-body font-medium text-ballpoint hover:underline"
          >
            Browse rooms as a student
            <RiArrowRightLine className="size-4" />
          </Link>
        </div>
      </div>
    );
  }

  if (!ready || (activeTab === "bookings" && isBookingsLoading)) {
    return <LoadingState message="Loading booking requests..." />;
  }

  const bookings = bookingsData?.items ?? [];
  const tours = toursData?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="space-y-4 border-b border-border pb-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-heading text-title font-semibold text-ink">
              Student requests
            </h1>
            <p className="text-body text-muted-ink mt-0.5">
              Review booking applications, check student verification signals, and
              manage tour visits
            </p>
          </div>

          {activeTab === "bookings" ? (
            <div className="flex items-center gap-2">
              <label
                htmlFor="owner-booking-filter"
                className="text-caption text-muted-ink shrink-0"
              >
                Filter:
              </label>
              <select
                id="owner-booking-filter"
                value={bookingStatus}
                onChange={(e) => {
                  const params = new URLSearchParams(searchParams.toString());
                  if (e.target.value === "all") params.delete("status");
                  else params.set("status", e.target.value);
                  router.push(`/owner/requests?${params.toString()}`);
                }}
                className="h-9 px-3 text-caption font-medium rounded-md bg-paper border border-control-border text-ink outline-none focus:border-ballpoint"
              >
                {BOOKING_STATUS_FILTERS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <label
                htmlFor="owner-tour-filter"
                className="text-caption text-muted-ink shrink-0"
              >
                Filter:
              </label>
              <select
                id="owner-tour-filter"
                value={tourStatus}
                onChange={(e) => {
                  const params = new URLSearchParams(searchParams.toString());
                  params.set("tab", "tours");
                  if (e.target.value === "all") params.delete("tourStatus");
                  else params.set("tourStatus", e.target.value);
                  router.push(`/owner/requests?${params.toString()}`);
                }}
                className="h-9 px-3 text-caption font-medium rounded-md bg-paper border border-control-border text-ink outline-none focus:border-ballpoint"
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
          aria-label="Request types"
          className="flex gap-6 border-t border-hairline pt-3"
        >
          <button
            type="button"
            role="tab"
            id="owner-tab-bookings"
            aria-selected={activeTab === "bookings"}
            aria-controls="owner-requests-panel"
            tabIndex={activeTab === "bookings" ? 0 : -1}
            onClick={() => handleTabChange("bookings")}
            onKeyDown={(e) => handleTabKeyDown(e, "bookings")}
            className={`pb-2 text-body font-medium border-b-2 transition-colors cursor-pointer ${
              activeTab === "bookings"
                ? "border-ballpoint text-ink font-semibold"
                : "border-transparent text-muted-ink hover:text-ink"
            }`}
          >
            Booking applications
          </button>
          <button
            type="button"
            role="tab"
            id="owner-tab-tours"
            aria-selected={activeTab === "tours"}
            aria-controls="owner-requests-panel"
            tabIndex={activeTab === "tours" ? 0 : -1}
            onClick={() => handleTabChange("tours")}
            onKeyDown={(e) => handleTabKeyDown(e, "tours")}
            className={`pb-2 text-body font-medium border-b-2 transition-colors cursor-pointer ${
              activeTab === "tours"
                ? "border-ballpoint text-ink font-semibold"
                : "border-transparent text-muted-ink hover:text-ink"
            }`}
          >
            Tour requests
          </button>
        </div>
      </div>

      <div
        id="owner-requests-panel"
        role="tabpanel"
        aria-labelledby={`owner-tab-${activeTab}`}
      >
        {activeTab === "bookings" ? (
          isBookingsError ? (
            <ErrorState
              title="Could not load booking requests"
              message="Could not reach Student Nest. Check your connection and try again."
              onRetry={() => refetchBookings()}
            />
          ) : bookings.length === 0 ? (
            <EmptyState
              title="No booking requests found"
              body={
                bookingStatus === "all"
                  ? "Applications from students for your published listings will appear here."
                  : `No applications with status "${bookingStatus}".`
              }
            />
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => {
                const contact = bookingContactMap[booking.id] ?? booking.contact;
                const busy =
                  bookingMutation.isPending &&
                  bookingMutation.variables?.id === booking.id;
                const isApprovedOrAfter =
                  booking.status === "approved" ||
                  booking.status === "checked_in" ||
                  booking.status === "completed";

                return (
                  <article
                    key={booking.id}
                    className="bg-card border border-border rounded-lg p-5 sm:p-6 space-y-4 shadow-sm"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-border pb-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="font-heading text-lead font-semibold text-ink">
                            {booking.student.displayName}
                          </h2>
                          <StatusChip status={booking.status} />
                        </div>
                        <p className="text-caption text-muted-ink">
                          Applied for{" "}
                          <Link
                            href={`/rooms/${booking.property?.id || booking.propertyId}`}
                            className="text-ballpoint font-medium hover:underline"
                          >
                            {booking.property?.title || "Listing"}
                          </Link>{" "}
                          ({formatRoomType(booking.property?.roomType || "")})
                        </p>
                      </div>

                      {/* Verification signals */}
                      <div className="flex flex-wrap items-center gap-2">
                        {booking.studentSignals.phoneVerified && (
                          <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium border border-[var(--mint-slip-border)] bg-mint-slip text-[var(--mint-slip-ink)]">
                            <RiShieldCheckFill
                              className="size-3.5 text-[var(--jade-accent)]"
                              aria-hidden="true"
                            />
                            Phone verified
                          </span>
                        )}
                        {booking.studentSignals.emailVerified && (
                          <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium border border-hairline bg-paper text-ink">
                            <RiMailCheckLine
                              className="size-3.5 text-ballpoint"
                              aria-hidden="true"
                            />
                            Email verified
                          </span>
                        )}
                        <span className="text-xs text-muted-ink">
                          {booking.studentSignals.completedBookings} completed{" "}
                          {booking.studentSignals.completedBookings === 1
                            ? "stay"
                            : "stays"}
                        </span>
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
                        <span className="text-muted-ink block">Duration</span>
                        <span className="font-medium text-ink block mt-0.5">
                          {booking.durationMonths} months (until{" "}
                          {formatDate(booking.endDate)})
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-ink block">Rent / Deposit</span>
                        <span className="font-medium text-ink block mt-0.5">
                          {formatRupees(booking.agreedRentPaise)} /{" "}
                          {formatRupees(booking.agreedDepositPaise)}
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

                    {booking.message && (
                      <div className="rounded-sm border border-hairline bg-paper p-3 text-caption text-ink">
                        <span className="text-muted-ink">Student message: </span>
                        &ldquo;{booking.message}&rdquo;
                      </div>
                    )}

                    {isApprovedOrAfter && (
                      <div className="rounded-sm border border-[var(--mint-slip-border)] bg-mint-slip p-3.5 text-caption text-[var(--mint-slip-ink)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        {contact ? (
                          <div className="flex flex-wrap items-center gap-4">
                            <span className="font-semibold">
                              Student contact ({contact.name}):
                            </span>
                            {contact.phone && (
                              <a
                                href={`tel:${contact.phone}`}
                                className="inline-flex items-center gap-1 underline underline-offset-2"
                              >
                                <RiPhoneLine className="size-4" />
                                {contact.phone}
                              </a>
                            )}
                            {contact.email && (
                              <a
                                href={`mailto:${contact.email}`}
                                className="inline-flex items-center gap-1 underline underline-offset-2"
                              >
                                <RiMailLine className="size-4" />
                                {contact.email}
                              </a>
                            )}
                          </div>
                        ) : (
                          <>
                            <span>
                              Student phone and email are available for approved
                              bookings.
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              disabled={loadingContactId === booking.id}
                              onClick={() => handleFetchContact(booking.id)}
                              className="border-current/40 text-inherit bg-transparent hover:bg-current/10 shrink-0"
                            >
                              {loadingContactId === booking.id
                                ? "Loading..."
                                : "View student contact"}
                            </Button>
                          </>
                        )}
                      </div>
                    )}

                    {booking.status === "rejected" && booking.rejection && (
                      <p className="text-caption text-muted-ink">
                        Rejected: {formatRejectionReason(booking.rejection.reason)}
                        {booking.rejection.note ? ` — "${booking.rejection.note}"` : ""}
                      </p>
                    )}

                    {booking.status === "cancelled" && booking.cancellation && (
                      <p className="text-caption text-muted-ink">
                        Cancelled by {booking.cancellation.by}:{" "}
                        {formatCancellationReason(booking.cancellation.reason)}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
                      <span className="text-caption text-muted-ink">
                        Requested {formatDate(booking.createdAt)} · Member since{" "}
                        {formatDate(booking.studentSignals.memberSince)}
                      </span>

                      <div className="flex flex-wrap items-center gap-2">
                        {booking.status === "pending" && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              disabled={busy}
                              onClick={() => {
                                setApproveRentRupees(
                                  String(Math.round(booking.agreedRentPaise / 100))
                                );
                                setApproveDepositRupees(
                                  String(
                                    Math.round(booking.agreedDepositPaise / 100)
                                  )
                                );
                                setApproveNote("");
                                setApproveTarget(booking);
                              }}
                              className="gap-1"
                            >
                              <RiCheckLine className="size-4" aria-hidden="true" />
                              Approve
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              onClick={() => {
                                setRejectReason("room_filled");
                                setRejectNote("");
                                setRejectTarget(booking);
                              }}
                              className="border-destructive/40 text-destructive hover:bg-destructive/10"
                            >
                              Reject
                            </Button>
                          </>
                        )}

                        {booking.status === "approved" && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                bookingMutation.mutate({
                                  id: booking.id,
                                  body: { action: "check_in" },
                                })
                              }
                            >
                              Mark checked in
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              onClick={() => {
                                setCancelReason("owner_unavailable");
                                setCancelNote("");
                                setCancelTarget(booking);
                              }}
                              className="border-destructive/40 text-destructive hover:bg-destructive/10"
                            >
                              Cancel booking
                            </Button>
                          </>
                        )}

                        {booking.status === "checked_in" && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              bookingMutation.mutate({
                                id: booking.id,
                                body: { action: "complete" },
                              })
                            }
                          >
                            Complete stay
                          </Button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : isToursLoading ? (
          <LoadingState message="Loading tour requests..." />
        ) : isToursError ? (
          <ErrorState
            title="Could not load tour requests"
            message="Could not reach Student Nest. Check your connection and try again."
            onRetry={() => refetchTours()}
          />
        ) : tours.length === 0 ? (
          <EmptyState
            title="No tour requests yet"
            body="When students ask to visit or take a video tour of your listings, they appear here."
          />
        ) : (
          <div className="space-y-4">
            {tours.map((rawTour) => {
              const tour = tourDetailsMap[rawTour.id] ?? rawTour;
              const busy =
                tourMutation.isPending &&
                tourMutation.variables?.id === tour.id;
              const canRespondToStudentProposal =
                tour.status === "requested" && tour.proposedBy === "student";
              const canCancel =
                tour.status === "requested" || tour.status === "confirmed";

              return (
                <article
                  key={tour.id}
                  className="bg-card border border-border rounded-lg p-5 sm:p-6 space-y-4 shadow-sm"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
                    <div>
                      <h2 className="font-heading text-lead font-semibold text-ink">
                        {tour.property?.title || "Room tour"}
                      </h2>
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
                    <div className="p-3.5 rounded-sm border border-[var(--mint-slip-border)] bg-mint-slip text-[var(--mint-slip-ink)] text-caption space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold">
                          Confirmed for {formatDateTimeIst(tour.scheduledAt)}
                        </p>
                        {!tour.contact && (
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            disabled={loadingTourId === tour.id}
                            onClick={() => handleFetchTourDetail(tour.id)}
                            className="border-current/40 text-inherit bg-transparent hover:bg-current/10"
                          >
                            {loadingTourId === tour.id
                              ? "Loading..."
                              : "View student contact"}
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
                          className="inline-flex items-center gap-1 underline underline-offset-2 font-medium"
                        >
                          Meeting link
                          <RiExternalLinkLine className="size-4" />
                        </a>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1.5 text-caption">
                      <p className="text-muted-ink">Proposed time slots:</p>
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
                      Requested {formatDate(tour.createdAt)}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {canRespondToStudentProposal && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() => {
                              setSelectedTourSlot(tour.proposedSlots[0] || "");
                              setMeetingLink("");
                              setConfirmTourTarget(tour);
                            }}
                          >
                            Confirm slot
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => {
                              setDeclineReason("");
                              setDeclineTourTarget(tour);
                            }}
                          >
                            Decline
                          </Button>
                        </>
                      )}

                      {tour.status === "confirmed" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            tourMutation.mutate({
                              id: tour.id,
                              body: { action: "mark_no_show" },
                            })
                          }
                        >
                          Mark no-show
                        </Button>
                      )}

                      {canCancel && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            tourMutation.mutate({
                              id: tour.id,
                              body: { action: "cancel" },
                            })
                          }
                          className="border-destructive/40 text-destructive hover:bg-destructive/10"
                        >
                          Cancel tour
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Approve Booking Dialog */}
      <Dialog
        open={Boolean(approveTarget)}
        onOpenChange={(open) => {
          if (!open) setApproveTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve application</DialogTitle>
            <DialogDescription>
              Approving reserves one slot for{" "}
              <strong>{approveTarget?.student.displayName}</strong> and reveals
              contact details and the exact property address.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!approveTarget) return;
              const rent = Number(approveRentRupees);
              const deposit = Number(approveDepositRupees);
              bookingMutation.mutate({
                id: approveTarget.id,
                body: {
                  action: "approve",
                  ...(Number.isFinite(rent) && rent > 0
                    ? { agreedRentPaise: Math.round(rent * 100) }
                    : {}),
                  ...(Number.isFinite(deposit) && deposit >= 0
                    ? { agreedDepositPaise: Math.round(deposit * 100) }
                    : {}),
                  ...(approveNote.trim() ? { note: approveNote.trim() } : {}),
                },
              });
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="approve-rent" className="text-caption font-medium text-ink">
                  Agreed monthly rent (₹)
                </Label>
                <Input
                  id="approve-rent"
                  type="number"
                  min={500}
                  value={approveRentRupees}
                  onChange={(e) => setApproveRentRupees(e.target.value)}
                  className="border-control-border"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="approve-deposit" className="text-caption font-medium text-ink">
                  Agreed deposit (₹)
                </Label>
                <Input
                  id="approve-deposit"
                  type="number"
                  min={0}
                  value={approveDepositRupees}
                  onChange={(e) => setApproveDepositRupees(e.target.value)}
                  className="border-control-border"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="approve-note" className="text-caption font-medium text-ink">
                Welcome note (optional)
              </Label>
              <Textarea
                id="approve-note"
                value={approveNote}
                onChange={(e) => setApproveNote(e.target.value)}
                maxLength={300}
                placeholder="Share move-in timing or gate instructions..."
                className="border-control-border min-h-20"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setApproveTarget(null)}
                disabled={bookingMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={bookingMutation.isPending}>
                {bookingMutation.isPending ? "Approving..." : "Confirm approval"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reject Booking Dialog */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject application</DialogTitle>
            <DialogDescription>
              Let {rejectTarget?.student.displayName} know why this application
              cannot be accepted.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!rejectTarget) return;
              bookingMutation.mutate({
                id: rejectTarget.id,
                body: {
                  action: "reject",
                  reason: rejectReason,
                  ...(rejectNote.trim() ? { note: rejectNote.trim() } : {}),
                },
              });
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="reject-reason" className="text-caption font-medium text-ink">
                Reason
              </Label>
              <select
                id="reject-reason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                required
                className="h-9 w-full rounded-sm border border-control-border bg-paper px-3 text-caption text-ink focus-visible:outline-2 focus-visible:outline-ballpoint"
              >
                {REJECT_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reject-note" className="text-caption font-medium text-ink">
                Note (optional)
              </Label>
              <Textarea
                id="reject-note"
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                maxLength={300}
                placeholder="Optional note for the student..."
                className="border-control-border min-h-20"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectTarget(null)}
                disabled={bookingMutation.isPending}
              >
                Back
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={bookingMutation.isPending}
              >
                {bookingMutation.isPending ? "Rejecting..." : "Reject application"}
              </Button>
            </DialogFooter>
          </form>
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
            <DialogTitle>Cancel approved booking</DialogTitle>
            <DialogDescription>
              Cancelling frees the slot and notifies{" "}
              {cancelTarget?.student.displayName}.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!cancelTarget) return;
              bookingMutation.mutate({
                id: cancelTarget.id,
                body: {
                  action: "cancel",
                  reason: cancelReason,
                  ...(cancelNote.trim() ? { note: cancelNote.trim() } : {}),
                },
              });
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="owner-cancel-reason" className="text-caption font-medium text-ink">
                Reason
              </Label>
              <select
                id="owner-cancel-reason"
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
              <Label htmlFor="owner-cancel-note" className="text-caption font-medium text-ink">
                Note (optional)
              </Label>
              <Textarea
                id="owner-cancel-note"
                value={cancelNote}
                onChange={(e) => setCancelNote(e.target.value)}
                maxLength={300}
                className="border-control-border min-h-20"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCancelTarget(null)}
                disabled={bookingMutation.isPending}
              >
                Keep booking
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={bookingMutation.isPending}
              >
                {bookingMutation.isPending
                  ? "Cancelling..."
                  : "Confirm cancellation"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Tour Dialog */}
      <Dialog
        open={Boolean(confirmTourTarget)}
        onOpenChange={(open) => {
          if (!open) setConfirmTourTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm tour slot</DialogTitle>
            <DialogDescription>
              Select one of the proposed times for{" "}
              {confirmTourTarget?.property?.title}.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!confirmTourTarget || !selectedTourSlot) return;
              tourMutation.mutate({
                id: confirmTourTarget.id,
                body: {
                  action: "confirm",
                  slot: selectedTourSlot,
                  ...(confirmTourTarget.mode === "video"
                    ? { meetingLink: meetingLink.trim() }
                    : {}),
                },
              });
            }}
            className="space-y-4"
          >
            <fieldset className="space-y-2">
              <legend className="text-caption font-medium text-ink">
                Choose a slot
              </legend>
              <div className="space-y-2">
                {confirmTourTarget?.proposedSlots.map((slot) => (
                  <label
                    key={slot}
                    className="flex items-center gap-2.5 rounded-sm border border-control-border bg-paper p-2.5 text-caption text-ink cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="owner-tour-slot"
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

            {confirmTourTarget?.mode === "video" && (
              <div className="space-y-1.5">
                <Label htmlFor="owner-tour-link" className="text-caption font-medium text-ink">
                  Video call link (Google Meet, Zoom, or WhatsApp)
                </Label>
                <Input
                  id="owner-tour-link"
                  type="url"
                  required
                  placeholder="https://meet.google.com/abc-defg-hij"
                  value={meetingLink}
                  onChange={(e) => setMeetingLink(e.target.value)}
                  className="border-control-border"
                />
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmTourTarget(null)}
                disabled={tourMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={tourMutation.isPending || !selectedTourSlot}
              >
                {tourMutation.isPending ? "Confirming..." : "Confirm tour"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Decline Tour Dialog */}
      <Dialog
        open={Boolean(declineTourTarget)}
        onOpenChange={(open) => {
          if (!open) setDeclineTourTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Decline tour request</DialogTitle>
            <DialogDescription>
              Optionally add a short reason for declining this tour request.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!declineTourTarget) return;
              tourMutation.mutate({
                id: declineTourTarget.id,
                body: {
                  action: "decline",
                  ...(declineReason.trim()
                    ? { reason: declineReason.trim() }
                    : {}),
                },
              });
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="owner-decline-reason" className="text-caption font-medium text-ink">
                Reason (optional)
              </Label>
              <Textarea
                id="owner-decline-reason"
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                maxLength={200}
                placeholder="e.g. Travelling on those dates"
                className="border-control-border min-h-16"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeclineTourTarget(null)}
                disabled={tourMutation.isPending}
              >
                Back
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={tourMutation.isPending}
              >
                {tourMutation.isPending ? "Declining..." : "Decline tour"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
