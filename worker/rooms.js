// Turns Planning Center's calendar feeds (iCal) into the short list of booked
// times that the Facility Reservations page shows. Only times leave this file,
// plus the names of the church's own public events. Everything else is sent
// without a name, and the page shows it as "Reserved".
import facilities from "../src/_data/facilities.json";
import events from "../src/_data/events.json";
import everyWeek from "../src/_data/everyWeek.json";

const ZONE = "America/Chicago"; // church time
const clean = (s) => String(s || "").toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
const names = (list) => (Array.isArray(list) ? list : Object.values(list).find(Array.isArray) || []).map((x) => x.title || x.name);
const PUBLIC = new Map([...facilities.publicEvents, ...names(events), ...names(everyWeek)].filter(Boolean).map((n) => [clean(n), n]));

const local = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
function churchTime(date) {
  const p = Object.fromEntries(local.formatToParts(date).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

// "20270106T173000" (church time), "20270106T233000Z" (UTC) or "20270106" (all day)
function when(value) {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z?))?$/.exec(value || "");
  if (!m) return null;
  const [, y, mo, d, h = "00", min = "00", utc] = m;
  return utc ? churchTime(new Date(Date.UTC(+y, mo - 1, +d, +h, +min))) : `${y}-${mo}-${d}T${h}:${min}`;
}

const nextDay = (t) => new Date(Date.parse(`${t.slice(0, 10)}T00:00Z`) + 864e5).toISOString().slice(0, 10) + "T00:00";

export function readFeed(text, now = new Date()) {
  if (!/^BEGIN:VCALENDAR/.test(text)) throw new Error("not a calendar feed");
  const from = churchTime(now).slice(0, 10), until = churchTime(new Date(now.getTime() + 400 * 864e5)).slice(0, 10);
  const list = [];
  for (const block of text.replace(/\r?\n[ \t]/g, "").split("BEGIN:VEVENT").slice(1)) {
    const get = (k) => (new RegExp(`^${k}(?:;[^:\\r\\n]*)?:([^\\r\\n]*)`, "m").exec(block) || [])[1];
    if (/^CANCELLED/i.test(get("STATUS") || "")) continue;
    const start = when(get("DTSTART"));
    if (!start) throw new Error("unreadable time"); // better to show no calendar than a wrong one
    const end = when(get("DTEND")) || nextDay(start);
    if (end.slice(0, 10) < from || start.slice(0, 10) > until) continue;
    // Set-up and teardown come as "Wednesday Nights: Setup"
    const title = (get("SUMMARY") || "").replace(/\\([,;\\])/g, "$1"), base = title.replace(/:[^:]*$/, "");
    const event = PUBLIC.has(clean(title)) ? title : base;
    list.push({ start, end, event, name: PUBLIC.get(clean(event)) });
  }
  list.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  // Join an event's set-up, main time and teardown into one stretch
  const out = [];
  for (const b of list) {
    const last = out.findLast((o) => o.event === b.event && o.end >= b.start && o.start.slice(0, 10) === b.start.slice(0, 10));
    if (last) { if (b.end > last.end) last.end = b.end; } else out.push({ ...b });
  }
  return out.map(({ start, end, name }) => (name ? { start, end, name } : { start, end }));
}

// The feed links are Cloudflare secrets, because this code is public.
const FEEDS = { lec: "LEC_FEED", harvester: "HARVESTER_FEED" };

// A reason that's safe to show in /rooms.json. It names the secret, never what's in it.
class Problem extends Error {}

async function bookingsFrom(env, secret) {
  // Forgives a link pasted with quotes around it, or still starting with webcal:
  const url = String(env[secret] || "").trim().replace(/^["']|["']$/g, "").replace(/^webcal:/i, "https:");
  if (!url) throw new Problem(`${secret} is not set`);
  if (!/^https?:\/\/\S+$/.test(url)) throw new Problem(`${secret} is not a link`);
  let res, text;
  try {
    res = await fetch(url, { cf: { cacheEverything: true, cacheTtl: 300 }, signal: AbortSignal.timeout(10000) });
    text = await res.text();
  } catch {
    throw new Problem(`${secret} could not be reached`);
  }
  if (!res.ok) throw new Problem(`${secret} answered ${res.status}`);
  try {
    return readFeed(text);
  } catch (e) {
    throw new Problem(`${secret}: ${e.message}`);
  }
}

export async function rooms(env) {
  const headers = { "content-type": "application/json; charset=utf-8", "x-robots-tag": "noindex" };
  try {
    const bookings = {};
    await Promise.all(Object.entries(FEEDS).map(async ([room, secret]) => {
      bookings[room] = await bookingsFrom(env, secret);
    }));
    return new Response(JSON.stringify({ bookings }), { headers: { ...headers, "cache-control": "public, max-age=60" } });
  } catch (e) {
    const reason = e instanceof Problem ? e.message : "unknown";
    console.error("Room calendar:", reason);
    return new Response(JSON.stringify({ error: "unavailable", reason }), { status: 503, headers: { ...headers, "cache-control": "no-store" } });
  }
}
