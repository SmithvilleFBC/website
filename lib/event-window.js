// Mission trips and community days (events with a "level") are posted only
// when they're within four months, so far-off dates can sit in events.json and
// show up on their own. International trips are always posted, because they
// cost more and take longer to get ready for.
export const MONTHS_AHEAD = 4;
export const churchToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
export function isPosted(e, today = churchToday()) {
  if (!e.level || e.international) return true;
  const [y, m, d] = today.split("-").map(Number);
  const limit = new Date(Date.UTC(y, m - 1 + MONTHS_AHEAD, d)).toISOString().slice(0, 10);
  return e.start.slice(0, 10) <= limit;
}
