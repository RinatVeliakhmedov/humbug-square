// Where everything is, in the 480x270 frame, and what is under the mouse.

import { DX, DY, SIZE, findThrow } from './sim.js';

export const WIDTH = 480;
export const HEIGHT = 270;

// Rows are a little shorter than columns are wide, because the square is seen at an angle.
export const BOARD = { x: 144, y: 76, w: 24, h: 22 };
const RIGHT_EDGE = BOARD.x + SIZE * BOARD.w;
const BOTTOM_EDGE = BOARD.y + SIZE * BOARD.h;

export const cellX = (col) => BOARD.x + col * BOARD.w + BOARD.w / 2;
export const cellY = (row) => BOARD.y + row * BOARD.h + BOARD.h / 2;
export const footY = (row) => BOARD.y + row * BOARD.h + 18;

// The marks around the board: one for each throw, just outside the row or column it goes along.
export const slotPosition = ({ x, y, dir }) => ({
  x: cellX(x) + DX[dir],
  y: cellY(y) + DY[dir] * (y < 0 ? 2 : y >= SIZE ? 2 : 0),
});

export const SIGN = { x: 4, y: 64 };
export const TREE = { x: 422, y: 222 };
export const STAR = { x: TREE.x, y: TREE.y - 174 };
export const SLED = { x: 57, y: 268 };
export const GIFTS = [{ name: 'red', x: 387, y: 229 }, { name: 'green', x: 402, y: 229 }, { name: 'blue', x: 452, y: 229 }];
export const LAMPS = [{ x: 124, y: 74, house: 0 }, { x: 345, y: 74, house: 1 }];
export const CLOCK = { x: 239, y: 25 };
export const ATTIC = { x: 287, y: 19 }; // the old man's window
export const ROLLER = { x: 104, y: 268 }; // the snowball that grows with every solved level, clear of the arrows
export const POSTER = { x: 9, y: 209 };

// Fifteen baubles, one per level, in five rows from the top of the tree down.
export const BAUBLES = [];
for (let row = 0; row < 5; row++) {
  for (let k = 0; k <= row; k++) {
    BAUBLES.push({ x: TREE.x + (k - row / 2) * 20, y: TREE.y - 186 + 46 + row * 26 });
  }
}

export const BUTTONS = {
  restart: { x: 368, y: 240, w: 32, h: 22 },
  hint: { x: 406, y: 240, w: 32, h: 22 },
  sound: { x: 444, y: 240, w: 32, h: 22 },
};
// After a win it takes the place of the first two buttons, this many milliseconds later.
export const NEXT = { x: 367, y: 239, w: 72, h: 24, after: 1400 };
export const LOGO = { x: 124, y: 84 };

// Houses light up one at a time as people join in: [left, right] of each, in the order they do.
export const HOUSES = [[125, 220], [320, 394], [0, 70], [262, 320], [70, 125], [394, 444], [444, 480], [220, 262]];
export const HOUSE_BOTTOM = 72;

// The windows someone may look out of, and which of the houses above they belong to. Lit ones have bars,
// except where there is something else to see inside.
export const WINDOWS = [
  { x: 9, y: 40, w: 10, h: 9, house: 2, scene: true }, { x: 48, y: 40, w: 10, h: 9, house: 2 },
  { x: 92, y: 18, w: 9, h: 8, house: 4 }, { x: 80, y: 38, w: 11, h: 10, house: 4 },
  { x: 189, y: 41, w: 14, h: 11, house: 0 }, { x: 295, y: 39, w: 12, h: 10, house: 3 },
  { x: 328, y: 39, w: 10, h: 10, house: 1, scene: true }, { x: 352, y: 39, w: 10, h: 10, house: 1, scene: true },
  { x: 400, y: 39, w: 10, h: 10, house: 5, scene: true }, { x: 460, y: 41, w: 10, h: 9, house: 6 },
];
// The tops of the chimneys, which smoke once their house is lit.
export const CHIMNEYS = [{ x: 50, y: 4, house: 2 }, { x: 144, y: 3, house: 0 }, { x: 336, y: 1, house: 1 }];

// Strings of lights hung across the tree, as [x, y, row] points.
export const TREE_LIGHTS = [];
for (let row = 0; row < 5; row++) {
  const half = 7 + row * 5.5;
  const y = TREE.y - 186 + 33 + row * 26;
  const count = 3 + row * 2;
  for (let i = 0; i < count; i++) {
    const x = -half + (half * 2 * i) / (count - 1);
    TREE_LIGHTS.push([Math.round(TREE.x + x), Math.round(y + 4 - (x / half) ** 2 * 4), row]);
  }
}

export const inside = (box, { x, y }) => x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h;

// What a point is on: { throw }, { cell }, { level }, { button } or {}. After a win only the tree, the
// sound button and Next (when it is showing) lead anywhere, so that a stray click can't end the party.
// People can still be poked.
export function whatIsAt(point, { won, next }) {
  if (next && inside(NEXT, point)) return { button: 'next' };
  for (const [button, box] of Object.entries(BUTTONS)) {
    if (inside(box, point) && (!won || button === 'sound')) return { button };
  }
  const level = BAUBLES.findIndex((b) => Math.hypot(point.x - b.x, point.y - b.y) < 9);
  if (level !== -1) return { level };

  const col = Math.floor((point.x - BOARD.x) / BOARD.w);
  const row = Math.floor((point.y - BOARD.y) / BOARD.h);
  const inCols = col >= 0 && col < SIZE;
  const inRows = row >= 0 && row < SIZE;
  if (inCols && inRows) return { cell: { x: col, y: row } };
  if (won) return {};
  let side = null;
  if (inCols && point.y < BOARD.y && point.y >= BOARD.y - 28) side = 'top';
  if (inCols && point.y >= BOTTOM_EDGE) side = 'bottom';
  if (inRows && point.x < BOARD.x && point.x >= BOARD.x - 26) side = 'left';
  if (inRows && point.x >= RIGHT_EDGE && point.x < RIGHT_EDGE + 26) side = 'right';
  if (!side) return {};
  const lane = side === 'top' || side === 'bottom' ? col : row;
  return { throw: findThrow(side, lane) };
}
