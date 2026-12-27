// Input and the game loop. The simulation decides everything up front; this only plays it back.

import { LEVELS } from './levels.js';
import { BEAT_MS, FAST_BEAT_MS } from './settings.js';
import { DX, DY, findThrow, parseLevel, personAt, simulate } from './sim.js';
import { BAUBLES, HEIGHT, HOUSES, NEXT, STAR, WIDTH, cellX, footY, whatIsAt } from './layout.js';
import { FACE_HEIGHT, loadAssets, stripSpan } from './assets.js';
import { draw } from './render.js';
import { clearParticles, sparkle, splash, updateParticles } from './particles.js';
import { createAudio } from './audio.js';
import { createCat } from './cat.js';
import { createExtras } from './extras.js';
import { createTitle } from './title.js';
import { carolFor } from './carols.js';

const canvas = document.getElementById('game');
const canvasCtx = canvas.getContext('2d');
const frameCanvas = document.createElement('canvas'); // the game at its real size, before scaling
frameCanvas.width = WIDTH;
frameCanvas.height = HEIGHT;
const ctx = frameCanvas.getContext('2d');

const levels = LEVELS.map(({ rows, spec, hint }) => ({ ...parseLevel(rows), snowmanCount: spec.snowmen, clue: spec.clue, hint }));
const audio = createAudio();
const cat = createCat(audio);
const extras = createExtras(audio, say);
const title = createTitle({
  audio,
  notes: carolFor(levels.length - 1, levels.length).notes,
  shake: (now) => { shakenAt = now; },
  start: startGame,
});

const HINT_AFTER = 4; // losing throws before the hint button starts to glow
const INTROS = {
  0: 'Click an arrow to throw. Everyone who gets hit throws one too!',
  1: 'The ones in headphones only throw right, as the ball sees it.',
  2: 'Everybody throws only once. Any later ball just stops at them.',
  3: 'Tip: click during a chain to speed it up.',
  4: 'New: a snowman! Put it in the way of a ball and it bursts three ways.',
  5: 'Tip: throw first to see where balls go, then place the snowman.',
  8: 'Two snowmen this time. You need both!',
  14: 'The whole town is out. One last snowball!',
};
const CHEERS = ['Everyone joined in!', 'Not a grump left!', 'What a chain!', 'Humbug no more!', 'Merry and bright!'];

// ---- saved progress
const SAVE_KEY = 'humbug-square';
const saved = (() => {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)) ?? {}; } catch { return {}; }
})();
const solved = new Set(levels.map((_, i) => i).filter((i) => saved.solved?.includes?.(i)));
let thrownInAll = saved.thrown ?? 0;
let muted = saved.muted ?? false;
let catFound = saved.catFound ?? false; // whether the player has ever petted the cat
audio.setMuted(muted);
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ solved: [...solved], thrown: thrownInAll, muted, catFound }));
  } catch { /* private windows may refuse; the game works without it */ }
}

// ---- state
let screen = 'title'; // or 'play'
let levelIndex = 0;
let snowmen = []; // where the player has put them
let run = null; // the result of the current throw, or null before one
let startedAt = 0;
let beatMs = BEAT_MS;
let handledBeats = 0; // how many beats of the run have had their sounds and snow
let notesPlayed = 0;
let oldTrails = null; // the last losing chain, kept faintly visible while placing a snowman
let misses = 0;
let best = 0; // the most people a losing chain has reached on this level
let hintStep = 0;
let lights = HOUSES.map(() => null); // when each house lit up
let bump = 0;
let shakenAt = -Infinity;
let nudged = []; // when a late ball last landed on each person
let openedAt = 0; // when this level came up
let wonAt = Infinity;
let lostAt = Infinity;
let party = null; // how everyone celebrates: { spread, hopMs, songMs }
let fading = null; // the last try's colors draining away: { at, joined }
let aimingSince = null; // how long the mouse has been on an arrow after a loss
let sleighAt = -Infinity;
let finale = false; // the win that completes the last level
let lasting = null; // the message that stays up: { text, from }
let brief = null; // one that covers it for a while: { text, from, until }
let pointer = null;
let pressed = false;
let movedAway = false; // whether the mouse has moved to another arrow since the last loss
let thrownFrom = null;
let tapped = null; // on a touch screen, the arrow that a second tap will throw from

const level = () => levels[levelIndex];
// A frame is stamped with when it began, which can be just before the click that started the throw.
const beats = (now) => Math.max(0, now - startedAt) / beatMs;
const isOver = (now) => run !== null && beats(now) >= run.frames.length;
const isRunning = (now) => run !== null && !isOver(now);
const hasWon = (now) => run !== null && run.won && beats(now) >= run.wonBeat;
const canGoOn = (now) => now - wonAt > NEXT.after; // the Next button is up
const same = (a, b) => a.x === b.x && a.y === b.y;

function say(text, seconds = Infinity, delay = 0) {
  const from = performance.now() + delay * 1000;
  if (seconds === Infinity) [lasting, brief] = [{ text, from }, null];
  else brief = { text, from, until: from + seconds * 1000 };
}

// The message to show now, as { text, age }, or null.
function currentMessage(now) {
  if (screen !== 'play') return null;
  if (brief && now >= brief.from && now < brief.until) return { text: brief.text, age: now - brief.from };
  if (lasting && now >= lasting.from) return { text: lasting.text, age: now - Math.max(lasting.from, brief?.until ?? 0) };
  return null;
}

// Clears the last throw away. Only a chain that played to its end leaves its trails and fading colors
// behind: after stopping one halfway they would give away the rest.
function reset() {
  if (lostAt < Infinity) {
    oldTrails = run.frames;
    fading = { at: performance.now(), joined: run.hitBeat.map((hit) => hit !== null) };
  }
  run = null;
  thrownFrom = null;
  tapped = null;
  finale = false;
  wonAt = Infinity;
  lostAt = Infinity;
  nudged = [];
  aimingSince = null;
  lights = HOUSES.map(() => null);
  brief = null;
  if (lasting?.text !== INTROS[levelIndex]) lasting = null;
  audio.duck(false);
}

function openLevel(index) {
  levelIndex = index;
  snowmen = [];
  misses = 0;
  best = 0;
  hintStep = 0;
  reset();
  oldTrails = null;
  fading = null;
  openedAt = performance.now();
  clearParticles();
  lasting = null;
  if (INTROS[index]) say(INTROS[index]);
}

// Back to an untouched level: no snowmen, no trails.
const canRestart = () => run !== null || snowmen.length > 0 || oldTrails !== null;
function startOver() {
  reset();
  snowmen = [];
  oldTrails = null;
}

function throwBall(from) {
  audio.endCarol();
  reset();
  oldTrails = null;
  openedAt = -Infinity;
  run = simulate(level(), from, snowmen);
  thrownFrom = from;
  startedAt = performance.now();
  beatMs = BEAT_MS;
  handledBeats = 0;
  notesPlayed = 0;
  lasting = null;
  thrownInAll++;
  save();
  audio.duck(true);
  audio.whoosh();
}

// A click during a chain plays the rest of it faster. The second half of a double click doesn't count.
function speedUp() {
  const now = performance.now();
  if (beatMs === FAST_BEAT_MS || now - startedAt < 400) return;
  startedAt = now - beats(now) * FAST_BEAT_MS;
  beatMs = FAST_BEAT_MS;
}

// Sounds, snow and lights for everything that lands on a beat.
function playBeat(frame, beat, now) {
  const { notes } = carolFor(levelIndex, levels.length);
  for (const ball of frame.balls) {
    const x = cellX(ball.toX);
    const y = footY(ball.toY);
    const dir = { x: DX[ball.dir], y: DY[ball.dir] };
    const person = personAt(level(), ball.toX, ball.toY);
    const face = person === -1 ? 0 : y - FACE_HEIGHT[level().people[person].type];
    if (ball.end === 'hit') {
      splash(x, face, y, 14, 1, dir);
      audio.splat();
    } else if (ball.end === 'stop') {
      splash(x, face, y, 7, 0.7);
      nudged[person] = now;
      audio.splat(0.2);
    } else if (ball.end === 'burst') {
      splash(x, y - 14, y, 64, 2.1);
      audio.crunch();
      cat.react('burst');
      shakenAt = now;
    } else if (ball.end === 'gone') {
      splash(x - dir.x * 8, y - 6 - dir.y * 8, y + 2, 6, 0.6); // into the bank of snow round the square
    }
  }
  frame.hits.forEach((_, i) => {
    audio.note(notes[notesPlayed % notes.length][0], i * 0.07);
    notesPlayed++;
  });
  if (frame.hits.length > 0) bump = now;

  // The more people join in, the more houses light up. When everyone has, the rest follow one by one,
  // and the clock tower last.
  const joined = run.hitBeat.filter((hit) => hit !== null && hit <= beat).length;
  const everyone = joined === run.total;
  const clockTower = HOUSES.length - 1;
  const dark = lights.indexOf(null);
  for (let i = 0; i < Math.floor((joined / run.total) * clockTower); i++) lights[i] ??= everyone ? now + 100 + (i - dark) * 60 : now;
  if (everyone) lights[clockTower] ??= now + 550;

  if (run.won && beat === run.wonBeat) win(now);
  else if (beat === run.frames.length && !run.won) lose();
}

// The win, step by step: joy spreads from the last person hit, the houses follow, the clock strikes
// twelve as the carol starts, the lights climb the tree, and then come the words and the Next button.
function win(now) {
  wonAt = now;
  const { people } = level();
  const last = people[run.hitBeat.indexOf(run.wonBeat)];
  const song = carolFor(levelIndex, levels.length);
  party = {
    spread: people.map((p) => (Math.abs(p.x - last.x) + Math.abs(p.y - last.y)) * 50),
    hopMs: (60000 / song.bpm) * (song.bpm < 160 ? 1 : 2),
    songMs: 550 + (song.notes.reduce((sum, [, length]) => sum + length, 0) * 60000) / song.bpm,
  };
  for (const { x, y, type } of people) {
    sparkle(cellX(x), footY(y) - FACE_HEIGHT[type], ['#fff3b8', '#ffd25e', '#ff9db5', '#8fd06a'], 5);
  }
  // The ending comes with the last bauble, and again whenever the last level is solved after that.
  const wasMissing = !solved.has(levelIndex);
  solved.add(levelIndex);
  finale = solved.size === levels.length && (wasMissing || levelIndex === levels.length - 1);
  save();
  audio.carol(song, 0.55);
  audio.duck(false);
  cat.react('win');
  sparkle(STAR.x, STAR.y, ['#fff3b8', '#ffd25e', '#f6f8ff']);
  const bauble = BAUBLES[levelIndex];
  sparkle(bauble.x, bauble.y, ['#fff3b8', '#ff9db5', '#63bdf0']);
  if (finale || solved.size % 5 === 0) {
    sleighAt = now + 900;
    audio.sleighBells(0.9);
  }
  // At the very end the sleigh crosses the sky first, where the words would hide it.
  if (finale && wasMissing) say(`Merry Christmas! The whole town joined in, and it took ${thrownInAll} snowballs.`, Infinity, 5.5);
  else if (finale) say('Merry Christmas! The whole town joined in.', Infinity, 5.5);
  else say(CHEERS[levelIndex % CHEERS.length], 4, 1.2);
}

function lose() {
  misses++;
  best = Math.max(best, run.joined);
  lostAt = performance.now();
  movedAway = false;
  audio.humph();
  cat.react('lose');
  audio.duck(false);
  const missing = run.total - run.joined;
  if (run.joined === 0) say('Nobody there! Try another row.');
  else if (level().snowmanCount > snowmen.length) say('Good scouting! Now put a snowman where a ball went.');
  else if (missing === 1) say('So close! Just one grump left.');
  else say(`${missing} people are still grumpy. Try again!`);
}

function nextLevel() {
  // Go on to the next unsolved level, wrapping round to any that were skipped.
  for (let step = 1; step <= levels.length; step++) {
    const index = (levelIndex + step) % levels.length;
    if (!solved.has(index)) return openLevel(index);
  }
  openLevel((levelIndex + 1) % levels.length);
}

// ---- snowmen
const canStand = (cell) => personAt(level(), cell.x, cell.y) === -1 && !snowmen.some((s) => same(s, cell));

// Where a snowman would go if the player clicked now, or null. With a single snowman, clicking
// elsewhere moves it. With two, one has to be picked up first, so it is clear which one moves.
function ghostCell(now) {
  if (level().snowmanCount === 0 || hasWon(now) || isRunning(now)) return null;
  const { cell } = hover(now);
  if (!cell || !canStand(cell)) return null;
  return snowmen.length < level().snowmanCount || level().snowmanCount === 1 ? cell : null;
}

function placeSnowman(cell) {
  if (run) reset();
  if (snowmen.length === level().snowmanCount) snowmen = [];
  snowmen = [...snowmen, cell];
  splash(cellX(cell.x), footY(cell.y) - 2, footY(cell.y), 10, 0.6);
  audio.pat();
}

function pickUpSnowman(snowman) {
  snowmen = snowmen.filter((s) => s !== snowman);
  audio.pat(true);
}

// Hints start with a nudge, then show each snowman's place, and the arrow last.
const lastHint = () => level().snowmanCount + 2;
function showHint() {
  const { hint, clue } = level();
  hintStep = Math.min(hintStep + 1, lastHint());
  if (run) reset();
  if (hintStep === lastHint()) say('Hint: throw from the red arrow.', 5);
  else if (hintStep > 2) say('Hint: and another one here.', 5);
  else if (hintStep === 2) say('Hint: a snowman goes here.', 5);
  else if (clue === 'fair') say('Hint: the longest chain without a snowman is a good start.', 7);
  else if (clue === 'trap') say('Hint: the longest chain without a snowman is a dead end.', 7);
  else say(`Hint: throw from the ${hint.side}.`, 7);
}

function currentHint() {
  if (hintStep === 0) return null;
  const { side, lane, snowmen: cells } = level().hint;
  return {
    cells: cells.slice(0, hintStep - 1),
    throw: hintStep === lastHint() ? findThrow(side, lane) : null,
  };
}

// ---- input
function hover(now) {
  if (!pointer || screen === 'title') return {};
  return whatIsAt(pointer, { won: hasWon(now), next: canGoOn(now) && !finale });
}

const BUTTON_ACTIONS = {
  next: nextLevel,
  restart: startOver,
  // Next covers this button, so the second half of a double click there would land here.
  hint: () => { if (performance.now() - openedAt > 400) showHint(); },
  sound() {
    muted = !muted;
    audio.setMuted(muted);
    save();
  },
};

// What a click would do right now, or null. The cursor is a hand whenever there is something.
function clickAction(now, seen) {
  if (!pointer) return null;
  const { throw: thrown, cell, level: index, button } = hover(now);
  if (!isRunning(now) && !thrown) {
    if (cat.contains(pointer)) return petCat;
    const react = extras.at(pointer, seen);
    if (react) return react;
  }
  if (screen === 'title') return () => title.click(pointer, now);
  if (index !== undefined) return () => { audio.click(); openLevel(index); };
  if (button === 'restart' && !canRestart()) return null;
  if (button) return () => { audio.click(); BUTTON_ACTIONS[button](); };
  if (isRunning(now)) return hasWon(now) ? null : speedUp;
  if (thrown) return () => throwBall(thrown);
  return cell ? cellAction(cell, now) : null;
}

function cellAction(cell, now) {
  const person = personAt(level(), cell.x, cell.y);
  if (person !== -1) {
    const { type } = level().people[person];
    const joined = run !== null && run.hitBeat[person] !== null;
    return () => extras.poke(type, joined, cellX(cell.x) + 12, footY(cell.y) - FACE_HEIGHT[type] - 12);
  }
  if (hasWon(now)) return null;
  const ghost = ghostCell(now);
  if (ghost) return () => placeSnowman(ghost);
  if (run) return reset;
  const picked = snowmen.find((s) => same(s, cell));
  return picked ? () => pickUpSnowman(picked) : null;
}

function petCat() {
  cat.click();
  if (catFound) return;
  catFound = true;
  save();
  if (screen === 'play') say('You found the cat!', 4);
}

function setPointer(event) {
  const box = canvas.getBoundingClientRect();
  pointer = {
    x: ((event.clientX - box.left) / box.width) * WIDTH,
    y: ((event.clientY - box.top) / box.height) * HEIGHT,
  };
  if (hover(performance.now()).throw !== thrownFrom) movedAway = true;
}

canvas.addEventListener('pointermove', setPointer);
canvas.addEventListener('pointerleave', () => {
  if (!tapped) pointer = null; // a lifted finger leaves too, but the arrow it tapped stays aimed
  pressed = false;
  movedAway = true;
});
window.addEventListener('pointerup', () => {
  pressed = false;
  audio.unlock(); // touch screens only allow sound once the finger is lifted
});
canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  setPointer(event);
  pressed = true;
  audio.unlock();
  const now = performance.now();
  const { throw: thrown } = hover(now);
  if (event.pointerType === 'touch' && thrown && !isRunning(now) && thrown !== tapped) return aimByTouch(thrown);
  tapped = null;
  clickAction(now, view(now))?.();
});

// A finger can't hover, so the first tap on an arrow shows where the ball will go and the second throws.
function aimByTouch(thrown) {
  if (run) reset();
  tapped = thrown;
  say('Tap again to throw.', 3);
}

function startGame() {
  screen = 'play';
  const first = levels.findIndex((_, i) => !solved.has(i));
  openLevel(first === -1 ? 0 : first);
}

// ---- drawing
// Everything the drawing code needs to know about this moment.
function view(now) {
  const time = run ? beats(now) : 0;
  const over = isOver(now);
  const won = hasWon(now);
  const target = hover(now);
  const message = currentMessage(now);
  return {
    now, time, over, won, screen, title, cat, extras,
    level: level(), levelIndex, solved, best,
    allSolved: solved.size === levels.length,
    finale, canRestart: canRestart(),
    snowmanCount: level().snowmanCount,
    snowmen, oldTrails, run, thrownFrom, nudged, party, fading,
    joined: run ? run.hitBeat.filter((hit) => hit !== null && hit <= time).length : 0,
    lights: screen === 'title' ? title.lights(now) : lights,
    sinceWin: won ? now - wonAt : -1,
    sinceLoss: now - lostAt,
    sinceOpened: now - openedAt,
    hover: target, pressed, muted,
    aiming: Boolean(target.throw) && run === null,
    ghost: screen === 'play' ? ghostCell(now) : null,
    hint: won || isRunning(now) ? null : currentHint(),
    hintReady: misses >= HINT_AFTER && hintStep < lastHint(),
    bump,
    shake: Math.max(0, 3 * (1 - (now - shakenAt) / 220)),
    message: message?.text, messageAge: message?.age,
    catFound, sleighAt,
  };
}

// Fills the window. Whole multiples keep every pixel the same size; in between, the frame is first
// enlarged to the next whole multiple and then eased down, which stays much crisper than stretching.
// Checked every frame, because browsers don't always report a change of zoom.
let fitted = '';
function fitToWindow() {
  const ratio = window.devicePixelRatio || 1;
  const size = `${window.innerWidth} ${window.innerHeight} ${ratio}`;
  if (size === fitted) return;
  fitted = size;
  const fit = Math.min((window.innerWidth * ratio) / WIDTH, (window.innerHeight * ratio) / HEIGHT);
  const whole = Math.floor(fit);
  const shown = whole >= 1 && whole / fit > 0.9 ? whole : fit;
  const scale = Math.max(1, Math.ceil(shown));
  canvas.width = WIDTH * scale;
  canvas.height = HEIGHT * scale;
  canvas.style.width = `${(WIDTH * shown) / ratio}px`;
  canvas.style.height = `${(HEIGHT * shown) / ratio}px`;
}

function whatTheCatSees(now, { lights, message, allSolved }) {
  const frame = isRunning(now) ? run.frames[Math.floor(beats(now))] : null;
  const span = message ? stripSpan(message) : null;
  return {
    lights,
    ballX: frame ? cellX(frame.balls[0].toX) : null,
    covered: (from, to) => span !== null && to > span.x && from < span.x + span.width,
    playing: screen === 'play',
    hat: allSolved,
  };
}

const FIREWORKS = [['#ffd25e', '#fff3b8'], ['#ea4f55', '#ff9db5'], ['#63bdf0', '#f6f8ff'], ['#8fd06a', '#fff3b8']];
let nextFirework = 0;
let lastFrame = 0;
function loop(now) {
  requestAnimationFrame(loop); // first, so an error in one frame can't freeze the game
  // A chain waits while the page is hidden, rather than rushing through what was missed.
  if (run && now - lastFrame > 1000) startedAt += Math.max(0, now - Math.max(lastFrame, startedAt));
  const seconds = Math.min(0.05, Math.max(0, now - lastFrame) / 1000);
  lastFrame = now;
  while (run && handledBeats < run.frames.length && beats(now) >= handledBeats + 1) {
    playBeat(run.frames[handledBeats], handledBeats + 1, now);
    handledBeats++;
  }
  if (screen === 'title') title.update(now);

  // After a loss the board stays as it ended, until the player has clearly gone back to aiming.
  const aimsAgain = now - lostAt > 1200 && movedAway && hover(now).throw;
  if (!aimsAgain) aimingSince = null;
  else if (aimingSince === null) aimingSince = now;
  else if (now - aimingSince > 150) reset();

  // After the very last win, fireworks over the rooftops until the player moves on.
  if (finale && now > nextFirework) {
    nextFirework = now + 250 + Math.random() * 500;
    const colors = FIREWORKS[Math.floor(Math.random() * FIREWORKS.length)];
    const [x, y] = [30 + Math.random() * 420, 24 + Math.random() * 40];
    sparkle(x, y, colors, 26);
    if (Math.random() < 0.3) extras.popGift();
  }
  updateParticles(seconds);
  const seen = view(now);
  cat.update(seconds, whatTheCatSees(now, seen));

  const action = clickAction(now, seen);
  canvas.style.cursor = action && action !== speedUp ? 'pointer' : 'default';

  fitToWindow();
  draw(ctx, seen);
  canvasCtx.imageSmoothingEnabled = false;
  canvasCtx.drawImage(frameCanvas, 0, 0, canvas.width, canvas.height);
}

fitToWindow();
await loadAssets();
requestAnimationFrame(loop);
