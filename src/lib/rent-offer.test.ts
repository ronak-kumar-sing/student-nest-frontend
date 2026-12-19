import { describe, expect, it } from "vitest";
import { actions, parseRent, rentMessage } from "./rent-offer";

describe("rent messages shared with the app", () => {
  it.each(actions)("formats and reads %s", (action) => {
    const text = rentMessage(action, "123456");
    expect(text).toBe(`${action} · ₹1,23,456/month`);
    expect(parseRent(text!)).toEqual({
      action,
      rupees: "123456",
      open: ["Rent offer", "Counteroffer"].includes(action),
    });
  });
  it.each(["0", "012", "-5", "2.50", "1e4", "99999999", ""])("rejects %s", (amount) => {
    expect(rentMessage("Rent offer", amount)).toBeNull();
  });
  it.each([
    "Hi",
    "Rent offer · ₹1,400/day",
    "Counteroffer · ₹10,000/month please",
    "Rent accepted · ₹500/month · edited",
  ])("leaves ordinary messages alone", (text) => {
    expect(parseRent(text)).toBeNull();
  });
});
