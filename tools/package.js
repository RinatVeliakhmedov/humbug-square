// Packs the game into dist/humbug-square.zip, ready to upload to itch.io as an HTML game.
// Run with: npm run package

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const NOT_IN_GAME = ['generator.js', 'solver.js']; // only used to make and test levels

const files = [
  'index.html',
  'THIRD_PARTY_LICENSES.txt',
  ...readdirSync(join(ROOT, 'src')).filter((name) => !NOT_IN_GAME.includes(name)).map((name) => `src/${name}`),
  ...readdirSync(join(ROOT, 'assets')).map((name) => `assets/${name}`),
];

// A minimal zip: each file's header and data, then a directory of them all.
const parts = [];
const directory = [];
let offset = 0;
for (const name of files) {
  const data = readFileSync(join(ROOT, name));
  const packed = deflateRawSync(data, { level: 9 });
  const info = Buffer.alloc(26);
  info.writeUInt16LE(20, 0); // version needed
  info.writeUInt16LE(0x0800, 2); // names are UTF-8
  info.writeUInt16LE(8, 4); // deflate
  info.writeUInt16LE(0, 6); // time
  info.writeUInt16LE(((2026 - 1980) << 9) | (12 << 5) | 29, 8); // date
  info.writeUInt32LE(crc32(data), 10);
  info.writeUInt32LE(packed.length, 14);
  info.writeUInt32LE(data.length, 18);
  info.writeUInt16LE(Buffer.byteLength(name), 22);
  const local = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), info, Buffer.from(name), packed]);
  const entry = Buffer.alloc(14);
  entry.writeUInt32LE(offset, 10);
  directory.push(Buffer.concat([Buffer.from('PK\x01\x02\x14\x00', 'latin1'), info, entry, Buffer.from(name)]));
  parts.push(local);
  offset += local.length;
}
const index = Buffer.concat(directory);
const end = Buffer.alloc(22);
end.write('PK\x05\x06', 0, 'latin1');
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(index.length, 12);
end.writeUInt32LE(offset, 16);

mkdirSync(join(ROOT, 'dist'), { recursive: true });
const zip = Buffer.concat([...parts, index, end]);
writeFileSync(join(ROOT, 'dist', 'humbug-square.zip'), zip);
console.log(`dist/humbug-square.zip: ${files.length} files, ${Math.round(zip.length / 1024)} KB`);
