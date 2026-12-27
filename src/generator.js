// Seeded level generator. The same seed and spec always give the same level.

import { SIZE, THROWS, makeLevel, personAt, simulate } from './sim.js';
import { openCellsOnPath, solve } from './solver.js';

// mulberry32: a small seeded random number generator returning values in [0, 1).
function makeRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (random, list) => list[Math.floor(random() * list.length)];

const shuffle = (random, list) => {
  const mixed = [...list];
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  return mixed;
};

// Grows a chain from one throw: keep putting a new person (or snowman) in the way of a ball, as long
// as everyone placed so far still joins in. Returns null when it runs out of room. The snowmen used
// are then forgotten: finding where they belong is the puzzle.
function growChain(random, { count, types, snowmen: snowmanCount = 0 }) {
  const thrown = pick(random, THROWS);
  const steps = ['person', ...shuffle(random, [
    ...new Array(count - 1).fill('person'),
    ...new Array(snowmanCount).fill('snowman'),
  ])];
  let level = makeLevel([]);
  let snowmen = [];
  for (const step of steps) {
    const open = openCellsOnPath(level, simulate(level, thrown, snowmen), snowmen);
    let grown = null;
    for (let attempt = 0; attempt < 12 && !grown && open.length > 0; attempt++) {
      const cell = pick(random, open);
      const candidate = step === 'snowman'
        ? { level, snowmen: [...snowmen, cell] }
        : { level: makeLevel([...level.people, { ...cell, type: pick(random, types) }]), snowmen };
      if (simulate(candidate.level, thrown, candidate.snowmen).won) grown = candidate;
    }
    if (!grown) return null;
    ({ level, snowmen } = grown);
  }
  return level;
}

// How promising a level looks, measured on the throws that lose but do hit someone:
//   closeness  the average share of people who join (a losing chain should still be fun to watch)
//   nearMisses how many get all but one or two people
export function measure(level, solution = solve(level)) {
  const useful = solution.results.filter((r) => r.joined > 0);
  const losing = useful.filter((r) => !r.won);
  const total = level.people.length;
  return {
    useful: useful.length,
    closeness: losing.length ? losing.reduce((sum, r) => sum + r.joined / total, 0) / losing.length : 0,
    nearMisses: losing.filter((r) => r.joined >= total - 2).length,
  };
}

// Whether the throw that goes furthest without snowmen is also one to win with. If so, adding a
// snowman to the best chain solves the level ('fair'). If not, that chain is a dead end ('trap').
export function clueOf({ results, wins }) {
  const best = Math.max(...results.map((r) => r.joined));
  const alone = (thrown) => results.find((r) => r.thrown === thrown).joined;
  return wins.some((w) => alone(w.thrown) === best) ? 'fair' : 'trap';
}

// spec: { count, types, minWins, maxWins, snowmen, clue }
// With snowmen, a win is a throw plus where the snowmen stand, and every snowman must be needed.
export function isAcceptable(level, spec) {
  const { minWins = 1, maxWins = 3, types, snowmen = 0, clue } = spec;
  if (!types.every((type) => level.people.some((person) => person.type === type))) return false;
  // Most candidates fail with fewer snowmen already, which is much quicker to find out.
  for (let fewer = 0; fewer < snowmen; fewer++) {
    const { wins, ties } = solve(level, fewer);
    if (wins.length > 0 || ties.length > 0) return false;
  }
  const solution = solve(level, snowmen);
  const { wins, ties } = solution;
  if (ties.length > 0 || wins.length < minWins || wins.length > maxWins) return false;
  return !clue || clueOf(solution) === clue;
}

// Returns the first acceptable level this seed leads to.
export function generateLevel(seed, spec) {
  const random = makeRandom(seed);
  for (let attempt = 0; attempt < 10000; attempt++) {
    const level = growChain(random, spec);
    if (level && isAcceptable(level, spec)) return level;
  }
  throw new Error(`Seed ${seed} found no acceptable level`);
}

// How well the people fill the square: 1 when no two share a row or column (or all 8 are used).
export function spread(level) {
  const rows = new Set(level.people.map((p) => p.y)).size;
  const columns = new Set(level.people.map((p) => p.x)).size;
  return (rows + columns) / (2 * Math.min(level.people.length, SIZE));
}

function adjacentPairs(level) {
  return level.people.filter((p) => personAt(level, p.x + 1, p.y) !== -1).length +
    level.people.filter((p) => personAt(level, p.x, p.y + 1) !== -1).length;
}

// Higher is better: losing throws that come close (they are the player's clues), people spread over
// the whole square rather than huddled together, an even mix of types, and few ways to win.
export function score(level, spec) {
  const solution = solve(level);
  const { closeness, nearMisses, useful } = measure(level, solution);
  const people = level.people.length;
  const counts = {};
  for (const { type } of level.people) counts[type] = (counts[type] ?? 0) + 1;
  const dominance = Math.max(...Object.values(counts)) / people;
  const best = Math.max(...solution.results.filter((r) => !r.won).map((r) => r.joined)) / people;
  const ways = spec.snowmen ? solve(level, spec.snowmen).wins.length / 20 : 0;
  return (
    closeness +
    0.5 * (nearMisses / useful) +
    0.5 * best +
    1.0 * spread(level) -
    1.0 * (adjacentPairs(level) / people) -
    0.5 * dominance -
    0.5 * ways
  );
}
