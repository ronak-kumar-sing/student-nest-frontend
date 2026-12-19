"use client";

import React, { useMemo } from "react";
import {
  VALID_ROOM_TYPES,
  VALID_GENDER_POLICIES,
  VALID_AMENITIES,
  type RoomFilters,
  type SortOption,
} from "@/lib/search-params";
import { formatRoomType, formatAmenity } from "@/lib/api/format";
import type { SearchFacets } from "@/lib/api";
import { useCities } from "@/hooks/use-cities";
import { SearchSuggestInput } from "./search-suggest-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { SheetTitle } from "@/components/ui/sheet";

const selectClass =
  "h-11 w-full rounded-lg border border-control-border bg-card px-3 text-base text-ink focus-visible:outline-2 focus-visible:outline-ballpoint lg:text-sm";
const inputClass =
  "h-11 rounded-lg border-control-border bg-card text-base md:text-base lg:text-sm";

export interface FiltersFormProps {
  filters: RoomFilters;
  facets?: SearchFacets;
  onChange: (nextFilters: RoomFilters) => void;
  onClear: () => void;
  onCloseSheet?: () => void;
}

function toFacetMap(
  items?: Array<{ value: string; count: number }>
): Map<string, number> {
  const map = new Map<string, number>();
  if (!items) return map;
  for (const item of items) {
    map.set(item.value, item.count);
  }
  return map;
}

export function FiltersForm({
  filters,
  facets,
  onChange,
  onClear,
  onCloseSheet,
}: FiltersFormProps) {
  const { cities } = useCities(filters.city);
  // Both the sidebar and the open mobile sheet are mounted on small screens.
  const prefix = onCloseSheet ? "mobile-" : "";

  const roomTypeCounts = useMemo(
    () => toFacetMap(facets?.roomType),
    [facets?.roomType]
  );
  const genderCounts = useMemo(
    () => toFacetMap(facets?.genderPolicy),
    [facets?.genderPolicy]
  );
  const amenityCounts = useMemo(
    () => toFacetMap(facets?.amenities),
    [facets?.amenities]
  );

  const handleCityChange = (city: string) => {
    onChange({ ...filters, city });
  };

  const handleQueryChange = (q: string) => {
    onChange({ ...filters, q: q.trim() || undefined });
  };

  const handleMinRentChange = (val: string) => {
    const num = Number(val);
    onChange({
      ...filters,
      minRent: !isNaN(num) && num >= 0 && val !== "" ? num : undefined,
    });
  };

  const handleMaxRentChange = (val: string) => {
    const num = Number(val);
    onChange({
      ...filters,
      maxRent: !isNaN(num) && num >= 0 && val !== "" ? num : undefined,
    });
  };

  const handleRoomTypeToggle = (type: (typeof VALID_ROOM_TYPES)[number]) => {
    const next = filters.roomType.includes(type)
      ? filters.roomType.filter((t) => t !== type)
      : [...filters.roomType, type];
    onChange({ ...filters, roomType: next });
  };

  const handleGenderPolicyChange = (
    policy: (typeof VALID_GENDER_POLICIES)[number] | "all"
  ) => {
    onChange({
      ...filters,
      genderPolicy: policy === "all" ? undefined : policy,
    });
  };

  const handleTenancyToggle = (tenancy: "whole_unit" | "per_bed" | "all") => {
    onChange({
      ...filters,
      tenancyType: tenancy === "all" ? undefined : tenancy,
    });
  };

  const handleAmenityToggle = (amenity: (typeof VALID_AMENITIES)[number]) => {
    const next = filters.amenities.includes(amenity)
      ? filters.amenities.filter((a) => a !== amenity)
      : [...filters.amenities, amenity];
    onChange({ ...filters, amenities: next });
  };

  const handleSortChange = (sort: SortOption) => {
    onChange({ ...filters, sort });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onCloseSheet?.();
      }}
      className="space-y-5 text-body text-ink"
    >
      <div className="flex items-center justify-between border-b border-hairline pb-3 max-lg:pr-10">
        {onCloseSheet ? (
          <SheetTitle className="text-lead font-semibold tracking-tight">Filters</SheetTitle>
        ) : (
          <h2 className="font-heading text-lead font-semibold tracking-tight">Filters</h2>
        )}
        <button
          type="button"
          onClick={onClear}
          className="min-h-8 cursor-pointer text-caption font-medium text-ballpoint underline-offset-4 hover:underline"
        >
          Clear filters
        </button>
      </div>

      {/* City */}
      <div className="space-y-1.5">
        <label htmlFor={`${prefix}filter-city`} className="block text-caption font-semibold text-ink">
          City
        </label>
        <select
          id={`${prefix}filter-city`}
          value={filters.city}
          onChange={(e) => handleCityChange(e.target.value)}
          className={selectClass}
        >
          {cities.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Locality or College with suggest autocomplete */}
      <div className="space-y-1.5">
        <label htmlFor={`${prefix}filter-q`} className="block text-caption font-semibold text-ink">
          College or locality
        </label>
        <SearchSuggestInput
          id={`${prefix}filter-q`}
          name="q"
          city={filters.city}
          placeholder="e.g. IIPS or Vijay Nagar"
          value={filters.q || ""}
          onChange={handleQueryChange}
          className={inputClass}
        />
      </div>

      {/* Rent Budget */}
      <fieldset className="space-y-1.5">
        <legend className="block text-caption font-semibold text-ink">
          Monthly budget (₹)
        </legend>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor={`${prefix}filter-min-rent`} className="sr-only">
              Minimum rent per month
            </label>
            <Input
              id={`${prefix}filter-min-rent`}
              type="number"
              inputMode="numeric"
              placeholder="Min ₹"
              value={filters.minRent ?? ""}
              onChange={(e) => handleMinRentChange(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor={`${prefix}filter-max-rent`} className="sr-only">
              Maximum rent per month
            </label>
            <Input
              id={`${prefix}filter-max-rent`}
              type="number"
              inputMode="numeric"
              placeholder="Max ₹"
              value={filters.maxRent ?? ""}
              onChange={(e) => handleMaxRentChange(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </fieldset>

      {/* Sort */}
      <div className="space-y-1.5">
        <label htmlFor={`${prefix}filter-sort`} className="block text-caption font-semibold text-ink">
          Sort by
        </label>
        <select
          id={`${prefix}filter-sort`}
          value={filters.sort || "newest"}
          onChange={(e) => handleSortChange(e.target.value as SortOption)}
          className={selectClass}
        >
          {filters.q && <option value="relevance">Relevance</option>}
          <option value="newest">Newest</option>
          <option value="rent_asc">Rent: low to high</option>
          <option value="rent_desc">Rent: high to low</option>
          <option value="rating">Rating</option>
        </select>
      </div>

      {/* Room Type */}
      <fieldset className="space-y-2">
        <legend className="block text-caption font-semibold text-ink">Room type</legend>
        <div className="space-y-1.5">
          {VALID_ROOM_TYPES.map((type) => {
            const checked = filters.roomType.includes(type);
            const id = `${prefix}room-type-${type}`;
            const count = roomTypeCounts.get(type);
            return (
              <div key={type} className="flex min-h-8 items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={id}
                    checked={checked}
                    onCheckedChange={() => handleRoomTypeToggle(type)}
                  />
                  <label htmlFor={id} className="flex min-h-8 cursor-pointer select-none items-center text-caption text-ink">
                    {formatRoomType(type)}
                  </label>
                </div>
                {facets && (
                  <span className="text-xs text-muted-ink tabular-nums">
                    {count ?? 0}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>

      {/* Gender Policy */}
      <fieldset className="space-y-2">
        <legend className="block text-caption font-semibold text-ink">Gender policy</legend>
        <div className="flex flex-col gap-1.5 text-caption">
          {[
            { value: "all", label: "Any policy" },
            { value: "any", label: "Anyone welcome" },
            { value: "male_only", label: "Men only" },
            { value: "female_only", label: "Women only" },
          ].map((opt) => {
            const count =
              opt.value === "all" ? undefined : genderCounts.get(opt.value);
            return (
              <label
                key={opt.value}
                className="flex min-h-8 cursor-pointer select-none items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="genderPolicy"
                    checked={
                      opt.value === "all"
                        ? !filters.genderPolicy
                        : filters.genderPolicy === opt.value
                    }
                    onChange={() =>
                      handleGenderPolicyChange(
                        opt.value as (typeof VALID_GENDER_POLICIES)[number] | "all"
                      )
                    }
                    className="size-4 accent-ballpoint"
                  />
                  <span>{opt.label}</span>
                </span>
                {facets && opt.value !== "all" && (
                  <span className="text-xs text-muted-ink tabular-nums">
                    {count ?? 0}
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Tenancy Type */}
      <fieldset className="space-y-2">
        <legend className="block text-caption font-semibold text-ink">Tenancy type</legend>
        <div className="flex flex-col gap-1.5 text-caption">
          {[
            { value: "all", label: "Any tenancy" },
            { value: "whole_unit", label: "Whole unit" },
            { value: "per_bed", label: "Per bed" },
          ].map((opt) => (
            <label key={opt.value} className="flex min-h-8 cursor-pointer select-none items-center gap-2">
              <input
                type="radio"
                name="tenancyType"
                checked={
                  opt.value === "all"
                    ? !filters.tenancyType
                    : filters.tenancyType === opt.value
                }
                onChange={() =>
                  handleTenancyToggle(opt.value as "whole_unit" | "per_bed" | "all")
                }
                className="size-4 accent-ballpoint"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Amenities */}
      <fieldset className="space-y-2">
        <legend className="block text-caption font-semibold text-ink">Amenities</legend>
        <div className="grid grid-cols-1 gap-1.5">
          {VALID_AMENITIES.map((am) => {
            const checked = filters.amenities.includes(am);
            const id = `${prefix}amenity-${am}`;
            const count = amenityCounts.get(am);
            return (
              <div key={am} className="flex min-h-8 items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={id}
                    checked={checked}
                    onCheckedChange={() => handleAmenityToggle(am)}
                  />
                  <label htmlFor={id} className="flex min-h-8 cursor-pointer select-none items-center text-caption text-ink">
                    {formatAmenity(am)}
                  </label>
                </div>
                {facets && (
                  <span className="text-xs text-muted-ink tabular-nums">
                    {count ?? 0}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>

      {onCloseSheet && (
        <div className="sticky bottom-0 z-10 border-t border-hairline bg-card py-4">
          <Button
            type="submit"
            variant="sun"
            className="h-12 w-full"
          >
            Show rooms
          </Button>
        </div>
      )}
    </form>
  );
}
