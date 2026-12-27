import test from 'node:test';
import assert from 'node:assert/strict';
import { SIZE, THROWS, findThrow, formatLevel, parseLevel, personAt, simulate } from '../src/sim.js';
import { solve } from '../src/solver.js';
import { clueOf, generateLevel, isAcceptable } from '../src/generator.js';
import { LEVELS } from '../src/levels.js';

const ALL = ['kid', 'teen', 'adult'];

test('the solver tries all 32 throws and finds the winning ones', () => {
  // Two adults in a row can be joined up from either end of that row, and in no other way.
  const level = parseLevel(['........', '.A...A..', ...Array(6).fill('........')]);
  const { results, wins, ties } = solve(level);
  assert.equal(results.length, 32);
  assert.deepEqual(wins.map((w) => `${w.thrown.side} ${w.thrown.lane}`).sort(), ['left 1', 'right 1']);
  assert.equal(ties.length, 0);
});

test('the solver reports ties, and the generator refuses such a level', () => {
  // The tie from sim.test.js: throwing from the left makes two balls meet on the adult.
  const level = parseLevel([
    '........', '...T.T..', '........', '...K.A..', '........', '...K.K..', '........', '........',
  ]);
  const solution = solve(level);
  assert.deepEqual(solution.ties.map((t) => `${t.thrown.side} ${t.thrown.lane}`), ['left 3']);
  assert.ok(solution.wins.length >= 1, 'it is refused for the tie, not for lack of a win');
  assert.equal(isAcceptable(level, { types: ALL, minWins: 1, maxWins: 32 }), false);
});

test('the same seed always gives the same level, and seeds differ', () => {
  const spec = { count: 7, types: ALL, minWins: 1, maxWins: 3 };
  const rows = (seed) => formatLevel(generateLevel(seed, spec)).join('\n');
  assert.equal(rows(42), rows(42));
  assert.notEqual(rows(42), rows(43));
});

test('generated levels always follow the rules', () => {
  for (let seed = 0; seed < 300; seed++) {
    const count = 4 + (seed % 7);
    const level = generateLevel(seed, { count, types: ALL, minWins: 1, maxWins: 3 });
    const { wins, ties } = solve(level);
    assert.equal(level.people.length, count);
    assert.equal(ties.length, 0);
    assert.ok(wins.length >= 1 && wins.length <= 3);
  }
});

// Every way to stand `count` snowmen on empty cells, with no shortcuts.
function* placements(level, count, from = 0) {
  yield [];
  if (count === 0) return;
  for (let i = from; i < SIZE * SIZE; i++) {
    const cell = { x: i % SIZE, y: Math.floor(i / SIZE) };
    if (personAt(level, cell.x, cell.y) !== -1) continue;
    for (const rest of placements(level, count - 1, i + 1)) yield [cell, ...rest];
  }
}

test('the snowman solver misses nothing that trying every cell would find', () => {
  // The solver only tries cells that balls fly through. A snowman anywhere else is never reached, so
  // the full search must find the same throws winning with the same snowmen that were reached.
  for (const { rows, spec } of LEVELS.filter((l) => l.spec.snowmen > 0)) {
    const level = parseLevel(rows);
    const inOrder = (snowmen) => [...snowmen].sort((a, b) => a.y - b.y || a.x - b.x);
    const found = new Set(solve(level, spec.snowmen).wins.map((w) => JSON.stringify([w.thrown, inOrder(w.snowmen)])));
    const all = new Set();
    for (const snowmen of placements(level, spec.snowmen)) {
      for (const thrown of THROWS) {
        const run = simulate(level, thrown, snowmen);
        assert.equal(run.tie, null);
        if (run.won) all.add(JSON.stringify([thrown, snowmen]));
      }
    }
    assert.deepEqual([...all].sort(), [...found].sort());
  }
});

test('there are 15 different levels that bring in one idea at a time', () => {
  assert.equal(LEVELS.length, 15);
  assert.equal(new Set(LEVELS.map(({ rows }) => rows.join())).size, 15);
  const snowmen = LEVELS.map(({ spec }) => spec.snowmen);
  assert.deepEqual(snowmen.slice(0, 5), [0, 0, 0, 0, 1], 'the snowman arrives on level 5');
  assert.equal(parseLevel(LEVELS[0].rows).people.length, 4);
  assert.equal(parseLevel(LEVELS[14].rows).people.length, 11);
});

LEVELS.forEach(({ rows, seed, spec, hint }, i) => {
  test(`level ${i + 1} can be won, never ties, needs every snowman, and matches its seed`, () => {
    const level = parseLevel(rows);
    const { wins, ties } = solve(level, spec.snowmen);
    assert.equal(ties.length, 0);
    assert.ok(wins.length >= spec.minWins && wins.length <= spec.maxWins);
    for (const { snowmen } of wins) assert.equal(snowmen.length, spec.snowmen);
    if (spec.snowmen === 0) assert.ok(wins.length <= 3);
    if (spec.clue) assert.equal(clueOf(solve(level, spec.snowmen)), spec.clue);
    const hinted = simulate(level, findThrow(hint.side, hint.lane), hint.snowmen);
    assert.equal(hinted.joined, level.people.length, 'the hint wins');
    if (seed !== null) assert.deepEqual(formatLevel(generateLevel(seed, spec)), rows);
  });
});
