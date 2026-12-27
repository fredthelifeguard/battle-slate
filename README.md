# 40k Battle Slate

A quick-reference page for Warhammer 40,000 (11th edition) to keep open at the table:

- **Strats**: core and detachment stratagems, filtered by whose turn it is and the phase.
- **Rules**: a condensed, searchable summary of the core rules with section numbers.
- **Sheets**: your army's datasheets, imported from a roster.
- **Ask**: a rules question box answered by Claude. On claude.ai it works as is; anywhere else it needs your own Claude API key.
- **Game**: round, turn and phase tracker, command points, victory points, and an attack calculator.

It is one HTML page and one script, with no build step.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page: markup, styles, rules data and app code. |
| `importers.js` | The roster importers. Pure functions, text in and list out. |
| `tests/test.html` | Tests for the importers. Open it in a browser to run them. |
| `tests/fixtures.js` | Made-up rosters in each supported format. |
| `tests/run.ps1` | Runs the tests in headless Edge or Chrome from PowerShell. |

## Importing a list

Open **Sheets**, then **Import a list**. Choose a file or paste into the box; the page works out what it was given.

| Source | Carries | Notes |
| --- | --- | --- |
| New Recruit HTML export (Share → Pretty print / HTML) | Full datasheets, points, army rules | The most complete import. |
| Yellowscribe code, link or roster data | Full datasheets | No points values and no army-wide rules. See below. |
| Text list (.txt or pasted) | Names, points, wargear | Each unit borrows its datasheet from a roster imported earlier. |

### Yellowscribe

Yellowscribe turns a roster into data for Tabletop Simulator and gives back an eight-character code. The data
sits at `https://yellowscribe.link/get_army_by_id?id=<code>` for ten minutes.

A web page cannot read that address itself: Yellowscribe's server does not allow requests from other sites,
and claude.ai blocks pages from contacting outside hosts. So the import takes one manual step:

1. Paste the code or link and press **Import**.
2. Open the link the page shows, select everything on that tab, and copy it.
3. Paste it into the box and press **Import** again.

You can also paste the roster data straight in, or import it from a saved `.json` file.

### Text lists

The parser looks for lines that carry a points value, so it reads the official app's export, New Recruit's and
BattleScribe's text exports, and lists typed by hand:

```
Legionaries (90 Points)
Chaos Lord [90pts]: Daemon hammer, Plasma pistol
Char1: 1x Warpsmith (70 pts): Forge weapon
- Forgefiend - 645pts
```

Bulleted or indented lines under a unit become its loadout. A text list has no stats, so each unit is matched by
name against datasheets already imported from HTML or Yellowscribe:

- A matched unit shows the saved stats, weapons and abilities with the text list's own points and loadout.
  Weapons on the saved sheet that the text does not name are dimmed, because the sheet may come from a different loadout.
- An unmatched unit shows name, points and wargear only, and fills in once a roster that includes it is imported.

BattleScribe roster files (`.ros`, `.rosz`) are not read directly. Upload them to Yellowscribe, or export HTML from New Recruit.

## Stratagems

The core stratagems are built in. Detachment stratagems are not: a roster lists units, so no import carries
them. Add yours one at a time on the **Strats** tab with **Add a stratagem**.

Each copy of the page keeps its own stratagems (see "Where data is kept"). To carry them from one copy to
another, for example from claude.ai to this site or from a laptop to a phone:

1. On the page that has them, open **Strats**, then **Copy stratagems to another copy of this page**, and press **Copy my stratagems**.
2. On the other page, open the same panel, paste, and press **Add these stratagems**.

Pasting the same set twice updates the stratagems instead of duplicating them.

## Asking Claude

- **On claude.ai** the Ask tab uses the signed-in viewer's Claude session. No key is involved.
- **Anywhere else** the Ask tab shows a field for a Claude API key
  ([how to get one](https://platform.claude.com/docs/en/get-api-key)). The page then calls the Claude API straight
  from the browser with the official JavaScript SDK, loaded from a CDN on first use.

About the key:

- It is saved in that browser's local storage and sent only to Anthropic's API. It is never part of this repo or the site.
- Anyone who uses that browser can use it. Make a key just for this page, in its own workspace with a spend
  limit, and use **Remove my API key** on a shared device.
- Some organizations block API requests sent from a browser; a key from one of those is refused.

About cost: each question sends the rules summary and your datasheets, so it costs a few cents on Opus 5.6, about
half that on Sonnet 5.6, and under a cent on Haiku 5.5. The model picker is on the Ask tab. The rules and datasheets
are cached, so follow-up questions within five minutes cost much less, and the tab shows the token count of the last answer.

## Where data is kept

- **On claude.ai** the page saves lists, custom stratagems and the current game to the artifact's database, so they follow you between devices.
- **Anywhere else** (opened from this folder, or hosted as a static site) they are saved in that browser's local storage, as is the API key.

## Running it

Open `index.html` in a browser. Nothing needs installing.

## Tests

```
powershell -File tests\run.ps1
```

or open `tests/test.html` in a browser.

## Publishing to claude.ai

The page is published as a Claude artifact made of two files, `index.html` and `importers.js`. Ask Claude Code to
republish the artifact from this folder after a change.

## After changing importers.js

Raise the number in `<script src="importers.js?v=4">` in `index.html`. Browsers keep a script for about ten minutes
and a reload does not refetch it, so without a new address visitors would run the old importers with the new page.
