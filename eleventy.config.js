import { isPosted, churchToday } from "./lib/event-window.js";

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addFilter("year", () => new Date().getFullYear());
  // Resi library player IDs are base64 of "<account id>:<video id>"
  eleventyConfig.addFilter("resiVideoId", (videoId, accountId) => Buffer.from(`${accountId}:${videoId}`).toString("base64"));
  // Events (src/_data/events.json): dates are church-local "YYYY-MM-DDTHH:MM:SS", no time zone.
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const parts = (iso) => { const [d, t = "00:00"] = iso.split("T"); const [y, m, day] = d.split("-").map(Number); const [h, min] = t.split(":").map(Number); return { y, m, day, h, min, dow: new Date(Date.UTC(y, m - 1, day)).getUTCDay() }; };
  const dayText = (p) => `${DAYS[p.dow]}, ${MONTHS[p.m - 1].slice(0, 3)} ${p.day}`;
  const timeText = (p) => `${((p.h + 11) % 12) + 1}:${String(p.min).padStart(2, "0")} ${p.h < 12 ? "AM" : "PM"}`;
  eleventyConfig.addFilter("eventDayNum", (iso) => parts(iso).day);
  eleventyConfig.addFilter("eventMonthShort", (iso) => MONTHS[parts(iso).m - 1].slice(0, 3));
  eleventyConfig.addFilter("eventMonth", (iso) => { const p = parts(iso); return `${MONTHS[p.m - 1]} ${p.y}`; });
  eleventyConfig.addFilter("eventWhen", (e) => {
    const a = parts(e.start), b = e.end ? parts(e.end) : null;
    const multi = b && (a.y !== b.y || a.m !== b.m || a.day !== b.day);
    if (multi) return `${dayText(a)} – ${dayText(b)}`;
    return e.allDay ? dayText(a) : `${dayText(a)} · ${timeText(a)}`;
  });
  // Upcoming events, soonest first. An event stays listed through its last day.
  eleventyConfig.addFilter("upcomingEvents", (events) => {
    const today = churchToday();
    return (events || []).filter((e) => (e.end || e.start).slice(0, 10) >= today && isPosted(e, today)).sort((x, y) => x.start.localeCompare(y.start));
  });
  // Missions, Men and Women pages: mission events have a "level" (101, 201, 301)
  eleventyConfig.addFilter("missionTrips", (events, international = false) => (events || []).filter((e) => e.level && Boolean(e.international) === international));
  eleventyConfig.addFilter("forAudience", (events, who) => (events || []).filter((e) => e.audience === who));
  eleventyConfig.addFilter("groupNamed", (smallGroups, name) => smallGroups.sections.flatMap((s) => s.groups).find((g) => g.name === name));
  // Sermon library (src/_data/sermons.json)
  const BOOKS = ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther", "Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Songs", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi", "Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation"];
  const bookOf = (ref) => { const m = String(ref || "").trim().match(/^((?:[1-3]\s*)?[A-Za-z][A-Za-z ]*?)\s*\d/); const b = m ? m[1].replace(/\s+/g, " ") : String(ref || "").trim(); return b === "Psalm" ? "Psalms" : b; };
  const slug = (s) => String(s).toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  eleventyConfig.addFilter("sermonBook", bookOf);
  eleventyConfig.addFilter("sermonSlug", (m) => m.slug || slug(`${m.series || ""} ${m.title}`));
  eleventyConfig.addFilter("toSlug", slug);
  // "Romans 14:1-8 · Dr. Chad Ramsey", leaving out whichever is missing
  eleventyConfig.addFilter("sermonLine", (m) => [m.scripture, m.speaker].filter(Boolean).join(" · "));
  eleventyConfig.addFilter("bibleLink", (ref) => `https://www.biblegateway.com/passage/?search=${encodeURIComponent(ref)}&version=CSB`);
  eleventyConfig.addFilter("sermonDate", (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; });
  eleventyConfig.addFilter("sermonBooks", (msgs) => [...new Set((msgs || []).map((m) => bookOf(m.scripture)).filter(Boolean))].sort((a, b) => (BOOKS.indexOf(a) + 1 || 99) - (BOOKS.indexOf(b) + 1 || 99)));
  // Series names, newest first (sermons are listed newest first)
  eleventyConfig.addFilter("sermonSeries", (msgs) => [...new Set((msgs || []).map((m) => m.series).filter(Boolean))]);
  eleventyConfig.addFilter("sermonSpeakers", (msgs) => [...new Set((msgs || []).map((m) => m.speaker).filter(Boolean))]);
  eleventyConfig.addFilter("paras", (x) => (Array.isArray(x) ? x : x ? [x] : []));
  eleventyConfig.addFilter("standalone", (msgs) => (msgs || []).filter((m) => !m.series));
  // Up to n messages around cur (newer ones first), for long series on a sermon page
  eleventyConfig.addFilter("around", (list, cur, n = 5) => {
    const i = list.indexOf(cur);
    if (list.length <= n || i < 0) return list;
    const start = Math.max(0, Math.min(i - Math.floor(n / 2), list.length - n));
    return list.slice(start, start + n);
  });
  eleventyConfig.addFilter("sameSeries", (msgs, name) => (msgs || []).filter((m) => m.series === name));
  // The newest few other messages, for a standalone sermon's side list
  eleventyConfig.addFilter("recentAround", (msgs, cur) => (msgs || []).filter((m) => m !== cur).slice(0, 4));
  eleventyConfig.addFilter("seriesInfo", (series, name) => (series || []).find((s) => s.name === name) || {});
  eleventyConfig.addPassthroughCopy({ "src/favicon.png": "favicon.png", "src/apple-touch-icon.png": "apple-touch-icon.png", "src/_redirects": "_redirects" });
  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["njk", "md", "html", "11ty.js"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk"
  };
}
