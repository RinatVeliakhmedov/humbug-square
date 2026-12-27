import test from 'node:test';
import assert from 'node:assert/strict';
import { SIZE, THROWS } from '../src/sim.js';
import { BAUBLES, BOARD, BUTTONS, NEXT, ROLLER, slotPosition, whatIsAt } from '../src/layout.js';
import { LEVELS } from '../src/levels.js';
import { carolFor } from '../src/carols.js';

const PLAYING = { won: false, next: false };
const WON = { won: true, next: true };
const middle = ({ x, y, w, h }) => ({ x: x + w / 2, y: y + h / 2 });

test('every arrow, cell, bauble and button can be pointed at', () => {
  for (const thrown of THROWS) assert.deepEqual(whatIsAt(slotPosition(thrown), PLAYING), { throw: thrown });
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const point = { x: BOARD.x + (x + 0.5) * BOARD.w, y: BOARD.y + (y + 0.5) * BOARD.h };
      assert.deepEqual(whatIsAt(point, PLAYING), { cell: { x, y } });
    }
  }
  assert.equal(BAUBLES.length, LEVELS.length);
  BAUBLES.forEach((bauble, level) => assert.deepEqual(whatIsAt(bauble, PLAYING), { level }));
  for (const [button, box] of Object.entries(BUTTONS)) assert.deepEqual(whatIsAt(middle(box), PLAYING), { button });
});

test('the big snowball is clear of the arrows', () => {
  for (const x of [ROLLER.x - 13, ROLLER.x + 13]) {
    for (const y of [ROLLER.y - 28, ROLLER.y - 1]) assert.deepEqual(whatIsAt({ x, y }, PLAYING), {});
  }
});

test('after a win only the tree, the sound button and Next lead anywhere', () => {
  for (const thrown of THROWS) assert.deepEqual(whatIsAt(slotPosition(thrown), WON), {});
  BAUBLES.forEach((bauble, level) => assert.deepEqual(whatIsAt(bauble, WON), { level }));
  assert.deepEqual(whatIsAt(middle(BUTTONS.sound), WON), { button: 'sound' });
  assert.deepEqual(whatIsAt(middle(NEXT), WON), { button: 'next' });
  assert.deepEqual(whatIsAt(middle(BUTTONS.hint), { won: true, next: false }), {});
});

test('the last carol has a note for everyone on the last level', () => {
  const people = LEVELS.at(-1).rows.join('').replaceAll('.', '').length;
  assert.ok(carolFor(LEVELS.length - 1, LEVELS.length).notes.length >= people);
});
