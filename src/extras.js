// Small things around the square that react when clicked. None of it affects the puzzle.

import { ATLAS } from './atlas.js';
import { ATTIC, CLOCK, GIFTS, LAMPS, POSTER, ROLLER, SIGN, SLED, WINDOWS, inside } from './layout.js';
import { INK, image, sprite, text, textWidth } from './assets.js';
import { easeOut } from './easing.js';
import { splash } from './particles.js';

const FIVE_TO_TWELVE = 11 + 55 / 60;
const TOYS = ['toy_teddy', 'toy_cane', 'toy_jack'];

// What people say when poked, before and after they have joined in.
const GRUMPY = { kid: ['No!', 'Hmph!'], teen: ['Ugh.', 'Whatever.'], adult: ['Humbug!', 'Bah!'] };
const JOLLY = { kid: ['Again!', 'Whee!'], teen: ['Ha!', 'Nice throw.'], adult: ['Merry Christmas!', 'Good shot!'] };

// `say` shows a message at the top of the screen.
export function createExtras(audio, say) {
  const startedAt = {}; // when each thing was last set off
  const count = {}; // and how often
  let speech = null; // what somebody on the square is saying: { words, x, y }
  let hoursAdded = 0;
  const switched = [false, false]; // lamps the player has turned on or off
  // Milliseconds since something was set off. Endless if it never was, or was only after this frame began.
  function age(name, now) {
    const since = now - (startedAt[name] ?? -Infinity);
    return since < 0 ? Infinity : since;
  }
  function start(name) {
    startedAt[name] = performance.now();
    count[name] = (count[name] ?? 0) + 1;
    return count[name];
  }

  // Everything clickable right now, as boxes in the 480x270 frame. `view` is what is being drawn.
  function targets(view) {
    const list = [
      { x: CLOCK.x - 8, y: CLOCK.y - 8, w: 17, h: 17, react: chime },
      { x: ATTIC.x - 1, y: ATTIC.y - 1, w: 11, h: 10, react: () => shout(view.allSolved) },
      ...LAMPS.map(({ x, y }, i) => ({ x: x - 5, y: y - 45, w: 11, h: 44, react: () => { switched[i] = !switched[i]; audio.click(); } })),
      ...WINDOWS.map((box, i) => ({ ...box, react: () => knock(i, view.lights[box.house] !== null) })),
    ];
    if (view.screen !== 'play') return list;
    list.push({ x: SIGN.x, y: SIGN.y, w: 112, h: 9, react: shakeSign });
    list.push({ x: POSTER.x, y: POSTER.y, w: 25, h: 26, react: () => readPoster(view.catFound) });
    const gifts = GIFTS.map(({ name, x, y }, i) => {
      const [, , , w] = ATLAS[`gift_${name}_lid`];
      return { x: x - w / 2, y: y - 22, w, h: 22, react: () => openGift(i) };
    });
    list.push(...gifts.reverse()); // the ones in front first
    if (view.solved.size > 0) list.push({ x: ROLLER.x - 12, y: ROLLER.y - 24, w: 24, h: 24, react: bounce });
    if (view.snowmanCount > view.snowmen.length) list.push({ x: SLED.x - 14, y: SLED.y - 50, w: 28, h: 40, react: greet });
    return list;
  }

  // ---- what happens
  function chime() {
    start('clock');
    hoursAdded++;
    audio.gong();
  }
  function shout(happy) {
    start('attic');
    if (happy) audio.click();
    else audio.humph();
  }
  function knock(i, lit) {
    start(`window${i}`);
    if (lit) audio.click();
    else audio.humph();
  }
  function shakeSign() {
    start('sign');
    for (let i = 0; i < 5; i++) splash(SIGN.x + 14 + i * 21, SIGN.y + 10, SIGN.y + 176, 7, 0.5);
    audio.splat(0.3);
  }
  function readPoster(found) {
    start('poster');
    audio.pat();
    say(found ? 'Found! The cat was never lost. It was busy.' : 'Lost: one ginger cat. Fond of warm chimneys.', 5);
  }
  function openGift(i) {
    start(`gift${i}`);
    audio.rattle();
  }
  function bounce() {
    start('roller');
    audio.pat();
  }
  function greet() {
    const times = start('snowman');
    audio.pat(true);
    if (times % 5 === 0) audio.humph();
  }

  // ---- drawing
  function hand(ctx, turn, length) {
    const angle = turn * Math.PI * 2;
    ctx.fillStyle = INK;
    for (let i = 0; i <= length; i++) {
      ctx.fillRect(Math.round(CLOCK.x + Math.sin(angle) * i), Math.round(CLOCK.y - Math.cos(angle) * i), 1, 1);
    }
  }

  function bubble(ctx, string, x, y) {
    const w = textWidth(string) + 8;
    ctx.fillStyle = INK;
    ctx.fillRect(x, y, w, 13);
    ctx.fillRect(x - 1, y + 1, w + 2, 11);
    ctx.fillRect(x - 3, y + 4, 3, 4);
    ctx.fillStyle = '#f6f8ff';
    ctx.fillRect(x, y + 1, w, 11);
    ctx.fillRect(x - 2, y + 5, 2, 2);
    text(ctx, string, x + 4, y + 3, INK);
  }

  return {
    // What clicking a point would set off, or undefined.
    at: (point, view) => targets(view).find((box) => inside(box, point))?.react,

    // Somebody on the square answers back. (x, y) is beside their head.
    poke(type, joined, x, y) {
      const times = start('speech');
      speech = { words: (joined ? JOLLY : GRUMPY)[type][times % 2], x, y };
      if (joined) audio.note(84 + (times % 3) * 4);
      else audio.humph();
    },
    // At the end the presents keep opening by themselves.
    popGift() {
      start(`gift${Math.floor(Math.random() * GIFTS.length)}`);
    },

    // On the houses: the clock's hands, whoever looks out, and the lamps.
    drawTown(ctx, view) {
      const { now, sinceWin, allSolved, lights } = view;
      // Five to twelve, until everyone has joined in.
      const striking = view.screen === 'play' ? easeOut((sinceWin - 550) / 500) : 1;
      const spin = hoursAdded - 1 + easeOut(age('clock', now) / 500);
      const hours = FIVE_TO_TWELVE + (12 - FIVE_TO_TWELVE) * striking + (hoursAdded ? spin : 0);
      hand(ctx, hours, 4);
      hand(ctx, hours / 12, 2);

      WINDOWS.forEach(({ x, y, w, h, house, scene }, i) => {
        const t = age(`window${i}`, now);
        if (t > 1500) return;
        const middle = x + Math.floor(w / 2);
        if (lights[house] === null) {
          const shut = t < 120 || (t > 700 && t < 820) || t > 1380;
          sprite(ctx, shut ? 'eyes_shut' : 'eyes_open', middle, y + Math.floor(h / 2) - 1);
        } else {
          // someone waving, dark against the light
          const wave = Math.floor(t / 160) % 2;
          ctx.fillStyle = '#cf6235';
          ctx.fillRect(middle - 2, y + h - 7, 4, 4);
          ctx.fillRect(middle - 3, y + h - 3, 6, 3);
          ctx.fillRect(middle + 3, y + h - 5 - wave, 1, 3);
          ctx.fillRect(middle + 3 + wave, y + h - 7 - wave, 1, 2);
        }
        if (lights[house] === null || !scene) {
          // the bars again, in front of whoever is inside
          const town = image(lights[house] === null ? 'town_dark' : 'town_lit');
          const across = y + Math.floor(h / 2);
          ctx.drawImage(town, middle, y, 1, h, middle, y, 1, h);
          ctx.drawImage(town, x, across, w, 1, x, across, w, 1);
        }
      });

      const shouting = age('attic', now) < 1700;
      sprite(ctx, allSolved ? 'scrooge_happy' : shouting ? 'scrooge_shout' : 'scrooge_grumpy', ATTIC.x, ATTIC.y);
      LAMPS.forEach(({ x, y, house }, i) => {
        const on = (lights[house] !== null && now >= lights[house]) !== switched[i];
        sprite(ctx, on ? 'lamp_on' : 'lamp_off', x, y);
      });
    },

    // Presents rattle, then something looks out with the lid on its head.
    drawGifts(ctx, { now }) {
      GIFTS.forEach(({ name, x, y }, i) => {
        const t = age(`gift${i}`, now);
        const rattle = t < 320 ? (Math.floor(t / 40) % 2 ? 1 : -1) : 0;
        const open = t < 320 ? 0 : t < 1700 ? easeOut((t - 320) / 140) : 1 - easeOut((t - 1700) / 140);
        const [, , , , boxHeight] = ATLAS[`gift_${name}_box`];
        const rim = y - boxHeight;
        const toy = TOYS[(i + (count[`gift${i}`] ?? 0)) % TOYS.length];
        const [, , , , toyHeight] = ATLAS[toy];
        const risen = Math.round(open * (toyHeight - 1));
        if (risen > 0) {
          // Only what is above the rim shows; some toys are taller than their box.
          ctx.save();
          ctx.beginPath();
          ctx.rect(x - 20, rim - 38, 40, 40);
          ctx.clip();
          sprite(ctx, toy, x, rim + 1 + toyHeight - risen);
          ctx.restore();
        }
        sprite(ctx, `gift_${name}_box`, x + rattle, y);
        sprite(ctx, `gift_${name}_lid`, x + rattle, rim + 3 - Math.round(open * (toyHeight + 2)));
      });
    },

    // The jam's snowball: one size bigger for every solved level.
    drawRoller(ctx, { now, solved }) {
      if (solved.size === 0) return;
      const t = age('roller', now) / 420;
      const hop = t < 1 ? Math.round(4 * Math.sin(Math.PI * t)) : 0;
      sprite(ctx, 'shadow', ROLLER.x, ROLLER.y - 2, { scaleX: 0.4 + solved.size * 0.05 });
      sprite(ctx, `roller_${solved.size}`, ROLLER.x, ROLLER.y + 2 - hop, { flip: count.roller % 2 === 1 });
    },

    drawPoster(ctx, { now, catFound }) {
      const t = age('poster', now);
      const flap = t < 300 ? Math.round(Math.sin(t / 40)) : 0;
      sprite(ctx, catFound ? 'poster_found' : 'poster_lost', POSTER.x + flap, POSTER.y);
    },

    // The snowman on his sled lifts his hat. Pester him and his head comes off.
    drawWaitingSnowman(ctx, x, y, now, first) {
      const t = age('snowman', now);
      if (!first || t > 900) {
        // two hops, then a rest
        const beat = (now / 380) % 14;
        sprite(ctx, 'snowman', x, y - (beat < 2 ? Math.round(3 * Math.sin(Math.PI * (beat % 1))) : 0));
      } else if (count.snowman % 5 === 0) {
        const p = t / 900;
        sprite(ctx, 'snowman_body', x, y);
        sprite(ctx, 'snowman_head', x + Math.round(9 * Math.sin(Math.PI * p)), y + Math.round(p < 0.5 ? 14 * easeOut(p * 2) : 14 * (1 - easeOut(p * 2 - 1))));
      } else {
        const lift = Math.round(7 * Math.sin(Math.PI * Math.min(1, t / 900)));
        sprite(ctx, 'snowman_bare', x, y);
        sprite(ctx, 'hat_0', x, y - 31 - lift);
      }
    },

    // On top of everything else.
    drawSpeech(ctx, { now, allSolved }) {
      if (age('speech', now) < 1200) bubble(ctx, speech.words, speech.x, speech.y);
      if (age('attic', now) < 1700) bubble(ctx, allSolved ? 'Oh, all right. Merry Christmas.' : count.attic % 4 === 0 ? 'Bah!' : 'Humbug!', ATTIC.x + 14, ATTIC.y - 1);
    },
  };
}
