"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createTour, type PropertyPublic, type TourMode } from "@/lib/api";
import { friendlyMessage, isApiError } from "@/lib/api/errors";
import { formatDateTimeIst } from "@/lib/api/format";
import { Button, buttonVariants } from "@/components/ui/button";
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
  RiAddLine,
  RiCheckLine,
  RiCloseLine,
  RiErrorWarningLine,
} from "@remixicon/react";

export interface TourRequestDialogProps {
  property: PropertyPublic;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const HALF_HOUR_OPTIONS: Array<{ value: string; label: string }> = (() => {
  const opts: Array<{ value: string; label: string }> = [];
  for (let h = 8; h <= 20; h++) {
    for (const m of [0, 30]) {
      if (h === 20 && m === 30) continue;
      const hh = String(h).padStart(2, "0");
      const mm = String(m).padStart(2, "0");
      const hour12 = h % 12 === 0 ? 12 : h % 12;
      const ampm = h < 12 ? "AM" : "PM";
      opts.push({
        value: `${hh}:${mm}`,
        label: `${hour12}:${mm} ${ampm} IST`,
      });
    }
  }
  return opts;
})();

function istDateOffset(daysOffset: number): string {
  const target = new Date(Date.now() + daysOffset * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(target);
}

function buildIsoIstSlot(date: string, time: string): string {
  return `${date}T${time}:00+05:30`;
}

function isValidTourSlot(iso: string): boolean {
  const ms = Date.parse(iso);
  if (isNaN(ms)) return false;
  const now = Date.now();
  const minMs = now + 2 * 60 * 60 * 1000 + 60 * 1000;
  const maxMs = now + 30 * 24 * 60 * 60 * 1000 - 60 * 1000;
  return ms >= minMs && ms <= maxMs;
}

function makeKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `tour-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function TourRequestDialog({
  property,
  open,
  onOpenChange,
}: TourRequestDialogProps) {
  const queryClient = useQueryClient();
  const minDate = useMemo(() => istDateOffset(0), []);
  const tomorrowDate = useMemo(() => istDateOffset(1), []);
  const maxDate = useMemo(() => istDateOffset(29), []);

  const [mode, setMode] = useState<TourMode>("in_person");
  const [slotDate, setSlotDate] = useState(tomorrowDate);
  const [slotTime, setSlotTime] = useState("11:00");
  const [proposedSlots, setProposedSlots] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const idempotencyKeyRef = useRef<string>(makeKey());

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setErrorMsg(null);
      setSuccess(false);
    }
    onOpenChange(nextOpen);
  };

  const handleAddSlot = () => {
    setErrorMsg(null);
    if (!slotDate || !slotTime) {
      setErrorMsg("Choose a date and time first.");
      return;
    }
    const iso = buildIsoIstSlot(slotDate, slotTime);
    if (!isValidTourSlot(iso)) {
      setErrorMsg(
        "Tour times must be between 2 hours and 30 days from now."
      );
      return;
    }
    if (proposedSlots.includes(iso)) {
      setErrorMsg("That time slot is already added.");
      return;
    }
    if (proposedSlots.length >= 3) {
      setErrorMsg("You can propose up to 3 time slots.");
      return;
    }
    setProposedSlots((prev) => [...prev, iso]);
  };

  const handleRemoveSlot = (slot: string) => {
    setProposedSlots((prev) => prev.filter((s) => s !== slot));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    let slotsToSend = [...proposedSlots];
    if (slotsToSend.length === 0 && slotDate && slotTime) {
      const iso = buildIsoIstSlot(slotDate, slotTime);
      if (!isValidTourSlot(iso)) {
        setErrorMsg(
          "Choose a time slot between 2 hours and 30 days from now."
        );
        return;
      }
      slotsToSend = [iso];
    }

    if (slotsToSend.length === 0) {
      setErrorMsg("Add at least 1 proposed time slot.");
      return;
    }

    setSubmitting(true);
    try {
      await createTour(
        {
          propertyId: property.id,
          mode,
          proposedSlots: slotsToSend,
          note: note.trim() || undefined,
        },
        idempotencyKeyRef.current
      );
      idempotencyKeyRef.current = makeKey();
      await queryClient.invalidateQueries({ queryKey: ["tours"] });
      setSuccess(true);
      toast.success("Tour request sent");
    } catch (err) {
      if (isApiError(err) && err.status >= 400 && err.status < 500) {
        idempotencyKeyRef.current = makeKey();
      }
      setErrorMsg(friendlyMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-lead">
            Request a tour
          </DialogTitle>
          <DialogDescription>
            Propose 1 to 3 time slots on the hour or half hour (IST) for{" "}
            {property.title}.
          </DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="space-y-4">
            <div className="rounded-sm border border-[var(--mint-slip-border)] bg-mint-slip p-4 text-[var(--mint-slip-ink)] space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <RiCheckLine className="size-4" aria-hidden="true" />
                Tour request sent
              </p>
              <p className="text-caption">
                The owner can confirm one of your slots or suggest another time.
                Exact address or video link unlocks once confirmed.
              </p>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                Close
              </Button>
              <Link
                href="/bookings?tab=tours"
                onClick={() => handleOpenChange(false)}
                className={buttonVariants({ variant: "default" })}
              >
                View my tours
              </Link>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-sm border border-destructive/40 bg-destructive/10 p-3 text-caption text-ink"
              >
                <RiErrorWarningLine
                  className="size-4 text-destructive shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{errorMsg}</span>
              </div>
            )}

            <fieldset className="space-y-2">
              <legend className="text-caption font-medium text-ink">
                Tour format
              </legend>
              <div className="grid grid-cols-2 gap-2.5">
                <label
                  className={`flex items-start gap-2.5 rounded-sm border p-3 cursor-pointer transition-colors ${
                    mode === "in_person"
                      ? "border-ballpoint bg-ballpoint/10"
                      : "border-control-border bg-paper"
                  }`}
                >
                  <input
                    type="radio"
                    name="tour-mode"
                    value="in_person"
                    checked={mode === "in_person"}
                    onChange={() => setMode("in_person")}
                    className="mt-0.5 accent-[var(--ballpoint)]"
                  />
                  <div>
                    <span className="block text-caption font-semibold text-ink">
                      In-person visit
                    </span>
                    <span className="block text-xs text-muted-ink">
                      Visit the room directly
                    </span>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-2.5 rounded-sm border p-3 cursor-pointer transition-colors ${
                    mode === "video"
                      ? "border-ballpoint bg-ballpoint/10"
                      : "border-control-border bg-paper"
                  }`}
                >
                  <input
                    type="radio"
                    name="tour-mode"
                    value="video"
                    checked={mode === "video"}
                    onChange={() => setMode("video")}
                    className="mt-0.5 accent-[var(--ballpoint)]"
                  />
                  <div>
                    <span className="block text-caption font-semibold text-ink">
                      Video tour
                    </span>
                    <span className="block text-xs text-muted-ink">
                      Owner shares call link
                    </span>
                  </div>
                </label>
              </div>
            </fieldset>

            <div className="space-y-2">
              <p className="text-caption font-medium text-ink">
                Preferred dates and times (up to 3)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                <div className="sm:col-span-5 space-y-1">
                  <Label htmlFor="tour-slot-date" className="text-xs text-muted-ink">
                    Date
                  </Label>
                  <Input
                    id="tour-slot-date"
                    type="date"
                    min={minDate}
                    max={maxDate}
                    value={slotDate}
                    onChange={(e) => setSlotDate(e.target.value)}
                    className="border-control-border text-caption"
                  />
                </div>

                <div className="sm:col-span-4 space-y-1">
                  <Label htmlFor="tour-slot-time" className="text-xs text-muted-ink">
                    Time (IST)
                  </Label>
                  <select
                    id="tour-slot-time"
                    value={slotTime}
                    onChange={(e) => setSlotTime(e.target.value)}
                    className="h-9 w-full rounded-sm border border-control-border bg-background px-2.5 text-caption text-ink focus-visible:outline-2 focus-visible:outline-ballpoint"
                  >
                    {HALF_HOUR_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddSlot}
                    disabled={proposedSlots.length >= 3}
                    className="w-full h-9 gap-1 border-control-border"
                  >
                    <RiAddLine className="size-4" aria-hidden="true" />
                    Add slot
                  </Button>
                </div>
              </div>

              {proposedSlots.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {proposedSlots.map((slot) => (
                    <span
                      key={slot}
                      className="inline-flex items-center gap-1.5 rounded-sm border border-hairline bg-secondary px-2.5 py-1 text-caption text-ink"
                    >
                      <span>{formatDateTimeIst(slot)}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(slot)}
                        aria-label={`Remove ${formatDateTimeIst(slot)}`}
                        className="text-muted-ink hover:text-destructive cursor-pointer"
                      >
                        <RiCloseLine className="size-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-ink">
                  Selected slot ({formatDateTimeIst(buildIsoIstSlot(slotDate, slotTime))}) will be proposed, or click &ldquo;Add slot&rdquo; for multiple options.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tour-note" className="text-caption font-medium text-ink">
                Note for owner (optional)
              </Label>
              <Textarea
                id="tour-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={300}
                placeholder="e.g. Available after 4 PM on weekdays or Saturday morning."
                className="border-control-border text-caption min-h-20"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Sending request..." : "Send tour request"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
