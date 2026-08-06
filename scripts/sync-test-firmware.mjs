import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';

const sourceUrl =
  'https://firebasestorage.googleapis.com/v0/b/remap-b2d08.appspot.com/o/' +
  'firmware%2Ft8HC7w9eUBcdy4pZ75D69nmJnj23%2FKeyball61-1695701572210.hex?alt=media';
const expectedSha256 = '3f7a81a58d13d673f5e7d94a494d29227d60e12c3c0f14e57bd8c3d70df601ed';
const outputPath = 'public/firmware/keyball_keyball61_test_v1.3.2.hex';

const response = await fetch(sourceUrl);
if (!response.ok) {
  throw new Error(`官方测试固件下载失败：HTTP ${response.status}`);
}

const downloadedFirmware = Buffer.from(await response.arrayBuffer());
const actualSha256 = createHash('sha256').update(downloadedFirmware).digest('hex');
if (actualSha256 !== expectedSha256) {
  throw new Error(`测试固件校验失败：期望 ${expectedSha256}，实际 ${actualSha256}`);
}

// GitHub Release 使用 CRLF。仓库统一保存为 LF，Intel HEX 内容保持不变。
const firmware = Buffer.from(downloadedFirmware.toString('utf8').replaceAll('\r\n', '\n'));
const normalizedSha256 = createHash('sha256').update(firmware).digest('hex');

await mkdir('public/firmware', { recursive: true });
await writeFile(outputPath, firmware);
console.log(`已同步 ${outputPath}`);
console.log(`官方源文件 SHA-256 ${actualSha256}`);
console.log(`仓库文件 SHA-256 ${normalizedSha256}`);
