import React from "react";
import { cn } from "@/lib/utils";
import type { BookingStatus, PropertyStatus, TourStatus } from "@/lib/api";

export type StatusChipTone = "marigold" | "pink" | "mint";

export interface StatusChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: BookingStatus | PropertyStatus | TourStatus | string;
  tone?: StatusChipTone;
  label?: string;
}

const STATUS_MAP: Record<string, { tone: StatusChipTone; label: string }> = {
  // Booking statuses
  pending: { tone: "marigold", label: "Pending" },
  approved: { tone: "mint", label: "Approved" },
  checked_in: { tone: "mint", label: "Checked in" },
  completed: { tone: "mint", label: "Completed" },
  rejected: { tone: "pink", label: "Rejected" },
  cancelled: { tone: "pink", label: "Cancelled" },
  withdrawn: { tone: "pink", label: "Withdrawn" },
  expired: { tone: "pink", label: "Expired" },

  // Tour statuses
  requested: { tone: "marigold", label: "Requested" },
  confirmed: { tone: "mint", label: "Confirmed" },
  declined: { tone: "pink", label: "Declined" },
  no_show: { tone: "pink", label: "No show" },

  // Property & verification statuses
  published: { tone: "mint", label: "Published" },
  pending_review: { tone: "marigold", label: "In review" },
  submitted: { tone: "marigold", label: "Submitted" },
  draft: { tone: "marigold", label: "Draft" },
  paused: { tone: "pink", label: "Paused" },
  suspended: { tone: "pink", label: "Suspended" },
  deleted: { tone: "pink", label: "Deleted" },
};

export function StatusChip({
  status,
  tone: overrideTone,
  label: overrideLabel,
  className,
  ...props
}: StatusChipProps) {
  const meta = STATUS_MAP[status.toLowerCase()] || {
    tone: "marigold" as StatusChipTone,
    label: status,
  };
  const tone = overrideTone || meta.tone;
  const label = overrideLabel || meta.label;

  const toneClasses: Record<StatusChipTone, string> = {
    marigold:
      "bg-marigold text-[var(--marigold-ink)] border-[var(--marigold-border)]",
    pink: "bg-pink-slip text-[var(--pink-slip-ink)] border-[var(--pink-slip-border)]",
    mint: "bg-mint-slip text-[var(--mint-slip-ink)] border-[var(--mint-slip-border)]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded text-caption font-medium border",
        toneClasses[tone],
        className
      )}
      {...props}
    >
      {label}
    </span>
  );
}
