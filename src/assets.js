// Loads the sprite sheets and draws sprites and text from them.

import { ATLAS } from './atlas.js';
import { WIDTH } from './layout.js';

const SHEETS = ['people', 'props', 'things', 'cat', 'sky_dark', 'sky_light', 'town_dark', 'town_lit'];
const images = {};

function load(name) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${name}`));
    image.src = `assets/${name}.png`;
  });
}

function copyOf(image, edit) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  edit(pixels.data);
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

// Everyone starts out grey: each color becomes the grey nearest to its brightness.
const GREYS = [[27, 26, 58], [66, 67, 92], [101, 103, 130], [139, 142, 168], [180, 183, 204], [222, 225, 238]];
function greyed(data) {
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const light = (0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]) / 255;
    const grey = GREYS[Math.min(GREYS.length - 1, Math.max(0, Math.round((light - 0.1) * 6)))];
    [data[i], data[i + 1], data[i + 2]] = grey;
  }
}

function whitened(data) {
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]) data[i] = data[i + 1] = data[i + 2] = 255;
  }
}

export async function loadAssets() {
  const loaded = await Promise.all(SHEETS.map(load));
  SHEETS.forEach((name, i) => { images[name] = loaded[i]; });
  images.people_grey = copyOf(images.people, greyed);
  images.people_white = copyOf(images.people, whitened);
  images.things_white = copyOf(images.things, whitened);
  measureFont();
}

export const image = (name) => images[name];
export const INK = '#1b1a3a'; // the outline color, also used for text

// Where a person's face is above the ground they stand on, and where their head is in their idle sprite.
export const FACE_HEIGHT = { kid: 13, teen: 19, adult: 21 };
export const HEADS = {
  kid: { x: 8, y: 18, w: 18, h: 18 },
  teen: { x: 8, y: 14, w: 18, h: 17 },
  adult: { x: 8, y: 11, w: 18, h: 18 },
};

// Draws a sprite with its pivot at (x, y). `sheet` swaps in another version of its sheet.
export function sprite(ctx, name, x, y, { flip = false, alpha = 1, sheet, scaleX = 1, scaleY = 1 } = {}) {
  const [own, sx, sy, w, h, px, py] = ATLAS[name];
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(Math.round(x), Math.round(y));
  if (flip) ctx.scale(-1, 1);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
  // Mirrored in place: the same box on screen, the other way round.
  ctx.drawImage(images[sheet ?? own], sx, sy, w, h, flip ? px - w : -px, -py, w, h);
  ctx.restore();
}

// Draws part of a sprite, given in its own pixels.
export function spritePart(ctx, name, part, x, y, sheet = ATLAS[name][0]) {
  const [, sx, sy] = ATLAS[name];
  ctx.drawImage(images[sheet], sx + part.x, sy + part.y, part.w, part.h, Math.round(x), Math.round(y), part.w, part.h);
}

// ---- text
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?:-+/()'%";
const CELL = 6;
const FONT_HEIGHT = 9;
const widths = {};
const tinted = new Map();

function measureFont() {
  const font = tint('font', '#ffffff');
  const data = font.getContext('2d').getImageData(0, 0, font.width, FONT_HEIGHT).data;
  [...CHARS].forEach((char, i) => {
    let width = 0;
    for (let x = 0; x < CELL; x++) {
      for (let y = 0; y < FONT_HEIGHT; y++) if (data[(y * font.width + i * CELL + x) * 4 + 3]) width = x + 1;
    }
    widths[char] = width;
  });
}

function tint(name, color) {
  const key = name + color;
  if (!tinted.has(key)) {
    const [sheet, x, y, w, h] = ATLAS[name];
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(images[sheet], x, y, w, h, 0, 0, w, h);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    tinted.set(key, canvas);
  }
  return tinted.get(key);
}

const charWidth = (char) => (char === ' ' ? 3 : widths[char] ?? 0);
export const textWidth = (string, scale = 1) => ([...string].reduce((sum, c) => sum + charWidth(c) + 1, 0) - 1) * scale;

export function text(ctx, string, x, y, color, { align = 'left', scale = 1, shadow } = {}) {
  if (shadow) {
    text(ctx, string, x, y + scale, shadow, { align, scale });
  }
  const width = textWidth(string, scale);
  let left = Math.round(align === 'center' ? x - width / 2 : x);
  const font = tint('font', color);
  for (const char of string) {
    const i = CHARS.indexOf(char);
    if (i !== -1) {
      ctx.drawImage(font, i * CELL, 0, widths[char], FONT_HEIGHT, left, Math.round(y), widths[char] * scale, FONT_HEIGHT * scale);
    }
    left += (charWidth(char) + 1) * scale;
  }
}

// Words on a strip of paper across the middle of the screen, so they stand out against the dark sky.
const STRIP_HEIGHT = 17; // any taller and it would hide the clock
export function stripSpan(string) {
  const width = textWidth(string) + 20;
  return { x: Math.round((WIDTH - width) / 2), width };
}
export function paperStrip(ctx, string, y) {
  const { x, width } = stripSpan(string);
  [INK, '#b57a4f', '#fff3b8'].forEach((color, inset) => {
    // Each layer is a rectangle with its corner pixels left out.
    const [w, h] = [width - inset * 2, STRIP_HEIGHT - inset * 2];
    ctx.fillStyle = color;
    ctx.fillRect(x + inset + 1, y + inset, w - 2, h);
    ctx.fillRect(x + inset, y + inset + 1, w, h - 2);
  });
  text(ctx, string, WIDTH / 2, y + 5, INK, { align: 'center' });
}

// Tiny 3x5 digits, for the baubles.
export function digits(ctx, number, x, y, color) {
  const string = String(number);
  const strip = tint('digits', color);
  let left = Math.round(x - (string.length * 4 - 1) / 2);
  for (const digit of string) {
    ctx.drawImage(strip, Number(digit) * 4, 0, 3, 5, left, Math.round(y), 3, 5);
    left += 4;
  }
}
