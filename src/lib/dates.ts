/**
 * The calendar date in India for `instant`, as "YYYY-MM-DD". The API counts booking
 * days in India time, so `toISOString()` (UTC) is a day behind until 05:30 there.
 */
export function istDate(instant: Date | string | number = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(instant));
}
