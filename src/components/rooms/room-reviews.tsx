"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getPropertyReviews,
  markReviewHelpful,
  unmarkReviewHelpful,
  type Review,
} from "@/lib/api";
import { formatDate, formatStayPeriod } from "@/lib/api/format";
import { friendlyMessage } from "@/lib/api/errors";
import { useAuth } from "@/lib/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/states/error-state";
import { RiStarFill, RiThumbUpLine, RiThumbUpFill } from "@remixicon/react";

export interface RoomReviewsProps {
  propertyId: string;
}

const CATEGORY_LABELS: Array<{
  key: "cleanliness" | "safety" | "value" | "location" | "owner";
  label: string;
}> = [
  { key: "cleanliness", label: "Cleanliness" },
  { key: "safety", label: "Safety" },
  { key: "value", label: "Value" },
  { key: "location", label: "Location" },
  { key: "owner", label: "Owner" },
];

export function RoomReviews({ propertyId }: RoomReviewsProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { status: authStatus, role, firebaseUser } = useAuth();
  const [sort, setSort] = useState<"recent" | "helpful">("recent");

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["property-reviews", propertyId, sort, firebaseUser?.uid ?? "guest"],
    enabled: authStatus !== "loading",
    queryFn: ({ pageParam }) =>
      getPropertyReviews(propertyId, { sort, cursor: pageParam, limit: 5 }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
  });

  const helpfulMutation = useMutation({
    mutationFn: async ({
      reviewId,
      currentlyHelped,
    }: {
      reviewId: string;
      currentlyHelped: boolean;
    }) => {
      if (currentlyHelped) {
        return await unmarkReviewHelpful(reviewId);
      }
      return await markReviewHelpful(reviewId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["property-reviews", propertyId],
      });
    },
    onError: (err) => {
      toast.error(friendlyMessage(err));
    },
  });

  const handleToggleHelpful = (review: Review) => {
    if (authStatus !== "signed-in") {
      router.push(`/login?next=/rooms/${propertyId}`);
      return;
    }
    if (role !== "student") {
      toast.error("Only student accounts can vote reviews helpful.");
      return;
    }
    helpfulMutation.mutate({
      reviewId: review.id,
      currentlyHelped: Boolean(review.helpedByMe),
    });
  };

  if (isLoading) {
    return (
      <section className="border-t border-hairline pt-6 space-y-4" aria-label="Tenant reviews">
        <h2 className="font-heading text-lead font-semibold text-ink">Tenant reviews</h2>
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-28 w-full" />
      </section>
    );
  }

  if (isError) {
    return (
      <section className="border-t border-hairline pt-6 space-y-4" aria-label="Tenant reviews">
        <h2 className="font-heading text-lead font-semibold text-ink">Tenant reviews</h2>
        <ErrorState
          title="Could not load reviews"
          error={error}
          onRetry={() => refetch()}
        />
      </section>
    );
  }

  const summary = data?.pages[0]?.summary;
  const reviews = data?.pages.flatMap((p) => p.items) ?? [];
  const totalCount = summary?.count ?? reviews.length;

  return (
    <section
      className="border-t border-hairline pt-6 space-y-6"
      aria-labelledby="reviews-heading"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2
            id="reviews-heading"
            className="font-heading text-lead font-semibold text-ink"
          >
            Tenant reviews
          </h2>
          {totalCount > 0 && summary ? (
            <p className="mt-1 flex items-center gap-1.5 text-caption text-muted-ink">
              <RiStarFill className="size-4 text-star-amber" aria-hidden="true" />
              <span className="font-semibold text-ink">
                {summary.avg.toFixed(1)}
              </span>
              <span>
                out of 5 ({totalCount}{" "}
                {totalCount === 1 ? "verified review" : "verified reviews"})
              </span>
            </p>
          ) : (
            <p className="mt-1 text-caption text-muted-ink">
              Only students who lived here can leave a review.
            </p>
          )}
        </div>

        {totalCount > 1 && (
          <div className="flex items-center gap-2">
            <label
              htmlFor="reviews-sort"
              className="text-caption text-muted-ink shrink-0"
            >
              Sort:
            </label>
            <select
              id="reviews-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as "recent" | "helpful")}
              className="h-9 rounded-sm border border-control-border bg-paper px-3 text-caption text-ink focus-visible:outline-2 focus-visible:outline-ballpoint"
            >
              <option value="recent">Most recent</option>
              <option value="helpful">Most helpful</option>
            </select>
          </div>
        )}
      </div>

      {summary && totalCount > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 rounded-sm border border-hairline bg-card p-4">
          <div className="space-y-1.5">
            <p className="text-caption font-medium text-ink mb-2">
              Rating breakdown
            </p>
            {([5, 4, 3, 2, 1] as const).map((star) => {
              const count = summary.breakdown.stars[star] ?? 0;
              const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
              return (
                <div
                  key={star}
                  className="flex items-center gap-2 text-caption text-ink"
                >
                  <span className="w-8 shrink-0 tabular-nums">{star} star</span>
                  <div
                    className="flex-1 h-2 rounded-full bg-secondary overflow-hidden"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full bg-star-amber rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-muted-ink tabular-nums">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <p className="text-caption font-medium text-ink mb-2">
              Category scores
            </p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-caption">
              {CATEGORY_LABELS.map(({ key, label }) => {
                const cat = summary.breakdown.categories[key];
                if (!cat || cat.count === 0) return null;
                return (
                  <div key={key} className="flex items-center justify-between">
                    <dt className="text-muted-ink">{label}</dt>
                    <dd className="font-semibold text-ink tabular-nums">
                      {cat.avg.toFixed(1)}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </div>
      )}

      {reviews.length === 0 ? (
        <div className="rounded-sm border border-hairline bg-card p-5 text-caption text-muted-ink">
          No tenant reviews yet. Verified reviews appear here once a student
          completes a stay at this property.
        </div>
      ) : (
        <ul className="space-y-4">
          {reviews.map((review) => {
            const isVoting =
              helpfulMutation.isPending &&
              helpfulMutation.variables?.reviewId === review.id;
            return (
              <li
                key={review.id}
                className="rounded-sm border border-hairline bg-card p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-body text-ink">
                        {review.author.displayName}
                      </span>
                      {review.status === "hidden" && (
                        <span className="rounded px-2 py-0.5 text-caption font-medium bg-pink-slip text-[var(--pink-slip-ink)] border border-[var(--pink-slip-border)]">
                          Hidden by moderation
                        </span>
                      )}
                    </div>
                    <p className="text-caption text-muted-ink">
                      {formatStayPeriod(review.stayPeriod.from, review.stayPeriod.to)} ·{" "}
                      {formatDate(review.createdAt)}
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1 rounded-sm border border-hairline bg-paper px-2.5 py-1 text-caption font-semibold text-ink shrink-0">
                    <RiStarFill className="size-3.5 text-star-amber" aria-hidden="true" />
                    <span className="tabular-nums">{review.ratings.overall.toFixed(1)}</span>
                  </div>
                </div>

                {review.title && (
                  <h3 className="font-heading text-body font-semibold text-ink">
                    {review.title}
                  </h3>
                )}

                <p className="text-body text-ink max-w-[70ch] whitespace-pre-line leading-relaxed">
                  {review.comment}
                </p>

                {review.ownerReply && (
                  <div className="rounded-sm border border-hairline bg-paper p-3 space-y-1">
                    <p className="text-caption font-semibold text-ink">
                      Owner response · {formatDate(review.ownerReply.at)}
                    </p>
                    <p className="text-caption text-muted-ink whitespace-pre-line">
                      {review.ownerReply.text}
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  {!review.isMine ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={isVoting}
                      aria-pressed={Boolean(review.helpedByMe)}
                      onClick={() => handleToggleHelpful(review)}
                      className="gap-1.5 border-control-border text-ink"
                    >
                      {review.helpedByMe ? (
                        <RiThumbUpFill className="size-3.5 text-ballpoint" aria-hidden="true" />
                      ) : (
                        <RiThumbUpLine className="size-3.5" aria-hidden="true" />
                      )}
                      <span>Helpful ({review.helpfulCount})</span>
                    </Button>
                  ) : (
                    <span className="text-caption text-muted-ink">
                      Your review · {review.helpfulCount}{" "}
                      {review.helpfulCount === 1 ? "person" : "people"} found this helpful
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {hasNextPage && (
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="border-control-border text-ink"
          >
            {isFetchingNextPage ? "Loading more..." : "Show more reviews"}
          </Button>
        </div>
      )}
    </section>
  );
}
