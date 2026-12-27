import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DOWN, LEFT, RIGHT, UP, SIZE, THROWS, TYPE_BY_LETTER,
  findThrow, formatLevel, makeLevel, parseLevel, personAt, preview, simulate,
} from '../src/sim.js';

// Builds a level from a few people: at({ K: [[3, 4]], A: [[1, 1]] }), as [column, row].
function at(spec) {
  const people = [];
  for (const [letter, cells] of Object.entries(spec)) {
    for (const [x, y] of cells) people.push({ x, y, type: TYPE_BY_LETTER[letter] });
  }
  return makeLevel(people);
}

const play = (level, side, lane) => simulate(level, findThrow(side, lane));

// The beat on which the person at a cell was first hit, or null.
const beatAt = (level, run, x, y) => run.hitBeat[personAt(level, x, y)];

// The directions of the balls that left a cell on the beat after it was hit.
function thrownFrom(level, run, x, y) {
  const beat = beatAt(level, run, x, y);
  const frame = run.frames[beat];
  return (frame?.balls ?? []).filter((b) => b.x === x && b.y === y).map((b) => b.dir).sort();
}

test('there are 32 different throws, eight from each side', () => {
  assert.equal(THROWS.length, 32);
  assert.equal(new Set(THROWS.map((t) => `${t.x},${t.y},${t.dir}`)).size, 32);
  for (const side of ['top', 'right', 'bottom', 'left']) {
    assert.equal(THROWS.filter((t) => t.side === side).length, SIZE);
  }
});

test('a ball moves one cell per beat', () => {
  const level = at({ A: [[4, 2]] });
  assert.equal(beatAt(level, play(level, 'left', 2), 4, 2), 5);
  assert.equal(beatAt(level, play(level, 'right', 2), 4, 2), 4);
  assert.equal(beatAt(level, play(level, 'top', 4), 4, 2), 3);
  assert.equal(beatAt(level, play(level, 'bottom', 4), 4, 2), 6);
});

// Expected directions for a ball from each side. "Left" and "right" are the ball's own.
const reactions = {
  K: { left: [UP, DOWN], right: [UP, DOWN], top: [RIGHT, LEFT], bottom: [RIGHT, LEFT] },
  T: { left: [DOWN], right: [UP], top: [LEFT], bottom: [RIGHT] },
  A: { left: [RIGHT], right: [LEFT], top: [DOWN], bottom: [UP] },
};
for (const [letter, bySide] of Object.entries(reactions)) {
  for (const [side, dirs] of Object.entries(bySide)) {
    test(`${TYPE_BY_LETTER[letter]} hit by a ball from the ${side} throws the right way`, () => {
      const level = at({ [letter]: [[3, 3]] });
      const run = play(level, side, 3);
      assert.deepEqual(thrownFrom(level, run, 3, 3), [...dirs].sort());
    });
  }
}

test('a person hit on one beat reaches a neighbor on the next', () => {
  const level = at({ A: [[2, 0], [3, 0], [6, 0]] });
  const run = play(level, 'left', 0);
  assert.equal(beatAt(level, run, 2, 0), 3);
  assert.equal(beatAt(level, run, 3, 0), 4);
  assert.equal(beatAt(level, run, 6, 0), 7);
});

test('a ball is blocked by the first person it reaches', () => {
  // The teen turns the ball down, so the adult behind the teen is never reached.
  const level = at({ T: [[2, 4]], A: [[5, 4]] });
  const run = play(level, 'left', 4);
  assert.equal(beatAt(level, run, 2, 4), 3);
  assert.equal(beatAt(level, run, 5, 4), null);
  assert.equal(run.joined, 1);
  assert.equal(run.won, false);
});

test('a repeat hit stops the ball and causes no second reaction', () => {
  // The kid throws up and down. The upper teen sends its ball right, then the next teen down, the
  // next left, and the last one is the kid again, hit from the right on a later beat.
  const level = at({ K: [[2, 4]], T: [[2, 1], [5, 1], [5, 4]] });
  const run = play(level, 'left', 4);
  assert.equal(run.joined, 4);
  assert.equal(run.won, true);

  const stops = run.frames.flatMap((f, i) => f.balls.filter((b) => b.end === 'stop').map((b) => ({ ...b, beat: i + 1 })));
  assert.equal(stops.length, 1);
  assert.deepEqual([stops[0].toX, stops[0].toY, stops[0].dir], [2, 4, LEFT]);
  assert.equal(stops[0].beat, run.frames.length, 'nothing is thrown after the repeat hit');
  assert.equal(beatAt(level, run, 2, 4), 3, 'the first hit is the one that counts');
});

// A kid in the middle of the left side sends balls up and down. Both turn right, then turn back
// toward the adult at (5,3), arriving from above and below after the same number of beats.
const LOOP = { K: [[3, 3], [3, 5], [5, 5]], T: [[3, 1], [5, 1]], A: [[5, 3]] };

test('two balls reaching the same unhit person on the same beat is a tie', () => {
  const level = at(LOOP);
  const run = play(level, 'left', 3);
  assert.deepEqual(run.tie, { beat: 10, person: personAt(level, 5, 3) });
  assert.equal(run.won, false, 'a tie never counts as a win');
});

test('two balls reaching an already hit person on the same beat is not a tie', () => {
  // Same level from the other side: the adult is hit first, and both balls come back to them later.
  const level = at(LOOP);
  const run = play(level, 'right', 3);
  assert.equal(beatAt(level, run, 5, 3), 3);
  assert.equal(run.frames[10].balls.filter((b) => b.end === 'stop' && b.toX === 5 && b.toY === 3).length, 2);
  assert.equal(run.tie, null);
  assert.equal(run.won, true);
  assert.equal(run.wonBeat, 9);
});

test('balls pass through each other', () => {
  // The same loop with a longer way round at the top. The adult is hit from below first and throws
  // up, straight through the ball that is still coming down.
  const level = at({ ...LOOP, T: [[3, 0], [5, 0]] });
  const run = play(level, 'left', 3);
  assert.equal(run.tie, null);
  assert.equal(beatAt(level, run, 5, 3), 10);
  const meeting = run.frames[10].balls.filter((b) => b.toX === 5 && b.toY === 2);
  assert.deepEqual(meeting.map((b) => [b.dir, b.end]).sort(), [[UP, 'fly'], [DOWN, 'fly']]);
  const next = run.frames[11].balls.map((b) => [b.dir, b.toX, b.toY, b.end]).sort();
  assert.deepEqual(next, [[UP, 5, 1, 'fly'], [DOWN, 5, 3, 'stop']]);
});

test('a snowman bursts left, right and straight on, and does not count as a person', () => {
  const level = at({ A: [[3, 0], [3, 7], [7, 3]] });
  const run = simulate(level, findThrow('left', 3), [{ x: 3, y: 3 }]);
  assert.equal(run.burstBeat[0], 4);
  assert.deepEqual(run.frames[4].balls.map((b) => [b.x, b.y, b.dir]).sort(), [[3, 3, UP], [3, 3, RIGHT], [3, 3, DOWN]]);
  assert.equal(run.total, 3);
  assert.equal(run.won, true);
  assert.equal(play(level, 'left', 3).joined, 1, 'without the snowman only the adult at the end joins');
});

test('a burst snowman leaves an empty cell that balls fly through', () => {
  // The first kid splits the ball. The left half bursts the snowman at (2,6) on beat 10. The right half
  // goes round by the two teens and comes back along row 6, through that same cell, on beat 14.
  const level = at({ K: [[5, 1], [2, 1]], T: [[7, 1], [7, 6]] });
  const run = simulate(level, findThrow('top', 5), [{ x: 2, y: 6 }]);
  assert.equal(run.burstBeat[0], 10);
  const through = run.frames.flatMap((f, i) => f.balls.map((b) => ({ ...b, beat: i + 1 })))
    .filter((b) => b.toX === 2 && b.toY === 6);
  assert.deepEqual(through.map((b) => [b.beat, b.end]), [[10, 'burst'], [14, 'fly']]);
});

test('two balls reaching a snowman on the same beat is a tie', () => {
  const level = at({ K: [[3, 3], [3, 5], [5, 5]], T: [[3, 1], [5, 1]] });
  const run = simulate(level, findThrow('left', 3), [{ x: 5, y: 3 }]);
  assert.deepEqual(run.tie, { beat: 10, snowman: 0 });
  assert.equal(run.won, false);
});

test('a chain ends when every ball has left the board', () => {
  const level = at({ A: [[3, 3]], K: [[0, 0]] });
  const run = play(level, 'left', 3);
  assert.equal(run.joined, 1);
  assert.equal(run.won, false);
  assert.equal(run.frames.length, 9, 'four beats to the adult, four more across, one to leave');
  assert.deepEqual(run.frames.at(-1).balls.map((b) => b.end), ['gone']);
});

test('a throw along an empty row hits nobody', () => {
  const level = at({ A: [[3, 3]] });
  const run = play(level, 'left', 0);
  assert.equal(run.joined, 0);
  assert.equal(run.won, false);
  assert.equal(run.frames.length, SIZE + 1);
});

test('the player wins on the beat the last person is hit', () => {
  const level = at({ A: [[1, 0], [4, 0]] });
  const run = play(level, 'left', 0);
  assert.equal(run.won, true);
  assert.equal(run.wonBeat, 5);
  assert.ok(run.frames.length > run.wonBeat, 'the last ball still flies off');
});

test('the same throw always gives the same result, and leaves the level alone', () => {
  const level = at({ K: [[2, 4], [5, 1]], T: [[2, 1]], A: [[5, 4]] });
  const before = JSON.stringify(level);
  for (const thrown of THROWS) {
    assert.deepEqual(simulate(level, thrown), simulate(level, thrown));
  }
  assert.equal(JSON.stringify(level), before);
});

test('the preview shows the path, the first person and their reaction only', () => {
  const level = at({ T: [[3, 2]], A: [[3, 5]] });
  assert.deepEqual(preview(level, findThrow('left', 2)), {
    path: [{ x: 0, y: 2 }, { x: 1, y: 2 }, { x: 2, y: 2 }, { x: 3, y: 2 }],
    person: personAt(level, 3, 2),
    snowman: null,
    reaction: [DOWN],
  });
  const withSnowman = preview(level, findThrow('left', 2), [{ x: 1, y: 2 }]);
  assert.equal(withSnowman.path.length, 2);
  assert.equal(withSnowman.person, null);
  assert.equal(withSnowman.snowman, 0);
  assert.deepEqual([...withSnowman.reaction].sort(), [UP, RIGHT, DOWN]);
  const empty = preview(level, findThrow('left', 0));
  assert.equal(empty.path.length, SIZE);
  assert.equal(empty.person, null);
  assert.deepEqual(empty.reaction, []);
});

test('levels survive being written out and read back', () => {
  const rows = ['K.......', '........', '..T.....', '........', '........', '.....A..', '........', '.......K'];
  assert.deepEqual(formatLevel(parseLevel(rows)), rows);
});

test('broken levels are refused', () => {
  assert.throws(() => parseLevel(['K']), /8 rows/);
  assert.throws(() => parseLevel(Array(8).fill('X.......')), /Unknown letter/);
  assert.throws(() => makeLevel([{ x: 0, y: 0, type: 'kid' }, { x: 0, y: 0, type: 'teen' }]), /share the cell/);
});
