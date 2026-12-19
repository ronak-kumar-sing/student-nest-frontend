"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { RiArrowLeftLine, RiDiscussLine, RiSendPlaneFill } from "@remixicon/react";
import { useRequireAuth } from "@/lib/auth/use-require-auth";
import { useAuth } from "@/lib/auth/auth-provider";
import { listMessages, listThreads, readThread, sendMessage, type Thread } from "@/lib/api";
import { friendlyMessage } from "@/lib/api/errors";
import { parseRent, rentMessage } from "@/lib/rent-offer";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { OfferForm } from "./offer-form";
import { Reveal } from "@/components/ui/reveal";

const next = (page: { hasMore: boolean; nextCursor?: string | null }) =>
  page.hasMore ? (page.nextCursor ?? undefined) : undefined;

export function Inbox() {
  const { ready } = useRequireAuth();
  const { firebaseUser, role } = useAuth();
  const uid = firebaseUser?.uid;
  const id = useSearchParams().get("thread");
  const threads = useInfiniteQuery({
    queryKey: ["inbox", uid],
    enabled: ready,
    queryFn: ({ pageParam }) => listThreads(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: next,
    refetchInterval: 20000,
    retry: 1,
  });
  const items = threads.data?.pages.flatMap((page) => page.items) ?? [];
  const active = items.find((thread) => thread.id === id);
  if (!ready || threads.isPending)
    return (
      <p className="p-8" role="status">
        Loading messages…
      </p>
    );
  if (threads.isError)
    return (
      <div className="p-8">
        {friendlyMessage(threads.error)} <Button onClick={() => threads.refetch()}>Retry</Button>
      </div>
    );
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <h1 className="mb-5 text-title font-semibold tracking-tight">Messages</h1>
      {items.length === 0 && !id ? (
        <div className="rounded-2xl border border-hairline bg-card p-8 text-center">
          <RiDiscussLine className="mx-auto size-8 text-ballpoint" aria-hidden />
          <h2 className="my-3 text-lg font-semibold">No conversations yet</h2>
          <p className="mb-5 text-muted-ink">
            {role === "owner"
              ? "Student offers will appear here."
              : "Choose a room and select Negotiate rent to start talking to its owner."}
          </p>
          <Link
            className={buttonVariants({ variant: "sun" })}
            href={role === "owner" ? "/owner/listings" : "/rooms"}
          >
            {role === "owner" ? "My listings" : "Browse rooms"}
          </Link>
        </div>
      ) : (
        <div className="grid overflow-hidden rounded-2xl border border-hairline bg-card md:grid-cols-[19rem_minmax(0,1fr)]">
          <nav
            aria-label="Conversations"
            className={cn(
              "max-h-[70dvh] overflow-y-auto divide-y divide-hairline md:border-r md:border-hairline",
              id && "hidden md:block"
            )}
          >
            {items.map((thread) => (
              <Link
                key={thread.id}
                href={`/messages?thread=${encodeURIComponent(thread.id)}`}
                aria-current={active === thread ? "page" : undefined}
                className="block space-y-1 p-4 hover:bg-muted aria-[current=page]:bg-sun/20"
              >
                <div className="flex justify-between gap-2 font-semibold">
                  <span className="truncate">{thread.counterpart.displayName}</span>
                  {thread.unreadCount > 0 && (
                    <span className="rounded-full bg-sun px-2 text-sm text-midnight">
                      {thread.unreadCount}
                    </span>
                  )}
                </div>
                <p className="truncate text-sm">{thread.property.title}</p>
                <p className="truncate text-sm text-muted-ink">{thread.lastMessage.text}</p>
              </Link>
            ))}
            {threads.hasNextPage && (
              <Button
                variant="ghost"
                disabled={threads.isFetchingNextPage}
                onClick={() => threads.fetchNextPage()}
              >
                More conversations
              </Button>
            )}
          </nav>
          {id && uid ? (
            <Conversation key={id} uid={uid} id={id} thread={active} />
          ) : (
            <p className="hidden min-h-80 place-items-center text-muted-ink md:grid">
              Choose a conversation
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function Conversation({ id, uid, thread }: { id: string; uid: string; thread?: Thread }) {
  const [draft, setDraft] = useState("");
  const [showOffer, setShowOffer] = useState(false);
  const cache = useQueryClient();
  const messages = useInfiniteQuery({
    queryKey: ["messages", uid, id],
    queryFn: ({ pageParam }) => listMessages(id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: next,
    refetchInterval: 8000,
    retry: 1,
  });
  const rows = messages.data?.pages.flatMap((page) => page.items) ?? [];
  const latest = rows[0];
  const offer = latest && parseRent(latest.text);
  const canRespond = offer?.open && latest.senderId !== uid;
  const send = useMutation({
    mutationFn: (text: string) => sendMessage(id, text),
    onSuccess: async () => {
      setDraft("");
      setShowOffer(false);
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["messages", uid, id] }),
        cache.invalidateQueries({ queryKey: ["inbox", uid] }),
      ]);
    },
  });
  useEffect(() => {
    if (!thread?.unreadCount) return;
    readThread(id)
      .then(() => cache.invalidateQueries({ queryKey: ["inbox", uid] }))
      .catch(() => {});
  }, [id, uid, thread?.unreadCount, cache]);

  return (
    <section aria-label="Conversation" className="flex min-w-0 flex-col">
      <div className="flex items-center gap-3 border-b border-hairline p-4">
        <Link
          href="/messages"
          aria-label="Back to messages"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-muted"
        >
          <RiArrowLeftLine />
        </Link>
        <div className="min-w-0">
          <h2 className="truncate font-semibold">
            {thread?.counterpart.displayName || "Conversation"}
          </h2>
          {thread && (
            <Link
              className="block truncate text-sm text-ballpoint underline"
              href={`/rooms/${thread.propertyId}`}
            >
              {thread.property.title}
            </Link>
          )}
        </div>
      </div>
      <div
        role="log"
        aria-label="Messages"
        className="flex h-[clamp(14rem,40dvh,31rem)] flex-col-reverse gap-3 overflow-y-auto bg-paper p-4"
      >
        {messages.isPending && <p role="status">Loading conversation…</p>}
        {messages.isError && (
          <p role="alert">
            {friendlyMessage(messages.error)}{" "}
            <Button onClick={() => messages.refetch()}>Retry</Button>
          </p>
        )}
        {rows.map((message) => (
          <div
            key={message.id}
            className={cn(
              "max-w-[90%] rounded-2xl px-4 py-3 text-sm wrap-anywhere",
              message.senderId === uid
                ? "self-end rounded-br-sm bg-midnight text-white"
                : "self-start rounded-bl-sm border border-hairline bg-card",
              parseRent(message.text) && "font-semibold"
            )}
          >
            <p>{message.text}</p>
            <time
              dateTime={message.createdAt}
              className="mt-1 block text-xs font-normal opacity-75"
            >
              {new Date(message.createdAt).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </time>
          </div>
        ))}
        {messages.hasNextPage && (
          <Button
            variant="ghost"
            disabled={messages.isFetchingNextPage}
            onClick={() => messages.fetchNextPage()}
          >
            Older messages
          </Button>
        )}
      </div>
      {thread && thread.status !== "open" ? (
        <p className="p-4">This conversation is {thread.status}.</p>
      ) : (
        <div className="space-y-3 border-t border-hairline p-4">
          {offer?.action === "Rent accepted" && (
            <p role="note" className="text-sm text-muted-ink">
              Confirm this rent when the owner approves the booking. Chat agreements do not change a
              booking.
            </p>
          )}
          <div className="flex flex-wrap gap-2 [&_button]:min-h-11 [&_button]:rounded-full">
            {canRespond && offer && (
              <>
                <Button
                  variant="sun"
                  disabled={send.isPending}
                  onClick={() => send.mutate(rentMessage("Rent accepted", offer.rupees)!)}
                >
                  Accept ₹{Number(offer.rupees).toLocaleString("en-IN")}
                </Button>
                <Button
                  variant="outline"
                  disabled={send.isPending}
                  onClick={() => send.mutate(rentMessage("Rent declined", offer.rupees)!)}
                >
                  Decline
                </Button>
              </>
            )}
            <Button
              variant="outline"
              disabled={send.isPending}
              onClick={() => setShowOffer(!showOffer)}
            >
              {showOffer ? "Cancel" : canRespond ? "Counteroffer" : "Make offer"}
            </Button>
          </div>
          {showOffer ? (
            <Reveal>
              <OfferForm pending={send.isPending} counter={!!canRespond} onSend={send.mutate} />
            </Reveal>
          ) : (
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (draft.trim() && !send.isPending) send.mutate(draft.trim());
              }}
            >
              <input
                className="h-11 min-w-0 flex-1 rounded-xl border border-control-border bg-card px-3 text-base"
                aria-label="Message"
                maxLength={1000}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message"
                disabled={send.isPending}
              />
              <Button
                type="submit"
                variant="sun"
                className="size-11"
                aria-label="Send message"
                disabled={!draft.trim() || send.isPending}
              >
                <RiSendPlaneFill aria-hidden />
              </Button>
            </form>
          )}
          {send.isError && (
            <p role="alert" className="text-sm text-destructive">
              {friendlyMessage(send.error)}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
