import { Suspense } from "react";
import { Checkout } from "./checkout";

export const metadata = { title: "Test checkout" };

export default function CheckoutPage() {
  return (
    <Suspense fallback={<p role="status">Loading checkout…</p>}>
      <Checkout />
    </Suspense>
  );
}
