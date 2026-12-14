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
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
    return (events || []).filter((e) => (e.end || e.start).slice(0, 10) >= today).sort((x, y) => x.start.localeCompare(y.start));
  });
  eleventyConfig.addPassthroughCopy({ "src/favicon.png": "favicon.png", "src/apple-touch-icon.png": "apple-touch-icon.png", "src/_redirects": "_redirects" });
  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["njk", "md", "html", "11ty.js"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk"
  };
}
