/**
 * สร้างไฟล์ favicon ทุกรูปแบบจากต้นฉบับ src/app/icon.svg
 *  - src/app/icon.png        (256x256, สำรองให้เบราว์เซอร์ที่ไม่แสดง SVG)
 *  - src/app/apple-icon.png  (180x180, iOS home screen)
 *  - src/app/favicon.ico     (16/32/48, เบราว์เซอร์เก่า + Windows taskbar)
 *
 * รัน: npm run generate:icons  (แก้ icon.svg แล้วรันคำสั่งนี้อีกครั้งเพื่อ regenerate)
 */
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const svgPath = new URL('../src/app/icon.svg', import.meta.url);
const svg = await readFile(svgPath);

const png256 = await sharp(svg, { density: 300 }).resize(256, 256).png().toBuffer();
const png180 = await sharp(svg, { density: 300 }).resize(180, 180).png().toBuffer();

await writeFile(new URL('../src/app/icon.png', import.meta.url), png256);
await writeFile(new URL('../src/app/apple-icon.png', import.meta.url), png180);

const ico = await pngToIco(
  await Promise.all([16, 32, 48].map((s) => sharp(svg, { density: 300 }).resize(s, s).png().toBuffer())),
);
await writeFile(new URL('../src/app/favicon.ico', import.meta.url), ico);

console.log('generated: icon.png (256), apple-icon.png (180), favicon.ico (16/32/48)');
