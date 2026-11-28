import { describe, expect, it } from 'vitest';
import {
  columnLabels,
  computeBar,
  fiscalMonthYears,
  todayPosition,
  intersectsFiscalYear,
  type GanttBar,
} from '@/lib/gantt';

const d = (iso: string) => {
  const [y, m, day] = iso.split('-').map(Number);
  return new Date(y, m - 1, day);
};

/** FY 2570 = 1 ต.ค. 2026 – 30 ก.ย. 2027 */
const FY = 2570;

describe('computeBar (มุมมองรายเดือน)', () => {
  it('โครงการครบเดือน ต.ค. 2026 → width 1 เดือน ซ้าย 0', () => {
    const bar = computeBar('2026-10-01', '2026-10-31', FY, 'month') as GanttBar;
    expect(bar.left).toBeCloseTo(0, 5);
    expect(bar.width).toBeCloseTo(1, 5);
    expect(bar.clippedStart).toBe(false);
    expect(bar.clippedEnd).toBe(false);
  });

  it('โครงการกลางเดือนคำนวณเศษเดือนได้ (15–30 พ.ย.)', () => {
    const bar = computeBar('2026-11-15', '2026-11-30', FY, 'month') as GanttBar;
    // พ.ย. = เดือนที่ 1 (0-based ในปีงบ) ; เริ่ม 14/30, สิ้นสุด 30/30
    expect(bar.left).toBeCloseTo(1 + 14 / 30, 5);
    expect(bar.width).toBeCloseTo((30 - 14) / 30 + 0, 5); // จาก 14/30 ถึง 30/30
  });

  it('โครงการยาวทั้งปีงบประมาณ ต.ค. → ก.ย. = width 12', () => {
    const bar = computeBar('2026-10-01', '2027-09-30', FY, 'month') as GanttBar;
    expect(bar.left).toBeCloseTo(0, 5);
    expect(bar.width).toBeCloseTo(12, 5);
  });

  it('ข้ามปี ค.ศ. คริสต์มาสถึงปีใหม่ (ธ.ค. 2026 → ม.ค. 2027)', () => {
    const bar = computeBar('2026-12-20', '2027-01-10', FY, 'month') as GanttBar;
    // เดือน ธ.ค. คือคอลัมน์ 2 ; เริ่ม 19/31 ; จบ 10/31 ของ ม.ค. (คอลัมน์ 3) → สิ้นสุด 3 + 10/31
    expect(bar.left).toBeCloseTo(2 + 19 / 31, 5);
    expect(bar.width).toBeCloseTo(3 + 10 / 31 - (2 + 19 / 31), 5);
  });

  it('เริ่มก่อนปีงบประมาณ → clip ซ้ายที่ 0', () => {
    const bar = computeBar('2026-08-01', '2026-11-15', FY, 'month') as GanttBar;
    expect(bar.left).toBe(0);
    expect(bar.clippedStart).toBe(true);
    expect(bar.clippedEnd).toBe(false);
    // จบ 15 พ.ย. → สิ้นสุดที่ 1 + 15/30
    expect(bar.width).toBeCloseTo(1 + 15 / 30, 5);
  });

  it('จบหลังปีงบประมาณ → clip ขวาที่ 12', () => {
    const bar = computeBar('2027-06-01', '2028-03-31', FY, 'month') as GanttBar;
    // มิ.ย. คือคอลัมน์ 8 ; เริ่ม 8+0/30 ; จบ clamp ที่ 12
    expect(bar.clippedStart).toBe(false);
    expect(bar.clippedEnd).toBe(true);
    expect(bar.left).toBeCloseTo(8, 5);
    expect(bar.width).toBeCloseTo(12 - 8, 5);
  });

  it('ทั้งช่วงอยู่ก่อนปีงบประมาณ → null', () => {
    expect(computeBar('2025-01-01', '2025-06-30', FY, 'month')).toBeNull();
  });

  it('ทั้งช่วงอยู่หลังปีงบประมาณ → null', () => {
    expect(computeBar('2027-12-01', '2028-03-31', FY, 'month')).toBeNull();
  });

  it('วันที่ไม่ถูกต้อง → null', () => {
    expect(computeBar('ไม่ใช่วันที่', '2027-01-01', FY, 'month')).toBeNull();
  });
});

describe('computeBar (มุมมองรายไตรมาส)', () => {
  it('โครงการทั้งไตรมาส 1 (ต.ค.–ธ.ค.) = width 1 ไตรมาส', () => {
    const bar = computeBar('2026-10-01', '2026-12-31', FY, 'quarter') as GanttBar;
    expect(bar.left).toBeCloseTo(0, 5);
    expect(bar.width).toBeCloseTo(1, 5);
  });

  it('คร่อมไตรมาส 2–3 (ม.ค.–มิ.ย. 2027)', () => {
    const bar = computeBar('2027-01-01', '2027-06-30', FY, 'quarter') as GanttBar;
    expect(bar.left).toBeCloseTo(1, 5);
    expect(bar.width).toBeCloseTo(2, 5);
  });
});

describe('todayPosition', () => {
  it('วันนี้อยู่ในปีงบประมาณ → ตำแหน่งต่อเนื่อง', () => {
    // 28 พ.ย. 2026 = เดือนที่ 1 + 27/30
    expect(todayPosition(FY, 'month', d('2026-11-28'))).toBeCloseTo(1 + 27 / 30, 5);
    expect(todayPosition(FY, 'quarter', d('2026-11-28'))).toBeCloseTo((1 + 27 / 30) / 3, 5);
  });

  it('ก่อนปีงบประมาณ → null', () => {
    expect(todayPosition(FY, 'month', d('2026-09-30'))).toBeNull();
  });

  it('หลังปีงบประมาณ → null', () => {
    expect(todayPosition(FY, 'month', d('2027-10-01'))).toBeNull();
  });

  it('วันสุดท้ายของปีงบประมาณ (30 ก.ย.) ยังอยู่ในแกน', () => {
    expect(todayPosition(FY, 'month', d('2027-09-30'))).toBeCloseTo(11 + 29 / 30, 5);
  });
});

describe('columnLabels + fiscalMonthYears', () => {
  it('มุมมองรายเดือนมี 12 คอลัมน์ เริ่ม ต.ค.', () => {
    const labels = columnLabels('month');
    expect(labels).toHaveLength(12);
    expect(labels[0]).toBe('ต.ค.');
    expect(labels[11]).toBe('ก.ย.');
  });

  it('มุมมองรายไตรมาสมี 4 คอลัมน์', () => {
    expect(columnLabels('quarter')).toHaveLength(4);
  });

  it('ปี ค.ศ. ของแต่ละเดือนถูกต้อง (ต.ค.–ธ.ค. = 2026, ม.ค.–ก.ย. = 2027)', () => {
    const years = fiscalMonthYears(FY);
    expect(years[0]).toBe(2026);
    expect(years[2]).toBe(2026);
    expect(years[3]).toBe(2027);
    expect(years[11]).toBe(2027);
  });
});

describe('intersectsFiscalYear', () => {
  it('โครงการที่ตัดกับปีงบประมาณ = true', () => {
    expect(intersectsFiscalYear('2026-08-01', '2026-11-15', FY)).toBe(true);
    expect(intersectsFiscalYear('2027-01-01', '2027-05-31', FY)).toBe(true);
    expect(intersectsFiscalYear('2026-10-01', '2027-09-30', FY)).toBe(true);
  });

  it('โครงการที่ไม่ตัดกับปีงบประมาณ = false', () => {
    expect(intersectsFiscalYear('2025-01-01', '2025-06-30', FY)).toBe(false);
    expect(intersectsFiscalYear('2027-12-01', '2028-01-31', FY)).toBe(false);
  });
});
