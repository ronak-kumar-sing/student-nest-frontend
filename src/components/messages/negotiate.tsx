"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { RiDiscussLine } from "@remixicon/react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { openConversation } from "@/lib/api";
import { friendlyMessage, isApiError } from "@/lib/api/errors";
import { formatRupees } from "@/lib/api/format";
import { useAuth } from "@/lib/auth/auth-provider";
import { OfferForm } from "./offer-form";

export function Negotiate({ id, rent }: { id: string; rent: number }) {
  const { role, status } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const start = useMutation({
    mutationFn: (text: string) => openConversation(id, text),
    onSuccess: (thread) => {
      setOpen(false);
      router.push(`/messages?thread=${encodeURIComponent(thread.id)}`);
    },
  });
  if (status === "loading" || role === "owner" || role === "admin") return null;
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="h-11 rounded-full border-control-border bg-card"
        onClick={() => {
          start.reset();
          setOpen(true);
        }}
      >
        <RiDiscussLine aria-hidden /> Negotiate rent
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-2xl bg-card sm:max-w-md">
          <DialogTitle>Make a rent offer</DialogTitle>
          <DialogDescription>
            The owner listed this room at {formatRupees(rent)}/month. Agree on a price in Messages,
            then confirm the rent when the owner approves your booking.
          </DialogDescription>
          {status === "signed-in" ? (
            <OfferForm onSend={start.mutate} pending={start.isPending} />
          ) : (
            <Link
              className={buttonVariants({ variant: "sun", size: "lg" })}
              href={`/login?next=/rooms/${id}`}
            >
              Log in to negotiate
            </Link>
          )}
          {start.isError && (
            <p role="alert" className="text-sm text-destructive">
              {isApiError(start.error) && start.error.code === "PHONE_REQUIRED"
                ? "Verify your phone number before sending a rent offer."
                : friendlyMessage(start.error)}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
