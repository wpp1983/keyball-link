import { copyFile, access } from 'node:fs/promises';
import path from 'node:path';

const qmkDirectory = process.env.QMK_FIRMWARE_DIR;

if (!qmkDirectory) {
  console.error('请先设置 QMK_FIRMWARE_DIR，例如：QMK_FIRMWARE_DIR=/path/to/qmk_firmware npm run copy-firmware');
  process.exit(1);
}

const firmwareNames = [
  'keyball_keyball39_web_configurator.hex',
  'keyball_keyball44_web_configurator.hex',
  'keyball_keyball61_web_configurator.hex',
];

for (const firmwareName of firmwareNames) {
  const sourcePath = path.join(qmkDirectory, firmwareName);
  await access(sourcePath);
  await copyFile(sourcePath, path.join('public', 'firmware', firmwareName));
  console.log(`已同步 ${firmwareName}`);
}
