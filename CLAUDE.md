# Ball Knowledge: notes for Claude

A static daily football trivia site (Krillion-style). Pushing to `main` deploys to https://ballknowledgeillion.netlify.app through Netlify. There is no build step. README.md has the full file map and rules.

## Weekly prompt routine

1. Read `bank.js` and `days.js`. Note the categories (W, E, P, U, C, M) and which prompts already exist.
2. Write about 15 NEW prompts and append them to `bank.js` (keep the existing style; use new ids).
   - Closed lists only, where you can name every valid answer. Avoid open-ended lists you can't enumerate completely.
   - Use web search to verify anything that could have changed since your training data (latest winners, current clubs and managers, current squads), and put the cut-off in the hint.
   - Spread them out: roughly 4 world/European (W/E), 3 Premier League/English (P), 2 USA/MLS (U), 3 player-career (C), 2 manager-career (M), plus anything topical.
   - Tier 1 = the answer most people give, tier 6 = almost nobody. Every prompt should have at least one tier 5–6 answer if possible.
   - Add aliases: surnames, nicknames, common spellings, lowercase without accents. List a shared word under both answers if it's ambiguous.
3. NEVER rename or delete existing ids, and NEVER change days in `days.js` that are today or earlier (crowd scores are keyed by date + position).
4. Run `node tools/schedule.js <today + 28 days> --rebuild-from <today + 2 days>`. This replans every future day with the whole bank, so the new prompts appear within days and repeats stay as far apart as possible. (Today + 2 leaves the day already running in any time zone untouched.)
5. Run `node tools/check.js`. It must print "All checks passed". Fix and re-run if not.
6. Commit with a short message (e.g. "Add 15 prompts, schedule to YYYY-MM-DD") and push to `main`.
7. Report back with a short list of the new prompts and any facts you weren't 100% sure of.
