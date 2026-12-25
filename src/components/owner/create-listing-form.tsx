"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createProperty,
  propertyAction,
  requestPropertyImageUploads,
  setPropertyImages,
  type Amenity,
  type CreatePropertyInput,
  type GenderPolicy,
  type ImageRef,
  type RoomType,
} from "@/lib/api";
import { friendlyMessage } from "@/lib/api/errors";
import { formatAmenity, formatRoomType } from "@/lib/api/format";
import { useAuth } from "@/lib/auth/auth-provider";
import { useRequireAuth } from "@/lib/auth/use-require-auth";
import { AccountError } from "@/components/states/account-error";
import { VALID_AMENITIES, VALID_ROOM_TYPES } from "@/lib/search-params";
import { OwnerKycSection } from "@/components/profile/owner-kyc-section";
import { LoadingState } from "@/components/states/loading-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  RiArrowLeftLine,
  RiDeleteBinLine,
  RiErrorWarningLine,
  RiShieldKeyholeLine,
  RiStarFill,
} from "@remixicon/react";

type BillOption = "electricity" | "water" | "wifi" | "gas";
type FoodPlan = CreatePropertyInput["foodIncluded"];
type AllowedImageMime = "image/jpeg" | "image/png" | "image/webp";

const BILL_OPTIONS: Array<{ value: BillOption; label: string }> = [
  { value: "electricity", label: "Electricity" },
  { value: "water", label: "Water" },
  { value: "wifi", label: "Wi-Fi" },
  { value: "gas", label: "Cooking gas" },
];

const COORDINATE_PRESETS = [
  {
    id: "indore_vijay_nagar",
    label: "Indore — Vijay Nagar (22.7532, 75.8937)",
    city: "Indore",
    state: "Madhya Pradesh",
    locality: "Vijay Nagar",
    pincode: "452010",
    lat: "22.7532",
    lng: "75.8937",
  },
  {
    id: "indore_bhanwar_kuan",
    label: "Indore — Bhanwar Kuan (22.6926, 75.8676)",
    city: "Indore",
    state: "Madhya Pradesh",
    locality: "Bhanwar Kuan",
    pincode: "452001",
    lat: "22.6926",
    lng: "75.8676",
  },
  {
    id: "bhopal_mp_nagar",
    label: "Bhopal — MP Nagar (23.2332, 77.4343)",
    city: "Bhopal",
    state: "Madhya Pradesh",
    locality: "MP Nagar",
    pincode: "462011",
    lat: "23.2332",
    lng: "77.4343",
  },
  {
    id: "pune_kothrud",
    label: "Pune — Kothrud (18.5074, 73.8077)",
    city: "Pune",
    state: "Maharashtra",
    locality: "Kothrud",
    pincode: "411038",
    lat: "18.5074",
    lng: "73.8077",
  },
  {
    id: "pune_viman_nagar",
    label: "Pune — Viman Nagar (18.5679, 73.9143)",
    city: "Pune",
    state: "Maharashtra",
    locality: "Viman Nagar",
    pincode: "411014",
    lat: "18.5679",
    lng: "73.9143",
  },
] as const;

const PER_BED_TYPES: RoomType[] = ["pg", "hostel", "shared_room"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function normalizeImageMime(file: File): AllowedImageMime | null {
  if (
    file.type === "image/jpeg" ||
    file.type === "image/png" ||
    file.type === "image/webp"
  ) {
    return file.type;
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return null;
}

function makeKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `prop-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

interface SelectedPhoto {
  id: string;
  file: File;
  mime: AllowedImageMime;
  previewUrl: string;
}

export function CreateListingForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { ready, wrongRole, accountError } = useRequireAuth("owner");
  const { me } = useAuth();

  const todayIso = useMemo(
    () =>
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date()),
    []
  );

  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [roomType, setRoomType] = useState<RoomType>("pg");
  const [tenancyType, setTenancyType] = useState<"whole_unit" | "per_bed">(
    "per_bed"
  );
  const [capacity, setCapacity] = useState("2");
  const [genderPolicy, setGenderPolicy] = useState<GenderPolicy>("any");
  const [rentRupees, setRentRupees] = useState("");
  const [depositRupees, setDepositRupees] = useState("");
  const [maintenanceRupees, setMaintenanceRupees] = useState("");
  const [billsIncluded, setBillsIncluded] = useState<BillOption[]>(["water"]);
  const [foodIncluded, setFoodIncluded] = useState<FoodPlan>("none");
  const [minStayMonths, setMinStayMonths] = useState("1");
  const [noticePeriodDays, setNoticePeriodDays] = useState("30");
  const [availableFrom, setAvailableFrom] = useState(todayIso);
  const [showWhenFull, setShowWhenFull] = useState(false);

  // Address & Coordinates
  const [presetId, setPresetId] = useState<string>("indore_vijay_nagar");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [locality, setLocality] = useState("Vijay Nagar");
  const [city, setCity] = useState("Indore");
  const [stateName, setStateName] = useState("Madhya Pradesh");
  const [pincode, setPincode] = useState("452010");
  const [lat, setLat] = useState("22.7532");
  const [lng, setLng] = useState("75.8937");

  // Amenities & House rules
  const [amenities, setAmenities] = useState<Amenity[]>(["wifi"]);
  const [smoking, setSmoking] = useState(false);
  const [drinking, setDrinking] = useState(false);
  const [pets, setPets] = useState(false);
  const [visitors, setVisitors] = useState(true);
  const [nonVeg, setNonVeg] = useState(true);
  const [curfew, setCurfew] = useState("");

  // Photos
  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
  const [coverIdx, setCoverIdx] = useState(0);

  // Submission state (preserved across retries if draft already created)
  const [createdPropertyId, setCreatedPropertyId] = useState<string | null>(
    null
  );
  const [uploadedImageRefs, setUploadedImageRefs] = useState<ImageRef[] | null>(
    null
  );
  const [submittingMode, setSubmittingMode] = useState<
    "draft" | "submit" | null
  >(null);
  const [formError, setFormError] = useState<string | null>(null);
  const idempotencyKeyRef = useRef<string>(makeKey());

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
          Switch to an owner account to create room listings.
        </p>
        <Link href="/rooms" className={buttonVariants({ variant: "default" })}>
          Browse rooms
        </Link>
      </div>
    );
  }

  if (!ready) {
    return <LoadingState message="Loading listing editor..." />;
  }

  const handleRoomTypeChange = (nextType: RoomType) => {
    setRoomType(nextType);
    const defaultTenancy = PER_BED_TYPES.includes(nextType)
      ? "per_bed"
      : "whole_unit";
    setTenancyType(defaultTenancy);
    if (defaultTenancy === "whole_unit") {
      setCapacity("1");
    }
  };

  const handleTenancyChange = (nextTenancy: "whole_unit" | "per_bed") => {
    setTenancyType(nextTenancy);
    if (nextTenancy === "whole_unit") {
      setCapacity("1");
    }
  };

  const handlePresetChange = (nextPresetId: string) => {
    setPresetId(nextPresetId);
    if (nextPresetId === "custom") return;
    const found = COORDINATE_PRESETS.find((p) => p.id === nextPresetId);
    if (found) {
      setCity(found.city);
      setStateName(found.state);
      setLocality(found.locality);
      setPincode(found.pincode);
      setLat(found.lat);
      setLng(found.lng);
    }
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const nextPhotos: SelectedPhoto[] = [];
    for (const file of files) {
      if (photos.length + nextPhotos.length >= 15) {
        setFormError("At most 15 photos can be uploaded per listing.");
        break;
      }
      const mime = normalizeImageMime(file);
      if (!mime) {
        setFormError(`${file.name}: only JPEG, PNG, or WebP images are supported.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setFormError(`${file.name}: file size must be 5 MB or less.`);
        continue;
      }
      nextPhotos.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        file,
        mime,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (nextPhotos.length > 0) {
      setPhotos((prev) => [...prev, ...nextPhotos]);
      setUploadedImageRefs(null);
    }
    e.target.value = "";
  };

  const handleRemovePhoto = (idx: number) => {
    setPhotos((prev) => {
      const target = prev[idx];
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      const remaining = prev.filter((_, i) => i !== idx);
      if (coverIdx >= remaining.length) {
        setCoverIdx(0);
      } else if (idx < coverIdx) {
        setCoverIdx((c) => Math.max(0, c - 1));
      }
      return remaining;
    });
    setUploadedImageRefs(null);
  };

  const toggleBill = (bill: BillOption) => {
    setBillsIncluded((prev) =>
      prev.includes(bill) ? prev.filter((b) => b !== bill) : [...prev, bill]
    );
  };

  const toggleAmenity = (am: Amenity) => {
    setAmenities((prev) =>
      prev.includes(am) ? prev.filter((a) => a !== am) : [...prev, am]
    );
  };

  const validateAndBuildPayload = (
    submitForReview: boolean
  ): CreatePropertyInput | null => {
    if (title.trim().length < 5) {
      setFormError("Enter a listing title (at least 5 characters).");
      return null;
    }
    if (submitForReview && description.trim().length < 15) {
      setFormError("Add a clear room description before submitting for review.");
      return null;
    }

    const rent = Number(rentRupees);
    if (!Number.isFinite(rent) || rent <= 0) {
      setFormError("Enter a valid monthly rent in rupees.");
      return null;
    }

    const deposit = depositRupees.trim() === "" ? 0 : Number(depositRupees);
    if (submitForReview && (depositRupees.trim() === "" || isNaN(deposit) || deposit < 0)) {
      setFormError("Enter security deposit in rupees (0 if none) before submitting.");
      return null;
    }

    const capNum = tenancyType === "whole_unit" ? 1 : Number(capacity);
    if (!Number.isInteger(capNum) || capNum < 1) {
      setFormError("Capacity must be at least 1.");
      return null;
    }

    if (!line1.trim() || !locality.trim() || !city.trim() || !stateName.trim()) {
      setFormError("Complete the street address, locality, city, and state.");
      return null;
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setFormError("Enter a valid 6-digit pincode.");
      return null;
    }

    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (
      !Number.isFinite(latNum) ||
      !Number.isFinite(lngNum) ||
      latNum < 6 ||
      latNum > 38 ||
      lngNum < 68 ||
      lngNum > 98
    ) {
      setFormError("Enter valid coordinates inside India (lat 6–38, lng 68–98).");
      return null;
    }

    if (submitForReview && photos.length < 3) {
      setFormError("Upload 3 to 15 room photos before submitting for review.");
      return null;
    }
    if (photos.length > 15) {
      setFormError("At most 15 photos are allowed.");
      return null;
    }

    const maint =
      maintenanceRupees.trim() !== "" ? Number(maintenanceRupees) : undefined;

    return {
      title: title.trim(),
      description: description.trim() || undefined,
      roomType,
      tenancyType,
      capacity: capNum,
      genderPolicy,
      rentPaise: Math.round(rent * 100),
      depositPaise: Math.round(Math.max(deposit, 0) * 100),
      ...(maint !== undefined && !isNaN(maint) && maint >= 0
        ? { maintenancePaise: Math.round(maint * 100) }
        : {}),
      billsIncluded,
      foodIncluded,
      address: {
        line1: line1.trim(),
        ...(line2.trim() ? { line2: line2.trim() } : {}),
        locality: locality.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
      },
      geo: { lat: latNum, lng: lngNum },
      amenities,
      houseRules: {
        smoking,
        drinking,
        pets,
        visitors,
        nonVeg,
        ...(curfew.trim() ? { curfew: curfew.trim() } : {}),
      },
      minStayMonths: Math.max(1, Number(minStayMonths) || 1),
      noticePeriodDays: Math.max(0, Number(noticePeriodDays) || 30),
      availableFrom: availableFrom || undefined,
      showWhenFull,
    };
  };

  const handleCreateOrSubmit = async (submitForReview: boolean) => {
    setFormError(null);
    const payload = validateAndBuildPayload(submitForReview);
    if (!payload) return;

    setSubmittingMode(submitForReview ? "submit" : "draft");
    try {
      let propertyId = createdPropertyId;
      if (!propertyId) {
        const created = await createProperty(payload, idempotencyKeyRef.current);
        propertyId = created.id;
        setCreatedPropertyId(propertyId);
        idempotencyKeyRef.current = makeKey();
      }

      if (photos.length > 0 && !uploadedImageRefs) {
        const uploadReq = photos.map((p) => ({
          contentType: p.mime,
          sizeBytes: p.file.size,
        }));
        const { uploads } = await requestPropertyImageUploads(propertyId, {
          files: uploadReq,
        });

        await Promise.all(
          uploads.map(async (slot, idx) => {
            const photo = photos[idx];
            if (!photo) return;
            const res = await fetch(slot.uploadUrl, {
              method: slot.method,
              headers: slot.headers,
              body: photo.file,
            });
            if (!res.ok) {
              throw new Error(`Failed to upload ${photo.file.name} (${res.status}).`);
            }
          })
        );

        const refs: ImageRef[] = uploads.map((slot, idx) => ({
          path: slot.path,
          order: idx,
          isCover: idx === coverIdx,
        }));
        await setPropertyImages(propertyId, refs);
        setUploadedImageRefs(refs);
      }

      if (submitForReview) {
        await propertyAction(propertyId, "submit");
        toast.success("Listing submitted for admin review");
      } else {
        toast.success("Draft listing saved");
      }

      await queryClient.invalidateQueries({ queryKey: ["properties", "mine"] });
      router.push("/owner/listings");
    } catch (err) {
      setFormError(friendlyMessage(err));
    } finally {
      setSubmittingMode(null);
    }
  };

  const kycApproved = me?.kycStatus === "approved";

  return (
    <div className="space-y-8">
      <div className="space-y-2 border-b border-border pb-4">
        <Link
          href="/owner/listings"
          className="inline-flex items-center gap-1.5 text-caption font-medium text-muted-ink hover:text-ink"
        >
          <RiArrowLeftLine className="size-4" />
          Back to your listings
        </Link>
        <h1 className="font-heading text-title font-bold text-ink">
          Add a new room listing
        </h1>
        <p className="text-body text-muted-ink">
          List directly for students with transparent pricing and verified photos.
        </p>
      </div>

      {me && !kycApproved && <OwnerKycSection me={me} variant="banner" />}

      {createdPropertyId && (
        <div
          role="status"
          className="rounded-sm border border-[var(--mint-slip-border)] bg-mint-slip p-4 text-[var(--mint-slip-ink)] text-caption"
        >
          Draft created (ID: <strong>{createdPropertyId}</strong>). Retrying will
          complete photo uploads and submission without duplicating this draft.
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-sm border border-destructive/40 bg-destructive/10 p-3.5 text-caption text-ink"
        >
          <RiErrorWarningLine
            className="size-4 text-destructive shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>{formError}</span>
        </div>
      )}

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void handleCreateOrSubmit(true);
        }}
        className="space-y-8"
      >
        {/* Section 1: Basics & Pricing */}
        <section className="rounded-sm border border-hairline bg-card p-5 sm:p-6 space-y-5">
          <h2 className="font-heading text-lead font-semibold text-ink">
            1. Room details &amp; pricing
          </h2>

          <div className="space-y-1.5">
            <Label htmlFor="listing-title" className="text-caption font-medium text-ink">
              Listing title
            </Label>
            <Input
              id="listing-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="e.g. Sunny single room near IIPS, Vijay Nagar"
              className="border-control-border"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="listing-desc" className="text-caption font-medium text-ink">
              Description
            </Label>
            <Textarea
              id="listing-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe room ventilation, furnishings, walking time to nearby colleges, and what is included."
              className="border-control-border min-h-24"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="listing-room-type" className="text-caption font-medium text-ink">
                Room type
              </Label>
              <select
                id="listing-room-type"
                value={roomType}
                onChange={(e) => handleRoomTypeChange(e.target.value as RoomType)}
                className="h-9 w-full rounded-sm border border-control-border bg-paper px-3 text-caption text-ink focus-visible:outline-2 focus-visible:outline-ballpoint"
              >
                {VALID_ROOM_TYPES.map((rt) => (
                  <option key={rt} value={rt}>
                    {formatRoomType(rt)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="listing-tenancy" className="text-caption font-medium text-ink">
                Tenancy model
              </Label>
              <select
                id="listing-tenancy"
                value={tenancyType}
                onChange={(e) =>
                  handleTenancyChange(
                    e.target.value as "whole_unit" | "per_bed"
                  )
                }
                className="h-9 w-full rounded-sm border border-control-border bg-paper px-3 text-caption text-ink focus-visible:outline-2 focus-visible:outline-ballpoint"
              >
                <option value="per_bed">Per bed</option>
                <option value="whole_unit">Whole unit</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="listing-capacity" className="text-caption font-medium text-ink">
                {tenancyType === "per_bed" ? "Total beds" : "Unit capacity"}
              </Label>
              <Input
                id="listing-capacity"
                type="number"
                min={1}
                max={20}
                disabled={tenancyType === "whole_unit"}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="border-control-border"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="listing-rent" className="text-caption font-medium text-ink">
                Monthly rent (₹)
              </Label>
              <Input
                id="listing-rent"
                type="number"
                min={500}
                required
                placeholder="8500"
                value={rentRupees}
                onChange={(e) => setRentRupees(e.target.value)}
                className="border-control-border"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="listing-deposit" className="text-caption font-medium text-ink">
                Security deposit (₹)
              </Label>
              <Input
                id="listing-deposit"
                type="number"
                min={0}
                placeholder="17000"
                value={depositRupees}
                onChange={(e) => setDepositRupees(e.target.value)}
                className="border-control-border"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="listing-maint" className="text-caption font-medium text-ink">
                Maintenance / mo (₹, optional)
              </Label>
              <Input
                id="listing-maint"
                type="number"
                min={0}
                placeholder="500"
                value={maintenanceRupees}
                onChange={(e) => setMaintenanceRupees(e.target.value)}
                className="border-control-border"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="listing-gender" className="text-caption font-medium text-ink">
                Gender policy
              </Label>
              <select
                id="listing-gender"
                value={genderPolicy}
                onChange={(e) => setGenderPolicy(e.target.value as GenderPolicy)}
                className="h-9 w-full rounded-sm border border-control-border bg-paper px-3 text-caption text-ink focus-visible:outline-2 focus-visible:outline-ballpoint"
              >
                <option value="any">Anyone welcome</option>
                <option value="male_only">Men only</option>
                <option value="female_only">Women only</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="listing-food" className="text-caption font-medium text-ink">
                Meals included
              </Label>
              <select
                id="listing-food"
                value={foodIncluded}
                onChange={(e) => setFoodIncluded(e.target.value as FoodPlan)}
                className="h-9 w-full rounded-sm border border-control-border bg-paper px-3 text-caption text-ink focus-visible:outline-2 focus-visible:outline-ballpoint"
              >
                <option value="none">No food included</option>
                <option value="breakfast">Breakfast</option>
                <option value="two_meals">2 meals</option>
                <option value="three_meals">3 meals</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="listing-min-stay" className="text-caption font-medium text-ink">
                Min stay (months)
              </Label>
              <Input
                id="listing-min-stay"
                type="number"
                min={1}
                max={24}
                value={minStayMonths}
                onChange={(e) => setMinStayMonths(e.target.value)}
                className="border-control-border"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="listing-available-from" className="text-caption font-medium text-ink">
                Available from
              </Label>
              <Input
                id="listing-available-from"
                type="date"
                value={availableFrom}
                onChange={(e) => setAvailableFrom(e.target.value)}
                className="border-control-border"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <fieldset className="space-y-2">
              <legend className="text-caption font-medium text-ink">
                Bills included in rent
              </legend>
              <div className="flex flex-wrap gap-4">
                {BILL_OPTIONS.map((b) => (
                  <label
                    key={b.value}
                    className="inline-flex items-center gap-2 text-caption text-ink cursor-pointer"
                  >
                    <Checkbox
                      checked={billsIncluded.includes(b.value)}
                      onCheckedChange={() => toggleBill(b.value)}
                    />
                    <span>{b.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid grid-cols-2 gap-4 items-end">
              <div className="space-y-1.5">
                <Label htmlFor="listing-notice" className="text-caption font-medium text-ink">
                  Notice period (days)
                </Label>
                <Input
                  id="listing-notice"
                  type="number"
                  min={0}
                  max={120}
                  value={noticePeriodDays}
                  onChange={(e) => setNoticePeriodDays(e.target.value)}
                  className="border-control-border"
                />
              </div>

              <label className="inline-flex items-center gap-2 pb-2 text-caption text-ink cursor-pointer">
                <Checkbox
                  checked={showWhenFull}
                  onCheckedChange={(checked) => setShowWhenFull(Boolean(checked))}
                />
                <span>Show when full</span>
              </label>
            </div>
          </div>
        </section>

        {/* Section 2: Address & Coordinates */}
        <section className="rounded-sm border border-hairline bg-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-heading text-lead font-semibold text-ink">
              2. Address &amp; location pin
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-ink">
              <RiShieldKeyholeLine className="size-4 text-ballpoint" aria-hidden="true" />
              Exact address &amp; pin stay private until booking approval or confirmed tour
            </span>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="listing-preset" className="text-caption font-medium text-ink">
              City &amp; area preset (Indore / Bhopal / Pune)
            </Label>
            <select
              id="listing-preset"
              value={presetId}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="h-9 w-full rounded-sm border border-control-border bg-paper px-3 text-caption text-ink focus-visible:outline-2 focus-visible:outline-ballpoint"
            >
              {COORDINATE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
              <option value="custom">Custom city or coordinates</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="listing-line1" className="text-caption font-medium text-ink">
                Street address (line 1 — private)
              </Label>
              <Input
                id="listing-line1"
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                required
                placeholder="12, Shanti Nagar, Near Gate 2"
                className="border-control-border"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="listing-line2" className="text-caption font-medium text-ink">
                Landmark / line 2 (optional — private)
              </Label>
              <Input
                id="listing-line2"
                value={line2}
                onChange={(e) => setLine2(e.target.value)}
                placeholder="Opp. City Mall"
                className="border-control-border"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="listing-locality" className="text-caption font-medium text-ink">
                Locality (public)
              </Label>
              <Input
                id="listing-locality"
                value={locality}
                onChange={(e) => {
                  setLocality(e.target.value);
                  setPresetId("custom");
                }}
                required
                className="border-control-border"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="listing-city" className="text-caption font-medium text-ink">
                City
              </Label>
              <Input
                id="listing-city"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setPresetId("custom");
                }}
                required
                className="border-control-border"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="listing-state" className="text-caption font-medium text-ink">
                State
              </Label>
              <Input
                id="listing-state"
                value={stateName}
                onChange={(e) => {
                  setStateName(e.target.value);
                  setPresetId("custom");
                }}
                required
                className="border-control-border"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="listing-pincode" className="text-caption font-medium text-ink">
                Pincode
              </Label>
              <Input
                id="listing-pincode"
                value={pincode}
                onChange={(e) => {
                  setPincode(e.target.value);
                  setPresetId("custom");
                }}
                maxLength={6}
                required
                className="border-control-border"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="listing-lat" className="text-caption font-medium text-ink">
                Exact latitude (private)
              </Label>
              <Input
                id="listing-lat"
                type="number"
                step="0.0001"
                value={lat}
                onChange={(e) => {
                  setLat(e.target.value);
                  setPresetId("custom");
                }}
                required
                className="border-control-border"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="listing-lng" className="text-caption font-medium text-ink">
                Exact longitude (private)
              </Label>
              <Input
                id="listing-lng"
                type="number"
                step="0.0001"
                value={lng}
                onChange={(e) => {
                  setLng(e.target.value);
                  setPresetId("custom");
                }}
                required
                className="border-control-border"
              />
            </div>
          </div>
        </section>

        {/* Section 3: Amenities & House Rules */}
        <section className="rounded-sm border border-hairline bg-card p-5 sm:p-6 space-y-5">
          <h2 className="font-heading text-lead font-semibold text-ink">
            3. Amenities &amp; house rules
          </h2>

          <fieldset className="space-y-2">
            <legend className="text-caption font-medium text-ink">
              Amenities available
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 pt-1">
              {VALID_AMENITIES.map((am) => (
                <label
                  key={am}
                  className="inline-flex items-center gap-2 text-caption text-ink cursor-pointer"
                >
                  <Checkbox
                    checked={amenities.includes(am)}
                    onCheckedChange={() => toggleAmenity(am)}
                  />
                  <span>{formatAmenity(am)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2 pt-2 border-t border-hairline">
            <legend className="text-caption font-medium text-ink">
              House rules
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-caption text-ink cursor-pointer">
                <Checkbox
                  checked={smoking}
                  onCheckedChange={(v) => setSmoking(Boolean(v))}
                />
                <span>Smoking allowed</span>
              </label>
              <label className="inline-flex items-center gap-2 text-caption text-ink cursor-pointer">
                <Checkbox
                  checked={drinking}
                  onCheckedChange={(v) => setDrinking(Boolean(v))}
                />
                <span>Drinking allowed</span>
              </label>
              <label className="inline-flex items-center gap-2 text-caption text-ink cursor-pointer">
                <Checkbox
                  checked={pets}
                  onCheckedChange={(v) => setPets(Boolean(v))}
                />
                <span>Pets allowed</span>
              </label>
              <label className="inline-flex items-center gap-2 text-caption text-ink cursor-pointer">
                <Checkbox
                  checked={visitors}
                  onCheckedChange={(v) => setVisitors(Boolean(v))}
                />
                <span>Visitors allowed</span>
              </label>
              <label className="inline-flex items-center gap-2 text-caption text-ink cursor-pointer">
                <Checkbox
                  checked={nonVeg}
                  onCheckedChange={(v) => setNonVeg(Boolean(v))}
                />
                <span>Non-veg allowed</span>
              </label>
            </div>
            <div className="max-w-xs pt-2 space-y-1.5">
              <Label htmlFor="listing-curfew" className="text-caption font-medium text-ink">
                Gate curfew (optional, 24h HH:mm)
              </Label>
              <Input
                id="listing-curfew"
                value={curfew}
                onChange={(e) => setCurfew(e.target.value)}
                placeholder="e.g. 22:30"
                className="border-control-border"
              />
            </div>
          </fieldset>
        </section>

        {/* Section 4: Photos */}
        <section className="rounded-sm border border-hairline bg-card p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-heading text-lead font-semibold text-ink">
              4. Room photos (3 to 15 photos to submit)
            </h2>
            <p className="text-caption text-muted-ink mt-0.5">
              JPEG, PNG, or WebP up to 5 MB each. Select one photo as the cover.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="listing-photos" className="text-caption font-medium text-ink">
              Choose photos ({photos.length}/15 selected)
            </Label>
            <Input
              id="listing-photos"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFilesSelected}
              className="border-control-border text-caption"
            />
          </div>

          {photos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-2">
              {photos.map((photo, idx) => {
                const isCover = idx === coverIdx;
                return (
                  <div
                    key={photo.id}
                    className={`rounded-sm border overflow-hidden bg-paper ${
                      isCover
                        ? "border-ballpoint ring-2 ring-ballpoint/30"
                        : "border-hairline"
                    }`}
                  >
                    <div className="relative aspect-4/3 bg-card">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.previewUrl}
                        alt={`Selected room photo ${idx + 1}`}
                        className="size-full object-cover"
                      />
                    </div>
                    <div className="p-2 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setCoverIdx(idx);
                          setUploadedImageRefs(null);
                        }}
                        className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
                          isCover ? "text-ballpoint" : "text-muted-ink hover:text-ink"
                        }`}
                      >
                        <RiStarFill className="size-3.5" aria-hidden="true" />
                        {isCover ? "Cover" : "Set cover"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="p-1 text-muted-ink hover:text-destructive cursor-pointer"
                      >
                        <RiDeleteBinLine className="size-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Submit Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-hairline">
          <Button
            type="button"
            variant="outline"
            disabled={submittingMode !== null || !kycApproved}
            onClick={() => void handleCreateOrSubmit(false)}
            className="w-full sm:w-auto border-control-border"
          >
            {submittingMode === "draft" ? "Saving draft..." : "Save as draft"}
          </Button>
          <Button
            type="submit"
            disabled={submittingMode !== null || !kycApproved}
            className="w-full sm:w-auto bg-ballpoint text-ballpoint-foreground font-semibold"
          >
            {submittingMode === "submit"
              ? "Uploading & submitting..."
              : "Create & submit for review"}
          </Button>
        </div>
      </form>
    </div>
  );
}
