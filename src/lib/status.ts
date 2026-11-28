import { differenceInCalendarDays } from 'date-fns';
import { parseISODate } from './format';
import { STATUS_THRESHOLDS } from '@/config/defaults';

export type ProjectStatus = 'onTrack' | 'atRisk' | 'late' | 'done';

export interface StatusThresholds {
  /** ส่วนต่าง % ที่เกินกว่านี้ถือว่า "ล่าช้า" */
  late: number;
  /** ส่วนต่าง % ที่เกินกว่านี้ถือว่า "เสี่ยงล่าช้า" */
  risk: number;
}

/** % ความคืบหน้าที่ควรเป็นตามเวลา (เชิงเส้นจากวันเริ่ม–วันสิ้นสุด)
 *  กฎกรณีขอบ:
 *  - ยังไม่ถึงวันเริ่ม            → 0
 *  - เลยวันสิ้นสุดแล้ว           → 100
 *  - ระยะเวลา 1 วัน และวันนี้คือวันนั้น → 0 (ยังอยู่ในวันทำการ วันถัดไปจึงถือว่าเลยกำหนด)
 *  - วันสิ้นสุดของโครงการหลายวัน  → 100 (ต้องเสร็จภายในวันสิ้นสุด) */
export function expectedProgress(startISO: string, endISO: string, today: Date): number {
  const start = parseISODate(startISO);
  const end = parseISODate(endISO);
  if (!start || !end || end < start) return 0;
  if (today < start) return 0;
  if (today > end) return 100;
  const total = differenceInCalendarDays(end, start);
  if (total <= 0) return 0;
  const elapsed = differenceInCalendarDays(today, start);
  return Math.min(100, Math.max(0, (elapsed / total) * 100));
}

/** คำนวณสถานะโครงการอัตโนมัติ
 *  - progress >= 100 → เสร็จสิ้น
 *  - เลยวันสิ้นสุดแล้วแต่ยังไม่ 100% → ล่าช้า
 *  - ภายในช่วงโครงการ: เทียบ % ควรเป็นกับ % จริงตามเกณฑ์ (config/defaults.ts)
 *  - ยังไม่ถึงวันเริ่ม: % ควรเป็น = 0 จึงเป็น "ตามแผน" เสมอ */
export function computeStatus(
  project: Pick<ProjectStatusInput, 'progress' | 'startDate' | 'endDate'>,
  today: Date,
  thresholds: StatusThresholds = STATUS_THRESHOLDS,
): ProjectStatus {
  if (project.progress >= 100) return 'done';
  const start = parseISODate(project.startDate);
  const end = parseISODate(project.endDate);
  if (!start || !end || end < start) return 'onTrack'; // วันที่ไม่ถูกต้อง: ไม่ติดสถานะลบ
  if (today > end) return 'late';
  const expected = expectedProgress(project.startDate, project.endDate, today);
  const diff = expected - project.progress;
  if (diff > thresholds.late) return 'late';
  if (diff > thresholds.risk) return 'atRisk';
  return 'onTrack';
}

export interface ProjectStatusInput {
  progress: number;
  startDate: string;
  endDate: string;
  budget: number;
}

/** โครงการ + ผลการคำนวณสถานะ (ใช้ร่วมกันทั้ง Dashboard/Gantt/รายการ/รายงาน) */
export interface ProjectWithStatus<P extends ProjectStatusInput> {
  project: P;
  status: ProjectStatus;
  /** % ที่ควรเป็นตามเวลา */
  expected: number;
  /** ส่วนต่าง (ควรเป็น − จริง) ค่าบวก = ล่าช้ากว่าแผน */
  diff: number;
}

export function withStatus<P extends ProjectStatusInput>(
  project: P,
  today: Date,
  thresholds: StatusThresholds = STATUS_THRESHOLDS,
): ProjectWithStatus<P> {
  const status = computeStatus(project, today, thresholds);
  const expected = expectedProgress(project.startDate, project.endDate, today);
  return { project, status, expected, diff: expected - project.progress };
}

/** ความรุนแรงของสถานะ (ใช้เรียงลำดับ: ล่าช้า > เสี่ยงล่าช้า > ตามแผน > เสร็จสิ้น) */
export function statusSeverity(status: ProjectStatus): number {
  switch (status) {
    case 'late':
      return 3;
    case 'atRisk':
      return 2;
    case 'onTrack':
      return 1;
    case 'done':
      return 0;
  }
}

/** เรียงโครงการตามความรุนแรง (ใช้ใน Dashboard "โครงการที่ต้องเฝ้าระวัง") */
export function sortBySeverity<T extends ProjectWithStatus<P>, P extends ProjectStatusInput>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const s = statusSeverity(b.status) - statusSeverity(a.status);
    if (s !== 0) return s;
    return b.diff - a.diff;
  });
}

/** ประโยคสถานะแบบละเอียด เช่น "ล่าช้ากว่าแผน 32%" ใช้แสดงร่วมกับสี/ไอคอน */
export function statusDetailText(item: Pick<ProjectWithStatus<ProjectStatusInput>, 'status' | 'diff' | 'expected'>): string {
  switch (item.status) {
    case 'done':
      return 'เสร็จสิ้น';
    case 'onTrack':
      return item.diff > 0 ? `ตามแผน (ต่ำกว่า % ควรเป็น ${item.diff.toFixed(0)}%)` : 'ตามแผน';
    case 'atRisk':
      return `เสี่ยงล่าช้า (ต่ำกว่า % ควรเป็น ${item.diff.toFixed(0)}%)`;
    case 'late':
      return item.expected >= 100
        ? 'ล่าช้า (เลยวันสิ้นสุดแล้วยังไม่เสร็จ)'
        : `ล่าช้า (ต่ำกว่า % ควรเป็น ${item.diff.toFixed(0)}%)`;
  }
}
