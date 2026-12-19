import { useEffect, type ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Checkout } from "./checkout";

const { getBooking, request } = vi.hoisted(() => ({ getBooking: vi.fn(), request: vi.fn() }));
vi.mock("@/lib/api", () => ({ getBooking, api: { request } }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams("booking=b1") }));
vi.mock("@/lib/auth/use-require-auth", () => ({
  useRequireAuth: () => ({ ready: true, wrongRole: false }),
}));
vi.mock("@/lib/auth/auth-provider", () => ({ useAuth: () => ({ firebaseUser: { uid: "s1" } }) }));
vi.mock("@/components/ui/reveal", () => ({
  Reveal: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("next/script", () => ({
  default: function Script({ onReady }: { onReady: () => void }) {
    useEffect(() => onReady(), [onReady]);
    return null;
  },
}));

const booking = {
  status: "approved",
  studentId: "s1",
  property: { title: "Central PG" },
  agreedRentPaise: 880000,
  agreedDepositPaise: 450000,
};
const order = { key: "rzp_test_fixture", orderId: "order_123", amount: 450000, currency: "INR" };
const data = {
  razorpay_order_id: order.orderId,
  razorpay_payment_id: "pay_123",
  razorpay_signature: "fixture",
};
const open = vi.fn();
beforeEach(() => {
  getBooking.mockResolvedValue(booking);
  vi.stubGlobal(
    "Razorpay",
    class {
      constructor(private options: { handler: (d: typeof data) => void }) {}
      open() {
        open(this.options);
        this.options.handler(data);
      }
    }
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});
function mount() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Checkout />
    </QueryClientProvider>
  );
}
async function pay() {
  mount();
  const button = await screen.findByRole("button", { name: /Test payment with Razorpay/ });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
}
it.each([{ studentId: "s2" }, { status: "pending" }])(
  "disallows ineligible bookings %j",
  async (override) => {
    getBooking.mockResolvedValue({ ...booking, ...override });
    mount();
    expect(await screen.findByRole("alert")).toHaveTextContent("approved booking");
    expect(screen.queryByRole("button")).toBeNull();
    expect(request).not.toHaveBeenCalled();
  }
);
it("requires a server-verified receipt and retries verification without paying twice", async () => {
  request
    .mockResolvedValueOnce(order)
    .mockRejectedValueOnce(new Error("Capture pending"))
    .mockResolvedValueOnce({ paymentId: "pay_123" });
  await pay();
  expect(await screen.findByRole("alert")).toHaveTextContent("Capture pending");
  expect(screen.queryByText(/Test payment verified/)).toBeNull();
  expect(request).toHaveBeenNthCalledWith(1, "POST", "/bookings/b1/test-orders", {
    auth: "required",
    body: {},
    headers: { "Idempotency-Key": expect.any(String) },
  });
  expect(open).toHaveBeenCalledWith(
    expect.objectContaining({ order_id: order.orderId, amount: order.amount, key: order.key })
  );
  fireEvent.click(screen.getByRole("button", { name: "Retry verification" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Test payment verified pay_123");
  expect(request).toHaveBeenLastCalledWith("POST", "/bookings/b1/test-verifications", {
    auth: "required",
    body: { orderId: order.orderId, paymentId: "pay_123", signature: "fixture" },
  });
  expect(open).toHaveBeenCalledTimes(1);
});
it("never opens the gateway with a non-test key", async () => {
  request.mockResolvedValueOnce({ ...order, key: "invalid" });
  await pay();
  expect(await screen.findByRole("alert")).toHaveTextContent("test key is required");
  expect(open).not.toHaveBeenCalled();
});
