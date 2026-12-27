# Humbug Square

A small browser puzzle game for a 3-day game jam: AI Agent Battle #1, Christmas Jam.
https://itch.io/jam/ai-agent-battle-christmas-jam (checked 26 December 2026)

Theme: "snowball", described there as something that grows, rolls, builds up or gets out of control.
Deadline: Tuesday 29 December 2026, 18:00 UTC. Voting runs until 4 January.

## Jam rules

- One AI coding agent writes the whole game. No switching and no mixing. Ours is Claude Code.
  - So no code, art or sound from other models. Asking a chatbot for ideas is fine, but nothing it
    makes goes into the game.
- We must create everything: code, graphics, sound and music, all in code.
- No asset packs, separate image or music generators, or hand-made art. Fonts are allowed.
  - This rules out the image-gen connector, and copying sprites from other projects.
- It must be a new game made during the jam, family-friendly and playable in the browser.
- Entrants vote on Fun, Looks & Sound, and Christmas Spirit.

When submitting:

- Start the title with the team icon, 🟠 for Claude Code ("🟠 Humbug Square").
- Fill in the "Built with" field.
- Keep the session logs. Winners may be asked to share them.

The page doesn't mention tools made before the jam. Decided: ordinary tools such as
[pxl](https://github.com/augusto-scarvalho/tare.tools.pxl) are fine, because they aren't AI agents. We only use its
drawing engine and its 5x7 font (fonts are allowed). Its library of ready-made sprites counts as an asset
pack, so every sprite here is drawn for this game. pxl is MIT-licensed, and because the font ends up in our
images, its notice has to stay in `THIRD_PARTY_LICENSES.txt`, which also goes into the zip.

## The game

A grumpy town square at Christmas. The player places a snowman, then throws one snowball from the edge, and everyone hit
throws onward, setting off a chain reaction. The player wins when everyone has joined in.

## Game rules

- 8x8 grid, at most one person per cell.
- The player picks a row or column from any of the four sides (32 throws).
- Balls fly straight, one cell per beat, and stop at the first person they reach. Balls pass through
  each other and disappear off the board.
- A person reacts only the first time they're hit. Later balls just stop.
- A person hit on one beat throws on the next: new balls reach the neighboring cell on that beat.
- Reactions are relative to the direction the ball was travelling:
  - Kid: one ball to its left and one to its right
  - Teen: one ball to its right
  - Adult: one ball straight on
- Two balls must never reach the same unhit person on the same beat. Reject any level where one of
  the 32 throws causes this, wherever the player puts the snowmen.
- From level 5 on, the player has a snowman (two on some levels) to place on any empty cell before
  throwing. The first ball to reach it bursts it into three: left, right and straight on. Its cell is
  then empty. A snowman is not a person and doesn't count as joining in.

Why the snowman: with only 32 throws and free retries, clicking at random won a level in 3-10 tries.
Placing a snowman makes about 1,700 combinations, of which a handful win, and a failed chain's trail
shows where the snowman could go.

### Assumptions where the rules were silent

- The player wins on the beat the last person is hit, even if balls are still in the air.
- Two balls reaching an already hit person on the same beat is not a tie. Both stop.
- Throws along an empty row or column are allowed and hit nobody.
- One snowball per try, unlimited tries. Snowmen come back after every try.
- A click during a chain plays the rest faster. Only a hint, a restart or another level stops one, and a
  stopped chain leaves no trails, which would give away the rest.
- A finger can't hover, so on a touch screen the first tap on an arrow aims and the second throws.
- Every snowman must be needed to win.
- After a win only Next, the tree and the sound button lead anywhere, so a stray click can't end the
  celebration. The last level's ending has no Next at all.
- Hints start with a nudge (the side to throw from, or whether the longest chain is any good), then show
  each snowman's place, then the arrow.
- The two-snowman levels are 9 and 11: they turned out easier than the later one-snowman levels.
- The hover preview shows the ball's path, the first person or snowman hit and the directions they will
  throw. It never shows who those balls would hit, or anything later in the chain.

## Code

- Plain JavaScript (ES modules) and canvas. The game has no dependencies. Building the art needs pxl, a dev
  dependency pinned to a commit (`npm install`).
- The simulation is deterministic and knows nothing about time or rendering. The front end only plays
  back the frames it returns.
- `src/settings.js` holds the beat lengths.
- `src/levels.js` is generated (takes a few minutes). Change the specs in `tools/generate.js` and run
  `npm run generate`. A level's `clue` says whether the best chain without snowmen is the one to build on
  (`fair`) or a dead end (`trap`).
- `assets/` and `src/atlas.js` are generated from `art/*.px.js`. Run `npm run art` after changing them.
- `src/main.js` decides what a click does in one place, `clickAction`, and the cursor follows from it.
- `src/render.js` draws the town, the square and the buttons, `src/sign.js` the notice board and
  `src/title.js` the title screen.
- `src/cat.js` (the rooftop cat) and `src/extras.js` (everything else that reacts to a click) only watch the
  game and must never affect a chain. They don't take clicks while one is running.
- Frames can be stamped slightly before the click that started a throw, so times since an event can be
  negative.
- `src/layout.js` holds the main positions on screen. The game draws at 480x270 and is then scaled up.
- All sound is made in `src/audio.js`. The carols are in `src/carols.js` and must be public domain.

Commands: `npm start` (serve the game), `npm test`, `npm run generate`, `npm run art`,
`npm run package` (makes `dist/humbug-square.zip` for itch.io, where the game's size is 960x540).
`tools/cover.html` draws the itch.io cover image and `tools/itch-page.html` the pictures for that page's theme:
open them through `npm start`.

## Art direction

- Pixel art in a three-quarter top-down view, at dusk, from the shared palette in `art/palette.px.js`.
- Cells are 24x22, a little shorter than wide because of the viewing angle. People are 26 to 34 tall.
- People start grey and gain color when hit. Houses light up as the chain grows, and the clock tower and
  the tree light when everyone has joined.
- Types must be recognizable by silhouette, because everyone starts grey.
- A beat after a hit: 0 to 0.4 knocked back while color runs down from the hat, 0.4 the ball leaves the hand.
  So a new ball isn't drawn until then, although the simulation starts it at 0.
- The board stays calm and readable. Easter eggs live around it and keep still during a chain.
- Red (`r`) is swapped in some people's looks, so use another color for anything that must stay the same.
- Each hit plays the next note of a public-domain carol, and a win plays the phrase through.
  It carries on into the next level, but a new throw fades it out.
- The notice board shows each type's face and arrows without a name.
- The tree is the level select: 15 baubles for 15 levels.
- The clock says five to twelve until everyone has joined in. The snowball by the board grows with every
  solved level.
