import { Suspense } from "react";
import type { Metadata } from "next";
import { OwnerRequests } from "@/components/owner/owner-requests";
import { LoadingState } from "@/components/states/loading-state";

export const metadata: Metadata = {
  title: "Student requests",
  description: "Review and respond to student booking and tour requests.",
};

export default function OwnerRequestsPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
      <Suspense fallback={<LoadingState message="Loading booking requests..." />}>
        <OwnerRequests />
      </Suspense>
    </div>
  );
}
