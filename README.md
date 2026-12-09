# smithvillefbc.org

The website for First Baptist Church Smithville, Tennessee.

## How updates work

1. A staff member asks Claude for a change in plain words ("Move Jesus & Joe to 6:15").
2. Claude makes the change on its own branch and opens a pull request with a preview link.
3. An approver checks the preview and merges the pull request.
4. The site goes live automatically within about a minute.

Nothing reaches the live site without an approver merging it. Every change is saved in the history and can be undone.

The rules Claude follows are in [CLAUDE.md](CLAUDE.md).

## Pages

| Page | Address |
|---|---|
| Home | `/` |
| I'm New | `/im-new/` |
| Small Groups | `/small-groups/` |
| Campus Map | `/campus-map/` |
| LEC floor plan | `/campus-map/lec/` |
| New kids building floor plan | `/campus-map/kids-building/` |
| About | `/about/` |
| Español | `/espanol/` |

## Still needed before launch

- Real photos (welcome team, kids' rooms, LEC entrance, staff headshots, series artwork)
- Live and Planning Center links in `src/_data/site.json` (anything starting with `#TODO`)
- Wording marked with `[brackets]`
- The current public-domain version of the Blue Highway font from Typodermic, with its license note

## Technical notes

Built with [Eleventy](https://www.11ty.dev/). `npm run build` outputs the site to `_site/`.

Hosted on Cloudflare Workers, connected to this repository. Settings in the Cloudflare dashboard:

- Production branch: `main`
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Builds for non-production branches: on (this is what posts a preview link on each pull request)

The rest of the hosting settings are in `wrangler.jsonc`.
