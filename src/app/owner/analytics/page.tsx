import { Suspense } from "react";
import type { Metadata } from "next";
import { OwnerAnalytics } from "@/components/owner/owner-analytics";
import { LoadingState } from "@/components/states/loading-state";

export const metadata: Metadata = {
  title: "Owner analytics",
  description: "Track views, conversion funnel, and response metrics for your listings.",
};

export default function OwnerAnalyticsPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
      <Suspense fallback={<LoadingState message="Loading owner analytics..." />}>
        <OwnerAnalytics />
      </Suspense>
    </div>
  );
}
