import { differenceInCalendarDays, getDaysInMonth, startOfDay } from 'date-fns';

/* ------------------------------------------------------------------ */
/* วันที่ (ISO ค.ศ. ↔ Date แบบ local) หลีกเลี่ยงปัญหา timezone         */
/* ------------------------------------------------------------------ */

/** แปลง 'YYYY-MM-DD' เป็น Date เที่ยงคืนของวันนั้นตามเขตเวลาเครื่อง
 *  (ไม่ใช้ new Date(iso) ตรง ๆ เพราะจะ parse เป็น UTC ทำให้วันเพี้ยน)
 *  คืน null ถ้ารูปแบบ/วันที่ไม่ถูกต้อง (เช่น 2026-02-30) */
export function parseISODate(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const date = new Date(y, mo, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo || date.getDate() !== d) return null;
  return date;
}

/** Date → 'YYYY-MM-DD' (ตามเขตเวลาเครื่อง) */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** วันนี้ (ตัดเวลา เหลือเที่ยงคืนของวันปัจจุบัน) */
export function todayDate(): Date {
  return startOfDay(new Date());
}

/** วันนี้เป็น ISO (ค.ศ.) */
export function todayISO(): string {
  return toISODate(todayDate());
}

/** จำนวนวันแบบรวมวันปลายทาง (เช่น 1 ต.ค. → 1 ต.ค. = 1 วัน) */
export function daysInclusive(startISO: string, endISO: string): number {
  const s = parseISODate(startISO);
  const e = parseISODate(endISO);
  if (!s || !e || e < s) return 0;
  return differenceInCalendarDays(e, s) + 1;
}

/* ------------------------------------------------------------------ */
/* ปี พ.ศ. และปีงบประมาณไทย (1 ต.ค. – 30 ก.ย.)                          */
/* ------------------------------------------------------------------ */

/** ค.ศ. → พ.ศ. */
export function toBuddhistYear(yearCE: number): number {
  return yearCE + 543;
}

/** ปีงบประมาณ (พ.ศ.) ของวันที่นั้น เช่น ต.ค. 2026 → 2570, ก.ย. 2027 → 2570 */
export function fiscalYearOf(date: Date): number {
  return date.getMonth() >= 9 ? date.getFullYear() + 544 : date.getFullYear() + 543;
}

/** ปีงบประมาณ (พ.ศ.) ของ ISO date */
export function fiscalYearOfISO(iso: string): number {
  const d = parseISODate(iso);
  return d ? fiscalYearOf(d) : NaN;
}

/** ช่วงวันของปีงบประมาณ (พ.ศ.) เช่น 2570 → 1 ต.ค. 2026 – 30 ก.ย. 2027 (ค.ศ.) */
export function fiscalYearRange(fy: number): { start: Date; end: Date } {
  const startYearCE = fy - 544; // ปี ค.ศ. ของเดือน ต.ค. ที่เปิดปีงบ
  return {
    start: new Date(startYearCE, 9, 1), // 1 ต.ค.
    end: new Date(startYearCE + 1, 8, 30), // 30 ก.ย.
  };
}

/* ------------------------------------------------------------------ */
/* การจัดรูปแบบเพื่อแสดงผล (ภาษาไทย)                                    */
/* ------------------------------------------------------------------ */

export const THAI_MONTHS_SHORT = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
];

export const THAI_MONTHS_LONG = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

/** ISO date → '15 พ.ย. 2569' */
export function formatThaiDate(iso: string | undefined | null): string {
  const d = iso ? parseISODate(iso) : null;
  if (!d) return '-';
  return `${d.getDate()} ${THAI_MONTHS_SHORT[d.getMonth()]} ${toBuddhistYear(d.getFullYear())}`;
}

/** ISO date → '15 พฤศจิกายน 2569' */
export function formatThaiDateLong(iso: string | undefined | null): string {
  const d = iso ? parseISODate(iso) : null;
  if (!d) return '-';
  return `${d.getDate()} ${THAI_MONTHS_LONG[d.getMonth()]} ${toBuddhistYear(d.getFullYear())}`;
}

/** Date → '15 พ.ย. 2569' (สำหรับ timestamp/วันที่พิมพ์รายงาน) */
export function formatThaiDateFromDate(date: Date): string {
  return `${date.getDate()} ${THAI_MONTHS_SHORT[date.getMonth()]} ${toBuddhistYear(date.getFullYear())}`;
}

/** เงินบาท เช่น 1,234,567 บาท */
export function formatBaht(amount: number): string {
  if (!Number.isFinite(amount)) return '-';
  return `${amount.toLocaleString('th-TH', { maximumFractionDigits: 0 })} บาท`;
}

/** เงินบาทแบบสั้นสำหรับกราฟ/การ์ด เช่น 1.2 ล้านบาท, 850,000 บาท */
export function formatBahtShort(amount: number): string {
  if (!Number.isFinite(amount)) return '-';
  if (amount >= 1_000_000) {
    const m = amount / 1_000_000;
    return `${m.toLocaleString('th-TH', { maximumFractionDigits: 2 })} ล้านบาท`;
  }
  return `${amount.toLocaleString('th-TH', { maximumFractionDigits: 0 })} บาท`;
}

/** จำนวนเงินแบบเปล่า ๆ (สำหรับ CSV) */
export function formatNumber(amount: number): string {
  if (!Number.isFinite(amount)) return '';
  return amount.toLocaleString('th-TH', { maximumFractionDigits: 2 });
}

/** เปอร์เซ็นต์ เช่น 45% (ปัดเศษตามจำนวนตำแหน่ง) */
export function formatPercent(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return '-';
  return `${value.toLocaleString('th-TH', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

/** จำกัดค่าในช่วง min–max */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
