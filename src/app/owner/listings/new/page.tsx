import { Suspense } from "react";
import type { Metadata } from "next";
import { CreateListingForm } from "@/components/owner/create-listing-form";
import { LoadingState } from "@/components/states/loading-state";

export const metadata: Metadata = {
  title: "Add new listing",
  description: "Create and submit a room or PG listing on Student Nest.",
};

export default function NewOwnerListingPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12">
      <Suspense fallback={<LoadingState message="Loading listing editor..." />}>
        <CreateListingForm />
      </Suspense>
    </div>
  );
}
