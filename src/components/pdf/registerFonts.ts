import { Font } from '@react-pdf/renderer';

let registered = false;

/** ลงทะเบียนฟอนต์ไทย Sarabun จาก public/fonts (ไม่พึ่ง CDN ไฟล์อยู่ใน repo)
 *  เรียกเฉพาะฝั่ง client (component ที่ใช้ต้อง dynamic import แบบ ssr:false) */
export function registerPdfFonts(): void {
  if (registered || typeof window === 'undefined') return;
  Font.register({
    family: 'Sarabun',
    fonts: [
      { src: '/fonts/Sarabun-Regular.ttf', fontWeight: 400 },
      { src: '/fonts/Sarabun-Medium.ttf', fontWeight: 500 },
      { src: '/fonts/Sarabun-SemiBold.ttf', fontWeight: 600 },
      { src: '/fonts/Sarabun-Bold.ttf', fontWeight: 700 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]); // ภาษาไทยไม่ต้องตัดคำตามเสียง
  registered = true;
}
