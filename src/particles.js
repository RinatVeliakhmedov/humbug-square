// Snow in the air and bits of snowball flying about. Only for looks: nothing here affects the game.

import { HEIGHT, WIDTH } from './layout.js';

const COLORS = ['#f6f8ff', '#f6f8ff', '#a9b7e6', '#7f8dcb', '#5a64a6']; // some dark enough to show on snow
let bits = [];

const flakes = Array.from({ length: 70 }, (_, i) => ({
  x: Math.random() * WIDTH,
  y: Math.random() * HEIGHT,
  speed: 9 + Math.random() * 14,
  sway: Math.random() * Math.PI * 2,
  size: i % 6 === 0 ? 2 : 1,
}));

// A burst of snow at a point. `ground` is where it lands and stops.
export function splash(x, y, ground, count, power = 1, dir = null) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (14 + Math.random() * 38) * power;
    bits.push({
      x, y, ground: ground + Math.random() * 5 - 1,
      vx: Math.cos(angle) * speed + (dir ? dir.x * 26 : 0),
      vy: Math.sin(angle) * speed * 0.6 - 34 * power + (dir ? dir.y * 12 : 0),
      life: 0.5 + Math.random() * 0.5,
      size: Math.random() < 0.3 ? 2 : 1,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    });
  }
}

// Confetti-like sparkles, for a win.
export function sparkle(x, y, colors, count = 10) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 20 + Math.random() * 45;
    bits.push({
      x, y, ground: HEIGHT + 20,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 30,
      life: 0.7 + Math.random() * 0.7, size: 1 + (i % 2), color: colors[i % colors.length],
    });
  }
}

export function clearParticles() {
  bits = [];
}

export function updateParticles(seconds) {
  for (const flake of flakes) {
    flake.y += flake.speed * seconds;
    flake.sway += seconds;
    flake.x += Math.sin(flake.sway) * 5 * seconds - 3 * seconds;
    if (flake.y > HEIGHT) { flake.y = -2; flake.x = Math.random() * WIDTH; }
    if (flake.x < -2) flake.x = WIDTH;
  }
  for (const bit of bits) {
    bit.life -= seconds;
    bit.vy += 150 * seconds;
    bit.x += bit.vx * seconds;
    bit.y += bit.vy * seconds;
    if (bit.y > bit.ground) { bit.y = bit.ground; bit.vx = 0; bit.vy = 0; }
  }
  bits = bits.filter((bit) => bit.life > 0);
}

export function drawBits(ctx) {
  for (const { x, y, size, color } of bits) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), size, size);
  }
}

export function drawSnowfall(ctx) {
  ctx.fillStyle = '#f6f8ff';
  for (const { x, y, size } of flakes) ctx.fillRect(Math.round(x), Math.round(y), size, size);
}
