import localFont from 'next/font/local';

/** ฟอนต์ไทย Sarabun (ไฟล์อยู่ใน public/fonts ไม่พึ่ง CDN ทั้งหน้าเว็บและ PDF) */
export const sarabun = localFont({
  src: [
    { path: '../../public/fonts/Sarabun-Regular.ttf', weight: '400', style: 'normal' },
    { path: '../../public/fonts/Sarabun-Medium.ttf', weight: '500', style: 'normal' },
    { path: '../../public/fonts/Sarabun-SemiBold.ttf', weight: '600', style: 'normal' },
    { path: '../../public/fonts/Sarabun-Bold.ttf', weight: '700', style: 'normal' },
  ],
  variable: '--font-sarabun',
  display: 'swap',
});
