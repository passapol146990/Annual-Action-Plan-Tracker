import type { Strategy } from '@/lib/schema';

/** เกณฑ์สถานะ: ส่วนต่าง (%) ระหว่าง % ที่ควรเป็นตามเวลา กับ % ความคืบหน้าจริง
 *  - ต่างกันเกิน `late`  → ล่าช้า
 *  - ต่างกันเกิน `risk` → เสี่ยงล่าช้า
 *  - อื่น ๆ            → ตามแผน
 *  (หมายเหตุ: เลยวันสิ้นสุดแล้วยังไม่ 100% ถือเป็น ล่าช้า ทันทีตามกฎใน lib/status.ts) */
export const STATUS_THRESHOLDS = { risk: 10, late: 25 } as const;

/** ปีงบประมาณตั้งต้น (พ.ศ.) วันที่ปัจจุบัน (พ.ย. 2569) อยู่ในปีงบประมาณ 2570 */
export const DEFAULT_FISCAL_YEAR = 2570;

/** ตัวเลือกปีงบประมาณที่แสดงในระบบ (พ.ศ.) */
export const FISCAL_YEARS = [2568, 2569, 2570, 2571] as const;

/** TTL ของข้อมูลที่ผู้ใช้แก้ไขใน localStorage = 24 ชั่วโมง */
export const STORAGE_TTL_MS = 24 * 60 * 60 * 1000;

/** รอบการตรวจ TTL ขณะเปิดแอป (ทุก 1 นาที) */
export const TTL_CHECK_INTERVAL_MS = 60 * 1000;

/** key ของข้อมูลใน localStorage */
export const STORAGE_KEY = 'annual-action-plan-tracker.v1';

/** เวอร์ชันโครงสร้างข้อมูล (ใช้ตรวจตอน Export/Import) */
export const DATA_VERSION = 1;

/** ชื่อหน่วยงานของระบบ (ข้อมูลตั้งต้น) */
export const AGENCY_NAME = 'สำนักงานส่งเสริมการพัฒนาองค์กร';

/** ยุทธศาสตร์ตั้งต้น (สมมติ) */
export const DEFAULT_STRATEGIES: Strategy[] = [
  { id: 's1', name: 'ยุทธศาสตร์ที่ 1 ยกระดับคุณภาพและประสิทธิภาพการบริการภาครัฐ' },
  { id: 's2', name: 'ยุทธศาสตร์ที่ 2 พัฒนาทรัพยากรบุคคลและระบบงานดิจิทัล' },
  { id: 's3', name: 'ยุทธศาสตร์ที่ 3 ส่งเสริมเศรษฐกิจชุมชนและความปลอดภัยในชีวิต' },
  { id: 's4', name: 'ยุทธศาสตร์ที่ 4 พัฒนาองค์กรสมรรถนะสูงและบริหารงบประมาณอย่างโปร่งใส' },
];
