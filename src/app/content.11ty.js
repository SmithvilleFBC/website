// The SmithvilleFBC app reads this file (smithvillefbc.org/app/content.json)
// every time it opens. It is built from the same data files as the website,
// so a change to site.json, wednesday.json or events.json updates both.
// Placeholders ([brackets] or #TODO links) are left out so the app never
// shows them.

import { churchToday, isPosted } from "../../lib/event-window.js";

const real = (v) => typeof v === "string" && v.trim() && !v.includes("[") && !v.startsWith("#TODO");
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ""));
const shortTime = (t) => t.replace(/:00 (AM|PM)$/, ":00").replace(/ (AM|PM)$/, "");

// A series' title graphic (site.currentSeries.art, or .art on one of its
// recent series), found by series name. Undefined when there isn't one.
const seriesArt = (site, name) => {
  const all = [site.currentSeries || {}, ...(site.currentSeries?.recent || [])];
  const hit = all.find((x) => x.name && name && x.name.trim().toLowerCase() === name.trim().toLowerCase());
  return hit && real(hit.art) ? hit.art : undefined;
};

// A multi-part event's schedule ("schedule" in events.json) becomes lines at
// the end of its description, since the app shows only the description.
const withSchedule = ({ schedule, ...e }) =>
  schedule ? { ...e, description: [e.description, schedule.map(([when, what]) => `${when}: ${what}`).join("\n")].filter(Boolean).join("\n\n") } : e;

// Mission trips describe themselves in "about" (used on the Missions page). The
// app's event screen shows only the description, so send it as one there, with
// a trip's kind and level under it. A description written for the event wins.
const withAbout = (e) => (e.about && !e.description ? { ...e, description: [e.about, /trip/i.test(e.summary || "") ? e.summary : ""].filter(Boolean).join("\n\n") } : e);

// An all-day event with no end is over at the end of its day. Without this, app
// version 7.0.0 build 3020 and earlier hide it at 1:00 that morning.
const withLastMinute = (e) => (e.allDay && !e.end ? { ...e, end: `${e.start.slice(0, 10)}T23:59:00` } : e);

// Same Resi player the website's Sermons page uses (see resiVideoId in eleventy.config.js).
const latestVideo = (site) => {
  const m = site.latestMessage || {};
  if (!real(m.videoId) || !real(m.title) || !site.resi?.accountId) return [];
  const id = Buffer.from(`${site.resi.accountId}:${m.videoId}`).toString("base64");
  const series = m.title.includes(":") ? m.title.split(":")[0].trim() : undefined;
  return [clean({
    title: m.title,
    date: real(m.date) ? m.date : undefined,
    series,
    image: seriesArt(site, series),
    url: `https://control.resi.io/webplayer/video.html?id=${id}&type=library&autoplay=false`,
  })];
};

// Sermon library (src/_data/sermons.json). The list goes in content.json;
// each sermon's summary and discussion questions are a small separate file,
// /app/sermons/<id>.json (built by src/app/sermon-notes.11ty.js), that the
// app loads when someone opens that sermon.
export const sermonSlug = (m) => m.slug || `${m.series || ""} ${m.title}`.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const sermonList = (site, sermons, page) => {
  const art = (m) => {
    const name = m.series || "Standalone Sermons";
    const s = (sermons.series || []).find((x) => x.name === name) || {};
    const a = m.art || s.art;
    return a ? (a.startsWith("http") ? a : page(a)) : undefined;
  };
  return (sermons.messages || []).map((m) => clean({
    id: sermonSlug(m),
    title: m.title,
    series: m.series,
    date: m.date,
    scripture: m.scripture,
    speaker: m.speaker,
    image: art(m),
    video: m.videoId && site.resi?.accountId ? `https://control.resi.io/webplayer/video.html?id=${Buffer.from(`${site.resi.accountId}:${m.videoId}`).toString("base64")}&type=library&autoplay=false` : undefined,
    podcastTitle: m.podcastTitle || (m.series ? `${m.series}: ${m.title}` : m.title),
    notes: m.summary || m.questions ? true : undefined,
    web: page(`/watch/${sermonSlug(m)}/`),
  }));
};

const recentSeries = (site, sermons, page, n) => {
  const current = (site.currentSeries?.name || "").trim().toLowerCase();
  const names = [];
  for (const m of sermons.messages) {
    if (m.series && !names.includes(m.series) && m.series.trim().toLowerCase() !== current) names.push(m.series);
  }
  return names.slice(0, n).map((name) => {
    const art = (sermons.series || []).find((x) => x.name === name)?.art;
    return clean({
      title: name,
      image: art ? (art.startsWith("http") ? art : page(art)) : undefined,
      url: page(`/watch/?series=${encodeURIComponent(name)}#messages`),
    });
  });
};

export const data = {
  permalink: "/app/content.json",
  eleventyExcludeFromCollections: true,
};

export function render({ site, wednesday, events, sermons, everyWeek, notices }) {
  const sunday = site.sunday || [];
  const worship = sunday.find((s) => /worship/i.test(s.what) && s.guestFacing) || sunday[sunday.length - 1];
  const others = sunday.filter((s) => s !== worship).sort((a, b) => Number(b.guestFacing) - Number(a.guestFacing)).map((s) => `${s.what} ${shortTime(s.time)}${s.guestFacing ? "" : ` in ${s.where.replace(/^the /, "the ")}`}`);
  const firstWed = wednesday.map((w) => w.times[0][0]).sort()[0];
  const watch = site.links.watch;
  // Until smithvillefbc.org moves off Subsplash, app links to website pages
  // go to the new site's Cloudflare address. At launch, delete appPagesUrl
  // from site.json and they switch to smithvillefbc.org.
  const page = (path) => `${site.appPagesUrl || site.url}${path}`;

  const content = {
    updated: new Date().toISOString().slice(0, 10),
    sunday: {
      headline: `Worship at ${shortTime(worship.time)}`,
      place: site.worship.building.replace(/^the /, "The "),
      address: site.worship.address,
      note: others.join(" · "),
    },
    links: clean({
      watch,
      give: site.links.give,
      giveManage: real(site.links.give) ? `${site.links.give.replace(/\/$/, "")}/profile` : undefined,
      directions: site.worship.directions,
      podcastApple: real(site.links.podcastApple) ? site.links.podcastApple : undefined,
      podcastSpotify: real(site.links.podcastSpotify) ? site.links.podcastSpotify : undefined,
      // Home screen "FBC Café" card. Remove the link to hide the card.
      cafe: real(site.links.cafe) ? site.links.cafe : undefined,
      // Folder of per-sermon notes files (summary and discussion questions).
      sermonNotes: page("/app/sermons/"),
    }),
    // Banner at the top of the app's Home screen (src/_data/notices.json). The
    // app shows each one only from its "from" day through its "until" day.
    notices: (notices || []).filter((n) => n.until >= churchToday()).map(clean),
    currentSeries: clean({
      title: site.currentSeries.name,
      blurb: real(site.currentSeries.blurb) ? site.currentSeries.blurb : undefined,
      image: real(site.currentSeries.art) ? site.currentSeries.art : undefined,
      url: site.currentSeries.url || watch,
    }),
    // The six series before the current one, newest first, from the sermon
    // library, so this row keeps itself up to date. The app opens each one in
    // its library. (Falls back to site.currentSeries.recent without a library.)
    moreSeries: sermons?.messages?.length
      ? recentSeries(site, sermons, page, 6)
      : (site.currentSeries.recent || []).map((s) => clean({ title: s.name, image: real(s.art) ? s.art : undefined, url: s.url || watch })),
    // The app's "Latest videos" list: the same latest message the website's
    // Sermons page plays. The weekly podcast task updates latestMessage in
    // site.json, so the website and the app change together.
    episodes: latestVideo(site),
    // Every sermon in the library, newest first (the app's Sermons screens).
    sermons: sermonList(site, sermons || {}, page),
    events: (events || []).filter((e) => isPosted(e)).map(withAbout).map(withLastMinute).map(withSchedule).map(clean),
    weekly: [
      {
        day: "WED",
        time: firstWed,
        title: "Wednesday Nights",
        detail: wednesday.map((w) => w.name.replace(/ Classes$/, "").replace(/^FBC /, "")).join(" · "),
      },
      // From everyWeek.json: the ones with an "app" day and time. (The café has its own card on Home.)
      ...(everyWeek || []).filter((w) => w.app).map((w) => ({ day: w.app.day, time: w.app.time, title: w.title, detail: `${w.where} · ${w.about.replace(/\.$/, "")}` })),
      {
        day: "SUN",
        time: shortTime(worship.time),
        title: "Sunday Worship",
        detail: [site.worship.building.replace(/^the /, "The "), ...sunday.filter((s) => s.guestFacing && s !== worship).map((s) => `${s.what} at ${shortTime(s.time)}`)].join(" · "),
      },
    ],
    more: [
      {
        section: "GET CONNECTED",
        items: [
          { title: "Plan a visit", detail: "We'll meet you at the door", url: site.links.planVisit, icon: "visit" },
          { title: "Small groups", detail: "Sundays at 9:00", url: page("/small-groups/"), icon: "groups" },
          { title: "Prayer request", url: site.links.prayer, icon: "prayer" },
          { title: "Connect card", url: site.links.connectCard, icon: "card" },
        ].filter((i) => real(i.url)),
      },
      {
        section: "MINISTRIES",
        items: [
          { title: "FaithKids", detail: "Kids through 5th grade", url: page("/kids/"), icon: "kids" },
          { title: "FBC Students", detail: "6th–12th grade", url: page("/students/"), icon: "students" },
          { title: "Preschool", detail: "Mondays and Wednesdays", url: page("/preschool/"), icon: "preschool" },
          { title: "Men", url: page("/men/"), icon: "person" },
          { title: "Women", url: page("/women/"), icon: "person" },
          { title: "Missions", detail: "Trips and community days", url: page("/missions/"), icon: "globe" },
        ],
      },
      {
        section: "FIND YOUR WAY",
        items: [
          { title: "I'm new", detail: "What to expect on Sunday", url: page("/im-new/"), icon: "info" },
          { title: "Campus map", detail: "Tap a building to see inside", url: page("/campus-map/"), icon: "map" },
          { title: "Español", url: page("/espanol/"), icon: "globe" },
        ],
      },
      {
        section: "ABOUT",
        items: [
          { title: "About us", detail: "Mission, beliefs, staff", url: page("/about/"), icon: "info" },
          { title: "Resources", detail: "RightNow Media, Logos and more", url: page("/resources/"), icon: "play" },
          { title: "Contact", detail: site.phone, url: site.phoneLink, icon: "phone" },
          { title: "Privacy policy", url: page("/privacy/"), icon: "info" },
        ],
      },
    ],
    giving: {
      inPerson: `During worship at ${site.worship.building.replace(/^the /, "the ")}`,
      byMail: `${site.name}, ${site.office.address}, ${site.office.cityStateZip}`,
    },
  };
  return JSON.stringify(content, null, 2);
}
