const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const buildDir = path.join(__dirname, '..', 'build');
const svg = fs.readFileSync(path.join(buildDir, 'icon.svg'));

function buildIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + 16 * images.length;
  for (const { size, data } of images) {
    const entry = Buffer.alloc(16);
    entry[0] = size >= 256 ? 0 : size;
    entry[1] = size >= 256 ? 0 : size;
    entry[2] = 0;
    entry[3] = 0;
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += data.length;
  }
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

(async () => {
  await sharp(svg, { density: 384 }).resize(512, 512).png().toFile(path.join(buildDir, 'icon.png'));

  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const images = [];
  for (const size of sizes) {
    const data = await sharp(svg, { density: 384 }).resize(size, size).png().toBuffer();
    images.push({ size, data });
  }
  fs.writeFileSync(path.join(buildDir, 'icon.ico'), buildIco(images));

  const resourcesDir = path.join(__dirname, '..', '..', 'resources');
  fs.mkdirSync(resourcesDir, { recursive: true });
  await sharp(svg, { density: 384 }).resize(1024, 1024).png().toFile(path.join(resourcesDir, 'icon.png'));

  console.log('Иконки готовы: electron/build/icon.ico, electron/build/icon.png, resources/icon.png');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
