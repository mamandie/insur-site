import sharp from 'sharp';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';

await mkdir('public/images/responsive', { recursive: true });
const dimensions = {};
for (const name of (await readdir('public/images')).filter(name => name.endsWith('.webp')).sort()) {
  const source = `public/images/${name}`;
  const { width, height } = await sharp(source).metadata();
  const key = name.replace(/\.webp$/, '');
  dimensions[key] = { width, height };
  for (const size of [480, 800, 1200].filter(size => size < width)) {
    await sharp(source).resize({ width: size, withoutEnlargement: true }).webp({ quality: 78 }).toFile(`public/images/responsive/${key}-${size}.webp`);
  }
}
await writeFile('lib/image-dimensions.ts', `// Generated from public/images by scripts/prepare-seo-assets.mjs.\nexport const imageDimensions: Record<string, { width: number; height: number }> = ${JSON.stringify(dimensions, null, 2)};\n`);

// Render a code-native social card using the supplied logo and existing palette.
const logo = (await readFile('public/images/logo-header-white.png')).toString('base64');
const card = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#0b1c35"/><rect x="40" y="40" width="1120" height="550" rx="3" fill="none" stroke="#b08a43"/><image href="data:image/png;base64,${logo}" x="76" y="70" width="330" height="165"/><text x="90" y="325" fill="#f1f3f5" font-family="Arial,sans-serif" font-weight="600" font-size="60">L’exigence de sécurité.</text><text x="90" y="405" fill="#b08a43" font-family="Arial,sans-serif" font-size="52">Dakar, Sénégal</text><text x="90" y="530" fill="#c0c5cc" font-family="Arial,sans-serif" font-size="30">INSÛR Sécurité Privée · insur.sn</text></svg>`;
await sharp(Buffer.from(card)).jpeg({ quality: 88 }).toFile('public/images/social-insur.jpg');

const icon = size => sharp('public/images/logo-transparent.png').trim().resize(size - 12, size - 12, { fit: 'contain', background: '#0b1c35' }).extend({ top: 6, bottom: 6, left: 6, right: 6, background: '#0b1c35' }).png();
await icon(192).toFile('public/icon.png');
await icon(180).toFile('public/apple-touch-icon.png');
const png = await icon(32).toBuffer();
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
header[6] = 32; header[7] = 32;
header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12);
header.writeUInt32LE(png.length, 14); header.writeUInt32LE(22, 18);
await writeFile('public/favicon.ico', Buffer.concat([header, png]));
console.log(`Prepared ${Object.keys(dimensions).length} responsive images, sharing card and icons.`);
