// Sanity checks for the prompt bank and schedule. Run before every push:
//   node tools/check.js
// Exits with an error if anything would break the game.
const { load } = require('./load');
const { bank, days, build, match } = load();

const errors = [];
const warn = [];
const err = m => errors.push(m);

for (const [id, q] of Object.entries(bank)) {
  if (!/^[a-z0-9]+$/.test(id)) err(`${id}: id must be lowercase letters/digits`);
  if (!['W', 'E', 'P', 'U', 'C', 'M'].includes(q.c)) err(`${id}: bad category "${q.c}"`);
  if (!q.p || !q.h || !q.a) { err(`${id}: missing p, h or a`); continue; }
  let b;
  try { b = build(q); } catch (e) { err(`${id}: could not parse answers (${e.message})`); continue; }
  if (b.list.length < 4) err(`${id}: needs at least 4 answers`);
  const names = new Set();
  for (const a of b.list) {
    if (!(a.t >= 1 && a.t <= 6) || !Number.isInteger(a.t)) err(`${id}: "${a.name}" has bad tier ${a.t}`);
    if (names.has(a.name)) err(`${id}: duplicate answer "${a.name}"`);
    names.add(a.name);
    // Typing an answer's full name must always find that answer
    const m = match(b, a.name);
    if (m.s !== 'ok' || b.list[m.i].name !== a.name) err(`${id}: typing "${a.name}" gives ${m.s}${m.s === 'ok' ? ' -> ' + b.list[m.i].name : ''}`);
  }
  if (!b.list.some(a => a.t >= 5)) warn.push(`${id}: no tier 5-6 answer (fine, but no deep cut)`);
}

for (const [k, list] of Object.entries(days)) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) err(`days: bad date ${k}`);
  if (list.length !== 7) err(`days ${k}: has ${list.length} prompts, needs 7`);
  if (new Set(list).size !== list.length) err(`days ${k}: repeats a prompt`);
  for (const id of list) if (!bank[id]) err(`days ${k}: unknown prompt id "${id}"`);
}

const sorted = Object.keys(days).sort();
console.log(`Bank: ${Object.keys(bank).length} prompts. Schedule: ${sorted[0]} to ${sorted[sorted.length - 1]} (${sorted.length} days).`);
warn.forEach(w => console.log('note: ' + w));
if (errors.length) {
  console.error('\nFAILED:\n' + errors.map(e => ' - ' + e).join('\n'));
  process.exit(1);
}
console.log('All checks passed.');
