// The cat that lives on the rooftops. It watches the game but never affects it.
//
// What it does is written as small scripts (generators) that run a step each frame. When one ends the
// cat picks another; a win, a burst snowman or a click interrupts whatever it was doing.

import { ATLAS } from './atlas.js';
import { sprite } from './assets.js';
import { splash } from './particles.js';

// Where it can be: from and to along it, the height it stands at, the ridge it climbs over, and the
// house, whose chimney is warm once it has lit up. The sign is the one place that isn't a roof.
const PERCHES = [
  { from: 14, to: 38, y: 24, ridge: 15, house: 2, chimney: 38 },
  { from: 160, to: 198, y: 22, ridge: 14, house: 0, chimney: 160 },
  { from: 352, to: 376, y: 21, ridge: 12, house: 1, chimney: 352 },
  { from: 458, to: 468, y: 26, ridge: 17, house: 6 },
  { from: 24, to: 94, y: 69, ridge: 64, onSign: true },
];
const HIDDEN = -20; // far enough down to be out of sight behind anything
const peeking = (perch) => perch.y - perch.ridge - 9; // only its head shows over the ridge

const between = (a, b) => a + Math.random() * (b - a);
const oneOf = (list) => list[Math.floor(Math.random() * list.length)];

// `audio` makes its sounds. Each frame, `world` says what it can see:
// { lights, ballX, covered(from, to), playing, hat }.
export function createCat(audio) {
  const cat = { perch: PERCHES[0], x: 30, lift: HIDDEN, behind: true, left: false, pose: 'sit_ahead_0', asleep: false };
  const floating = []; // hearts and snores
  let world = null;
  let dt = 0;
  let clicks = 0;
  let script = arrive(PERCHES[0], 2);

  const warm = () => cat.perch.chimney !== undefined && world.lights[cat.perch.house] !== null;
  const float = (name) => floating.push({ name, x: cat.x + (cat.left ? -6 : 6), y: cat.perch.y - cat.lift - 17, age: 0 });
  const puff = (count) => splash(cat.x, cat.perch.y - 4, cat.perch.y, count, 0.6);

  // ---- the parts scripts are made of
  function* hold(seconds, pose) {
    for (let t = 0; t < seconds; t += dt) {
      cat.pose = typeof pose === 'function' ? pose(t) : pose;
      yield;
    }
  }
  // Rises or falls from where it is now, along a curve that starts fast (up) or slow (down).
  function* jump(to, seconds, pose, along = 0) {
    const from = cat.lift;
    const x = cat.x;
    for (let t = 0; t < seconds; t += dt) {
      const p = t / seconds;
      cat.lift = from + (to - from) * (to > from ? 1 - (1 - p) ** 2 : p ** 2);
      cat.x = x + along * p;
      cat.pose = pose;
      yield;
    }
    cat.lift = to;
    cat.x = x + along;
  }
  const tail = (t) => [0, 1, 0, 2][Math.floor(t / 0.45) % 4];
  // Sits, blinks now and then, and follows the ball with its eyes.
  function watching(t) {
    let face = t % 3.4 > 3.25 ? 'blink' : 'ahead';
    if (world.ballX !== null) {
      const away = (world.ballX - cat.x) * (cat.left ? -1 : 1);
      face = Math.abs(away) < 24 ? 'down' : away < 0 ? 'left' : 'right';
    }
    return `sit_${face}_${tail(t)}`;
  }
  const sitting = (face) => (t) => `sit_${face}_${tail(t)}`;

  function* walkTo(x) {
    cat.left = x < cat.x;
    const step = cat.left ? -1 : 1;
    for (let t = 0; (x - cat.x) * step > 0; t += dt) {
      cat.x += step * 15 * dt;
      cat.pose = `walk_${Math.floor(t / 0.13) % 4}`;
      yield;
    }
  }

  // ---- things it does
  function* arrive(perch, after) {
    cat.lift = HIDDEN;
    yield* hold(after, 'sit_ahead_0');
    cat.perch = perch;
    cat.x = between(perch.from, perch.to);
    cat.left = Math.random() < 0.5;
    cat.behind = true;
    yield* jump(peeking(perch), 0.25, 'sit_ahead_0');
    yield* hold(0.7, 'sit_left_0');
    yield* hold(0.7, 'sit_right_0');
    yield* jump(12, 0.22, 'leap_up');
    cat.behind = false;
    yield* jump(0, 0.18, 'leap_down');
    puff(5);
    yield* hold(0.12, 'crouch_0');
    yield* hold(2, watching);
  }
  function* leave() {
    yield* hold(0.35, 'crouch_0');
    yield* jump(12, 0.2, 'leap_up');
    cat.behind = true;
    yield* jump(HIDDEN, 0.3, 'leap_down');
    const free = PERCHES.filter((p) => p !== cat.perch && !world.covered(p.from - 10, p.to + 10) && (world.playing || !p.onSign));
    yield* arrive(free.length ? oneOf(free) : cat.perch, between(1.5, 5));
  }
  // Something moved under the snow. It is always wrong.
  function* hunt() {
    cat.left = cat.x > (cat.perch.from + cat.perch.to) / 2;
    yield* hold(1.1, (t) => `crouch_${Math.floor(t / 0.11) % 2}`);
    yield* jump(7, 0.2, 'leap_up', cat.left ? -8 : 8);
    yield* jump(0, 0.18, 'leap_down', cat.left ? -5 : 5);
    puff(16);
    yield* hold(1.7, (t) => `dive_${Math.floor(t / 0.16) % 2}`);
    puff(10);
    yield* hold(0.5, 'sit_blink_0');
    yield* hold(1.8, sitting('bored'));
  }
  function* sleep() {
    yield* walkTo(cat.perch.chimney);
    cat.asleep = true;
    let snore = 1.5;
    const seconds = between(14, 26);
    for (let t = 0; t < seconds && warm(); t += dt) {
      cat.pose = `sleep_${Math.floor(t / 1.1) % 2}`;
      snore -= dt;
      if (snore < 0) { float('snooze'); snore = 2.2; }
      yield;
    }
    cat.asleep = false;
    if (!warm()) yield* hold(1.4, sitting('bored')); // who turned the heating off?
    yield* hold(0.9, 'stretch');
  }
  function* wash() {
    yield* hold(between(2, 3.5), (t) => `wash_${Math.floor(t / 0.28) % 2}`);
  }
  function* cheer(wasAsleep) {
    if (wasAsleep) yield* hold(0.4, 'sit_blink_0');
    for (let i = 0; i < 7; i++) {
      yield* jump(6, 0.13, 'cheer_1');
      yield* jump(0, 0.12, 'cheer_1');
      yield* hold(0.12, 'cheer_0');
    }
    yield* hold(2, sitting('happy'));
  }
  function* startle() {
    yield* jump(5, 0.1, 'fright');
    yield* jump(0, 0.12, 'fright');
    puff(6);
    yield* hold(0.7, 'fright');
    yield* hold(1.2, watching);
  }
  function rumble() {
    audio.purr();
    float('heart');
  }
  function* purr() {
    rumble();
    yield* hold(0.5, sitting('happy'));
    float('heart');
    yield* hold(1.6, sitting('happy'));
  }
  function* meow() {
    audio.meow();
    yield* hold(0.55, 'sit_meow_0');
    yield* hold(1.2, watching);
  }

  function decide() {
    if (world.ballX !== null) return hold(0.4, watching); // sit still during a chain
    const { from, to } = cat.perch;
    if (world.covered(from, to)) return leave();
    if (warm() && Math.random() < 0.55) return sleep();
    const choices = [() => hold(between(3, 7), watching), () => hold(between(3, 7), watching), wash,
      () => walkTo(between(from, to)), () => walkTo(between(from, to)), leave, () => hold(0.9, 'stretch')];
    if (!cat.perch.onSign) choices.push(hunt);
    return oneOf(choices)();
  }

  // Interrupts whatever it was doing, unless it is between two places.
  function interrupt(next) {
    if (cat.behind) return;
    cat.lift = 0;
    script = next(cat.asleep);
    cat.asleep = false;
  }

  return {
    update(seconds, seen) {
      dt = seconds;
      world = seen;
      if (script.next().done) script = decide();
      for (const f of floating) f.age += seconds;
      while (floating.length && floating[0].age > 1.3) floating.shift();
    },
    contains: ({ x, y }) => !cat.behind && Math.abs(x - cat.x) < 11 && y < cat.perch.y + 1 && y > cat.perch.y - cat.lift - 19,
    click() {
      if (cat.asleep && clicks++ % 2 === 0) rumble(); // it takes more than that to wake it
      else interrupt([purr, meow, startle, cat.perch.onSign ? purr : hunt][clicks++ % 4]);
    },
    react(event) {
      if (event === 'win') interrupt(cheer);
      else if (event === 'burst') interrupt(startle);
      else if (event === 'lose' && !cat.asleep) interrupt(() => hold(2.2, sitting('bored')));
    },
    // Called at four points while a frame is drawn, so that roofs and the sign can hide it.
    draw(ctx, { onSign, behind }) {
      if (Boolean(cat.perch.onSign) !== onSign || cat.behind !== behind) return;
      const name = `${world?.hat ? 'catx' : 'cat'}_${cat.pose}`;
      sprite(ctx, ATLAS[name] ? name : `cat_${cat.pose}`, cat.x, cat.perch.y - cat.lift, { flip: cat.left });
      for (const { name: what, x, y, age } of floating) {
        sprite(ctx, what, x + Math.sin(age * 5) * 2, y - age * 10, { alpha: Math.min(1, (1.3 - age) * 3) });
      }
    },
  };
}
