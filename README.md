# Vouch

A connector for Claude and other AI agents that only uses the sources **you** call credible.

You pick the sites and databases you trust on the Vouch website. Vouch turns that list into one link. Add the link to your AI as a connector, and from then on the AI checks sources against your list: trusted ones can be read and cited, everything else is turned away.

## What the AI gets

| Tool | What it does |
|---|---|
| `list_trusted_sources` | Shows the AI your list. |
| `check_source` | Says whether a link is allowed or blocked. |
| `read_trusted_page` | Reads a page, only if its site is on your list. Redirects are checked too. |
| `search_research` | Searches published papers (OpenAlex, with Crossref as backup) and rates each one. Only with the Research papers group on. |
| `lookup_statistic` | Gets World Bank figures by country. Only with the Official statistics group on. |

## Run it on your computer

You need [Node.js](https://nodejs.org) 18 or newer. There is nothing else to install.

- **Mac:** double-click `Start Vouch.command`.
- **Anything else:** run `node server.js`, then open http://localhost:3000.

You can build a list and test links locally. Claude can't reach a link on your own computer, so to actually connect it the site has to be online.

## Put it online (free)

1. Push this project to GitHub.
2. At [vercel.com](https://vercel.com), sign in with GitHub, import the repo and deploy. No settings are needed. The free Hobby plan is for personal, non-commercial projects.
3. Open your new site, build your list and copy the link.
4. In Claude: Customize, Connectors, Add custom connector, paste the link, Add. Menus differ by plan; see [Claude's guide](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp).

Optional: add `OPENALEX_API_KEY` (free at openalex.org, never add a card) under Environment Variables for more paper searches per day.

## How it works

- `public/` is the website. `public/bg.js` draws the animated background. Fonts (Geist, Geist Mono) are bundled in `public/fonts` under the SIL Open Font License. `public/shared/list.js` holds the rules for what a list is and whether a link is on it. The browser and the server both use that one file, so they can't disagree.
- `lib/mcp.js` is a small Model Context Protocol server (the standard AI agents use for tools). `lib/tools.js` defines the tools.
- Your list is stored inside the connector link (`/mcp?list=...`). There are no accounts and no database.

## What it can't do

- It can't force an AI to obey. It gives the AI the rules and refuses blocked sources. Check the links your AI cites.
- It can't tell whether the AI summarized a source correctly.
- It only searches research papers and statistics. Other trusted sites can be checked and read, not searched.
- Sites that block automated readers or need a login can't be read.
- It has not yet been tested against a live Claude connection. That needs the site online first.

## Tests

`npm test`

## License

MIT
