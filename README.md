# Humbug Square

It's Christmas Eve, and nobody in the square is in the mood. You have one snowball. Whoever it hits throws one too,
so find the throw that gets the whole town to join in.

**[Play it in your browser on itch.io](https://ri-v.itch.io/humbug-square)**

![A chain reaction, with eight of nine people joined in](docs/chain.png)

A small browser puzzle game with 15 levels, made for
[AI Agent Battle #1: Christmas Jam](https://itch.io/jam/ai-agent-battle-christmas-jam), where one AI coding agent
writes the whole game. [Claude Code](https://claude.com/claude-code) wrote this one, including the pixel art, the
sound and the music, all of it made in code.

## How to play

Click an arrow at the edge of the square to throw. Balls fly straight until they hit somebody.

| Who | Throws |
| --- | --- |
| Kids, in bobble hats | left and right |
| Teens, in headphones | right |
| Adults, in top hats | straight on |
| Snowmen, which you place yourself | burst left, right and straight on |

Directions are as the ball sees them, and everybody throws only once. There's also a cat.

![Everyone has joined in and the town is lit up](docs/win.png)

## Running it

You need Node 22.18 or newer. The game itself is plain JavaScript with no dependencies.

```
npm start          # play at http://localhost:5180
npm test
npm run package    # make the zip for itch.io
```

Changing the art or the levels:

```
npm install        # fetches pxl, which draws the art
npm run art        # rebuild the images from art/
npm run generate   # rebuild the levels, which takes a few minutes
```

The rules live in `src/sim.js`, which plays a whole throw out in advance, and the rest of the game only shows the
result. The levels come from a seeded generator, and a solver checks that each one can be won. The design decisions
are in [CLAUDE.md](CLAUDE.md).

## License

[MIT](LICENSE). The pixel art is drawn with [pxl](https://github.com/augusto-scarvalho/tare.tools.pxl), whose font is
also used in the game; see [THIRD_PARTY_LICENSES.txt](THIRD_PARTY_LICENSES.txt). The carols are in the public domain.
