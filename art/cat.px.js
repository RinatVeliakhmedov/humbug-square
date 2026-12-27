// The rooftop cat: a ginger tabby with a red collar and a bell. It faces right; the game mirrors it.
// Every pose is drawn twice, the second time (catx_) in the Santa hat it wears once the game is won.
include("palette.px.js", { palette: true })

const W = 30
const H = 28
const FOOT = 26 // the row its paws stand on
const rows = (text) => text.replace(/^[ ]+/gm, "").trim()

// ---- head: 9 wide, 8 tall, always turned a little toward us
const SKULL = rows(`
  .o.....o.
  oio...oio
  ooooOoooo
  ooOoOoOoo
  ooooooooo
  ooooooooo
  Ooooooooo
  .Ooooooo.`)
const EYES = { // [x, y, color] from the head's corner
  open: [[2, 4, "k"], [2, 5, "k"], [6, 4, "k"], [6, 5, "k"]],
  shut: [[1, 5, "k"], [2, 5, "k"], [6, 5, "k"], [7, 5, "k"]],
  happy: [[1, 5, "k"], [2, 4, "k"], [3, 5, "k"], [5, 5, "k"], [6, 4, "k"], [7, 5, "k"]],
  bored: [[1, 4, "O"], [2, 4, "O"], [3, 4, "O"], [5, 4, "O"], [6, 4, "O"], [7, 4, "O"], [2, 5, "k"], [6, 5, "k"]],
  wide: [[1, 4, "w"], [2, 4, "w"], [1, 5, "w"], [2, 5, "k"], [6, 4, "w"], [7, 4, "w"], [6, 5, "k"], [7, 5, "w"], [1, 3, "w"], [2, 3, "w"], [6, 3, "w"], [7, 3, "w"]],
}
function head(c, x, y, eyes, { look = 0, down = 0, mouth = false, hat } = {}) {
  c.grid(x, y, SKULL)
  c.grid(x + 2 + look, y + 6 + (down ? 1 : 0), down ? "wwiww" : "wwiww\n.www.")
  for (const [ex, ey, color] of EYES[eyes]) c.px(x + ex + (eyes === "open" ? look : 0), y + ey + down, color)
  if (mouth) c.rect(x + 3 + look, y + 7, 3, 2, "d")
  if (hat) c.grid(x + 1, y - 3, rows(`
    ....rrr.
    ..rrrrRw
    .rrrrrR.
    wwwwwww.
    ssssss..`).replace(/s/g, "."))
}
const collar = (c, x, y) => { c.hline(x, y, 7, "r"); c.px(x + 3, y, "Y"); c.px(x + 3, y + 1, "Y") }

// A tail through these points, two pixels thick, with a white tip.
function tail(c, points) {
  for (let i = 1; i < points.length; i++) c.line(...points[i - 1], ...points[i], "o", 2)
  for (let i = 1; i < points.length - 1; i += 2) c.px(...points[i], "O")
  c.rect(points.at(-1)[0], points.at(-1)[1], 2, 2, "w")
}

function catPose(name, draw) {
  for (const hat of [false, true]) {
    sprite(`cat${hat ? "x" : ""}_${name}`, { w: W, h: H, outline: "k", pivot: [15, FOOT + 1] }, (c) => draw(c, hat))
  }
}

// ---- sitting: any face with any of three tails
const SIT_TAILS = [
  [[19, 25], [22, 25], [24, 23]],
  [[19, 25], [22, 24], [23, 21]],
  [[19, 25], [23, 25], [26, 25]],
]
function sitting(c, x, y) {
  c.grid(x, y, rows(`
    ..ooooooo..
    ..oowwwoo..
    .ooowwwooo.
    .oOowwwoOo.
    .ooowwwooo.
    ooOowwwoOoo
    ooowwowwooo
    .oowwowwoo.`))
}
const FACES = {
  ahead: ["open", {}], left: ["open", { look: -1 }], right: ["open", { look: 1 }], down: ["open", { down: 1 }],
  blink: ["shut", {}], happy: ["happy", {}], bored: ["bored", {}], meow: ["shut", { mouth: true }],
}
for (const [face, [eyes, turn]] of Object.entries(FACES)) {
  SIT_TAILS.forEach((points, i) => catPose(`sit_${face}_${i}`, (c, hat) => {
    tail(c, points)
    sitting(c, 10, 19)
    collar(c, 12, 19)
    head(c, 11, 11, eyes, { ...turn, hat })
  }))
}

// ---- washing: a paw to the mouth, then over the ear
for (const i of [0, 1]) {
  catPose(`wash_${i}`, (c, hat) => {
    tail(c, SIT_TAILS[2])
    sitting(c, 10, 19)
    collar(c, 12, 19)
    head(c, 11, 12, "shut", { look: 1, hat })
    if (i === 0) { c.rect(19, 18, 2, 4, "o"); c.rect(17, 18, 3, 2, "w"); c.px(16, 19, "i") }
    else { c.rect(20, 15, 2, 6, "o"); c.rect(18, 13, 3, 3, "w") }
  })
}

// ---- walking: body seen from the side
const BACK = rows(`
  .oooooooooooo.
  oOooOooOoooooo
  oOooOooOoooooo
  oooooooooooooo
  .owwwwwwwoooo.`)
function leg(c, x, y, h, far) {
  c.rect(x, y, 2, h, far ? "O" : "o")
  c.rect(x, y + h - 1, 2, 1, far ? "S" : "w")
}
// Each step: [near hind, far hind, near front, far front] as [shift, lifted].
const STEPS = [
  [[-2, 0], [2, 0], [2, 0], [-2, 0]],
  [[-1, 0], [0, 1], [0, 0], [-1, 1]],
  [[2, 0], [-2, 0], [-2, 0], [2, 0]],
  [[0, 1], [-1, 0], [-1, 1], [0, 0]],
]
STEPS.forEach((step, i) => catPose(`walk_${i}`, (c, hat) => {
  const up = i % 2
  const y = 18 - up
  tail(c, [[5, y + 1], [3, y - 2], [2 + up, y - 6], [4 + up, y - 8]])
  step.forEach(([shift, lifted], l) => leg(c, [7, 9, 15, 17][l] + shift, y + 4, 27 - (y + 4) - lifted, l % 2 === 1))
  c.grid(5, y, BACK)
  collar(c, 16, y + 2)
  head(c, 16, y - 6, "open", { look: 1, hat })
}))

// ---- about to pounce: chest down, rump up and wiggling
for (const i of [0, 1]) {
  catPose(`crouch_${i}`, (c, hat) => {
    const d = i
    tail(c, [[4 + d, 19], [2 + d, 16], [1 + d * 3, 13]])
    leg(c, 6 + d, 22, 5); leg(c, 9 + d, 22, 5, true)
    c.grid(4 + d, 18, ".ooooooo\noOooOooo\noOooOooooo\noooooooooooo\n.owwwwwwoooo\n....wwwwoooo")
    c.rect(17, 25, 5, 2, "o"); c.rect(20, 26, 3, 1, "w")
    head(c, 14, 17, "wide", { look: 1, hat })
  })
}

// ---- in the air, going up and coming down
for (const [name, slope] of [["up", -1], ["down", 1]]) {
  catPose(`leap_${name}`, (c, hat) => {
    tail(c, [[5, 17 - slope * 2], [2, 17 - slope * 3], [0, 15 - slope * 4]])
    c.line(7, 20 - slope * 2, 3, 23 - slope * 2, "o", 2); c.rect(2, 23 - slope * 2, 2, 2, "w")
    c.line(17, 19 + slope * 2, 23, 21 + slope * 3, "o", 2); c.rect(23, 21 + slope * 3, 3, 2, "w")
    for (let x = 0; x < 14; x++) {
      const y = 15 + Math.round(((x - 7) / 7) * slope * 2)
      c.rect(5 + x, y, 1, 5, "o")
      if (x % 3 === 1 && x < 9) c.rect(5 + x, y + 1, 1, 2, "O")
      if (x > 1 && x < 9) c.px(5 + x, y + 4, "w")
    }
    head(c, 16, 11 + slope * 2, "wide", { look: 1, hat })
  })
}

// ---- curled up asleep, breathing
for (const i of [0, 1]) {
  catPose(`sleep_${i}`, (c, hat) => {
    c.ellipse(13, 22 - i * 0.5, 9, 4.5 + i * 0.5, "o")
    c.rect(5, 24, 17, 3, "o")
    for (const x of [8, 11, 14]) c.vline(x, 18 - i, 3 + i, "O")
    head(c, 15, 18, "shut", { hat })
    c.line(5, 25, 13, 25, "O", 2)
    c.rect(13, 25, 3, 2, "w")
  })
}

// ---- a good long stretch
catPose("stretch", (c, hat) => {
  tail(c, [[6, 14], [4, 10], [6, 7]])
  leg(c, 6, 18, 9); leg(c, 9, 18, 9, true)
  for (let x = 0; x < 14; x++) {
    const y = 14 + Math.max(0, Math.floor((x - 3) / 2))
    c.rect(5 + x, y, 1, 5, "o")
    if (x % 3 === 1 && x < 9) c.rect(5 + x, y + 1, 1, 2, "O")
  }
  c.rect(18, 25, 7, 2, "o"); c.rect(24, 25, 3, 2, "w")
  head(c, 16, 16, "shut", { look: 1, mouth: true, hat })
})

// ---- startled: back arched, tail like a bottle brush
catPose("fright", (c, hat) => {
  c.line(6, 18, 4, 8, "o", 4)
  for (const y of [6, 9, 12, 15]) { c.px(2, y, "o"); c.px(8, y + 1, "o"); c.px(4, y + 1, "O") }
  c.rect(4, 5, 2, 2, "w")
  leg(c, 7, 20, 7); leg(c, 10, 20, 7, true); leg(c, 15, 20, 7); leg(c, 18, 20, 7, true)
  c.ellipse(13, 18, 7, 4.5, "o")
  for (const x of [8, 11, 14, 17]) { c.px(x, 12 + Math.abs(x - 13) / 3, "o"); c.vline(x, 15, 3, "O") }
  head(c, 16, 10, "wide", { look: 1, mouth: true, hat })
})

// ---- head first in deep snow, back legs kicking
for (const i of [0, 1]) {
  sprite(`cat_dive_${i}`, { w: W, h: H, outline: "k", pivot: [15, FOOT + 1] }, (c) => {
    tail(c, i ? [[15, 14], [17, 10], [20, 8]] : [[15, 14], [13, 10], [10, 8]])
    c.line(12, 18, 7, i ? 13 : 16, "o", 2); c.rect(6, i ? 11 : 14, 2, 3, "w")
    c.line(18, 18, 23, i ? 16 : 13, "O", 2); c.rect(23, i ? 14 : 11, 2, 3, "w")
    c.grid(11, 14, "..ooooo..\n.ooooooo.\n.oOoooOo.\nooOoooOoo\nooooooooo\nooooooooo\nooooooooo\nooooooooo")
    c.ellipse(15, 26, 9, 4, "s")
    c.ellipse(14.5, 25, 7, 2.5, "w")
  })
}

// ---- up on its back paws when everyone has joined in
for (const i of [0, 1]) {
  catPose(`cheer_${i}`, (c, hat) => {
    const y = 18 - i * 2
    tail(c, i ? [[19, 23], [23, 21], [25, 18]] : [[19, 25], [22, 25], [24, 23]])
    c.grid(11, y, ".ooooooo.\n.oowwwoo.\n.oowwwoo.\noOowwwoOo\noOowwwoOo\noOowwwoOo\noooooooo.")
    c.rect(12, y + 6, 7, 26 - y - 6, "o")
    c.rect(11, 25, 4, 2, "w"); c.rect(16, 25, 4, 2, "w")
    c.line(11, y + 2, 7, y - 2 - i, "o", 2); c.rect(6, y - 4 - i, 3, 3, "w")
    c.line(18, y + 2, 22, y - 2 - i, "o", 2); c.rect(22, y - 4 - i, 3, 3, "w")
    collar(c, 12, y)
    head(c, 11, y - 8, "happy", { hat })
  })
}

// what floats up from it
sprite("heart", { outline: "k", pivot: "center" }, `
  .r.r.
  rirrr
  rrrrr
  .rrr.
  ..r..`)
sprite("snooze", { pivot: "center" }, `
  wwww
  ..w.
  .w..
  wwww`)

sheet("cat", ["cat_*", "catx_*", "heart", "snooze"], { pad: 1 })
