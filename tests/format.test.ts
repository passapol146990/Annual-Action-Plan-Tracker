import { describe, expect, it } from 'vitest';
import {
  fiscalYearOf,
  fiscalYearOfISO,
  fiscalYearRange,
  formatThaiDate,
  parseISODate,
  toBuddhistYear,
  toISODate,
  daysInclusive,
} from '@/lib/format';

describe('ปี พ.ศ.', () => {
  it('ค.ศ. + 543', () => {
    expect(toBuddhistYear(2026)).toBe(2569);
    expect(toBuddhistYear(2027)).toBe(2570);
  });
});

describe('ปีงบประมาณไทย', () => {
  it('ต.ค.–ธ.ค. ของปี ค.ศ. X → ปีงบ X+544', () => {
    expect(fiscalYearOf(new Date(2026, 9, 1))).toBe(2570); // 1 ต.ค. 2026
    expect(fiscalYearOf(new Date(2026, 11, 31))).toBe(2570);
  });

  it('ม.ค.–ก.ย. ของปี ค.ศ. X → ปีงบ X+543', () => {
    expect(fiscalYearOf(new Date(2027, 0, 1))).toBe(2570); // 1 ม.ค. 2027
    expect(fiscalYearOf(new Date(2027, 8, 30))).toBe(2570); // 30 ก.ย. 2027
  });

  it('fiscalYearOfISO ทำงานเหมือนกัน', () => {
    expect(fiscalYearOfISO('2026-10-01')).toBe(2570);
    expect(fiscalYearOfISO('2027-09-30')).toBe(2570);
    expect(fiscalYearOfISO('2027-10-01')).toBe(2571);
  });

  it('ช่วงปีงบประมาณ 2570 = 1 ต.ค. 2026 – 30 ก.ย. 2027', () => {
    const r = fiscalYearRange(2570);
    expect(r.start.getFullYear()).toBe(2026);
    expect(r.start.getMonth()).toBe(9);
    expect(r.start.getDate()).toBe(1);
    expect(r.end.getFullYear()).toBe(2027);
    expect(r.end.getMonth()).toBe(8);
    expect(r.end.getDate()).toBe(30);
  });
});

describe('วันที่ ISO ↔ Date', () => {
  it('parseISODate ให้ Date local เที่ยงคืนของวันนั้น', () => {
    const d = parseISODate('2026-11-28')!;
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(10);
    expect(d.getDate()).toBe(28);
    expect(d.getHours()).toBe(0);
  });

  it('parseISODate ปฏิเสธวันที่ไม่มีจริง', () => {
    expect(parseISODate('2026-02-30')).toBeNull();
    expect(parseISODate('2026-13-01')).toBeNull();
    expect(parseISODate('28/11/2026')).toBeNull();
    expect(parseISODate('')).toBeNull();
  });

  it('toISODate ตรงข้ามกับ parseISODate', () => {
    const d = new Date(2027, 2, 5);
    expect(toISODate(d)).toBe('2027-03-05');
    expect(parseISODate('2027-03-05')).toEqual(d);
  });

  it('daysInclusive รวมวันปลายทาง', () => {
    expect(daysInclusive('2026-11-01', '2026-11-30')).toBe(30);
    expect(daysInclusive('2026-11-28', '2026-11-28')).toBe(1);
    expect(daysInclusive('2026-10-01', '2027-09-30')).toBe(365);
    expect(daysInclusive('2026-12-01', '2026-11-01')).toBe(0);
  });
});

describe('formatThaiDate', () => {
  it('แสดงวัน เดือนไทย พ.ศ.', () => {
    expect(formatThaiDate('2026-11-28')).toBe('28 พ.ย. 2569');
    expect(formatThaiDate('2026-10-01')).toBe('1 ต.ค. 2569');
    expect(formatThaiDate('2027-09-30')).toBe('30 ก.ย. 2570');
  });

  it('ค่าว่าง/ผิดรูปแบบ แสดง -', () => {
    expect(formatThaiDate('')).toBe('-');
    expect(formatThaiDate(undefined)).toBe('-');
    expect(formatThaiDate('ไม่ใช่วันที่')).toBe('-');
  });
});
