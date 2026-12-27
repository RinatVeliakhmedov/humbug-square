// The tree (which is also the level select), the notice board, buttons, marks and the logo.
include("palette.px.js", { palette: true })
include("../node_modules/pxl-pixelart/lib/ui/font5x7.px.js") // a font: the one ready-made thing the jam allows

// ---- the tree: 5 tiers, one more bauble on each. Bauble centers, for the game's layout:
//      row i (0..4), k (0..i): x = 60 + (k - i / 2) * 20, y = 46 + i * 26
const TW = 120
const TH = 186
sprite("tree", { w: TW, h: TH, pivot: "bottom" }, (c) => {
  c.ellipse(60, 180, 40, 5, "b")
  c.rect(54, 160, 12, 20, "U")
  c.rect(54, 160, 4, 20, "u")
  c.rect(62, 160, 4, 20, "C")
  for (let i = 4; i >= 0; i--) {
    const top = 18 + i * 25
    const bottom = 54 + i * 26
    const half = 17 + i * 10
    const tips = 3 + i
    // the tier's jagged lower edge at a column, and its half width at a row
    const hem = (x) => {
      const u = ((x - 60 + half) / (half * 2)) * tips
      return bottom - Math.abs(x - 60) * 0.12 - 7 * (1 - Math.abs((u % 1) * 2 - 1))
    }
    const reach = (y) => 3 + i + ((half - 3 - i) * (y - top)) / (bottom - top)
    for (let y = top; y < bottom + 4; y++) {
      for (let x = 60 - half; x <= 60 + half; x++) {
        const side = x - 60
        if (Math.abs(side) > reach(Math.min(y, bottom))) continue
        const depth = hem(x) - y
        if (depth < -3) continue
        if (depth < 0 && Math.abs(side) > reach(y) - 5) continue
        if (depth < 0) { c.px(x, y, "k"); continue } // the shadow it throws on the tier below
        const w = reach(y)
        // short needles, two pixels each, scattered with no pattern
        const needles = hash(x, y >> 1, i) < 0.07
        let tone = side > w * 0.45 || depth < 3 ? "T" : side < -w * 0.05 && depth > 9 + ((x * 5) % 3) ? "G" : "t"
        if (needles && depth > 4) tone = tone === "G" ? "t" : tone === "t" ? "T" : "t"
        c.px(x, y, tone)
      }
    }
    // snow on the tips
    for (let k = 0; k <= tips; k++) {
      const tip = 60 - half + (half * 2 * k) / tips
      const y = bottom - Math.abs(tip - 60) * 0.12
      const wide = [4, 5, 3.5, 6][(k * 3 + i) % 4]
      const edge = reach(y - 3) - wide + 2 // the outer ones rest on the branch, not beside it
      const x = Math.min(60 + edge, Math.max(60 - edge, tip))
      c.ellipse(x, y - 2, wide, 2, "S")
      c.ellipse(x, y - 3, wide, 2, "w")
      c.px(x + wide - 1, y - 2, "s")
    }
  }
})

const STAR = `
  .......#.......
  ......###......
  ......###......
  .....#####.....
  #####+++#######
  .####+++++####.
  ..###+++++###..
  ...##+++++##...
  ...#########...
  ..###########..
  ..####...####..
  .###.......###.
  .#...........#.`.replace(/ /g, "")
sprite("star_off", { outline: "k", pivot: "center" }, STAR.replace(/#/g, "B").replace(/\+/g, "b"))
sprite("star_on", { outline: "k", pivot: "center" }, STAR.replace(/#/g, "Y").replace(/\+/g, "y"))

// baubles: unlit glass, then one per color
const BAUBLE = {
  off: ["n", "N", "B"], red: ["r", "R", "i"], gold: ["Y", "o", "y"], blue: ["A", "n", "a"], pink: ["i", "r", "p"], violet: ["M", "N", "m"],
}
for (const [name, [base, dark, shine]] of Object.entries(BAUBLE)) {
  sprite(`bauble_${name}`, { w: 13, h: 15, outline: "k", pivot: [5.5, 9.5] }, (c) => {
    c.rect(5, 0, 3, 2, "o")
    c.circ(6, 8, 6, dark)
    c.circ(6, 7, 5, base)
    c.hline(3, 4, 3, shine)
    c.px(3, 5, shine)
  })
}
sprite("bauble_ring", { w: 19, h: 19, pivot: "center" }, (c) => { c.ring(9, 9, 9, "w"); c.ring(9, 9, 8, "Y") })

// presents, each as a box and a lid that can pop off
for (const [name, w, h, color, dark, bow] of [["red", 17, 13, "r", "R", "y"], ["green", 13, 10, "G", "t", "r"], ["blue", 21, 15, "A", "n", "w"]]) {
  sprite(`gift_${name}_box`, { w: w + 2, h: h - 2, outline: "k", pivot: "bottom" }, (c) => {
    c.rect(1, 0, w, h - 2, color)
    c.rect(w - 2, 0, 3, h - 2, dark)
    c.hline(1, 0, w, dark)
    c.rect((w >> 1), 0, 3, h - 2, bow)
  })
  sprite(`gift_${name}_lid`, { w: w + 2, h: 8, outline: "k", pivot: "bottom" }, (c) => {
    c.rect(0, 4, w + 2, 4, color)
    c.hline(0, 7, w + 2, dark)
    c.rect((w >> 1), 4, 3, 4, bow)
    c.grid((w >> 1) - 2, 0, "bb...bb\nb.b.b.b\n.bbbbb.\n..b.b..".replace(/b/g, bow))
  })
}
// and what may be in them
sprite("toy_teddy", { outline: "k", pivot: "bottom" }, `
  qq...qq
  quuuuuq
  .ukuku.
  .uuCuu.
  ..uuu..
  .uuPuu.
  uuPPPuu`.replace(/ /g, ""))
sprite("toy_jack", { outline: "k", pivot: "bottom" }, `
  Y.....Y
  rr.g.gg
  .rrggg.
  .ppppp.
  .pkpkp.
  .iprpi.
  ..ppp..
  ..mmm..
  .aa.aa.
  ..aaa..`.replace(/ /g, ""))
sprite("toy_cane", { outline: "k", pivot: "bottom" }, `
  ..rrwwr..
  .rrwwrrw.
  .ww...wwr
  .wr...wrr
  ......rrw
  ......rww
  ......wwr
  ......wrr
  ......rrw
  ......rww`.replace(/ /g, ""))

// ---- the notice board on the left
for (const [name, paper, edge] of [["sign", "p", "P"], ["sign_won", "y", "P"]]) sprite(name, { w: 112, h: 170, outline: "k" }, (c) => {
  c.rect(14, 136, 8, 34, "U"); c.rect(18, 136, 4, 34, "C")
  c.rect(90, 136, 8, 34, "U"); c.rect(94, 136, 4, 34, "C")
  c.rect(2, 8, 108, 136, "U")
  for (let y = 8; y < 144; y += 17) { c.hline(2, y + 16, 108, "C"); c.hline(2, y, 108, "u") }
  for (const [x, y] of [[4, 12], [106, 12], [4, 138], [106, 138]]) c.px(x, y, "S")
  // paper
  c.rect(8, 13, 96, 126, "q")
  c.rect(8, 12, 96, 125, paper === "p" ? "P" : "p")
  c.rect(9, 13, 94, 123, paper)
  c.rect(102, 14, 2, 122, edge)
  c.rect(10, 135, 93, 2, edge)
  // snow on top
  c.rect(0, 5, 112, 5, "s")
  c.rect(1, 3, 110, 4, "w")
  c.ellipse(20, 4, 14, 3, "w"); c.ellipse(64, 3, 22, 3, "w"); c.ellipse(98, 4, 10, 3, "w")
  for (const [x, h] of [[8, 4], [9, 3], [33, 3], [47, 5], [48, 3], [77, 3], [90, 4], [91, 6], [92, 3]]) c.vline(x, 10, h, "s")
})

// the snowman's sled, waiting by the notice board
sprite("sled", { w: 56, h: 16, outline: "k", pivot: "bottom" }, (c) => {
  c.rect(4, 2, 44, 3, "u"); c.rect(4, 5, 44, 2, "U")
  for (const x of [10, 24, 38]) c.rect(x, 7, 3, 6, "U")
  c.rect(2, 13, 48, 2, "r"); c.hline(2, 14, 48, "R")
  c.grid(49, 3, "..rrr\n.rr.r\nrr...\nr....\nr....\nr....\nr....\nr....\nrr...\n.r...\n.....".replace(/ /g, ""))
})

// ---- buttons
const button = (c, w, h, face, light, dark) => {
  c.rect(0, 1, w, h - 1, dark)
  c.rect(0, 0, w, h - 3, face)
  c.hline(1, 0, w - 2, light)
  for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) c.px(x, y, "_")
}
const ICONS = {
  restart: `
    ...www..w.
    ..w...www.
    .w....www.
    .w........
    .w......w.
    ..w....w..
    ...wwww...`,
  hint: `
    ...yyyy...
    ..yYYYYy..
    ..yYYYYy..
    ..yYYYYy..
    ...yYYy...
    ....SS....
    ....SS....`,
  sound: `
    ...wwwwww.
    ...wwwwww.
    ...w....w.
    ...w....w.
    .www..www.
    wwww.wwww.
    .ww...ww..`,
  mute: `
    r..wwwwwr.
    .r.wwwwrw.
    ..rw..r.w.
    ...rrr..w.
    .wwrrrwww.
    wwr.wwrww.
    .rw..w.r..`,
}
for (const [name, rows] of Object.entries(ICONS)) {
  sprite(`button_${name}`, { w: 30, h: 20, outline: "k" }, (c) => {
    button(c, 30, 20, "A", "a", "n")
    c.grid(10, 5, rows.replace(/ /g, "").trim())
  })
}
sprite("button_next", { w: 70, h: 22, outline: "k" }, (c) => {
  button(c, 70, 22, "r", "i", "R")
  c.rect(1, 0, 68, 2, "w"); c.ellipse(16, 1, 11, 2, "w"); c.ellipse(52, 1, 13, 2, "w")
})

// ---- marks on the snow, pointing up; the others are turned
const dirs = { up: 0, right: 90, down: 180, left: 270 }
for (const [dir, rot] of Object.entries(dirs)) {
  sprite(`chevron_${dir}`, { rot, pivot: "center" }, `
    ....n....
    ...nnn...
    ..nnwnn..
    .nnw.wnn.
    nnw...wnn
    .w.....w.`.replace(/ /g, ""))
  sprite(`arrow_${dir}`, { rot, outline: "k", pivot: "center" }, `
    ....r....
    ...rrr...
    ..rrrrr..
    .rrrrrrr.
    rrrrrrrrr
    ...rrr...
    ...rrr...
    ...RRR...`.replace(/ /g, ""))
  // the small arrows on the notice board
  sprite(`tick_${dir}`, { rot, pivot: "center" }, `
    ...r...
    ..rrr..
    .rrrrr.
    rrrrrrr
    ..rrr..
    ..rrr..`.replace(/ /g, ""))
}
// the same mark for where somebody stands in front of it
sprite("chevron_over", { outline: "k", pivot: "center" }, "ww.....ww\n.ww...ww.\n..ww.ww..\n...www...\n....w....")
sprite("dot", { outline: "n", pivot: "center" }, "ww\nww")
sprite("shadow", { w: 24, h: 8, pivot: "center" }, (c) => c.ellipse(11.5, 3.5, 10, 3, "b"))
sprite("target", { w: 24, h: 22 }, (c) => {
  for (const [x, y, sx, sy] of [[1, 1, 1, 1], [22, 1, -1, 1], [1, 20, 1, -1], [22, 20, -1, -1]]) {
    for (let i = 0; i < 6; i++) { c.px(x + i * sx, y, "r"); c.px(x, y + i * sy, "r") }
  }
})
// music over people's heads
for (const [name, a, b] of [["a", "Y", "o"], ["b", "r", "R"], ["c", "g", "G"], ["d", "a", "A"]]) {
  sprite(`note_${name}`, { outline: "k", pivot: "center" }, `
    ..aaaaa
    ..aaaaa
    ..a...a
    ..a...a
    aaa.aaa
    aab.aab`.replace(/ /g, "").replace(/a/g, "1").replace(/b/g, "2").replace(/1/g, a).replace(/2/g, b))
}

// ---- lettering
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?:-+/()'%"
// These four are redrawn to hang below the line, which the font has no room for.
const HANGING = {
  p: "####. #...# #...# #...# ####. #.... #....",
  g: ".#### #...# #...# #...# .#### ....# .###.",
  y: "#...# #...# #...# #...# .#### ....# .###.",
  q: ".#### #...# #...# #...# .#### ....# ....#",
}
sprite("font", { w: CHARS.length * 6, h: 9 }, (c) => [...CHARS].forEach((ch, i) => {
  if (HANGING[ch]) c.grid(i * 6, 2, HANGING[ch].replace(/ /g, "\n").replace(/#/g, "w"))
  else c.text(i * 6, 0, ch, "w", { font: "5x7" })
}))
sprite("digits", { w: 40, h: 5 }, (c) => [..."0123456789"].forEach((ch, i) => c.text(i * 4, 0, ch, "w")))

// The logo: big rounded letters with a lit side, a shaded side and some depth, and snow on top.
sprite("_logo", { w: 230, h: 84 }, (c) => {
  c.text(10, 6, "HUMBUG", "r", { font: "5x7", scale: 6, gap: 1 })
  c.text(63, 56, "SQUARE", "Y", { font: "5x7", scale: 3, gap: 1 })
})
sprite("logo", { base: "_logo", outline8: "k" }, (c) => {
  const [LW, LH] = [230, 84]
  let solid = new Set()
  const key = (x, y) => y * LW + x
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) if (c.get(x, y)) solid.add(key(x, y))
  const has = (x, y) => solid.has(key(x, y))
  // how many pixels (up to 3) of letter there are before the edge, going one way
  const depth = (x, y, dx, dy) => { let n = 0; while (n < 3 && has(x + dx * (n + 1), y + dy * (n + 1))) n++; return n }
  // how far it is to the letter from an empty pixel
  const gap = (x, y, dx, dy) => { let n = 0; while (n < 3 && !has(x + dx * (n + 1), y + dy * (n + 1))) n++; return n }
  // Round the outer corners and fill the inner ones, which also joins strokes that only touch at a corner.
  const [cut, fill] = [[], []]
  for (let y = 4; y < LH - 1; y++) for (let x = 1; x < LW - 1; x++) {
    const round = y < 50 ? 2 : 1
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      if (has(x, y)) {
        const [dx, dy] = [depth(x, y, sx, 0), depth(x, y, 0, sy)]
        if (dx + dy < round && !has(x + sx * (dx + 1), y + sy * (dy + 1))) cut.push(key(x, y))
      } else if (gap(x, y, sx, 0) + gap(x, y, 0, sy) < round) fill.push(key(x, y))
    }
  }
  for (const k of cut) { solid.delete(k); c.px(k % LW, Math.floor(k / LW), "_") }
  for (const k of fill) { solid.add(k); c.px(k % LW, Math.floor(k / LW), k / LW < 50 ? "r" : "Y") }
  const big = (y) => y < 50
  for (const k of solid) {
    const [x, y] = [k % LW, Math.floor(k / LW)]
    const [light, shade] = big(y) ? ["i", "R"] : ["y", "o"]
    if (depth(x, y, 1, 0) < (big(y) ? 2 : 1) || depth(x, y, 0, 1) < (big(y) ? 2 : 1)) c.px(x, y, shade)
    else if (depth(x, y, -1, 0) < 1) c.px(x, y, light)
    if (!has(x, y + 1)) for (let d = 1; d <= (big(y) ? 3 : 2); d++) if (!has(x, y + d)) c.px(x, y + d, big(y) ? "d" : "O")
  }
  for (const k of solid) {
    const [x, y] = [k % LW, Math.floor(k / LW)]
    if (has(x, y - 1) || y > 60) continue // the small word only carries snow along its top
    const deep = big(y) ? 3 + ((x >> 2) % 3 === 0 ? 1 : 0) : 1 + ((x >> 1) % 3 === 0 ? 1 : 0)
    c.vline(x, y - 1, deep + 1, "w")
    c.px(x, y + deep - 1, "s")
    // here and there it hangs over the edge
    for (const dx of [-1, 1]) if (big(y) && !has(x + dx, y) && (x * 7 + y) % 3) { c.px(x + dx, y, "w"); c.px(x + dx, y + 1, "s") }
  }
})

// ---- the lamp posts, with their pool of light
for (const lit of [false, true]) {
  sprite(lit ? "lamp_on" : "lamp_off", { w: 34, h: 50, pivot: [17, 45] }, (c) => {
    const [x, y] = [16, 44]
    if (lit) { c.ellipse(x, y, 15, 4, "h"); c.ellipse(x, y, 10, 2, "H") }
    c.rect(x - 1, y - 30, 3, 30, "N")
    c.vline(x - 1, y - 30, 30, "B")
    c.rect(x - 3, y - 2, 7, 2, "N")
    c.rect(x - 3, y - 39, 7, 8, lit ? "Y" : "n")
    if (lit) c.rect(x - 2, y - 38, 5, 5, "y")
    c.rect(x - 4, y - 31, 9, 1, "k")
    c.rect(x - 4, y - 41, 9, 2, "k")
    c.rect(x - 3, y - 43, 7, 2, "w")
    c.ellipse(x, y, 6, 1.5, "s")
  })
}

// ---- the snowball that grows with every solved level, picking things up on the way
for (let n = 1; n <= 15; n++) {
  const r = 3 + Math.round(((n - 1) * 8) / 14)
  sprite(`roller_${n}`, { w: 32, h: 32, outline: "k", pivot: "bottom" }, (c) => {
    const [x, y] = [15.5, 31 - r]
    if (n >= 6) { c.line(x + r - 2, y - r + 3, x + r + 3, y - r - 1, "U"); c.px(x + r + 1, y - r - 1, "U"); c.px(x + r + 3, y - r + 1, "U") }
    c.circ(x, y, r, "s")
    c.circ(x + 0.5, y + 0.5, r, "S", { clip: true })
    c.circ(x - 0.5, y - 0.5, r - 1, "s")
    c.circ(x - r * 0.25, y - r * 0.3, r * 0.55, "w")
    if (r > 5) { c.line(x - r + 3, y + 2, x - 1, y + r - 3, "S"); c.line(x - 1, y + r - 3, x + 3, y + r - 4, "S") }
    if (n >= 9) c.grid(x - r - 1, y - 1, ".rrr.\nrrrrr\nrrrRR\nwwww.\n.ss..")
    if (n >= 14) c.grid(x + 3, y + 2, "ooo..\n.OOoo\n..O..")
    if (n >= 12) c.grid(x - 5, y - r - 3, "..nnnn..\n..nnnn..\n..gggg..\n..GGGG..\nnnnnnnnn")
  })
}

// ---- the poster for the cat, and what happens to it
for (const [name, word, color] of [["poster_lost", "LOST", "R"], ["poster_found", "FOUND", "t"]]) {
  sprite(name, { w: 23, h: 24, outline: "k" }, (c) => {
    c.rect(0, 0, 23, 24, "w")
    c.vline(22, 1, 23, "S"); c.hline(1, 23, 22, "S")
    c.text(word === "LOST" ? 4 : 2, 3, word, color)
    c.grid(7, 10, ".o.....o.\noio...oio\nooooOoooo\nooOoOoOoo\nokooookoo\nokooookoo\nOwwwiwwwo\n.Owwwwwo.".replace("okooookoo\nokooookoo", "ookoookoo\nookoookoo"))
    if (word === "FOUND") c.grid(15, 9, ".r.r.\nrirrr\nrrrrr\n.rrr.\n..r..")
    c.px(11, 0, "B"); c.px(11, 1, "B")
  })
}

// ---- the old man in the attic, with a candle; he won't be cheered up until the very end
const ATTIC = (brow, mouth) => `
  ...rrrw..
  ..rrrrr..
  ..wwwww.Y
  ..${brow}.y
  ..ppppp.w
  ..${mouth}.w
  .wwpppww.
  .BBBBBBB.`.replace(/ /g, "")
sprite("scrooge_grumpy", ATTIC("kpppk", "pkkkp"))
sprite("scrooge_shout", ATTIC("kpppk", "pdddp"))
sprite("scrooge_happy", ATTIC("pkpkp", "krrrk"))

// ---- someone behind a dark window
sprite("eyes_open", { pivot: "center" }, "yy..yy\nyk..ky")
sprite("eyes_shut", { pivot: "center" }, "......\nyy..yy")

// ---- a late delivery, far away
for (const i of [0, 1]) {
  const legs = ["u..u.u..u", ".u.u..uu."][i]
  sprite(`sleigh_${i}`, `
    ...............................P.P
    ................................PP.
    ....rr.......P.P.......P.P.....uuur
    ...wpp........uu........uu...uuuu..
    Y..rww....uuuuuu....uuuuuu..uuuuu..
    rrrrrrr.YY.uuuuu.YYY.uuuuu.YY${legs.slice(0, 4)}..
    .RRRRRR....${legs.slice(0, 5)}....${legs.slice(0, 5)}...........
    Y.....Y............................
    .YYYYYY............................`.replace(/ /g, ""))
}

sheet("props", [
  "tree", "star_off", "star_on", "bauble_*", "gift_*", "toy_*", "sign", "sign_won", "sled", "lamp_*", "roller_*",
  "poster_*", "scrooge_*", "eyes_*", "sleigh_*", "button_*", "chevron_*", "arrow_*", "tick_*",
  "dot", "shadow", "target", "note_*", "logo", "font", "digits",
], { pad: 1 })
