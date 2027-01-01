# SmithvilleFBC website — how to update it

This is the website for First Baptist Church Smithville (smithvillefbc.org). Church staff update it by asking Claude in plain words. Follow these rules for every change.

## The approval rule

- **Never push to `main`.** Make every change on a new branch named for it (for example `update-wednesday-times`) and open a pull request.
- The pull request gets a preview link from the host. A church approver reviews it and merges. Merging is what puts it live.
- In the pull request description, say in plain words what changed and why, and who asked for it. Include the preview link once the host posts it.
- One request = one pull request. Don't bundle unrelated changes.

## Where things live

| To change… | Edit this file |
|---|---|
| Phone number, addresses, service times, the "current series", links (giving, forms, calendar, social, podcast) | `src/_data/site.json` |
| Latest message on the Sermons page (title, date, scripture, speaker, and the Resi video ID from the end of its Resi Studio address: `studio.resi.io/media/library/<video id>`) | `latestMessage` in `src/_data/site.json` |
| Staff names, roles, photos | `src/_data/staff.json` (photos go in `src/assets/img/staff/`) |
| News banner at the top of the app's Home screen (cancellations, one-time news) | `src/_data/notices.json`: `title`, optional `detail` and `url`, and the first and last day to show it (`from`, `until`). It comes down on its own. App only, not on the website. |
| Small groups (leaders, rooms, descriptions) and the "Updated" date | `src/_data/smallGroups.json` |
| Wednesday night schedule | `src/_data/wednesday.json` |
| Events on the Events page and in the app (date, time, place, register link) | `src/_data/events.json`. For a weekend with several parts, add a `schedule` list (see Ignite). |
| "Every week" on the Events page (Pickleball, FBC Café) | `src/_data/everyWeek.json`. Add `"app": { "day": "TU/TH", "time": "6:00" }` to list one in the app too. |
| Facility Reservations page: spaces, prices, rules (closed days, notice needed), request form links | `src/_data/facilities.json`. Booked times are **not** here: they come from Planning Center Calendar on their own (see "Room calendars" below). |
| Resources page (RightNow Media, Logos, and any new ones) | `src/_data/resources.json` |
| FaithKids, FBC Students and Preschool pages (times, rooms, contacts, tuition) | `src/_data/kids.json`, `src/_data/students.json`, `src/_data/preschool.json` (FaithKids' Wednesday times come from `wednesday.json`) |
| Mission trips and community days (Missions page; also the "next up" on the Men and Women pages) | `src/_data/events.json`. Give it a `level` ("101", "201", "301") and an `about` line. Add `"audience": "men"` or `"women"` to show it on that page, and `"international": true` for an international trip. Trips appear on their own four months ahead (`MONTHS_AHEAD` in `lib/event-window.js`); international trips always show. Every trip links to its own interest form in Planning Center (duplicate another trip's form to start a new one) with `registerUrl` and `"registerLabel": "I'm interested"`. When the Missions team opens registration for a trip, change that trip's `registerUrl` to the registration page and `registerLabel` to "Register". When a team is set, remove both lines and close the form. |
| Missions page: where we serve, partners, trips with no dates yet | `src/_data/missions.json` |
| Men's and Women's pages (studies, leaders, yearly gatherings) | `src/_data/men.json`, `src/_data/women.json` (their Sunday groups come from `smallGroups.json`; the D-Groups steps are in `src/_data/dgroups.json`) |
| Home page sections and wording | `src/index.njk` |
| I'm New, Small Groups, Resources, About, Español pages | `src/<page>/index.njk` |
| Campus map and floor plans (LEC, new kids building) | `src/_includes/maps/` (drawn as SVG) and `src/campus-map/` |
| Top strip, menu, footer, phone bar | `src/_includes/partials/` and `src/_includes/layouts/base.njk` |
| Colors, fonts, spacing | `src/assets/css/site.css` (colors come from the Smithville FBC design system) |
| Old Subsplash links that should still work | `src/_redirects` |
| "Get the app" page (`/app/`) and the store links | `src/app/index.njk`; the links are `appStore` and `googlePlay` in `src/_data/site.json` |
| The picture that shows when someone shares a link | `src/assets/img/share.jpg` (1200×630). Sermon pages use their series art. |
| The app's content file (`/app/content.json`) | Built automatically from the data files above by `src/app/content.11ty.js`. Edit the data files, not this. |

Prefer editing the data files. The SmithvilleFBC app reads the same data, so a change here updates the app too (the next time someone opens it). A change like "Jesus & Joe now starts at 6:15" is one line in `wednesday.json`, and it updates the home page automatically.

## Facts that must stay right

- **Sunday worship is in the LEC, 201 W. Church St.** Every "Get directions" link goes there (`site.worship.directions`). The church office is 101 W. Church St. Never send guests to 101 for worship.
- Sunday: Small Groups 9:00 AM, Worship 10:00 AM in the LEC. The 8:00 AM Chapel service is listed but not promoted to guests (no childcare, not streamed). Don't put it in the big green labels.
- Live stream and sermons: Resi (`https://sites.resi.io/smithvillefbc`). Giving, forms and registrations: Planning Center / Church Center.
- Bible quotes use the CSB translation. Check any quoted verse word for word before publishing.

## Voice and design

- Follow the Smithville FBC design system (blue `#0f76b5`, green `#8dc63f`, ink `#0a3557`, Blue Highway type). Use the existing CSS classes; don't add new colors. The FaithKids, Students and Preschool pages are the exception: each uses its own ministry style from the design system (KidsSlide, StudentsSlide, the Preschool page), and those colors live only inside `.m-kids`, `.m-students` and `.m-preschool` in `site.css`.
- The full guide is "Voice: how we talk" in the Smithville FBC design system. Read it before writing. A few words to keep the same everywhere: "supper," not "meal"; the kids' service during worship is "FaithKids Worship" (explain it as our children's church); the first time a guest would see "D-Group," say "small discipleship group."
- The Live, Grow and Go boxes on the About page are Pastor Chad's own wording (January 2027). Don't reword them without asking him.
- Write warmly and plainly, the way the church talks: "We'd love to get you connected." "We'll meet you at the door." Short sentences. No jargon.
- Spanish text: mark it with `lang="es"`, use the polite "usted" form, and note in the pull request that a Spanish speaker (Rich and Perla Rico or the Spanish ministry) should read it.
- Every image needs real alt text. Text must stay readable (contrast 4.5:1).

## Room calendars (the LEC and the Harvester)

The calendar on the Facility Reservations page shows what's booked in Planning Center Calendar. To change a booking, change it there. The page picks it up within a few minutes.

- `worker/` reads one view-only iCal feed per building and answers `/rooms.json`. The feed links are the Cloudflare secrets `LEC_FEED` and `HARVESTER_FEED`. **Never put them in a file:** this code is public, and the feeds include renters' event names. To replace one, copy the new link from Planning Center (Calendar → Events → settings → iCal feeds) into the secret.
- Only the church's own events show by name: the ones in `publicEvents` in `facilities.json`, `events.json` and `everyWeek.json`. Everything else shows as "Reserved". Never add a renter's event to that list.
- If Planning Center can't be reached, the page shows the office phone number instead of a calendar, so a taken date never looks open. Open `/rooms.json` on the site to see the reason.
- `npm start` can't read the feeds, so it shows that phone message. To see the calendar on your computer, put the two links in a file named `.dev.vars` (git ignores it) and run `npm run build && npx wrangler dev`.

## At launch (when smithvillefbc.org moves here)

- **Before the switch:** replace `requestForm` in `src/_data/facilities.json` (used for the Café, Activities Building and Chapel) with a Planning Center form. The current one is a page on the old smithvillefbc.org site, so it stops working when the address moves.
- Delete `appPagesUrl` from `src/_data/site.json`. Until then, the app's links to website pages go to the Cloudflare address, because smithvillefbc.org still shows the old Subsplash site.

## Placeholders

Anything in `[square brackets]` or a link starting with `#TODO` is still missing real content. Don't invent facts to fill them. If a request supplies the missing fact, replace the placeholder.

## Checking a change

```
npm install
npm run build      # builds the site into _site/
npm start          # local preview at http://localhost:8080
```

Before opening the pull request: build with no errors, and look at the changed page at phone width (about 390px) and desktop width.
