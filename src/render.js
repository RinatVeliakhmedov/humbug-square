// Draws one frame of the game from a view of its state. Nothing here changes the state.

import { DX, DY, THROWS, personAt, preview, reactionDirs } from './sim.js';
import {
  BAUBLES, BOARD, BUTTONS, CHIMNEYS, GIFTS, HEIGHT, HOUSES, HOUSE_BOTTOM, NEXT, STAR, TREE, TREE_LIGHTS, WIDTH,
  cellX, cellY, footY, slotPosition,
} from './layout.js';
import { FACE_HEIGHT, INK, digits, image, paperStrip, sprite, text } from './assets.js';
import { clamp, easeOut, overshoot } from './easing.js';
import { drawBits, drawSnowfall } from './particles.js';
import { drawSign } from './sign.js';

const DIR_NAMES = ['up', 'right', 'down', 'left'];
const BAUBLE_COLORS = ['red', 'gold', 'blue', 'pink', 'violet'];
const LIGHT_COLORS = ['#ea4f55', '#ffd25e', '#63bdf0', '#8fd06a', '#ff9db5'];
const BALL_HEIGHT = 9; // how far above the ground balls fly

// Moments in the beat after a hit, as fractions of it.
const RELEASE = 0.4; // the ball leaves the hand
const LANDED = 1; // the thrower's hop is over

const lookOf = (level, person, levelIndex) => (person * 2 + levelIndex) % 3;
// view: see `view()` in main.js.
export function draw(ctx, view) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  if (view.shake > 0) drawTown(ctx, view); // fills the edges that the shaking uncovers
  ctx.save();
  ctx.translate(Math.round(Math.sin(view.now / 18) * view.shake), 0);
  drawTown(ctx, view);
  drawTree(ctx, view);
  if (view.screen === 'title') {
    view.title.draw(ctx, view.now);
  } else {
    drawGroundThings(ctx, view);
    drawSlots(ctx, view, THROWS.filter((thrown) => thrown.side !== 'top'));
    drawSquare(ctx, view);
    drawSlots(ctx, view, THROWS.filter((thrown) => thrown.side === 'top')); // in front of whoever is in the top row
  }
  ctx.restore();
  if (view.screen !== 'title') {
    drawSign(ctx, view);
    drawButtons(ctx, view);
  }
  drawBits(ctx);
  drawSnowfall(ctx);
  view.extras.drawSpeech(ctx, view);
  if (view.message) drawMessage(ctx, view);
}

// ---- the town
function drawTown(ctx, view) {
  const { lights, now, cat, extras, sleighAt } = view;
  // The sky brightens a little with every house that lights up.
  const lit = lights.reduce((sum, on) => sum + (on === null ? 0 : clamp((now - on) / 700)), 0);
  ctx.drawImage(image('sky_dark'), 0, 0);
  ctx.globalAlpha = lit / lights.length;
  ctx.drawImage(image('sky_light'), 0, 0);
  ctx.globalAlpha = 1;
  const flown = (now - sleighAt) / 5200;
  if (flown > 0 && flown < 1) {
    const [x, y] = [-40 + flown * (WIDTH + 80), 9 - Math.round(5 * Math.sin(flown * Math.PI) - Math.sin(now / 240))];
    for (let i = 1; i < 12; i++) {
      // stardust behind the sleigh, twinkling as it falls
      if (Math.floor(now / 90 + i * 1.7) % 3 === 0) continue;
      ctx.fillStyle = i < 5 ? '#fff3b8' : '#ffd25e';
      ctx.fillRect(Math.round(x - i * 5), y + 5 + ((i * 7) % 5) - 2 + Math.floor(i / 4), 1, 1);
    }
    sprite(ctx, `sleigh_${Math.floor(now / 130) % 2}`, x, y);
  }
  cat.draw(ctx, { onSign: false, behind: true });
  drawSmoke(ctx, view);

  ctx.drawImage(image('town_dark'), 0, 0);
  HOUSES.forEach(([left, right], i) => {
    const on = lights[i];
    if (on === null || now < on) return;
    if (now - on > 60 && now - on < 120) return; // one flicker before its lights settle
    ctx.drawImage(image('town_lit'), left, 0, right - left, HOUSE_BOTTOM, left, 0, right - left, HOUSE_BOTTOM);
  });
  extras.drawTown(ctx, view);
  cat.draw(ctx, { onSign: false, behind: false });
}

// Lit houses have a fire going. The wind takes the smoke sideways, as there is little sky above.
function drawSmoke(ctx, { lights, now }) {
  for (const { x, y, house } of CHIMNEYS) {
    if (lights[house] === null || now < lights[house] + 500) continue;
    for (let i = 0; i < 4; i++) {
      const p = (now / 3400 + i / 4 + house * 0.13) % 1;
      if (now - lights[house] - 500 < p * 3400) continue; // it has only just been lit
      const size = 2 + Math.round(p * 3);
      ctx.globalAlpha = 0.75 * (1 - p);
      ctx.fillStyle = p < 0.4 ? '#7f8dcb' : '#5a64a6';
      ctx.fillRect(Math.round(x + p * 24), Math.round(y - 2 - p * 3 + Math.sin(p * 9) * 1.2), size, size - 1);
      ctx.globalAlpha = 1;
    }
  }
}

function drawTree(ctx, { now, screen, sinceWin, solved, levelIndex, hover, allSolved }) {
  sprite(ctx, 'tree', TREE.x, TREE.y);
  // After a win its lights climb row by row, up to the star.
  const lit = screen === 'title' ? Infinity : sinceWin;
  TREE_LIGHTS.forEach(([x, y, row], i) => {
    if (lit > 600 + (4 - row) * 90 && Math.floor(now / 350 + i * 0.7) % 3 !== 0) {
      ctx.fillStyle = LIGHT_COLORS[i % LIGHT_COLORS.length];
      ctx.globalAlpha = 0.3;
      ctx.fillRect(x - 1, y - 1, 4, 4);
      ctx.globalAlpha = 1;
      ctx.fillRect(x, y, 2, 2);
    } else {
      ctx.fillStyle = '#17474f';
      ctx.fillRect(x, y, 2, 2);
    }
  });
  const pop = (after) => 1 + 0.6 * (1 - easeOut((lit - after) / 200));
  if (lit > 1050) glow(ctx, STAR.x, STAR.y, 20 + 2 * Math.sin(now / 200), '#ffd25e');
  if (lit > 1050) sprite(ctx, 'star_on', STAR.x, STAR.y, { scaleX: pop(1050), scaleY: pop(1050) });
  else sprite(ctx, allSolved ? 'star_on' : 'star_off', STAR.x, STAR.y);
  if (screen === 'title') return;
  BAUBLES.forEach(({ x, y }, i) => {
    const current = i === levelIndex;
    const lift = hover.level === i ? -1 : 0;
    const done = solved.has(i) && (!current || sinceWin < 0 || sinceWin > 1150);
    const color = done ? BAUBLE_COLORS[i % BAUBLE_COLORS.length] : 'off';
    const scale = current && done && sinceWin > 0 ? pop(1150) : 1;
    if (current) sprite(ctx, 'bauble_ring', x + 1, y + lift);
    sprite(ctx, `bauble_${color}`, x, y + lift, { scaleX: scale, scaleY: scale });
    const pale = !done || color === 'blue' || color === 'violet';
    digits(ctx, i + 1, x, y - 2 + lift, !pale ? INK : done || current || hover.level === i ? '#f6f8ff' : '#d3dcf6');
  });
}

function glow(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  for (const [size, alpha] of [[1, 0.1], [0.7, 0.13], [0.45, 0.16]]) {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, radius * size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Standing about in the snow, with their shadows.
function drawGroundThings(ctx, view) {
  for (const { x, y } of GIFTS) sprite(ctx, 'shadow', x, y - 1);
  view.extras.drawGifts(ctx, view);
}

// ---- around the board
function drawSlots(ctx, { hover, aiming, hint, now, thrownFrom, time, run, sinceLoss, level, snowmen, won }, throws) {
  if (won) return; // nothing left to throw
  const taken = (col) => personAt(level, col, 0) !== -1 || snowmen.some((s) => s.x === col && s.y === 0);
  for (const thrown of throws) {
    const { x, y } = slotPosition(thrown);
    const name = DIR_NAMES[thrown.dir];
    const active = hover.throw === thrown;
    if (run && thrown === thrownFrom && time < 1) {
      // The mitten lunges, lets go and draws back.
      const reach = time < 0.3 ? 8 * easeOut(time / 0.3) : time < 0.5 ? 8 : 8 - 14 * easeOut((time - 0.5) / 0.5);
      sprite(ctx, `glove_${name}`, x + DX[thrown.dir] * (reach - 4), y + DY[thrown.dir] * (reach - 4), { alpha: time < 0.6 ? 1 : 1 - (time - 0.6) / 0.4 });
    } else if (active && aiming) {
      const nudge = Math.round(Math.sin(now / 130));
      sprite(ctx, `mitten_${name}`, x - DX[thrown.dir] * (2 + nudge), y - DY[thrown.dir] * (2 + nudge));
    } else if (hint?.throw === thrown) {
      const nudge = Math.round(2 * Math.sin(now / 120));
      sprite(ctx, `arrow_${name}`, x + DX[thrown.dir] * nudge, y + DY[thrown.dir] * nudge);
    } else {
      // After a loss a wave runs once around the board, clockwise: try another one.
      const place = { top: thrown.lane, right: 8 + thrown.lane, bottom: 23 - thrown.lane, left: 31 - thrown.lane }[thrown.side];
      const wave = Math.max(0, 1 - Math.abs(((sinceLoss - 700) / 700) * 32 - place) / 3);
      const push = Math.round(wave * 2);
      if (thrown.side === 'top' && taken(thrown.lane)) sprite(ctx, 'chevron_over', x, y + push);
      else sprite(ctx, `chevron_${name}`, x + DX[thrown.dir] * push, y + DY[thrown.dir] * push, { alpha: active || wave > 0 ? 1 : 0.75 });
    }
  }
}

// The grooves balls leave in the snow: a dark line with a lit edge.
function drawTrails(ctx, frames, time, alpha) {
  ctx.globalAlpha = alpha;
  const seen = new Set();
  frames.forEach((frame, i) => {
    const progress = Math.min(1, time - i);
    if (progress <= 0) return;
    for (const { x, y, toX, toY, dir } of frame.balls) {
      // Each stretch between two cells is drawn once, however many balls crossed it.
      const id = dir % 2 ? `h${Math.min(x, toX)},${y}` : `v${x},${Math.min(y, toY)}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const [x0, y0] = [cellX(x), cellY(y) + 5];
      const [x1, y1] = [x0 + (cellX(toX) - x0) * progress, y0 + (cellY(toY) + 5 - y0) * progress];
      for (const [color, offset, thick] of [['#f6f8ff', 1, 1], ['#7f8dcb', -1, 2]]) {
        ctx.fillStyle = color;
        if (dir % 2) ctx.fillRect(Math.round(Math.min(x0, x1)), y0 + offset, Math.round(Math.abs(x1 - x0)), thick);
        else ctx.fillRect(x0 + offset, Math.round(Math.min(y0, y1)), thick, Math.round(Math.abs(y1 - y0)));
      }
    }
  });
  ctx.globalAlpha = 1;
}

// Everything standing or flying over the board, back to front.
function drawSquare(ctx, view) {
  const { level, levelIndex, run, time, snowmen, aiming, hover, now, oldTrails, ghost, hint } = view;
  if (run) drawTrails(ctx, run.frames, time, 0.75);
  else if (oldTrails) drawTrails(ctx, oldTrails, Infinity, 0.65);

  const aim = aiming && hover.throw ? { thrown: hover.throw, ...preview(level, hover.throw, snowmen) } : null;
  if (aim) drawAimPath(ctx, aim, now);
  // Where snowmen may go: everywhere the hints say, and under the mouse.
  const spots = (hint?.cells ?? []).filter((c) => !snowmen.some((s) => s.x === c.x && s.y === c.y));
  if (ghost) spots.push(ghost);
  for (const spot of spots) sprite(ctx, 'target', BOARD.x + spot.x * BOARD.w, BOARD.y + spot.y * BOARD.h);

  const things = [];
  level.people.forEach((person, i) => {
    things.push({ row: person.y, draw: () => drawPerson(ctx, view, person, i, lookOf(level, i, levelIndex)) });
  });
  snowmen.forEach((snowman, i) => {
    const age = run && run.burstBeat[i] !== null ? time - run.burstBeat[i] : -9; // in beats since he burst
    if (age >= 0.2) things.push({ row: snowman.y - 0.5, draw: () => sprite(ctx, 'mound', cellX(snowman.x), footY(snowman.y) - 1) });
    if (age < 0.2) things.push({ row: snowman.y, draw: () => drawPlacedSnowman(ctx, snowman, age) });
    else things.push({ row: snowman.y + 0.4, draw: () => drawHat(ctx, snowman, age, i) });
  });
  for (const spot of spots) {
    const alpha = spot === ghost ? 0.6 : 0.35 + 0.25 * Math.sin(now / 200);
    things.push({ row: spot.y, draw: () => sprite(ctx, 'snowman', cellX(spot.x), footY(spot.y), { alpha }) });
  }
  const beat = Math.floor(time);
  if (run && beat < run.frames.length) {
    const progress = time - beat;
    const thrownAt = (b) => run.frames[beat - 1]?.balls.some((was) => was.toX === b.x && was.toY === b.y && (was.end === 'hit' || was.end === 'burst'));
    for (const ball of run.frames[beat].balls) {
      // A new ball stays in the thrower's hand until the throw.
      const fresh = thrownAt(ball);
      if (fresh && progress < RELEASE) continue;
      const at = (p) => ({ x: cellX(ball.x + (ball.toX - ball.x) * p), row: ball.y + (ball.toY - ball.y) * p });
      const { x, row } = at(progress);
      // One about to hit somebody climbs to their face.
      const target = ball.end === 'hit' || ball.end === 'stop' ? level.people[personAt(level, ball.toX, ball.toY)] : null;
      const height = BALL_HEIGHT + (target ? (FACE_HEIGHT[target.type] - BALL_HEIGHT) * progress ** 2 : 0);
      things.push({
        row: row + 0.2,
        draw: () => {
          if (fresh && progress < 0.8) {
            for (const [behind, alpha] of [[0.3, 0.25], [0.17, 0.5]]) {
              const ghostBall = at(progress - behind);
              sprite(ctx, 'ball', ghostBall.x, BOARD.y + ghostBall.row * BOARD.h + 18 - height, { alpha });
            }
          }
          drawBall(ctx, x, BOARD.y + row * BOARD.h + 18, height);
        },
      });
    }
  }
  things.sort((a, b) => a.row - b.row);
  for (const thing of things) thing.draw();

  if (aim) {
    const hit = aim.path.at(-1);
    const bob = Math.round(Math.sin(now / 110));
    // The arrow going up sits above the head, so it doesn't cover a face.
    const head = aim.person === null ? 34 : { kid: 24, teen: 30, adult: 34 }[level.people[aim.person].type];
    const reach = [head, 21, 20, 21];
    for (const dir of aim.reaction) {
      sprite(ctx, `arrow_${DIR_NAMES[dir]}`, cellX(hit.x) + DX[dir] * (reach[dir] + bob), cellY(hit.y) + DY[dir] * (reach[dir] + bob));
    }
  }
}

function drawAimPath(ctx, { path, thrown, person, snowman }, now) {
  const last = path.at(-1);
  if (person !== null || snowman !== null) sprite(ctx, 'target', BOARD.x + last.x * BOARD.w, BOARD.y + last.y * BOARD.h);
  const start = { x: cellX(thrown.x), y: cellY(thrown.y) };
  const end = { x: cellX(last.x), y: cellY(last.y) };
  const length = Math.abs(end.x - start.x) + Math.abs(end.y - start.y) - (person === null && snowman === null ? -8 : 12);
  for (let d = 14 + ((now / 60) % 8); d < length; d += 8) {
    sprite(ctx, 'dot', start.x + DX[thrown.dir] * d, start.y + DY[thrown.dir] * d);
  }
}

function drawPerson(ctx, view, person, i, look) {
  const { run, time, now, won, over, sinceWin } = view;
  const x = cellX(person.x);
  const y = footY(person.y);
  const name = `${person.type}_${look}`;
  const hitBeat = run ? run.hitBeat[i] : null;
  const age = hitBeat === null ? -1 : time - hitBeat; // in beats since they were hit
  if (view.sinceOpened > i * 25) sprite(ctx, 'shadow', x, y);
  if (age < 0) {
    if (over && !won) return drawGrump(ctx, view, person, x, y, name, i);
    // They breathe, and one or another blinks.
    const blinking = Math.floor(now / 120 + i * 13) % 41 === 0;
    const pose = blinking ? 'sulk' : `idle_${Math.floor(now / 700 + i * 0.37) % 2}`;
    // On a new level they hop into place, one after another.
    const p = Math.min(1, Math.max(0, (view.sinceOpened - i * 25) / 180));
    const y1 = y - Math.round(14 * (1 - p) ** 2);
    sprite(ctx, `${name}_${pose}`, x, y1, { sheet: 'people_grey', alpha: p === 0 ? 0 : 1 });
    // After a try, their color drains away.
    const left = view.fading?.joined[i] ? 1 - (now - view.fading.at) / 260 : 0;
    if (left > 0) sprite(ctx, `${name}_cheer_1`, x, y1, { alpha: left });
    return;
  }

  const out = reactionDirs(person.type, run.hitDir[i]);
  const flip = out.length === 1 && (out[0] === 3 || (out[0] !== 1 && i % 2 === 1));
  const throwing = person.type === 'kid' && out[0] % 2 === 0 ? 'throw_tall' : 'throw';
  const face = y - FACE_HEIGHT[person.type];
  if (age < RELEASE) {
    // Knocked back, then color runs down from the hat while they wind up.
    const push = Math.max(0, 3 - Math.floor(age / 0.1));
    const [px, py] = [x + DX[run.hitDir[i]] * push, y + DY[run.hitDir[i]] * push];
    if (age < 0.12) {
      sprite(ctx, `${name}_hit`, px, py, { sheet: 'people_white', scaleX: 1.12, scaleY: 0.9 });
    } else {
      const winding = age > 0.2 && person.type !== 'kid';
      const pose = winding ? `${name}_throw` : `${name}_hit`;
      const options = { flip: winding ? !flip : false };
      const top = py - 38;
      const edge = Math.round(top + 40 * ((age - 0.12) / (RELEASE - 0.12)));
      sprite(ctx, pose, px, py, { ...options, sheet: 'people_grey' });
      ctx.save();
      ctx.beginPath();
      ctx.rect(px - 20, top - 10, 40, edge - top + 10);
      ctx.clip();
      sprite(ctx, pose, px, py, options);
      ctx.restore();
    }
    sprite(ctx, 'splat', px, py - FACE_HEIGHT[person.type]);
  } else if (age < 2.2) {
    const p = Math.min(1, (age - RELEASE) / (LANDED - RELEASE));
    sprite(ctx, `${name}_${throwing}`, x, y - Math.round(5 * Math.sin(Math.PI * p)), { flip });
  } else if (won) {
    // Joy spreads out from the last person hit. They hop to the carol, and sway once it is over.
    const { spread, hopMs, songMs } = view.party;
    const since = sinceWin - spread[i];
    const jump = since > 0 && sinceWin < songMs ? Math.abs(Math.sin((Math.PI * since) / hopMs)) : 0;
    const sway = sinceWin >= songMs && Math.floor(now / 420 + i * 0.5) % 2;
    sprite(ctx, `${name}_${jump > 0.35 ? 'cheer_0' : 'cheer_1'}`, x, y - Math.round(jump * 7) - (sway ? 1 : 0));
  } else {
    const wobble = now - (view.nudged[i] ?? -Infinity) < 90 ? 1 : 0; // a late ball landed on them
    sprite(ctx, `${name}_cheer_1`, x + wobble, y - (Math.floor(now / 320 + i * 0.5) % 2));
  }

  // The snow falls off their face, and their note floats away.
  if (age > RELEASE && age < RELEASE + 0.18) sprite(ctx, 'splat', x, face + 3, { alpha: 0.7, scaleY: 0.7 });
  if (age > 0.5 && age < 3) {
    const up = (age - 0.5) / 2.5;
    sprite(ctx, `note_${'abcd'[i % 4]}`, x + (flip ? -9 : 9) + Math.sin(up * 6) * 2, face - 12 - up * 14, { alpha: Math.min(1, (1 - up) * 3) });
  }
}

// Left out of a chain: a shake of the head and steam from the ears, now and then again.
function drawGrump(ctx, { sinceLoss }, person, x, y, name, i) {
  const since = sinceLoss - i * 40;
  const shake = since > 0 && since < 240 ? [-1, 1, -1, 0][Math.floor(since / 60)] : 0;
  sprite(ctx, `${name}_sulk`, x + shake, y, { sheet: 'people_grey' });
  const puffing = since < 0 ? 1 : (since % 2500) / 450;
  if (puffing < 1) {
    const height = { kid: 17, teen: 21, adult: 26 }[person.type];
    for (const side of [-1, 1]) {
      const px = x + side * (11 + puffing * 7);
      const size = puffing < 0.6 ? 3 : 2;
      ctx.globalAlpha = 1 - puffing * 0.6;
      ctx.fillStyle = '#5a64a6';
      ctx.fillRect(Math.round(px) - 2, Math.round(y - height - puffing * 4) - 2, size + 2, size + 2);
      ctx.fillStyle = '#f6f8ff';
      ctx.fillRect(Math.round(px) - 1, Math.round(y - height - puffing * 4) - 1, size, size);
      ctx.globalAlpha = 1;
    }
  }
}

// He trembles when a ball is coming, and swells white for an instant as he bursts.
function drawPlacedSnowman(ctx, { x: col, y: row }, age) {
  const [x, y] = [cellX(col), footY(row)];
  sprite(ctx, 'shadow', x, y);
  if (age >= 0) sprite(ctx, 'snowman', x, y + 2, { sheet: 'things_white', scaleX: 1.35, scaleY: 1.2 });
  else if (age > -0.15) sprite(ctx, 'snowman', x, y, { scaleX: 1.12, scaleY: 0.9 });
  else sprite(ctx, 'snowman', x + (age > -0.6 ? Math.sign(Math.sin(age * 60)) : 0), y);
}

// His hat turns over in the air, off to the side where no ball goes, and lands next to what is left of him.
function drawHat(ctx, { x: col, y: row }, age, i) {
  const flight = Math.min(1, (age - 0.2) / 2.6);
  const height = 4 + (1 - flight) * 18 + 22 * Math.sin(Math.PI * flight);
  const turn = flight < 1 ? Math.floor(age / 0.33) % 4 : 0;
  sprite(ctx, `hat_${turn}`, cellX(col) + (i % 2 ? -1 : 1) * Math.round(4 + 10 * easeOut(flight)), footY(row) - height + 2);
}

function drawBall(ctx, x, y, height) {
  sprite(ctx, 'shadow', x, y, { alpha: 0.6, scaleX: 0.5, scaleY: 0.6 });
  sprite(ctx, 'ball', x, y - height);
}

function drawButtons(ctx, { hover, muted, canRestart, won, now, hintReady, finale, pressed, sinceWin }) {
  for (const [name, { x, y }] of Object.entries(BUTTONS)) {
    if (name !== 'sound' && (finale || sinceWin > NEXT.after)) continue;
    const lift = hover.button === name ? (pressed ? 1 : -1) : 0;
    const alpha = name !== 'sound' && (won || (name === 'restart' && !canRestart)) ? 0.55 : 1;
    if (name === 'hint' && hintReady && !won) glow(ctx, x + 16, y + 10, 21 + 2 * Math.sin(now / 200), '#ffd25e');
    sprite(ctx, `button_${name === 'sound' && muted ? 'mute' : name}`, x, y + lift, { alpha });
  }
  if (sinceWin > NEXT.after && !finale) {
    const landing = Math.round(-26 * (1 - overshoot((sinceWin - NEXT.after) / 280)));
    const lift = landing + (hover.button === 'next' ? -2 : Math.round(Math.sin(now / 200)));
    sprite(ctx, 'button_next', NEXT.x, NEXT.y + lift);
    text(ctx, 'Next level', NEXT.x + NEXT.w / 2, NEXT.y + 9 + lift, '#f6f8ff', { align: 'center', shadow: '#6b2147' });
  }
}

function drawMessage(ctx, { message, messageAge }) {
  paperStrip(ctx, message, Math.round(-20 * (1 - overshoot(messageAge / 260))));
}
