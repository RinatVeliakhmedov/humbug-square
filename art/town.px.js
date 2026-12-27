// The square at dusk, drawn twice: town_dark, and town_lit with every window glowing. The game shows
// the dark one and copies houses over from the lit one, strip by strip, as people join in. The sky is
// separate and behind both, so it can brighten evenly and things can pass behind the houses.
include("palette.px.js", { palette: true })
pal({
  z: "#c1ccf0", Z: "#b4c0ea", // the square's second paving tone, and its joints
})

const BOARD = { x: 144, y: 76, w: 24, h: 22, n: 8 }
const BASE = 58 // where the houses meet the street

// ---- houses
// What can be seen in a lit window, against the light.
const INSIDE = {
  candles: `
    ..........
    ....r.....
    ..r.w.r...
    r.w.w.w.r.
    w.w.w.w.w.
    OOOOOOOOO.
    .OOOOOOO..`,
  tree: `
    ....r.....
    ....G.....
    ...GGG....
    ...GtG....
    ..GGGrG...
    ..GtGGG...
    .GGrGGtG..
    ....O.....`,
  someone: `
    ....OO....
    ...OOOO...
    ...OOOO...
    ...OOOO...
    ....OO....
    ..OOOOOO..
    .OOOOOOOO.
    .OOOOOOOO.`,
  couple: `
    ..OO..OO..
    .OOOO.OOO.
    .OOOO.OOO.
    ..OO..OO..
    .OOOOOOOO.
    OOOOOOOOOO
    OOOOOOOOOO`,
}

// A few bricks or boards showing here and there, a shade darker than the wall.
function marks(c, x, y, w, h, color, seed) {
  for (let i = 0; i < (w * h) / 110; i++) {
    c.hline(x + 2 + ((i * 23 + seed * 11) % (w - 7)), y + 3 + ((i * 7 + seed * 5) % (h - 6)), 3, color)
  }
}

function windowAt(c, x, y, w, h, lit, { cross = true, inside } = {}) {
  c.rect(x - 1, y - 1, w + 2, h + 2, "C")
  c.rect(x, y, w, h, lit ? "Y" : "N")
  if (lit) {
    c.rect(x + 1, y + 1, w - 2, Math.ceil(h / 2), "y")
    c.rect(x, y + h - 2, w, 2, "o")
  } else {
    c.line(x + 1, y + 3, x + 3, y + 1, "n")
  }
  if (inside && lit) {
    const picture = INSIDE[inside].replace(/ /g, "").trim()
    c.grid(x, y + h - picture.split("\n").length, picture)
  } else if (cross) {
    c.vline(x + (w >> 1), y, h, lit ? "O" : "k")
    c.hline(x, y + (h >> 1), w, lit ? "O" : "k")
  }
  c.rect(x - 2, y + h + 1, w + 4, 2, "w")
  c.hline(x - 1, y + h + 2, w + 2, "S")
}

function doorAt(c, x, y, color, dark, lit) {
  c.rect(x - 1, y - 1, 13, BASE - y + 1, "C")
  c.rect(x, y, 11, BASE - y, color)
  c.vline(x + 10, y, BASE - y, dark)
  c.rect(x + 2, y + 2, 7, 4, lit ? "Y" : "N")
  // a wreath with a bow
  c.grid(x + 2, y + 7, ".gGg.\ng...G\nG...t\n.GrG.".replace(/ /g, ""))
  c.px(x + 9, y + 12, "Y")
  c.rect(x - 2, BASE - 1, 15, 2, "s")
}

// Snow lying on a sloped edge, thick at the eaves.
function snowSlope(c, x0, y0, x1, y1) {
  c.line(x0, y0, x1, y1, "s", 4)
  c.line(x0, y0 - 1, x1, y1 - 1, "w", 2)
}

function icicles(c, x, y, w, seed) {
  for (let i = 1; i < w - 1; i++) {
    const n = (i * 7 + seed * 5) % 11
    if (n < 4) c.vline(x + i, y, n === 0 ? 4 : n === 1 ? 3 : 1, n === 0 ? "s" : "S")
  }
}

function lightString(c, x, y, w, lit) {
  const colors = ["r", "Y", "g", "a", "i"]
  for (let i = 0; i * 5 < w - 3; i++) {
    const px = x + 2 + i * 5
    const sag = i % 2
    c.px(px, y + sag, lit ? colors[i % 5] : "B")
    if (lit) c.px(px, y + sag + 1, colors[i % 5])
  }
}

function gableHouse(c, { x, w, wallH, roofH, wall, dark, beam, seed, lit, draw }) {
  const top = BASE - wallH
  const mid = x + w / 2
  c.rect(x, top, w, wallH, wall)
  c.poly([x, top, x + w, top, mid, top - roofH], wall)
  c.rect(x + w - 4, top, 4, wallH, dark)
  marks(c, x, top, w - 4, wallH, dark, seed)
  // timber
  c.rect(x, top - 1, w, 2, beam)
  c.vline(x, top, wallH, beam)
  c.vline(x + w - 1, top, wallH, beam)
  draw(c, x, top)
  snowSlope(c, x - 3, top + 1, mid, top - roofH)
  snowSlope(c, x + w + 2, top + 1, mid, top - roofH)
  c.rect(x - 4, top + 2, 5, 2, "S")
  c.rect(x + w - 1, top + 2, 5, 2, "S")
}

function longHouse(c, { x, w, wallH, roofH, wall, dark, seed, lit, draw, chimney }) {
  const top = BASE - wallH
  if (chimney) {
    c.rect(x + chimney, top - roofH - 9, 9, 16, "U")
    c.rect(x + chimney + 6, top - roofH - 9, 3, 16, "C")
    c.hline(x + chimney, top - roofH - 4, 9, "C")
    c.rect(x + chimney - 1, top - roofH - 11, 11, 3, "w")
    c.hline(x + chimney - 1, top - roofH - 9, 11, "S")
  }
  c.rect(x, top, w, wallH, wall)
  c.rect(x + w - 4, top, 4, wallH, dark)
  marks(c, x, top, w - 4, wallH, dark, seed)
  c.rect(x, top, w, 3, dark) // the eaves' shadow
  // a roof thick with snow
  c.poly([x - 3, top, x + w + 3, top, x + w - 5, top - roofH, x + 5, top - roofH], "s")
  c.poly([x + 1, top - 5, x + w - 7, top - 5, x + w - 9, top - roofH, x + 6, top - roofH], "w")
  c.rect(x - 3, top - 3, w + 6, 3, "S")
  c.hline(x - 3, top, w + 6, "b")
  for (let i = 0; i < w - 14; i += 13) c.hline(x + 8 + ((i + seed * 5) % (w - 16)), top - 6 - ((i * 3) % 7), 6, "s")
  icicles(c, x - 2, top + 1, w + 4, seed)
  lightString(c, x, top + 4, w, lit)
  draw(c, x, top)
}

function church(c, lit) {
  const x = 224
  // the steeple stands behind the nave, over the middle of the square
  c.rect(x, 14, 32, 44, "b")
  c.rect(x + 27, 14, 5, 44, "B")
  for (let y = 17; y < 56; y += 6) { c.rect(x, y, 4, 3, "S"); c.rect(x + 28, y + 3, 4, 3, "n") }
  for (const [mx, my] of [[12, 41], [15, 50], [13, 35], [6, 36], [22, 35]]) c.hline(x + mx, my, 3, "B")
  c.poly([x - 3, 16, x + 35, 16, x + 16, 3], "s")
  c.poly([x + 16, 3, x + 35, 16, x + 21, 16], "S")
  c.poly([x + 3, 13, x + 15, 5, x + 12, 13], "w")
  c.hline(x - 3, 16, 38, "B")
  c.vline(x + 16, 0, 4, "Y"); c.hline(x + 15, 1, 3, "Y")
  // the clock
  c.circ(x + 15, 25, 7, "C")
  c.circ(x + 15, 25, 6, lit ? "Y" : "S")
  c.circ(x + 15, 25, 4, lit ? "y" : "s")
  for (const [dx, dy] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) c.px(x + 15 + dx, 25 + dy, "B") // the game draws the hands
  windowAt(c, x + 4, 39, 6, 13, lit, {})
  windowAt(c, x + 20, 39, 6, 13, lit, {})
  c.rect(x - 1, BASE - 2, 34, 3, "s")
}

function houses(c, lit) {
  longHouse(c, {
    x: 2, w: 64, wallH: 28, roofH: 15, wall: "q", dark: "c", seed: 1, lit, chimney: 44,
    draw: (c, x, y) => {
      windowAt(c, x + 7, y + 10, 10, 9, lit, { inside: "tree" })
      doorAt(c, x + 26, y + 10, "t", "T", lit)
      windowAt(c, x + 46, y + 10, 10, 9, lit)
    },
  })
  gableHouse(c, {
    x: 74, w: 46, wallH: 29, roofH: 23, wall: "P", dark: "q", beam: "U", seed: 2, lit,
    draw: (c, x, y) => {
      windowAt(c, x + 18, y - 11, 9, 8, lit)
      windowAt(c, x + 6, y + 9, 11, 10, lit)
      for (const sx of [x + 2, x + 18]) { c.rect(sx, y + 8, 3, 12, "t"); c.vline(sx + 2, y + 8, 12, "T") }
      doorAt(c, x + 27, y + 11, "R", "d", lit)
    },
  })
  // a toy shop with a striped awning
  longHouse(c, {
    x: 128, w: 84, wallH: 31, roofH: 13, wall: "B", dark: "n", seed: 3, lit, chimney: 12,
    draw: (c, x, y) => {
      windowAt(c, x + 7, y + 14, 27, 12, lit, { cross: false })
      // a teddy, a jar of humbugs and a toy train
      if (lit) {
        c.grid(x + 8, y + 18, "U...U\nUUUUU\nUkUkU\n.UUU.\nUUUUU\nUUUUU\nUU.UU\nUU.UU".replace(/U/g, "O"))
        c.grid(x + 15, y + 18, ".nnnn.\nBwkwkB\nBkwkwB\nBwkwkB\nBkwkwB\nBwkwkB\nBkwkwB\n.BBBB.")
        c.grid(x + 23, y + 20, "R....tt.\nR...ttt.\nRRRRttt.\nRRRRtttt\nRRRRtttt\n.k.k.k.k")
      }
      doorAt(c, x + 41, y + 13, "u", "U", lit)
      // and one big humbug for a sign
      c.grid(x + 41, y + 6, "w........w\nwwwkkwwkww\n.wkkwwkkw.\nwwkwwkkwww\nw........w")
      windowAt(c, x + 61, y + 14, 14, 11, lit)
      for (let i = 0; i < 31; i++) {
        c.vline(x + 5 + i, y + 7, 5, i % 8 < 4 ? "r" : "w")
        c.px(x + 5 + i, y + 12, i % 8 < 4 ? "R" : "S")
      }
    },
  })
  church(c, lit)
  gableHouse(c, {
    x: 268, w: 48, wallH: 28, roofH: 22, wall: "u", dark: "U", beam: "C", seed: 4, lit,
    draw: (c, x, y) => {
      windowAt(c, x + 19, y - 11, 9, 8, lit)
      doorAt(c, x + 7, y + 10, "A", "n", lit)
      windowAt(c, x + 27, y + 9, 12, 10, lit)
    },
  })
  longHouse(c, {
    x: 324, w: 66, wallH: 30, roofH: 16, wall: "R", dark: "d", seed: 5, lit, chimney: 8,
    draw: (c, x, y) => {
      windowAt(c, x + 4, y + 11, 10, 10, lit, { inside: "candles" })
      windowAt(c, x + 28, y + 11, 10, 10, lit, { inside: "couple" })
      doorAt(c, x + 44, y + 12, "G", "t", lit)
    },
  })
  gableHouse(c, {
    x: 398, w: 44, wallH: 28, roofH: 22, wall: "M", dark: "n", beam: "N", seed: 6, lit,
    draw: (c, x, y) => windowAt(c, x + 2, y + 9, 10, 10, lit, { inside: "someone" }),
  })
  longHouse(c, {
    x: 446, w: 40, wallH: 27, roofH: 14, wall: "q", dark: "c", seed: 7, lit,
    draw: (c, x, y) => windowAt(c, x + 14, y + 10, 10, 9, lit),
  })
}

function sky(c) {
  // flat bands with uneven edges, like cut paper
  c.rect(0, 0, 480, 60, "N")
  for (const [top, color, k] of [[13, "n", 23], [27, "M", 17], [36, "m", 29]]) {
    for (let x = 0; x < 480; x++) {
      const y = top + Math.round(1.6 * Math.sin(x / k) + 1.2 * Math.sin(x / (k * 0.37) + k))
      c.vline(x, y, 60 - y, color)
    }
  }
  for (let i = 0; i < 34; i++) c.px((i * 97 + 31) % 480, (i * 13) % 19, i % 3 ? "B" : "s")
  // far hills with firs along them
  for (let x = 0; x < 480; x++) {
    const y = 36 + Math.round(3 * Math.sin(x / 31) + 2 * Math.sin(x / 13))
    c.vline(x, y, 60 - y, "N")
    if (x % 7 === 0) c.poly([x - 3, y + 1, x + 4, y + 1, x + 0.5, y - 7 - (x % 5)], "N")
  }
}

// In the gap between the first two roofs. It stays pale however dark the sky is: a yellow one looks like the sun.
function moon(c) {
  c.circ(74, 8, 5, "s")
  c.circ(73, 7, 4, "w")
  c.px(71, 7, "s"); c.px(74, 9, "s"); c.px(75, 9, "s"); c.px(74, 5, "s")
}

function ground(c, lit) {
  c.rect(0, BASE, 480, 212, "S")
  c.rect(0, BASE, 480, 3, "b")
  c.rect(0, BASE + 3, 480, 5, "S")
  // soft drifts at the sides
  const drifts = [[60, 82, 78, 7], [30, 128, 50, 6], [96, 166, 44, 5], [44, 214, 66, 8], [100, 250, 60, 7], [430, 90, 70, 7],
    [372, 132, 36, 5], [452, 160, 48, 6], [410, 214, 78, 9], [366, 252, 46, 6], [240, 262, 110, 5], [240, 68, 130, 4]]
  for (const [x, y, rx, ry] of drifts) {
    c.ellipse(x, y + 1, rx, ry, "Z")
    c.ellipse(x, y - 1, rx - 5, ry - 1, "z")
  }
  for (let i = 0; i < 90; i++) {
    const x = (i * 137 + 11) % 480
    const y = 70 + ((i * 71) % 196)
    c.hline(x, y, 2 + (i % 3), i % 4 ? "z" : "b")
  }
  // somebody small has been here
  for (let i = 0; i < 15; i++) {
    const x = 3 + i * 7
    const y = 262 - Math.round(8 * Math.sin(i / 3.4)) - (i % 2) * 3
    c.rect(x, y, 2, 1, "b"); c.px(x - 1, y - 1, "b"); c.px(x + 1, y - 2, "b"); c.px(x + 3, y - 1, "b")
  }
}

function board(c) {
  const { x, y, w, h, n } = BOARD
  // a ridge of cleared snow round the paving
  c.rect(x - 4, y - 3, w * n + 8, h * n + 7, "s")
  c.rect(x - 3, y - 4, w * n + 6, 2, "w")
  c.rect(x - 4, y + h * n + 1, w * n + 8, 3, "b")
  c.rect(x - 2, y - 1, w * n + 4, h * n + 2, "B")
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      const X = x + col * w
      const Y = y + row * h
      const odd = (row + col) % 2
      c.rect(X, Y, w, h, odd ? "z" : "s")
      c.hline(X, Y + h - 1, w, "Z")
      c.vline(X + w - 1, Y, h, "Z")
      // a few scuffs, different in each cell, kept faint so the board stays readable
      const k = (row * 5 + col * 3) % 7
      if (k < 3) c.hline(X + 4 + k * 5, Y + 6 + k * 4, 4, odd ? "s" : "z")
      if (k === 4) c.grid(X + 6, Y + 8, "zz...\n...zz".replace(/z/g, odd ? "s" : "z"))
    }
  }
}

for (const light of [false, true]) {
  sprite(light ? "sky_light" : "sky_dark", { w: 480, h: 60 }, (c) => {
    sky(c)
    if (!light) c.shade([0, 0, 480, 60], 1)
    moon(c)
  })
}

for (const lit of [false, true]) {
  sprite(lit ? "town_lit" : "town_dark", { w: 480, h: 270 }, (c) => {
    ground(c, lit)
    if (lit) {
      // warm light on the snow in front of each house
      for (const [x, w] of [[2, 64], [74, 46], [128, 84], [224, 32], [268, 48], [324, 66], [398, 44], [446, 34]]) {
        c.ellipse(x + w / 2, BASE + 6, w / 2 - 1, 5, "h")
        c.ellipse(x + w / 2, BASE + 4, w / 2 - 8, 3, "H")
      }
    }
    houses(c, lit)
    if (!lit) c.shade([0, 0, 480, BASE], 1) // everything indoors is gloomier until someone joins in
    board(c)
  }, ...(lit ? [glow("yY", { where: [0, 0, 480, 76], r: 7, strength: 0.4, color: "#f79a45", bands: 3, keep: "C" })] : []))
}
