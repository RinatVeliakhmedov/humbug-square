// The title: the whole town is out, still grumpy. A click on somebody throws a ball at them. A click
// anywhere else throws the first snowball: it hits the logo, the town goes dark and the game begins.

import { HOUSES, LOGO } from './layout.js';
import { FACE_HEIGHT, HEADS, paperStrip, sprite, spritePart } from './assets.js';
import { clamp } from './easing.js';
import { splash } from './particles.js';

const CROWD = [['adult', 0], ['kid', 0], ['teen', 1], ['kid', 1], ['adult', 1], ['teen', 0], ['kid', 2], ['adult', 2], ['teen', 2]]
  .map(([type, look], i) => ({ type, look, x: 110 + i * 32 + (i % 2) * 4, y: 256 - (i % 3) * 5 }));
const FLIGHT = 200; // how long a ball takes to reach the crowd
const CHEERFUL = 4500; // how long somebody stays cheerful after being hit
const LOGO_HIT = 250; // when the first snowball reaches the logo, and when the game begins
const START = 860;

// `notes` are played by the crowd, one each. `shake` shakes the screen, and `start` begins the game.
export function createTitle({ audio, notes, shake, start }) {
  const landings = CROWD.map(() => -Infinity); // when each person is or was last hit
  const landed = CROWD.map(() => true);
  let clickedAt = Infinity;
  let logoHit = false;

  const personAt = ({ x, y }) => CROWD.findLastIndex((p) => Math.abs(x - p.x) < 11 && y < p.y + 2 && y > p.y - 34);

  function drawPerson(ctx, { type, look, x, y }, i, now) {
    const since = now - landings[i];
    const name = `${type}_${look}`;
    sprite(ctx, 'shadow', x, y);
    if (since >= 0 && since < 90) {
      sprite(ctx, `${name}_hit`, x, y, { sheet: 'people_white', scaleX: 1.12, scaleY: 0.9 });
    } else if (since >= 0 && since < CHEERFUL) {
      const jump = Math.abs(Math.sin(since / 170));
      sprite(ctx, `${name}_${jump > 0.35 ? 'cheer_0' : 'cheer_1'}`, x, y - Math.round(jump * 6));
    } else {
      sprite(ctx, `${name}_idle_${Math.floor(now / 700 + i * 0.37) % 2}`, x, y, { sheet: 'people_grey' });
    }
    if (since < 0 && since > -FLIGHT) {
      const p = 1 + since / FLIGHT;
      sprite(ctx, 'ball', x, 285 - p * (285 - y + FACE_HEIGHT[type]) - 26 * Math.sin(Math.PI * p));
    }
  }

  return {
    click(point, now) {
      if (clickedAt < Infinity) {
        if (now - clickedAt > 300) start(); // a second click skips the rest, but a double click doesn't
        return;
      }
      audio.whoosh();
      const someone = personAt(point);
      if (someone === -1) {
        clickedAt = now;
      } else {
        landings[someone] = now + FLIGHT;
        landed[someone] = false;
      }
    },

    update(now) {
      CROWD.forEach(({ x, y, type }, i) => {
        if (landed[i] || now < landings[i]) return;
        landed[i] = true;
        splash(x, y - FACE_HEIGHT[type], y, 14);
        audio.splat();
        audio.note(notes[i % notes.length][0] + 12);
      });
      if (!logoHit && now - clickedAt > LOGO_HIT) {
        logoHit = true;
        splash(240, 130, 262, 60, 2);
        for (let x = 140; x < 345; x += 12) splash(x, 100, 262, 4, 0.5);
        audio.crunch();
        shake(now);
      }
      if (now - clickedAt > START) start();
    },

    // The town is lit until the first snowball, then the houses go dark one by one.
    lights: (now) => HOUSES.map((_, i) => (now > clickedAt + 330 + i * 55 ? null : 0)),

    draw(ctx, now) {
      const since = now - clickedAt;
      const leaving = clamp((since - 480) / 380) ** 2;
      CROWD.forEach((person, i) => drawPerson(ctx, { ...person, y: person.y + Math.round(leaving * 60) }, i, now));

      const recoil = logoHit ? Math.round(3 * Math.sin((since - LOGO_HIT) / 25) * clamp(1 - (since - LOGO_HIT) / 200)) : 0;
      const top = LOGO.y + Math.round(1.5 * Math.sin(now / 600)) + recoil - Math.round(leaving * 190);
      // a grump looking out of the second U
      spritePart(ctx, `kid_2_${logoHit ? 'hit' : 'idle_0'}`, HEADS.kid, LOGO.x + 161, top + 21, 'people_grey');
      sprite(ctx, 'logo', LOGO.x, top);
      if (since >= 0 && !logoHit) {
        const p = since / LOGO_HIT;
        sprite(ctx, 'ball', 240, 285 - p * 155 - 30 * Math.sin(Math.PI * p), { scaleX: 2 - p, scaleY: 2 - p });
      }
      if (since < 0) paperStrip(ctx, 'Click to throw the first snowball', 188);
    },
  };
}
