import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { Inbox } from "./inbox";

const { listMessages, sendMessage, listThreads } = vi.hoisted(() => ({
  listMessages: vi.fn(),
  sendMessage: vi.fn(),
  listThreads: vi.fn(),
}));
vi.mock("@/lib/api", () => ({ listMessages, sendMessage, listThreads, readThread: vi.fn() }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("thread=inquiry1"),
}));
vi.mock("@/lib/auth/use-require-auth", () => ({ useRequireAuth: () => ({ ready: true }) }));
vi.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({ role: "student", firebaseUser: { uid: "student" } }),
}));
vi.mock("@/components/ui/reveal", () => ({
  Reveal: ({ children }: { children: ReactNode }) => children,
}));

beforeEach(() => {
  vi.resetAllMocks();
});
async function mount(senderId = "owner", status = "open") {
  const message = {
    id: "m1",
    text: "Counteroffer · ₹8,300/month",
    senderId,
    createdAt: "2026-06-01T00:00:00Z",
  };
  const thread = {
    id: "inquiry1",
    status,
    propertyId: "p1",
    property: { title: "Room" },
    counterpart: { displayName: "Owner" },
    lastMessage: message,
    unreadCount: 0,
  };
  listThreads.mockResolvedValue({ items: [thread], hasMore: false });
  listMessages.mockResolvedValue({ items: [message], hasMore: false });
  sendMessage.mockResolvedValue({});
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Inbox />
    </QueryClientProvider>
  );
  await waitFor(() => expect(screen.getByRole("log")).toHaveTextContent(message.text));
}

it.each([
  ["Accept ₹8,300", "Rent accepted"],
  ["Decline", "Rent declined"],
])("sends %s in the selected conversation", async (name, action) => {
  await mount();
  fireEvent.click(screen.getByRole("button", { name }));
  await waitFor(() =>
    expect(sendMessage).toHaveBeenCalledWith("inquiry1", action + " · ₹8,300/month")
  );
});
it("lets the recipient enter a different price", async () => {
  await mount();
  fireEvent.click(screen.getByRole("button", { name: "Counteroffer" }));
  const field = screen.getByLabelText("Monthly offer in rupees");
  const send = screen.getByRole("button", { name: "Send counteroffer" });
  fireEvent.change(field, { target: { value: "0" } });
  expect(send).toBeDisabled();
  fireEvent.change(field, { target: { value: "8100" } });
  fireEvent.click(send);
  await waitFor(() =>
    expect(sendMessage).toHaveBeenCalledWith("inquiry1", "Counteroffer · ₹8,100/month")
  );
});
it("hides the response controls on your own offer", async () => {
  await mount("student");
  expect(screen.queryByRole("button", { name: /Accept/ })).toBeNull();
  expect(screen.getByRole("button", { name: "Make offer" })).toBeEnabled();
});
it("disables messaging for closed conversations", async () => {
  await mount("owner", "closed");
  expect(screen.getByText(/conversation is closed/)).toBeVisible();
  expect(screen.queryByRole("button", { name: /Accept|offer/i })).toBeNull();
  expect(screen.queryByRole("textbox")).toBeNull();
});
