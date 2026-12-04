import assert from 'node:assert/strict';
import ts from 'typescript';
import fs from 'node:fs';
const source = fs
  .readFileSync('lib/study.ts', 'utf8')
  .replace(
    "import problems from './problems.json';",
    `const problems = ${fs.readFileSync('lib/problems.json', 'utf8')};`,
  );
const code = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const { batches, schedule, parseBackup, updateStatus, dateKey, addDays } =
  await import(
    `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`
  );
const initial = { version: 1, startDate: '2026-09-01', entries: {} };
assert.equal(batches.flat().length, 100);
assert.equal(new Set(batches.flat().map((p) => p.id)).size, 100);
for (const batch of batches) {
  assert.equal(new Set(batch.map((p) => p.category)).size, 1);
  assert.ok(
    batch.reduce(
      (s, p) => s + { EASY: 20, MEDIUM: 40, HARD: 60 }[p.difficulty],
      0,
    ) <= 60,
  );
}
assert.equal(schedule(initial, '2026-09-07')[0].date, '2026-09-07');
assert.equal(schedule(initial, '2026-09-07')[1].date, '2026-09-08');
let state = initial;
for (const p of batches[0])
  state = updateStatus(state, p.id, 'review', new Date('2026-09-07T12:00:00'));
assert.equal(schedule(state, '2026-09-07')[0].complete, true);
assert.equal(schedule(state, '2026-09-07')[1].date, '2026-09-08');
assert.equal(schedule(state, '2026-09-12')[0].date, '2026-09-07');
assert.equal(schedule(state, '2026-09-12')[1].date, '2026-09-12');
assert.equal(schedule(state, '2026-09-12')[2].date, '2026-09-13');
state = updateStatus(
  state,
  batches[0][0].id,
  'mastered',
  new Date('2026-09-10T12:00:00'),
);
assert.equal(state.entries[batches[0][0].id].completedOn, '2026-09-07');
assert.deepEqual(parseBackup(JSON.stringify(state)), state);
const undo = updateStatus(
  state,
  batches[0][0].id,
  'todo',
  new Date('2026-09-12T12:00:00'),
);
assert.equal(schedule(undo, '2026-09-12')[0].complete, false);
assert.equal(schedule(undo, '2026-09-12')[0].date, '2026-09-12');
assert.equal(undo.entries[batches[0][0].id].completedOn, undefined);
assert.equal(
  schedule({ ...initial, startDate: '2026-10-01' }, '2026-09-07')[0].date,
  '2026-10-01',
);
assert.equal(addDays('2026-12-31', 1), '2027-01-01');
assert.equal(dateKey(new Date('2026-09-07T00:01:00')), '2026-09-07');
for (const bad of [
  '{}',
  'invalid',
  JSON.stringify({ ...initial, version: 2 }),
  JSON.stringify({ ...initial, startDate: '2026-02-31' }),
  JSON.stringify({
    ...initial,
    entries: { 1: { status: 'wrong', updatedAt: '2026-09-07' } },
  }),
  JSON.stringify({
    ...initial,
    entries: { 99999: { status: 'todo', updatedAt: '2026-09-07' } },
  }),
])
  assert.throws(() => parseBackup(bad));
assert.throws(() => updateStatus(initial, 99999, 'todo'));
assert.throws(() => updateStatus(initial, 1, 'constructor'));
assert.equal(initial.entries[1], undefined);
console.log(
  `Schedule, date boundaries, progress, backup validation passed. ${batches.length} days / 100 problems.`,
);
