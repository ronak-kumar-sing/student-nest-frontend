export function formatRupees(paise: number): string {
  const rupees = Math.round(paise / 100);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(rupees);
}

export const ROOM_TYPE_LABELS: Record<string, string> = {
  "1rk": "1 RK",
  "1bhk": "1 BHK",
  "2bhk": "2 BHK",
  "3bhk": "3 BHK",
  pg: "PG",
  hostel: "Hostel",
  shared_room: "Shared room",
};

export function formatRoomType(roomType: string): string {
  return ROOM_TYPE_LABELS[roomType] || roomType;
}

export const GENDER_POLICY_LABELS: Record<string, string> = {
  any: "Anyone",
  male_only: "Men only",
  female_only: "Women only",
};

export function formatGenderPolicy(policy: string): string {
  return GENDER_POLICY_LABELS[policy] || policy;
}

export const AMENITY_LABELS: Record<string, string> = {
  wifi: "Wi-Fi",
  ac: "AC",
  geyser: "Geyser",
  washing_machine: "Washing machine",
  fridge: "Refrigerator",
  tv: "TV",
  parking: "Parking",
  power_backup: "Power backup",
  lift: "Lift",
  cctv: "CCTV",
  security_guard: "Security guard",
  housekeeping: "Housekeeping",
  gym: "Gym",
  study_table: "Study table",
  attached_bathroom: "Attached bathroom",
  balcony: "Balcony",
  kitchen: "Kitchen",
};

export function formatAmenity(amenity: string): string {
  return AMENITY_LABELS[amenity] || amenity;
}

export const FOOD_LABELS: Record<string, string> = {
  none: "No food included",
  breakfast: "Breakfast included",
  two_meals: "2 meals included",
  three_meals: "3 meals included",
};

export function formatFood(food: string): string {
  return FOOD_LABELS[food] || food;
}

export const BOOKING_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
  expired: "Expired",
  cancelled: "Cancelled",
  checked_in: "Checked in",
  completed: "Completed",
};

export function formatBookingStatus(status: string): string {
  return BOOKING_STATUS_LABELS[status] || status;
}

export const PROPERTY_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  pending_review: "Under review",
  published: "Published",
  paused: "Paused",
  rejected: "Rejected",
  suspended: "Suspended",
  deleted: "Deleted",
};

export function formatPropertyStatus(status: string): string {
  return PROPERTY_STATUS_LABELS[status] || status;
}

export function formatDate(date: string | Date | number): string {
  if (!date) return "";
  const d = typeof date === "object" ? date : new Date(date);
  if (isNaN(d.getTime())) return String(date);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTimeIst(date: string | Date | number): string {
  if (!date) return "";
  const d = typeof date === "object" ? date : new Date(date);
  if (isNaN(d.getTime())) return String(date);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(d);
}

export const TOUR_STATUS_LABELS: Record<string, string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  declined: "Declined",
  no_show: "No show",
  expired: "Expired",
};

export function formatTourStatus(status: string): string {
  return TOUR_STATUS_LABELS[status] || status;
}

export const DOC_TYPE_LABELS: Record<string, string> = {
  aadhaar_masked: "Masked Aadhaar",
  pan: "PAN card",
  passport: "Passport",
  driving_licence: "Driving licence",
  voter_id: "Voter ID",
};

export function formatDocType(docType: string): string {
  return DOC_TYPE_LABELS[docType] || docType;
}

export const CANCELLATION_REASON_LABELS: Record<string, string> = {
  changed_plans: "Changed plans",
  found_another_place: "Found another place",
  dates_changed: "Move-in dates changed",
  price_disagreement: "Rent or deposit disagreement",
  owner_unavailable: "Owner unavailable",
  listing_issue: "Issue with listing",
  safety_concern: "Safety concern",
  other: "Other",
};

export function formatCancellationReason(reason: string): string {
  return CANCELLATION_REASON_LABELS[reason] || reason.replace(/_/g, " ");
}

export const REJECTION_REASON_LABELS: Record<string, string> = {
  room_filled: "Room already filled",
  dates_unsuitable: "Move-in dates unsuitable",
  profile_mismatch: "Profile mismatch",
  gender_policy: "Gender policy mismatch",
  listing_unavailable: "Listing unavailable",
  other: "Other",
};

export function formatRejectionReason(reason: string): string {
  return REJECTION_REASON_LABELS[reason] || reason.replace(/_/g, " ");
}

export function formatBpsPercent(bps: number | null | undefined, digits = 1): string {
  if (bps === null || bps === undefined || !Number.isFinite(bps)) {
    return "—";
  }
  return `${(bps / 100).toFixed(digits)}%`;
}

export function formatSignedBpsPercent(bps: number | null | undefined): string {
  if (bps === null || bps === undefined || !Number.isFinite(bps)) {
    return "—";
  }
  const pct = (bps / 100).toFixed(1);
  return bps > 0 ? `+${pct}%` : `${pct}%`;
}

export function formatDurationMins(mins: number | null | undefined): string {
  if (mins === null || mins === undefined || !Number.isFinite(mins)) {
    return "—";
  }
  const rounded = Math.round(mins);
  if (rounded < 60) {
    return `${rounded} min`;
  }
  const hours = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return rem === 0 ? `${hours} hr` : `${hours} hr ${rem} min`;
}

export function formatStayPeriod(from: string, to: string): string {
  const fmt = (iso: string) => {
    const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
    if (isNaN(d.getTime())) return iso;
    return new Intl.DateTimeFormat("en-IN", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(d);
  };
  return `Lived here ${fmt(from)} – ${fmt(to)}`;
}
