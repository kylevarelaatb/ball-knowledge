// Extend the daily schedule in days.js up to a given date.
//   node tools/schedule.js 2027-01-06
// Rebuild future days too, so newly added prompts are used straight away:
//   node tools/schedule.js 2027-01-06 --rebuild-from 2026-12-17
// (--rebuild-from must be later than today; today and past days are never changed.)
// Rules for each new day: 7 prompts; prompts never used come first, then the ones
// unused for longest; nothing repeats within 7 days if it can be avoided; at most
// 2 "a player's clubs" (C) and 1 "a manager's teams" (M) prompt; at least one
// Premier League prompt (P) and at least two world/European (W/E) prompts.
// Existing days are never changed.
const { load, writeDays } = require('./load');

const until = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(until || '')) {
  console.error('Usage: node tools/schedule.js YYYY-MM-DD');
  process.exit(1);
}

const { bank, days } = load();
const ids = Object.keys(bank);

const rbIdx = process.argv.indexOf('--rebuild-from');
if (rbIdx > -1) {
  const from = process.argv[rbIdx + 1] || '';
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || from <= today) {
    console.error(`--rebuild-from needs a date after today (${today}); today and past days can't change.`);
    process.exit(1);
  }
  let dropped = 0;
  for (const k of Object.keys(days)) if (k >= from) { delete days[k]; dropped++; }
  console.log(`Rebuilding ${dropped} planned day(s) from ${from}.`);
}

function addDays(k, n) {
  const [y, m, d] = k.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}
function daysBetween(a, b) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}
function seeded(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
}

const lastUsed = {};
for (const k of Object.keys(days).sort()) for (const id of days[k]) lastUsed[id] = k;

const existing = Object.keys(days).sort();
let k = existing.length ? addDays(existing[existing.length - 1], 1) : new Date().toISOString().slice(0, 10);
let added = 0;

while (k <= until) {
  const rnd = seeded(k);
  const gap = id => (lastUsed[id] ? daysBetween(lastUsed[id], k) : 9999);
  const ranked = ids
    .map(id => ({ id, c: bank[id].c, g: gap(id), r: rnd() }))
    .sort((a, b) => b.g - a.g || a.r - b.r);

  const pick = [];
  const count = c => pick.filter(p => p.c === c).length;
  const ok = (p, strict) => {
    if (pick.includes(p)) return false;
    if (strict && p.g < 7) return false;
    if (p.c === 'C' && count('C') >= 2) return false;
    if (p.c === 'M' && count('M') >= 1) return false;
    return true;
  };
  const take = (filter, n, strict) => {
    for (const p of ranked) {
      if (pick.length >= 7 || n <= 0) break;
      if (filter(p) && ok(p, strict)) { pick.push(p); n--; }
    }
  };
  for (const strict of [true, false]) {
    if (!pick.some(p => p.c === 'P')) take(p => p.c === 'P', 1, strict);
    const we = pick.filter(p => p.c === 'W' || p.c === 'E').length;
    if (we < 2) take(p => p.c === 'W' || p.c === 'E', 2 - we, strict);
    take(() => true, 7 - pick.length, strict);
  }

  // Shuffle the order so categories are mixed through the day
  const order = pick.map(p => [rnd(), p.id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  days[k] = order;
  for (const id of order) lastUsed[id] = k;
  added++;
  k = addDays(k, 1);
}

writeDays(days);
console.log(`Added ${added} day(s). Schedule now runs to ${Object.keys(days).sort().pop()}.`);
