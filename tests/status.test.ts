import { describe, expect, it } from 'vitest';
import { computeStatus, expectedProgress, sortBySeverity, withStatus, type ProjectWithStatus } from '@/lib/status';
import { STATUS_THRESHOLDS } from '@/config/defaults';

/** วันที่อ้างอิงสำหรับเทสต์ (เที่ยงคืน local) */
const d = (iso: string) => {
  const [y, m, day] = iso.split('-').map(Number);
  return new Date(y, m - 1, day);
};

const base = {
  budget: 1000000,
};

describe('expectedProgress', () => {
  it('ก่อนวันเริ่ม = 0', () => {
    expect(expectedProgress('2026-12-01', '2027-02-28', d('2026-11-28'))).toBe(0);
  });

  it('กลางช่วงโครงการ = เชิงเส้นตรง', () => {
    // 2026-10-01 → 2027-09-30 รวม 364 วัน (diff), ผ่านมา 58 วัน (28 ต.ค. + ... )
    const v = expectedProgress('2026-10-01', '2027-09-30', d('2026-11-28'));
    expect(v).toBeCloseTo((58 / 364) * 100, 5);
  });

  it('เลยวันสิ้นสุดแล้ว = 100', () => {
    expect(expectedProgress('2026-10-01', '2026-11-30', d('2026-12-05'))).toBe(100);
  });

  it('วันสิ้นสุดเอง = 100 (โครงการหลายวัน)', () => {
    expect(expectedProgress('2026-10-01', '2026-11-30', d('2026-11-30'))).toBe(100);
  });

  it('ระยะเวลา 1 วัน: วันนั้นเอง = 0 (ยังไม่เลยกำหนด)', () => {
    expect(expectedProgress('2026-11-28', '2026-11-28', d('2026-11-28'))).toBe(0);
  });

  it('ระยะเวลา 1 วัน: วันถัดไป = 100', () => {
    expect(expectedProgress('2026-11-28', '2026-11-28', d('2026-11-29'))).toBe(100);
  });

  it('ข้ามปีงบประมาณ (ต.ค. → ก.ย.) คำนวณได้ถูกต้อง', () => {
    // 1 ต.ค. 2026 → 30 ก.ย. 2027: กลาง ๆ วันที่ 1 มี.ค. 2027 = ผ่านมา 151 จาก 364
    const v = expectedProgress('2026-10-01', '2027-09-30', d('2027-03-01'));
    expect(v).toBeCloseTo((151 / 364) * 100, 5);
  });

  it('วันที่ไม่ถูกต้อง = 0', () => {
    expect(expectedProgress('ไม่ใช่วันที่', '2027-01-01', d('2026-11-28'))).toBe(0);
  });
});

describe('computeStatus', () => {
  const t = d('2026-11-28');

  it('progress 100 = เสร็จสิ้น แม้ยังไม่ถึงวันสิ้นสุด', () => {
    expect(computeStatus({ progress: 100, startDate: '2026-10-01', endDate: '2027-09-30' }, t)).toBe('done');
  });

  it('เลยวันสิ้นสุดแล้วยังไม่ 100% = ล่าช้า (แม้ต่างไม่เกินเกณฑ์)', () => {
    expect(computeStatus({ progress: 98, startDate: '2026-10-01', endDate: '2026-11-27' }, t)).toBe('late');
    expect(computeStatus({ progress: 55, startDate: '2026-10-01', endDate: '2026-11-20' }, t)).toBe('late');
  });

  it('ยังไม่ถึงวันเริ่ม (progress 0) = ตามแผน', () => {
    expect(computeStatus({ progress: 0, startDate: '2027-01-15', endDate: '2027-05-31' }, t)).toBe('onTrack');
  });

  it('ใกล้เคียง % ควรเป็น = ตามแผน', () => {
    // 10 ต.ค. → 31 ม.ค. ผ่านมา 49/113 = 43.4% ; จริง 40% ต่าง 3.4 → ตามแผน
    expect(computeStatus({ progress: 40, startDate: '2026-10-10', endDate: '2027-01-31' }, t)).toBe('onTrack');
  });

  it('ต่ำกว่า % ควรเป็นมากกว่าเกณฑ์ risk แต่ไม่เกิน late = เสี่ยงล่าช้า', () => {
    // 1 ต.ค. → 28 ก.พ. ผ่านมา 58/150 = 38.7% ; จริง 15% ต่าง 23.7 → เสี่ยงล่าช้า (risk=10, late=25)
    expect(computeStatus({ progress: 15, startDate: '2026-10-01', endDate: '2027-02-28' }, t)).toBe('atRisk');
  });

  it('ต่ำกว่า % ควรเป็นเกินเกณฑ์ late = ล่าช้า', () => {
    // 1 ต.ค. → 30 พ.ย. ผ่านมา 58/60 = 96.7% ; จริง 40% ต่าง 56.7 → ล่าช้า
    expect(computeStatus({ progress: 40, startDate: '2026-10-01', endDate: '2026-11-30' }, t)).toBe('late');
  });

  it('ค่าความคืบหน้าต่ำกว่าควรเป็นพอดีเกณฑ์ (ไม่เกิน) ยังถือว่าตามแผน/เสี่ยงตามลำดับ', () => {
    // สร้างกรณีที่ diff = 10 พอดี (ไม่ > risk) → ตามแผน
    // 1 ต.ค. → 1 ธ.ค. (61 วัน), วันนี้ 28 พ.ย. ผ่านมา 58 → expected 95.08 ; จริง 85 → diff 10.08 > 10 → atRisk
    expect(computeStatus({ progress: 85, startDate: '2026-10-01', endDate: '2026-12-01' }, t)).toBe('atRisk');
    expect(computeStatus({ progress: 86, startDate: '2026-10-01', endDate: '2026-12-01' }, t)).toBe('onTrack');
  });

  it('ทำงานตามเกณฑ์ที่ส่งเข้ามาแทน (ไม่ผูกกับ config ตายตัว)', () => {
    const strict: typeof STATUS_THRESHOLDS = { risk: 5, late: 10 };
    // 1 ต.ค. → 31 ม.ค. expected 43.4 ; จริง 40 → diff 3.4 < 5 → onTrack ในเกณฑ์ปกติ
    expect(computeStatus({ progress: 40, startDate: '2026-10-10', endDate: '2027-01-31' }, t, strict)).toBe('onTrack');
    // จริง 35 → diff 8.4 > 5, < 10 → atRisk
    expect(computeStatus({ progress: 35, startDate: '2026-10-10', endDate: '2027-01-31' }, t, strict)).toBe('atRisk');
    // จริง 30 → diff 13.4 > 10 → late
    expect(computeStatus({ progress: 30, startDate: '2026-10-10', endDate: '2027-01-31' }, t, strict)).toBe('late');
  });
});

describe('withStatus + sortBySeverity', () => {
  const t = d('2026-11-28');

  it('คืน expected/diff ครบและเรียงตามความรุนแรง (ล่าช้า > เสี่ยง > ตามแผน > เสร็จ)', () => {
    const items: ProjectWithStatus<{ progress: number; startDate: string; endDate: string; budget: number }>[] = [
      { project: { ...base, progress: 100, startDate: '2026-10-01', endDate: '2026-11-15' }, status: 'done', expected: 100, diff: 0 },
      { project: { ...base, progress: 40, startDate: '2026-10-01', endDate: '2026-11-30' }, status: 'late', expected: 96.7, diff: 56.7 },
      { project: { ...base, progress: 15, startDate: '2026-10-01', endDate: '2027-02-28' }, status: 'atRisk', expected: 38.7, diff: 23.7 },
      { project: { ...base, progress: 25, startDate: '2026-10-15', endDate: '2027-03-31' }, status: 'onTrack', expected: 26.3, diff: 1.3 },
    ];
    const sorted = sortBySeverity(items);
    expect(sorted.map((i) => i.status)).toEqual(['late', 'atRisk', 'onTrack', 'done']);
  });

  it('กรณีข้ามปี ค.ศ./พ.ศ. ใช้ ISO ค.ศ. เสมอ', () => {
    const item = withStatus({ ...base, progress: 50, startDate: '2026-10-01', endDate: '2027-09-30' }, d('2027-03-01'));
    expect(item.expected).toBeCloseTo((151 / 364) * 100, 5);
  });
});
