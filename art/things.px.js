// The snowman, the ball and the player's mitten.
include("palette.px.js", { palette: true })

const HAT = "...nnnnnnnn...\n...nBnnnnnn...\n...gggggggg...\n...GGGGGGGG...\n.nnnnnnnnnnnn.\n.NNNNNNNNNNNN."

function snowman(c, { body = true, head = true, hat = true, wink = false } = {}) {
  if (body) {
    // two balls of snow, lit from above
    c.ellipse(16, 34, 9, 8, "s")
    c.ellipse(15.5, 32, 7, 5, "w")
    c.px(16, 33, "k"); c.px(16, 37, "k")
  }
  if (!head) return
  c.ellipse(16, 21, 7, 6.5, "s")
  c.ellipse(15.5, 19.5, 5.5, 4.5, "w")
  // scarf
  c.grid(9, 26, "..rrrrrrrrrr..\n.rrrrrrrrrrrr.\n..RRRRRRRRRR..\n.........rrr..\n.........rRr..\n.........r.r..")
  // hat
  if (hat) c.grid(9, 9, HAT)
  else c.ellipse(15.5, 16, 4, 2, "w")
  // face
  c.grid(12, 17, `${wink ? ".....kk\nkkk..kk" : "kk...kk\nkk...kk"}\n...o...\n...ooo.\nk.....k\n.kkkkk.`)
}
const SNOWMAN = { w: 32, h: 44, outline: "k", pivot: [17, 43] }
sprite("snowman", SNOWMAN, (c) => snowman(c))
// for his tricks: without the hat, and in two pieces
sprite("snowman_bare", SNOWMAN, (c) => snowman(c, { hat: false, wink: true }))
sprite("snowman_body", SNOWMAN, (c) => snowman(c, { head: false }))
sprite("snowman_head", SNOWMAN, (c) => snowman(c, { body: false }))
// for when he bursts: the hat, turning in the air, and what is left on the ground
for (const [i, rot] of [0, 90, 180, 270].entries()) sprite(`hat_${i}`, { rot, outline: "k", pivot: "center" }, HAT)
sprite("mound", { w: 24, h: 8, pivot: "center" }, (c) => {
  c.ellipse(11.5, 5, 10, 2.5, "S")
  c.ellipse(11, 4, 9, 2.5, "s")
  c.ellipse(10, 3, 6, 1.5, "w")
  c.grid(3, 3, "rrrr......\n..rrrrrr..\n.....RRrr.")
})
sprite("ball", { outline: "k", pivot: "center" }, `
  ..www..
  .wwwww.
  wwwwwws
  wwwwwss
  wwwwsss
  .wsssS.
  ..SSS..`)

// The player's mitten holding a ball, throwing toward the top of the screen; the others are turned.
for (const ball of [true, false]) sprite(ball ? "_mitten" : "_glove", { w: 18, h: 22, outline: "k" }, (c) => {
  if (ball) c.grid(3, 0, "...wwww...\n..wwwwwws.\n..wwwwwss.\n..wwwwsss.\n...wsssS..")
  c.grid(1, 5, ".rrrrrrrrrr...\nrrrrrrrrrrrr..\nrrrirrrrrrrrrr\nrrirrrrrrrrrrr\nrrrrrrrrrrrRrr\nrrrrrrrrrrrRRR\n.rrrrrrrrrRR..\n.RrrrrrrrRR...\n..wwwwwwww....\n.wwwwwwwwww...\n.sSsSsSsSss...\n..AAAAAAAA....\n..AAAAAAAA....\n..nAAAAAAn....")
})
// "mitten" holds the ball, "glove" has just let go of it
for (const name of ["mitten", "glove"]) {
  sprite(`${name}_up`, { base: `_${name}`, pivot: "center" })
  sprite(`${name}_down`, { base: `_${name}`, flip: "y", pivot: "center" })
  sprite(`${name}_right`, { base: `_${name}`, rot: 90, pivot: "center" })
  sprite(`${name}_left`, { base: `_${name}`, rot: 270, pivot: "center" })
}

sheet("things", ["snowman", "snowman_*", "hat_*", "mound", "ball", "mitten_*", "glove_*"], { pad: 1 })
