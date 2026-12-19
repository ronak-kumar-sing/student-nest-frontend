import { Suspense } from "react";
import { Inbox } from "@/components/messages/inbox";

export const metadata = { title: "Messages" };

export default function MessagesPage() {
  return (
    <Suspense fallback={<p role="status">Loading messages…</p>}>
      <Inbox />
    </Suspense>
  );
}
