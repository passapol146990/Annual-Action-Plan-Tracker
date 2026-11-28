import { getDaysInMonth, addDays } from 'date-fns';
import { fiscalYearRange, parseISODate, clamp } from './format';

/** มุมมองของ Gantt: รายเดือน (12 คอลัมน์) หรือรายไตรมาส (4 คอลัมน์) */
export type GanttView = 'month' | 'quarter';

export interface GanttBar {
  /** ตำแหน่งซ้ายของแท่ง หน่วย = จำนวนคอลัมน์ (เดือน/ไตรมาส) เริ่มที่ 0 */
  left: number;
  /** ความกว้างของแท่ง หน่วย = จำนวนคอลัมน์ (วันสิ้นสุดรวมในแท่ง) */
  width: number;
  /** ถูกตัดขอบซ้าย (โครงการเริ่มก่อนปีงบประมาณที่เลือก) */
  clippedStart: boolean;
  /** ถูกตัดขอบขวา (โครงการจบหลังปีงบประมาณที่เลือก) */
  clippedEnd: boolean;
}

export const TOTAL_MONTH_COLUMNS = 12;
export const TOTAL_QUARTER_COLUMNS = 4;

export function totalColumns(view: GanttView): number {
  return view === 'month' ? TOTAL_MONTH_COLUMNS : TOTAL_QUARTER_COLUMNS;
}

export const FISCAL_MONTH_LABELS = [
  'ต.ค.', 'พ.ย.', 'ธ.ค.', 'ม.ค.', 'ก.พ.', 'มี.ค.',
  'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.',
];

export const FISCAL_QUARTER_LABELS = [
  'ไตรมาส 1 (ต.ค.–ธ.ค.)',
  'ไตรมาส 2 (ม.ค.–มี.ค.)',
  'ไตรมาส 3 (เม.ย.–มิ.ย.)',
  'ไตรมาส 4 (ก.ค.–ก.ย.)',
];

export function columnLabels(view: GanttView): string[] {
  return view === 'month' ? FISCAL_MONTH_LABELS : FISCAL_QUARTER_LABELS;
}

/** ปี ค.ศ. ของแต่ละเดือนในปีงบประมาณ (สำหรับ tooltip ให้รู้ว่า ต.ค. เป็นปีไหน) */
export function fiscalMonthYears(fy: number): number[] {
  const startYearCE = fy - 544;
  return Array.from({ length: TOTAL_MONTH_COLUMNS }, (_, i) => startYearCE + Math.floor((9 + i) / 12));
}

/** ตำแหน่งต่อเนื่องของ "จุดเริ่มวันที่" ในแกนปีงบประมาณ หน่วย = เดือน (0..12)
 *  คำนวณเป็น (ดัชนีเดือน) + (วันที่-1)/จำนวนวันของเดือนนั้น แล้ว clamp ที่ [0, 12] */
function dateToMonthPos(date: Date, fy: number): { pos: number; clipped: boolean } {
  const range = fiscalYearRange(fy);
  if (date < range.start) return { pos: 0, clipped: true };
  if (date > range.end) return { pos: TOTAL_MONTH_COLUMNS, clipped: true };
  const monthsSinceFYStart = (date.getFullYear() - (fy - 544)) * 12 + (date.getMonth() - 9);
  const dayFraction = (date.getDate() - 1) / getDaysInMonth(date);
  return { pos: monthsSinceFYStart + dayFraction, clipped: false };
}

/** ตำแหน่ง "สิ้นสุดวันที่" (รวมวันนั้นไว้ในแท่ง) หน่วย = เดือน */
function dateToEndPos(date: Date, fy: number): { pos: number; clipped: boolean } {
  const nextDay = addDays(date, 1);
  const r = dateToMonthPos(nextDay, fy);
  // กรณี date = วันสุดท้ายของปีงบ (30 ก.ย.) nextDay จะ clip ที่ 12 พอดีอยู่แล้ว
  return r;
}

/** คำนวณตำแหน่ง/ความกว้างแท่ง Gantt สำหรับโครงการหนึ่งแถว
 *  คืน null ถ้าโครงการไม่ตัดกับปีงบประมาณที่เลือกเลย */
export function computeBar(
  startDateISO: string,
  endDateISO: string,
  fy: number,
  view: GanttView,
): GanttBar | null {
  const start = parseISODate(startDateISO);
  const end = parseISODate(endDateISO);
  if (!start || !end || end < start) return null;

  const s = dateToMonthPos(start, fy);
  const e = dateToEndPos(end, fy);
  const divisor = view === 'quarter' ? 3 : 1;

  // ตัดช่วงที่ไม่ตัดกับปีงบประมาณออก
  if (e.pos <= 0 || s.pos >= TOTAL_MONTH_COLUMNS) return null;

  const leftMonth = clamp(s.pos, 0, TOTAL_MONTH_COLUMNS);
  const rightMonth = clamp(e.pos, 0, TOTAL_MONTH_COLUMNS);
  const widthMonth = Math.max(rightMonth - leftMonth, 0);

  const bar: GanttBar = {
    left: leftMonth / divisor,
    width: widthMonth / divisor,
    clippedStart: s.clipped,
    clippedEnd: e.clipped,
  };
  if (bar.width <= 0) return null;
  return bar;
}

/** ตำแหน่งเส้น "วันนี้" หน่วย = คอลัมน์, คืน null ถ้าวันนี้อยู่นอกปีงบประมาณ */
export function todayPosition(fy: number, view: GanttView, today: Date): number | null {
  const { pos, clipped } = dateToMonthPos(today, fy);
  if (clipped) return null;
  return pos / (view === 'quarter' ? 3 : 1);
}

/** โครงการตัดกับปีงบประมาณที่เลือกหรือไม่ (ใช้กรองก่อนเรนเดอร์) */
export function intersectsFiscalYear(startDateISO: string, endDateISO: string, fy: number): boolean {
  return computeBar(startDateISO, endDateISO, fy, 'month') !== null;
}
