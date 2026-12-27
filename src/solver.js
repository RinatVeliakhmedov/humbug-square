// Tries every throw on a level, with every useful placement of the player's snowmen.

import { SIZE, THROWS, personAt, simulate } from './sim.js';

// The empty cells balls flew through during a run. Putting a snowman anywhere else changes nothing,
// which is what keeps the search below both exact and small.
export function openCellsOnPath(level, run, snowmen = []) {
  const cells = new Map();
  for (const frame of run.frames) {
    for (const { end, toX, toY } of frame.balls) {
      if (end !== 'fly' || personAt(level, toX, toY) !== -1) continue;
      if (snowmen.some((s) => s.x === toX && s.y === toY)) continue;
      cells.set(toY * SIZE + toX, { x: toX, y: toY });
    }
  }
  return [...cells.values()];
}

const key = (snowmen) => snowmen.map((s) => s.y * SIZE + s.x).sort((a, b) => a - b).join();

// results: each throw without any snowman.
// wins:    each { thrown, snowmen } that joins everyone, using at most `count` snowmen.
// ties:    each { thrown, snowmen } where two balls reach someone unhit on the same beat.
export function solve(level, count = 0) {
  const results = [];
  const wins = [];
  const ties = [];
  for (const thrown of THROWS) {
    const seen = new Set();
    const explore = (snowmen) => {
      if (seen.has(key(snowmen))) return;
      seen.add(key(snowmen));
      const run = simulate(level, thrown, snowmen);
      if (snowmen.length === 0) {
        results.push({ thrown, joined: run.joined, won: run.won, tie: run.tie });
      }
      if (run.tie) ties.push({ thrown, snowmen });
      if (run.won) wins.push({ thrown, snowmen });
      if (snowmen.length < count && !run.tie) {
        for (const cell of openCellsOnPath(level, run, snowmen)) explore([...snowmen, cell]);
      }
    };
    explore([]);
  }
  return { results, wins, ties };
}
