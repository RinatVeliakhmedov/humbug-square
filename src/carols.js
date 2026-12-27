// Public-domain carols, all moved to C major. Each hit in a chain plays the next note of the level's
// carol, and a win plays the phrase through with its chords.
//
// notes: [MIDI note, length in beats]; chords: [beat, root, minor?]

const C = 48, D = 50, E = 52, F = 53, G = 55, A = 57;

const joy = { // Joy to the World (melody arranged by Lowell Mason, 1839)
  bpm: 132,
  notes: [[72, 1], [71, 0.75], [69, 0.25], [67, 1.5], [65, 0.5], [64, 1], [62, 1], [60, 1.5], [67, 0.5], [69, 1.5], [69, 0.5], [71, 1.5], [71, 0.5], [72, 2.5]],
  chords: [[0, C], [2, C], [4, C], [5, G], [6, C], [8, F], [10, G], [12, C]],
};
const deck = { // Deck the Halls (Welsh, 16th century)
  bpm: 164,
  notes: [[67, 1.5], [65, 0.5], [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [60, 1], [62, 0.5], [64, 0.5], [65, 0.5], [62, 0.5], [64, 1.5], [62, 0.5], [60, 1], [59, 1], [60, 2]],
  chords: [[0, C], [4, C], [8, G], [10, C], [13, G], [14, C]],
};
const wish = { // We Wish You a Merry Christmas (traditional English)
  bpm: 172,
  notes: [[67, 1], [72, 1], [72, 0.5], [74, 0.5], [72, 0.5], [71, 0.5], [69, 1], [69, 1], [69, 1], [74, 1], [74, 0.5], [76, 0.5], [74, 0.5], [72, 0.5], [71, 1], [67, 1], [67, 1],
    [76, 1], [76, 0.5], [77, 0.5], [76, 0.5], [74, 0.5], [72, 1], [69, 1], [67, 0.5], [67, 0.5], [69, 1], [74, 1], [71, 1], [72, 2]],
  chords: [[1, C], [4, F], [7, D], [10, G], [13, E], [16, A, true], [19, F], [21, G], [22, C]],
};
const wenceslas = { // Good King Wenceslas (Tempus adest floridum, 1582)
  bpm: 168,
  notes: [[72, 1], [72, 1], [72, 1], [74, 1], [72, 1], [72, 1], [67, 2], [69, 1], [67, 1], [69, 1], [71, 1], [72, 2], [72, 2]],
  chords: [[0, C], [4, C], [6, G], [8, F], [10, D, true], [11, G], [12, C]],
};
const noel = { // The First Noel (traditional Cornish)
  bpm: 116,
  notes: [[64, 0.5], [62, 0.5], [60, 1.5], [62, 0.5], [64, 0.5], [65, 0.5], [67, 2], [69, 0.5], [71, 0.5], [72, 1], [71, 1], [69, 1], [67, 2]],
  chords: [[1, C], [4, C], [6, F], [7, C], [8, G], [9, F], [10, C]],
};
const hark = { // Hark! The Herald Angels Sing (Mendelssohn, 1840)
  bpm: 146,
  notes: [[67, 1], [72, 1], [72, 1.5], [71, 0.5], [72, 1], [76, 1], [76, 1], [74, 1], [79, 1], [79, 1], [79, 1.5], [77, 0.5], [76, 1], [74, 1], [76, 2]],
  chords: [[0, C], [4, C], [7, G], [8, C], [12, C], [13, G], [14, C]],
};
const tree = { // O Christmas Tree (German, 16th century)
  bpm: 116,
  notes: [[67, 0.5], [72, 0.75], [72, 0.25], [72, 1], [74, 1], [76, 0.75], [76, 0.25], [76, 1.5], [76, 0.5], [74, 0.5], [76, 0.5], [77, 1], [71, 1], [74, 1], [72, 1.5]],
  chords: [[0.5, C], [2.5, G], [3.5, C], [6.5, G], [7.5, F], [8.5, G], [10.5, C]],
};
const silent = { // Silent Night (Gruber, 1818)
  bpm: 144,
  notes: [[67, 1.5], [69, 0.5], [67, 1], [64, 3], [67, 1.5], [69, 0.5], [67, 1], [64, 3], [74, 2], [74, 1], [71, 3], [72, 2], [72, 1], [67, 3]],
  chords: [[0, C], [3, C], [6, C], [9, C], [12, G], [15, G], [18, C], [21, C]],
};
const jingle = { // Jingle Bells (Pierpont, 1857)
  bpm: 200,
  notes: [[64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4]],
  chords: [[0, C], [2, C], [4, C], [6, C], [8, C], [10, C], [12, C], [14, C]],
};

const ROUND = [joy, deck, wish, wenceslas, noel, hark, tree, silent];

// The last level has 11 people, and the first line of Jingle Bells has 11 notes.
export const carolFor = (levelIndex, levelCount) =>
  levelIndex === levelCount - 1 ? jingle : ROUND[levelIndex % ROUND.length];
