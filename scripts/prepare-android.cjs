const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const root = path.join(__dirname, '..');
const androidRes = path.join(root, 'web', 'android', 'app', 'src', 'main', 'res');
const manifestPath = path.join(root, 'web', 'android', 'app', 'src', 'main', 'AndroidManifest.xml');

if (!fs.existsSync(androidRes)) {
  console.error('Не найден Android-проект. Сначала выполните: cd web && npx cap add android');
  process.exit(1);
}

const fullSvg = fs.readFileSync(path.join(root, 'resources', 'icon.svg'));
const foregroundSvg = fs.readFileSync(path.join(root, 'resources', 'icon-foreground.svg'));
const roundSvg = fs.readFileSync(path.join(root, 'resources', 'icon-round.svg'));
const DENSITIES = [
  ['mdpi', 1],
  ['hdpi', 1.5],
  ['xhdpi', 2],
  ['xxhdpi', 3],
  ['xxxhdpi', 4],
];

async function writePng(svg, size, file) {
  await sharp(svg, { density: 384 }).resize(size, size).png().toFile(file);
}

async function main() {
  for (const [density, scale] of DENSITIES) {
    const dir = path.join(androidRes, `mipmap-${density}`);
    fs.mkdirSync(dir, { recursive: true });
    await writePng(fullSvg, Math.round(48 * scale), path.join(dir, 'ic_launcher.png'));
    await writePng(roundSvg, Math.round(48 * scale), path.join(dir, 'ic_launcher_round.png'));
    await writePng(foregroundSvg, Math.round(108 * scale), path.join(dir, 'ic_launcher_foreground.png'));
  }

  const bgFile = path.join(androidRes, 'values', 'ic_launcher_background.xml');
  fs.writeFileSync(
    bgFile,
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#5B5BD6</color>\n</resources>\n',
    'utf8',
  );

  fs.writeFileSync(
    path.join(androidRes, 'values', 'strings.xml'),
    [
      "<?xml version='1.0' encoding='utf-8'?>",
      '<resources>',
      '    <string name="app_name">Матемашка</string>',
      '    <string name="title_activity_main">Матемашка</string>',
      '    <string name="package_name">ru.matemashka.app</string>',
      '    <string name="custom_url_scheme">ru.matemashka.app</string>',
      '</resources>',
      '',
    ].join('\n'),
    'utf8',
  );

  // Заставка: светлый фон и фирменный значок по центру для всех размеров splash.png
  const splashFiles = [];
  function collectSplash(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) collectSplash(full);
      else if (entry.name === 'splash.png') splashFiles.push(full);
    }
  }
  collectSplash(androidRes);
  for (const file of splashFiles) {
    const meta = await sharp(file).metadata();
    const width = meta.width || 480;
    const height = meta.height || 480;
    const iconSize = Math.round(Math.min(width, height) * 0.3);
    const icon = await sharp(fullSvg, { density: 384 }).resize(iconSize, iconSize).png().toBuffer();
    const composed = await sharp({
      create: { width, height, channels: 4, background: '#fff8ef' },
    })
      .composite([{ input: icon, gravity: 'centre' }])
      .png()
      .toBuffer();
    fs.writeFileSync(file, composed);
  }

  // Запрещаем незашифрованный HTTP на Android: вход и синхронизация только по HTTPS
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (manifest.includes('usesCleartextTraffic')) {
    manifest = manifest.replace(/android:usesCleartextTraffic="[^"]*"/, 'android:usesCleartextTraffic="false"');
  } else {
    manifest = manifest.replace('<application', '<application\n        android:usesCleartextTraffic="false"');
  }
  fs.writeFileSync(manifestPath, manifest, 'utf8');

  // Версия Android-приложения
  const gradlePath = path.join(root, 'web', 'android', 'app', 'build.gradle');
  if (fs.existsSync(gradlePath)) {
    let gradle = fs.readFileSync(gradlePath, 'utf8');
    gradle = gradle.replace(/versionCode\s+\d+/, 'versionCode 3').replace(/versionName\s+"[^"]+"/, 'versionName "1.2.0"');
    fs.writeFileSync(gradlePath, gradle, 'utf8');
  }

  console.log(`Android подготовлен: иконки, заставка (${splashFiles.length} шт.), манифест, строки.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
