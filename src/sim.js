// The rules of the game. Pure and deterministic: no clock, no randomness, no rendering.

export const SIZE = 8;

// Directions run clockwise, so turning right is +1 and turning left is +3 (mod 4).
export const UP = 0;
export const RIGHT = 1;
export const DOWN = 2;
export const LEFT = 3;
export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];

const STRAIGHT_ON = 0;
const TO_ITS_RIGHT = 1;
const TO_ITS_LEFT = 3;

// Which way each type throws, relative to the direction the ball was travelling.
const REACTIONS = {
  kid: [TO_ITS_LEFT, TO_ITS_RIGHT],
  teen: [TO_ITS_RIGHT],
  adult: [STRAIGHT_ON],
};

// A snowman is placed by the player before throwing. The first ball to reach it bursts it into three
// balls, and its cell is empty from then on. It is not a person, so it doesn't count toward winning.
const BURST = [TO_ITS_LEFT, TO_ITS_RIGHT, STRAIGHT_ON];

export const TYPE_BY_LETTER = { K: 'kid', T: 'teen', A: 'adult' };
const LETTER_BY_TYPE = { kid: 'K', teen: 'T', adult: 'A' };

export function reactionDirs(type, ballDir) {
  return REACTIONS[type].map((turn) => (ballDir + turn) % 4);
}

function burstDirs(ballDir) {
  return BURST.map((turn) => (ballDir + turn) % 4);
}

const inside = (x, y) => x >= 0 && x < SIZE && y >= 0 && y < SIZE;
const cellIndex = (x, y) => y * SIZE + x;

// A level is a list of people plus a lookup from cell to person index (-1 when empty).
export function makeLevel(people) {
  const grid = new Array(SIZE * SIZE).fill(-1);
  people.forEach(({ x, y, type }, i) => {
    if (!inside(x, y)) throw new Error(`Person ${i} is off the board at ${x},${y}`);
    if (!REACTIONS[type]) throw new Error(`Unknown type "${type}"`);
    if (grid[cellIndex(x, y)] !== -1) throw new Error(`Two people share the cell ${x},${y}`);
    grid[cellIndex(x, y)] = i;
  });
  return { people, grid };
}

// Levels are written as 8 strings of 8 characters: "." for empty, or K, T, A.
export function parseLevel(rows) {
  if (rows.length !== SIZE || rows.some((row) => row.length !== SIZE)) {
    throw new Error(`A level must be ${SIZE} rows of ${SIZE} characters`);
  }
  const people = [];
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      if (letter === '.') return;
      const type = TYPE_BY_LETTER[letter];
      if (!type) throw new Error(`Unknown letter "${letter}" at ${x},${y}`);
      people.push({ x, y, type });
    });
  });
  return makeLevel(people);
}

export function formatLevel(level) {
  return Array.from({ length: SIZE }, (_, y) =>
    Array.from({ length: SIZE }, (_, x) => {
      const person = personAt(level, x, y);
      return person === -1 ? '.' : LETTER_BY_TYPE[level.people[person].type];
    }).join(''),
  );
}

export function personAt(level, x, y) {
  return inside(x, y) ? level.grid[cellIndex(x, y)] : -1;
}

// The 32 throws. Each starts just outside the board and travels across it.
export const THROWS = [];
for (let lane = 0; lane < SIZE; lane++) THROWS.push({ side: 'top', lane, x: lane, y: -1, dir: DOWN });
for (let lane = 0; lane < SIZE; lane++) THROWS.push({ side: 'right', lane, x: SIZE, y: lane, dir: LEFT });
for (let lane = 0; lane < SIZE; lane++) THROWS.push({ side: 'bottom', lane, x: lane, y: SIZE, dir: UP });
for (let lane = 0; lane < SIZE; lane++) THROWS.push({ side: 'left', lane, x: -1, y: lane, dir: RIGHT });

export function findThrow(side, lane) {
  return THROWS.find((t) => t.side === side && t.lane === lane);
}

// Plays one throw to the end. `snowmen` lists the cells of placed snowmen, which must be empty cells.
//
// frames[i] describes beat i + 1. Each ball in it moves from (x, y) to (toX, toY) and ends as:
//   'fly'  still going        'hit'  reached an unhit person
//   'stop' reached someone already hit        'gone' left the board
//   'burst' reached a snowman
//
// hitBeat[p] is the beat person p was first hit on (null if never), hitDir[p] the ball's direction,
// and burstBeat[s] the beat snowman s burst on. If two balls reach the same unhit person or snowman
// on the same beat, the run ends there with `tie` set.
export function simulate(level, thrown, snowmen = []) {
  const total = level.people.length;
  const burstBeat = new Array(snowmen.length).fill(null);
  const hitBeat = new Array(total).fill(null);
  const hitDir = new Array(total).fill(null);
  const frames = [];
  let joined = 0;
  let wonBeat = null;
  let tie = null;
  let balls = [{ x: thrown.x, y: thrown.y, dir: thrown.dir }];

  while (balls.length > 0 && !tie) {
    const beat = frames.length + 1;
    const next = [];
    const hits = [];
    const bursts = [];
    const moves = balls.map(({ x, y, dir }) => {
      const toX = x + DX[dir];
      const toY = y + DY[dir];
      const move = { x, y, toX, toY, dir, end: 'fly' };
      const person = personAt(level, toX, toY);
      if (!inside(toX, toY)) {
        move.end = 'gone';
      } else if (person === -1) {
        const snowman = snowmen.findIndex((s) => s.x === toX && s.y === toY);
        if (snowman !== -1 && burstBeat[snowman] === null) {
          move.end = 'burst';
          burstBeat[snowman] = beat;
          bursts.push({ snowman, dir });
        } else if (snowman !== -1 && burstBeat[snowman] === beat) {
          move.end = 'burst';
          tie = { beat, snowman };
        } else {
          next.push({ x: toX, y: toY, dir });
        }
      } else if (hitBeat[person] === null) {
        move.end = 'hit';
        hitBeat[person] = beat;
        hitDir[person] = dir;
        hits.push(person);
      } else {
        move.end = 'stop';
        if (hitBeat[person] === beat) tie = { beat, person };
      }
      return move;
    });

    // Everyone hit on this beat throws now, so their balls reach the neighboring cell next beat.
    for (const person of hits) {
      const { x, y, type } = level.people[person];
      for (const dir of reactionDirs(type, hitDir[person])) next.push({ x, y, dir });
    }
    for (const { snowman, dir } of bursts) {
      const { x, y } = snowmen[snowman];
      for (const out of burstDirs(dir)) next.push({ x, y, dir: out });
    }

    joined += hits.length;
    if (joined === total && wonBeat === null && hits.length > 0) wonBeat = beat;
    frames.push({ balls: moves, hits });
    balls = next;
  }

  return { frames, hitBeat, hitDir, burstBeat, joined, total, won: wonBeat !== null && !tie, wonBeat, tie };
}

// What the player may see before throwing: the ball's path, the first person or snowman hit and which
// way they will throw. Deliberately says nothing about where those balls end up.
export function preview(level, thrown, snowmen = []) {
  const path = [];
  let x = thrown.x + DX[thrown.dir];
  let y = thrown.y + DY[thrown.dir];
  while (inside(x, y)) {
    path.push({ x, y });
    const person = personAt(level, x, y);
    if (person !== -1) {
      return { path, person, snowman: null, reaction: reactionDirs(level.people[person].type, thrown.dir) };
    }
    const snowman = snowmen.findIndex((s) => s.x === x && s.y === y);
    if (snowman !== -1) return { path, person: null, snowman, reaction: burstDirs(thrown.dir) };
    x += DX[thrown.dir];
    y += DY[thrown.dir];
  }
  return { path, person: null, snowman: null, reaction: [] };
}
