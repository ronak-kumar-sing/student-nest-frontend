// Human-readable so existing versions of both clients can display every proposal.
// Messages are advisory. Only booking approval establishes an agreed price.
export const actions = ["Rent offer", "Counteroffer", "Rent accepted", "Rent declined"] as const;
export type RentAction = (typeof actions)[number];

export function rentMessage(action: RentAction, rupees: string): string | null {
  if (!/^[1-9]\d{0,6}$/.test(rupees)) return null;
  return `${action} · ₹${Number(rupees).toLocaleString("en-IN")}/month`;
}

export function parseRent(text: string) {
  const [action, price] = text.split(" · ");
  const kind = actions.find((label) => label === action);
  const rupees = price?.replace(/\D/g, "");
  if (!kind || !rupees || rentMessage(kind, rupees) !== text) return null;
  return { action: kind, rupees, open: kind === "Rent offer" || kind === "Counteroffer" };
}
