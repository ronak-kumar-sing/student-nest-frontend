"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useRequireAuth } from "@/lib/auth/use-require-auth";
import { AccountError } from "@/components/states/account-error";
import { getOwnerAnalyticsSummary } from "@/lib/api";
import {
  formatBpsPercent,
  formatDate,
  formatDurationMins,
  formatSignedBpsPercent,
} from "@/lib/api/format";
import { LoadingState } from "@/components/states/loading-state";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Button } from "@/components/ui/button";
import { RiArrowRightLine } from "@remixicon/react";

type WindowPreset = "7" | "30" | "90";

function istDateDaysAgo(daysAgo: number): string {
  const target = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(target);
}

export function OwnerAnalytics() {
  const { ready, wrongRole, accountError } = useRequireAuth("owner");
  const [windowDays, setWindowDays] = useState<WindowPreset>("30");

  const queryRange = useMemo(() => {
    if (windowDays === "30") {
      return undefined;
    }
    const to = istDateDaysAgo(1);
    const from = istDateDaysAgo(Number(windowDays));
    return { from, to };
  }, [windowDays]);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["owners", "analytics", "summary", windowDays],
    queryFn: () => getOwnerAnalyticsSummary(queryRange),
    enabled: ready && !wrongRole,
  });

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
          Analytics are available for property owner accounts.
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

  if (!ready || isLoading) {
    return <LoadingState message="Loading owner analytics..." />;
  }

  if (isError) {
    return (
      <ErrorState
        title="Could not load analytics"
        error={error}
        onRetry={() => refetch()}
      />
    );
  }

  if (!data) {
    return null;
  }

  const kpis = [
    {
      label: "Listing views",
      value: data.totals.views,
      changeBps: data.changeBps.views,
    },
    {
      label: "Net saves",
      value: data.totals.favorites,
      changeBps: data.changeBps.favorites,
    },
    {
      label: "Inquiries",
      value: data.totals.inquiries,
      changeBps: data.changeBps.inquiries,
    },
    {
      label: "Tour requests",
      value: data.totals.tours,
      changeBps: data.changeBps.tours,
    },
    {
      label: "Booking requests",
      value: data.totals.bookingRequests,
      changeBps: data.changeBps.bookingRequests,
    },
    {
      label: "Approved bookings",
      value: data.totals.bookingsApproved,
      changeBps: data.changeBps.bookingsApproved,
    },
  ];

  const funnelRows = [
    {
      label: "Views to inquiries",
      bps: data.conversion.viewToInquiryBps,
    },
    {
      label: "Views to tours",
      bps: data.conversion.viewToTourBps,
    },
    {
      label: "Views to applications",
      bps: data.conversion.viewToBookingRequestBps,
    },
    {
      label: "Applications to approved",
      bps: data.conversion.bookingRequestToApprovedBps,
    },
    {
      label: "Overall views to bookings",
      bps: data.conversion.viewToBookingBps,
    },
  ];

  const maxDailyViews = Math.max(
    1,
    ...data.series.map((point) => point.views)
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="font-heading text-title font-semibold text-ink">
            Owner analytics
          </h1>
          <p className="text-body text-muted-ink mt-0.5">
            {formatDate(data.range.from)} to {formatDate(data.range.to)} ·{" "}
            {data.listings}{" "}
            {data.listings === 1 ? "listing tracked" : "listings tracked"}
          </p>
        </div>

        <div className="flex items-center gap-2" role="group" aria-label="Time range">
          {(["7", "30", "90"] as const).map((days) => (
            <Button
              key={days}
              type="button"
              size="sm"
              variant={windowDays === days ? "default" : "outline"}
              onClick={() => setWindowDays(days)}
              aria-pressed={windowDays === days}
            >
              Last {days} days
            </Button>
          ))}
        </div>
      </div>

      {/* Totals KPI Grid */}
      <section aria-label="Totals">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {kpis.map((kpi) => {
            const positive = (kpi.changeBps ?? 0) > 0;
            const negative = (kpi.changeBps ?? 0) < 0;
            return (
              <div
                key={kpi.label}
                className="rounded-sm border border-hairline bg-card p-4 space-y-1.5"
              >
                <p className="text-caption text-muted-ink">{kpi.label}</p>
                <p className="font-heading text-title font-bold text-ink tabular-nums">
                  {kpi.value.toLocaleString("en-IN")}
                </p>
                <p
                  className={`text-xs font-medium tabular-nums ${
                    positive
                      ? "text-[var(--jade-accent)]"
                      : negative
                        ? "text-destructive"
                        : "text-muted-ink"
                  }`}
                >
                  {formatSignedBpsPercent(kpi.changeBps)} vs prev
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Conversion Funnel & Response Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          aria-labelledby="funnel-heading"
          className="lg:col-span-7 rounded-sm border border-hairline bg-card p-5 space-y-4"
        >
          <h2
            id="funnel-heading"
            className="font-heading text-lead font-semibold text-ink"
          >
            Conversion funnel
          </h2>
          <div className="space-y-3">
            {funnelRows.map((row) => {
              const pct =
                row.bps !== null && row.bps !== undefined
                  ? Math.min(100, Math.max(0, row.bps / 100))
                  : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-caption">
                    <span className="text-ink font-medium">{row.label}</span>
                    <span className="font-semibold text-ink tabular-nums">
                      {formatBpsPercent(row.bps)}
                    </span>
                  </div>
                  <div
                    className="h-2.5 w-full rounded-full bg-secondary overflow-hidden"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-full bg-ballpoint"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section
          aria-labelledby="response-heading"
          className="lg:col-span-5 rounded-sm border border-hairline bg-card p-5 space-y-4"
        >
          <h2
            id="response-heading"
            className="font-heading text-lead font-semibold text-ink"
          >
            Response performance
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 text-caption">
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <dt className="text-muted-ink">Booking response rate</dt>
              <dd className="font-heading text-lead font-bold text-ink tabular-nums">
                {formatBpsPercent(data.response.bookingResponseRateBps)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <dt className="text-muted-ink">Avg booking response time</dt>
              <dd className="font-heading text-lead font-bold text-ink tabular-nums">
                {formatDurationMins(data.response.bookingAvgResponseMins)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <dt className="text-muted-ink">Message reply rate (24h)</dt>
              <dd className="font-heading text-lead font-bold text-ink tabular-nums">
                {formatBpsPercent(data.response.messageResponseRateBps)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-ink">Avg message reply time</dt>
              <dd className="font-heading text-lead font-bold text-ink tabular-nums">
                {formatDurationMins(data.response.messageAvgResponseMins)}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Daily Trend Bars + Semantic Table */}
      <section aria-labelledby="daily-trends-heading" className="space-y-4">
        <h2
          id="daily-trends-heading"
          className="font-heading text-lead font-semibold text-ink"
        >
          Daily activity
        </h2>

        {data.series.length === 0 ? (
          <EmptyState
            title="No daily rollup activity yet"
            body="Nightly rollups appear here once your published listings receive traffic."
          />
        ) : (
          <div className="space-y-6">
            {/* Compact visual bar strip */}
            <div
              className="rounded-sm border border-hairline bg-card p-4"
              aria-hidden="true"
            >
              <p className="text-caption font-medium text-ink mb-3">
                Daily views trend
              </p>
              <div className="flex items-end gap-px lg:gap-1.5 h-32">
                {data.series.map((point) => {
                  const heightPct = Math.max(
                    6,
                    Math.round((point.views / maxDailyViews) * 100)
                  );
                  return (
                    <div
                      key={point.date}
                      title={`${point.date}: ${point.views} views, ${point.bookingRequests} requests`}
                      className="flex-1 flex flex-col justify-end h-full min-w-0"
                    >
                      <div
                        className="w-full rounded-t-xs bg-ballpoint/85"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Accessible semantic data table */}
            <div className="overflow-x-auto rounded-sm border border-hairline bg-card">
              <table className="w-full text-left border-collapse text-caption">
                <caption className="sr-only">
                  Daily owner listing performance from {data.range.from} to{" "}
                  {data.range.to}
                </caption>
                <thead>
                  <tr className="border-b border-hairline bg-paper text-ink">
                    <th scope="col" className="px-4 py-2.5 font-semibold">
                      Date
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-semibold text-right">
                      Views
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-semibold text-right">
                      Saves
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-semibold text-right">
                      Inquiries
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-semibold text-right">
                      Tours
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-semibold text-right">
                      Requests
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-semibold text-right">
                      Approved
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {[...data.series].reverse().map((point) => (
                    <tr key={point.date} className="hover:bg-accent/40">
                      <td className="px-4 py-2 font-medium text-ink whitespace-nowrap">
                        {formatDate(point.date)}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums text-ink">
                        {point.views}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums text-ink">
                        {point.favorites}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums text-ink">
                        {point.inquiries}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums text-ink">
                        {point.tours}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums text-ink">
                        {point.bookingRequests}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums font-medium text-ink">
                        {point.bookingsApproved}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
