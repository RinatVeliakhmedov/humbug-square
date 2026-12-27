// The notice board: which level it is, how many have joined in, and who throws where. The poster, the
// snowman's sled and the growing snowball are next to it.

import { DX, DY, preview } from './sim.js';
import { SIGN, SLED } from './layout.js';
import { HEADS, INK, sprite, spritePart, text } from './assets.js';

const PAPER_DIM = '#8a4f45';
const DIR_NAMES = ['up', 'right', 'down', 'left'];
const RULES = [['kid', [3, 1]], ['teen', [1]], ['adult', [0]]];

export function drawSign(ctx, view) {
  const { level, levelIndex, joined, won, now, bump, snowmanCount, snowmen, cat, aiming, run, over, hover, extras, best } = view;
  cat.draw(ctx, { onSign: true, behind: true });
  for (const x of [22, 98]) sprite(ctx, 'shadow', SIGN.x + x, SIGN.y + 170, { scaleX: 0.9 });
  sprite(ctx, won ? 'sign_won' : 'sign', SIGN.x, SIGN.y);
  cat.draw(ctx, { onSign: true, behind: false });
  const middle = SIGN.x + 57;
  text(ctx, `Level ${levelIndex + 1}`, middle, 80, PAPER_DIM, { align: 'center' });
  const count = `${joined}/${level.people.length}`;
  const pop = now - bump < 120 ? -2 : 0;
  text(ctx, count, middle, 91 + pop, won ? '#22705f' : joined > 0 ? '#b0304f' : INK, { align: 'center', scale: 2 });
  const caption = won ? 'all joined in!' : !run && best > 0 ? `best so far: ${best}` : 'joined in';
  text(ctx, caption, middle, 108, PAPER_DIM, { align: 'center' });
  ctx.fillStyle = '#efae90';
  ctx.fillRect(SIGN.x + 14, 119, 86, 1);

  // Each type's face, and where they throw. Only one shows it at a time: whoever is being aimed at,
  // or else each in turn. During a chain they keep still.
  const rules = snowmanCount > 0 ? [...RULES, ['snowman', [3, 1, 0]]] : RULES;
  if (snowmanCount > 0) {
    ctx.fillStyle = '#efae90';
    ctx.fillRect(middle - 1, 123, 1, 74);
    ctx.fillRect(SIGN.x + 14, 160, 86, 1);
  }
  const aim = aiming && hover.throw ? preview(level, hover.throw, snowmen) : null;
  const aimedAt = !aim ? null : aim.person !== null ? level.people[aim.person].type : aim.snowman !== null ? 'snowman' : null;
  const turn = Math.floor(now / 1800) % (rules.length + 1);
  rules.forEach(([type, outs], i) => {
    const [x, y] = snowmanCount > 0 ? [SIGN.x + 10 + (i % 2) * 48, 140 + Math.floor(i / 2) * 39] : [SIGN.x + 29, 134 + i * 26];
    if (type === 'snowman') spritePart(ctx, 'snowman', { x: 8, y: 9, w: 18, h: 18 }, x, y - 9);
    else spritePart(ctx, `${type}_0_idle_0`, HEADS[type], x, y - 9);
    const moving = run && !over ? false : aimedAt ? aimedAt === type : turn === i;
    drawRule(ctx, x + (snowmanCount > 0 ? 32 : 40), y, outs, moving ? (now % 1800) / 1800 : 0.6);
  });

  extras.drawPoster(ctx, view);
  extras.drawRoller(ctx, view);
  if (snowmanCount > 0) {
    const waiting = snowmanCount - snowmen.length;
    sprite(ctx, 'shadow', SLED.x, SLED.y - 2, { scaleX: 2.2 });
    sprite(ctx, 'sled', SLED.x, SLED.y);
    for (let i = 0; i < waiting; i++) extras.drawWaitingSnowman(ctx, SLED.x - (waiting - 1) * 10 + i * 20 - 2, SLED.y - 12, now, i === 0);
  }
}

// A person as a dot: a ball comes in from below and leaves by the red arrows.
function drawRule(ctx, x, y, outs, phase) {
  const arriving = phase < 0.35;
  ctx.fillStyle = '#b97460';
  ctx.fillRect(x - 1, y + 4, 2, 9);
  ctx.fillStyle = arriving ? INK : '#ea4f55';
  ctx.fillRect(x - 3, y - 3, 6, 6);
  if (arriving) {
    const ballY = Math.round(y + 11 - (phase / 0.35) * 8);
    ctx.fillStyle = INK;
    ctx.fillRect(x - 2, ballY - 2, 4, 4);
    ctx.fillStyle = '#f6f8ff';
    ctx.fillRect(x - 1, ballY - 1, 2, 2);
  }
  const push = arriving ? 0 : Math.min(2, Math.floor((phase - 0.35) * 16));
  for (const dir of outs) {
    const reach = 6 + push;
    sprite(ctx, `tick_${DIR_NAMES[dir]}`, x + DX[dir] * reach, y + DY[dir] * reach, { alpha: arriving ? 0.35 : 1 });
  }
}
