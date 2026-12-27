// The townspeople: kid, teen and adult, told apart by silhouette because everyone starts out grey.
// Each has 7 poses (kids 8) and 3 looks. Light comes from above, so the game may mirror any of them.
include("palette.px.js", { palette: true })

const W = 32
const H = 44
const FOOT = 42 // the row the feet stand on

// ---- faces: 12 wide, drawn over a head at its own offset
const FACES = {
  grumpy: `
    ............
    .kk......kk.
    ...kk..kk...
    ..wk....kw..
    ..wk....kw..
    ............
    ....kkkk....
    ...k....k...`,
  sulky: `
    ............
    ............
    .kkkk..kkkk.
    ..wk....kw..
    ............
    ............
    ....kkkk....
    ...k....k...`,
  hit: `
    ............
    .k........k.
    ..kk....kk..
    .k........k.
    ............
    .....kk.....
    ....kddk....
    .....kk.....`,
  glee: `
    ............
    ..kk....kk..
    ..kk....kk..
    ..kk....kk..
    .i........i.
    ...kkkkkk...
    ...kwwwwk...
    ....kiik....`, // no look recolors i, so tongues stay pink
  smile: `
    ............
    ............
    ..kk....kk..
    .k..k..k..k.
    .i........i.
    ...k....k...
    ....kkkk....
    ............`,
}
for (const [name, rows] of Object.entries(FACES)) sprite(`_face_${name}`, rows.replace(/ /g, ""))

// ---- kid: short and round, a bobble hat, mittens
sprite("_kid_head", { mx: true }, `
  .....sww
  .....www
  .....Sss
  ....rrrr
  ..rrrrrr
  .rrrrrrr
  .rRrrRrr
  .wwwwwww
  .sSsswss
  .Ppppppp
  .ppppppp
  Pppppppp
  Pppppppp
  .ppppppp
  .Pppppp p
  ..Pppppp
  ....PPPP`.replace(/p p/g, "pp"))
sprite("_kid_body", { mx: true }, `
  ...YYYYY
  ..aaoYYY
  ..aaaaoo
  .aaaaaaa
  .aaaaaaa
  .AAAAAAA
  ..AAAAAA
  ..CC.CCC`.replace(/ /g, ""))

// ---- teen: tall and thin, big headphones, a mop of hair, a hoodie
sprite("_teen_head", { mx: true }, `
  .....MMM
  ...MMmmm
  ..MMMMMM
  ..Mccccc
  .Mcccccc
  .Mcccccc
  rMcccqcc
  rrccqccc
  rrRcpppc
  rrRppppp
  rrRppppp
  RrRppppp
  .R.ppppp
  ...ppppp
  ...Ppppp
  .....PPP`)
sprite("_teen_body", { mx: true }, `
  .....mmm
  ...mmMMM
  ..mmmmmm
  ..mmmmmm
  ..mmmmmm
  ..mmmmmm
  ..MMMMMM
  ...nnnnn
  ...nnnnn
  ...nnn.n
  ...nn...
  ...NN...
  ..www...
  ..SSS...`)

// ---- adult: big and square, a tall flat-topped hat, a moustache, a long coat
sprite("_adult_head", { mx: true }, `
  ...nnnnn
  ...nBnnn
  ...nBnnn
  ...nnnnn
  ...rrrrr
  ...RRRRR
  .nnnnnnn
  .NNNNNNN
  ..uppppp
  ..uppppp
  ..uppppp
  ..Pppppp
  ..Pppppp
  ..Pppppp
  ..Pppppp
  ...ppppp
  ...PPPPP`)
sprite("_adult_body", { mx: true }, `
  ....rrrr
  ..GGRrrr
  .GGGGGRR
  GGGGGGGG
  GGGGGGGG
  GGGGGGGG
  GGGGGGGG
  GGGGGGGG
  GGGGGGGG
  GGGGGGGG
  GGGGGGGG
  tGGGGGGt
  tttttttt
  .tttttTt
  ..CCCCC.
  ..CCCCC.`)

const BODY = { kid: 8, teen: 14, adult: 16 }
const HEAD = { kid: 17, teen: 16, adult: 17 }

const clean = (rows) => rows.replace(/^[ ]+/gm, "").replace(/ /g, ".").trim()

// Arms by type and pose, at absolute positions on the 32x44 canvas. `behind` goes under the head.
const both = (rows, width) => clean(rows).split("\n")
  .map((row) => {
    const left = row.padEnd(width / 2, ".")
    return left + [...left].reverse().join("")
  }).join("\n")
const ARMS = {
  kid: {
    idle: [[9, 36, `
      .AAAAAAAAAAAA.
      krraaaaaaaarrk
      kRraaaaaaaarRk
      .kkkkkkkkkkkk.`]],
    easy: [[6, 35, both(`
      ...aa
      ..aaa
      rrraA
      rrr..
      .RR..`, 20)]],
    // one ball up, one down
    tall: [[4, 25, `
      .rr.....
      rrrr....
      rrrr....
      RrrR....
      .aa.....
      .aa.....
      .aaa....
      .Aaa....
      ..Aaa...
      ..AAaa..
      ...AAa..`], [20, 35, `
      aaa....
      .aaa...
      ..aArr.
      ...rrrr
      ...rrrR
      ....RR.`]],
    out: [[1, 34, both(`
      .rr....
      rrrr.aaa
      rrrraaaa
      RrrRaaaA
      .RR.AAA.`, 30)]],
    up: [[4, 25, `
      .rr..................rr.
      rrrr................rrrr
      rrrr................rrrr
      RrrR................RrrR
      .aa..................aa.
      .aa..................aa.
      .aaa................aaa.
      .Aaa................aaA.
      ..Aaa..............aaA..
      ..AAaa............aaAA..
      ...AAa............aAA...`]],
  },
  teen: {
    idle: [[10, 32, `
      ..M......M..
      ..M......M..
      ..MM....MM..
      ...MMMMMM...`]],
    easy: [[7, 30, both(`
      ...mm
      ..mmm
      ..mM.
      .mmM.
      .pp..
      .pP..`, 18)]],
    out: [[17, 23, `
      ..........pp
      .........ppp
      ........mmpP
      .......mmm..
      ......mmm...
      ..mmmmmM....
      .mmmmmM.....
      .MMMMM......`], [8, 29, `
      ..mm
      .mmm
      mmmM
      mmM.
      pp..
      pP..`]],
    up: [[4, 18, `
      .pp..................pp.
      ppp..................ppp
      Ppm..................mpP
      .mm..................mm.
      .mm..................mm.
      .mmm................mmm.
      .Mmm................mmM.
      ..Mmm..............mmM..
      ..Mmmm............mmmM..
      ...Mmmm..........mmmM...
      ....Mmm..........mmM....`]],
  },
  adult: {
    idle: [[8, 31, `
      ..t..........t..
      .GGtt......ttGG.
      .GGGGttttttGGpp.
      .ttGGGGGGGGGGpP.
      .ppttGGGGGGkkkk.
      .pPkkkkkkkk.....`]],
    easy: [[4, 28, both(`
      ....GG
      ...GGG
      ..GGGt
      ..GGt.
      .GGGt.
      .GGt..
      .pp...
      .pP...`, 24)]],
    out: [[19, 15, `
      ........pp
      .......ppp
      .......GpP
      ......GGG.
      ......GGG.
      ......GGG.
      .....GGG..
      .....GGG..
      ....GGGt..
      ....GGGt..
      ...GGGt...
      ..GGGGt...
      ..GGGt....
      ..GGt.....`], [6, 29, `
      ..GG
      .GGG
      .GGt
      GGGt
      GGt.
      pp..
      pP..`]],
    up: [[3, 15, `
      .pp....................pp.
      ppp....................ppp
      PpG....................GpP
      .GGG..................GGG.
      .GGG..................GGG.
      .GGG..................GGG.
      ..GGG................GGG..
      ..GGG................GGG..
      ..tGGG..............GGGt..
      ..tGGG..............GGGt..
      ...tGGG............GGGt...
      ...tGGGG..........GGGGt...
      ....tGGG..........GGGt....`]],
  },
}

// Colors swapped for each look; the first look is as drawn.
const LOOKS = {
  kid: [
    {},
    { r: "Y", R: "o", a: "i", A: "r", Y: "a", o: "A", p: "q", P: "c" },
    { r: "g", R: "G", a: "r", A: "R", Y: "w", o: "S" },
  ],
  // the headphones' cups stay lighter than the hair, so they show while everyone is grey
  teen: [
    { r: "i", R: "r" },
    { M: "t", m: "G", r: "Y", R: "o", c: "C", q: "c", p: "q", P: "c", n: "B" },
    { M: "R", m: "r", r: "w", R: "S", c: "o", q: "Y", n: "C" },
  ],
  adult: [
    { G: "R", t: "d", T: "k", r: "Y", R: "o", u: "S" },
    { p: "q", P: "c", u: "C" },
    { G: "u", t: "U", T: "C", r: "g", R: "G" },
  ],
}

const POSES = {
  idle_0: { face: "grumpy", arms: "idle" },
  idle_1: { face: "grumpy", arms: "idle", squash: 1 },
  sulk: { face: "sulky", arms: "idle", squash: 1 },
  hit: { face: "hit", arms: "idle" },
  throw: { face: "glee", arms: "out" },
  throw_tall: { face: "glee", arms: "tall" }, // only kids throw two ways at once
  cheer_0: { face: "glee", arms: "up" },
  cheer_1: { face: "smile", arms: "easy", squash: 1 },
}

const SPLAT = `
  ......ww......
  ..w.wwwwww.w..
  ...wwwwwwwww..
  .wwwwwwwwwww..
  ..wwwwwwwwwwww
  wwwwwwwwwwwww.
  ..swwwwwwwwsw.
  .ssswwwwwsss..
  ..s.ssssss.s..
  ......ss......`

function person(c, type, pose) {
  const { face, arms, squash = 0 } = POSES[pose]
  const y = FOOT - BODY[type]
  const headY = y - HEAD[type] + 1 + squash
  c.stamp(`_${type}_body`, 8, y)
  c.stamp(`_${type}_head`, 8, headY)
  for (const [x, armY, rows] of ARMS[type][arms]) c.grid(x, armY, clean(rows))
  const faceY = y - 7 + squash
  c.stamp(`_face_${face}`, 10, faceY)
  if (type === "adult") c.grid(11, faceY + 4, "..uu..uu..\nuuuuuuuuuu\nu........u")
}

const names = []
for (const type of ["kid", "teen", "adult"]) {
  LOOKS[type].forEach((swap, look) => {
    for (const pose of Object.keys(POSES)) {
      if (!ARMS[type][POSES[pose].arms]) continue
      const name = `${type}_${look}_${pose}`
      sprite(name, { w: W, h: H, outline: "k", swap, pivot: [17, FOOT + 1] }, (c) => person(c, type, pose))
      names.push(name)
    }
  })
}
sprite("splat", { pivot: "center" }, clean(SPLAT)) // drawn over whoever has just been hit
sheet("people", [...names, "splat"], { cols: 8, pad: 1 })
