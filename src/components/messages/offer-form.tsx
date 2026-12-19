"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { rentMessage } from "@/lib/rent-offer";

export function OfferForm({
  onSend,
  pending,
  counter = false,
  initial = "",
}: {
  onSend: (text: string) => void;
  pending: boolean;
  counter?: boolean;
  initial?: string;
}) {
  const [amount, setAmount] = useState(initial);
  const text = rentMessage(counter ? "Counteroffer" : "Rent offer", amount);
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (text && !pending) onSend(text);
      }}
    >
      <label className="block text-sm font-medium text-ink">
        Monthly offer in rupees
        <span className="mt-2 flex items-center gap-2 rounded-xl border border-control-border bg-card px-3 focus-within:ring-2 focus-within:ring-ballpoint">
          ₹
          <input
            aria-label="Monthly offer in rupees"
            className="h-12 min-w-0 flex-1 bg-transparent text-lg tabular-nums outline-none"
            inputMode="numeric"
            pattern="[1-9][0-9]{0,6}"
            maxLength={7}
            required
            placeholder="Enter amount"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </span>
      </label>
      {amount && !text && (
        <p role="alert" className="text-sm text-destructive">
          Enter a positive amount in whole rupees, up to seven digits.
        </p>
      )}
      <Button className="h-11 w-full" variant="sun" type="submit" disabled={pending || !text}>
        {pending ? "Sending…" : counter ? "Send counteroffer" : "Send offer"}
      </Button>
    </form>
  );
}
