"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { RiArrowLeftLine, RiCheckboxCircleFill } from "@remixicon/react";
import { useRequireAuth } from "@/lib/auth/use-require-auth";
import { AccountError } from "@/components/states/account-error";
import { useAuth } from "@/lib/auth/auth-provider";
import { api, getBooking } from "@/lib/api";
import type { components } from "@/lib/api/schema";
import { generateIdempotencyKey } from "@/lib/api/idempotency";
import { formatRupees } from "@/lib/api/format";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";

interface Callback {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}
type CheckoutWindow = Window & {
  Razorpay?: new (options: {
    name: string;
    key: string;
    order_id: string;
    amount: number;
    currency: string;
    description: string;
    handler: (data: Callback) => void;
    modal: { ondismiss: () => void };
  }) => { open: () => void };
};

export function Checkout() {
  const id = useSearchParams().get("booking") || "";
  const { firebaseUser } = useAuth();
  return (
    <BookingCheckout
      key={JSON.stringify([firebaseUser?.uid, id])}
      id={id}
      uid={firebaseUser?.uid}
    />
  );
}

function BookingCheckout({ id, uid }: { id: string; uid?: string }) {
  const { ready, wrongRole, accountError } = useRequireAuth("student");
  const attempt = useRef<string | null>(null);
  const [pendingVerification, setPendingVerification] = useState<Callback | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  const validId = /^[\w-]{1,128}$/.test(id);
  const query = useQuery({
    queryKey: ["test-checkout", uid, id],
    queryFn: () => getBooking(id),
    enabled: ready && validId,
    retry: 1,
  });
  const booking = query.data;
  const eligible = ready && booking && booking.status === "approved" && booking.studentId === uid;
  function failed(reason: unknown) {
    setBusy(false);
    setError(reason instanceof Error ? reason.message : "Test checkout failed.");
  }
  async function verify(data: Callback) {
    setBusy(true);
    setError("");
    setPendingVerification(data);
    try {
      const verified = await api.request<components["schemas"]["TestReceiptDto"]>(
        "POST",
        `/bookings/${id}/test-verifications`,
        {
          auth: "required",
          body: {
            orderId: data.razorpay_order_id,
            paymentId: data.razorpay_payment_id,
            signature: data.razorpay_signature,
          },
        }
      );
      setPendingVerification(null);
      setReceipt(verified.paymentId);
      setBusy(false);
    } catch (e) {
      failed(e);
    }
  }
  async function pay() {
    if (busy || !eligible) return;
    setBusy(true);
    setError("");
    try {
      const Razorpay = (window as CheckoutWindow).Razorpay;
      if (!Razorpay) throw new Error("Razorpay did not load. Refresh and try again.");
      attempt.current ??= generateIdempotencyKey();
      const order = await api.request<components["schemas"]["TestOrderDto"]>(
        "POST",
        `/bookings/${id}/test-orders`,
        {
          auth: "required",
          body: {},
          headers: { "Idempotency-Key": attempt.current },
        }
      );
      if (!order.key.startsWith("rzp_test_")) throw new Error("A Razorpay test key is required.");
      const checkout = new Razorpay({
        name: "Student Nest",
        description: "Test booking payment",
        key: order.key,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        modal: { ondismiss: () => setBusy(false) },
        handler: (data) => {
          if (data.razorpay_order_id !== order.orderId)
            return failed(new Error("Unexpected order."));
          void verify(data);
        },
      });
      checkout.open();
    } catch (e) {
      failed(e);
    }
  }
  if (accountError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-8 sm:py-14">
        <AccountError />
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:py-14">
      <Link
        href="/bookings"
        className="mb-5 inline-flex items-center gap-1 text-sm font-semibold text-ballpoint"
      >
        <RiArrowLeftLine className="size-4" />
        Bookings
      </Link>
      <Reveal>
        <section className="space-y-5 rounded-3xl border border-hairline bg-card p-5 sm:p-8">
          <span className="inline-block rounded-full bg-sun px-3 py-1 text-sm font-semibold text-midnight">
            Test mode
          </span>
          <h1 className="text-3xl font-semibold tracking-tight">Razorpay checkout</h1>
          <p className="text-sm text-muted-ink">
            Use test details only. No money will move and your booking status will stay the same.
          </p>
          {wrongRole || !validId || query.isError || (booking && !eligible) ? (
            <p role="alert">Open an approved booking with the student account that made it.</p>
          ) : !eligible ? (
            <p role="status">Checking booking…</p>
          ) : (
            <>
              <div className="space-y-2 border-y border-hairline py-4">
                <h2 className="font-semibold">{booking.property.title}</h2>
                <p className="flex flex-wrap justify-between gap-2">
                  {booking.agreedDepositPaise ? "Security deposit" : "First month’s rent"}
                  <strong>
                    {formatRupees(booking.agreedDepositPaise || booking.agreedRentPaise)}
                  </strong>
                </p>
              </div>
              {receipt ? (
                <p role="status" className="rounded-2xl bg-secondary p-4 text-sm font-semibold">
                  <RiCheckboxCircleFill className="mb-2 text-ballpoint" />
                  Test payment verified{" "}
                  <span className="mt-1 block break-all font-mono text-xs font-normal">
                    {receipt}
                  </span>
                </p>
              ) : (
                <>
                  <Script
                    src="https://checkout.razorpay.com/v1/checkout.js"
                    onReady={() => setLoaded(true)}
                    onError={() => setError("Could not load Razorpay. Refresh and try again.")}
                  />
                  <Button
                    className="h-12 w-full"
                    variant="sun"
                    onClick={() => (pendingVerification ? verify(pendingVerification) : pay())}
                    disabled={busy || !loaded}
                  >
                    {busy
                      ? "Processing…"
                      : pendingVerification
                        ? "Retry verification"
                        : "Test payment with Razorpay"}
                  </Button>
                  {error && (
                    <p role="alert" className="text-sm text-destructive">
                      {error}
                    </p>
                  )}
                </>
              )}
            </>
          )}
        </section>
      </Reveal>
    </div>
  );
}
