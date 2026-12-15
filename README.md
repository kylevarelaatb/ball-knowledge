# Ball Knowledge

A daily football trivia game, inspired by Krillion. There are 7 prompts a day with 25 seconds each, and the more niche your correct answer, the more points it scores.

Live site: https://ballknowledgeillion.netlify.app (Netlify redeploys automatically on every push to `main`).

## Files

| File | What it is |
|---|---|
| `index.html` | The game (one page, no build step) |
| `bank.js` | Every prompt and its accepted answers, with niche tiers 1–6 |
| `days.js` | Which 7 prompts run on which date (generated) |
| `config.js` | Supabase URL + publishable key for crowd scoring (public by design) |
| `tools/schedule.js` | Extends `days.js`: `node tools/schedule.js YYYY-MM-DD` |
| `tools/check.js` | Validates everything: `node tools/check.js` (must pass before pushing) |
| `supabase-setup.sql` | The database setup (already applied) |

If `days.js` runs out, the page picks a repeatable mix from the bank for that date, so the site never goes blank.

## Adding prompts (weekly routine)

1. Add new prompts to `bank.js`. Use a new lowercase id and **never rename or delete an existing id**.
   - Closed lists only: every valid answer must be listed, or players get told a right answer is wrong.
   - Tier 1 = the answer most people give (10 pts), tier 6 = almost nobody (100 pts).
   - Add common aliases: surnames, nicknames, abbreviations (lowercase, no accents).
   - If a word could mean two answers (e.g. "Ronaldo"), list it under both so the game asks the player to be more specific.
   - Check facts that could have changed recently (latest winners, current clubs) with a web search, and put the cut-off in the hint ("1930 to 2026").
2. Run `node tools/schedule.js <date ~4 weeks ahead> --rebuild-from <today + 2 days>`. This replans all future days with the whole bank: never-used prompts come first and repeats are pushed as far apart as possible. Today and past days are never changed.
3. Run `node tools/check.js`. Fix anything it reports.
4. Commit and push to `main`.

**Never edit past days in `days.js`.** Crowd scores are stored by date and prompt position, so changing a past day would mix up its scores.
