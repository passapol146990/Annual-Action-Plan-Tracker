import { describe, expect, it } from 'vitest';
import { alertProjects, escapeCsvCell, projectCsvRows, summarize, toCsv } from '@/lib/report';
import { createMockData } from '@/data/mock';

const TODAY = new Date(2026, 10, 28);
const data = createMockData();

describe('summarize', () => {
  it('รวมงบประมาณ/เบิกจ่าย/จำนวนโครงการถูกต้อง', () => {
    const s = summarize(data, TODAY);
    expect(s.totalProjects).toBe(12);
    expect(s.totalBudget).toBe(data.projects.reduce((a, p) => a + p.budget, 0));
    expect(s.totalDisbursed).toBe(data.projects.reduce((a, p) => a + p.disbursed, 0));
    expect(s.disbursementPct).toBeCloseTo((s.totalDisbursed / s.totalBudget) * 100, 5);
  });

  it('ความคืบหน้าเฉลี่ยถ่วงน้ำหนักตามงบประมาณ', () => {
    const s = summarize(data, TODAY);
    const expected =
      data.projects.reduce((a, p) => a + p.progress * p.budget, 0) / data.projects.reduce((a, p) => a + p.budget, 0);
    expect(s.weightedProgress).toBeCloseTo(expected, 5);
  });

  it('แยกจำนวนโครงการตามสถานะ (เทียบวันที่ 28 พ.ย. 2026)', () => {
    const s = summarize(data, TODAY);
    const total = s.statusCounts.onTrack + s.statusCounts.atRisk + s.statusCounts.late + s.statusCounts.done;
    expect(total).toBe(12);
    expect(s.statusCounts.done).toBe(2);
    expect(s.statusCounts.late).toBe(3);
    expect(s.statusCounts.atRisk).toBe(2);
    expect(s.statusCounts.onTrack).toBe(5);
  });

  it('แยกตามยุทธศาสตร์ครบ 4 ยุทธศาสตร์', () => {
    const s = summarize(data, TODAY);
    expect(s.byStrategy).toHaveLength(4);
    expect(s.byStrategy.reduce((a, b) => a + b.projectCount, 0)).toBe(12);
    expect(s.byStrategy.reduce((a, b) => a + b.budget, 0)).toBe(s.totalBudget);
  });

  it('ชุดข้อมูลว่างไม่พัง (NaN)', () => {
    const s = summarize({ version: 1, projects: [], strategies: data.strategies }, TODAY);
    expect(s.totalProjects).toBe(0);
    expect(s.weightedProgress).toBe(0);
    expect(s.disbursementPct).toBe(0);
  });
});

describe('alertProjects', () => {
  it('คืนเฉพาะล่าช้า/เสี่ยงล่าช้า เรียงตามความรุนแรง', () => {
    const alerts = alertProjects(data, TODAY);
    expect(alerts.length).toBeGreaterThanOrEqual(2);
    const statuses = alerts.map((a) => a.status);
    // ล่าช้าอยู่หน้าเสี่ยงล่าช้าเสมอ
    const firstAtRisk = statuses.findIndex((s) => s === 'atRisk');
    const lastLate = statuses.lastIndexOf('late');
    expect(lastLate).toBeLessThan(firstAtRisk);
    // ภายในกลุ่มเดียวกัน เรียง diff มาก → น้อย
    const lates = alerts.filter((a) => a.status === 'late');
    for (let i = 1; i < lates.length; i++) {
      expect(lates[i - 1].diff).toBeGreaterThanOrEqual(lates[i].diff);
    }
  });
});

describe('escapeCsvCell (CSV injection)', () => {
  it('ค่าที่ขึ้นต้นด้วย = + - @ ถูกเติม \' นำหน้า', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell('+1234')).toBe("'+1234");
    expect(escapeCsvCell('-cmd|/C calc')).toBe("'-cmd|/C calc");
    expect(escapeCsvCell('@import')).toBe("'@import");
    expect(escapeCsvCell('\t=1+1')).toBe("'\t=1+1");
  });

  it('ค่าปกติไม่ถูกแตะ', () => {
    expect(escapeCsvCell('โครงการตัวอย่าง')).toBe('โครงการตัวอย่าง');
    expect(escapeCsvCell('850000')).toBe('850000');
    expect(escapeCsvCell('')).toBe('');
  });
});

describe('toCsv', () => {
  it('มี BOM นำหน้า (เปิดใน Excel ภาษาไทยได้)', () => {
    const csv = toCsv(data, TODAY);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
  });

  it('มี header ภาษาไทยและแถวเท่ากับจำนวนโครงการ + 1', () => {
    const csv = toCsv(data, TODAY);
    const lines = csv.slice(1).split(/\r?\n/).filter((l) => l.trim() !== '');
    expect(lines).toHaveLength(data.projects.length + 1);
    expect(lines[0]).toContain('ชื่อโครงการ');
    expect(lines[0]).toContain('ยุทธศาสตร์');
  });

  it('ค่ามีเครื่องหมาย = ถูก escape ในไฟล์จริง', () => {
    const malicious = createMockData();
    malicious.projects[0].name = '=SUM(A1)';
    const csv = toCsv(malicious, TODAY);
    expect(csv).toContain("'=SUM(A1)");
  });
});

describe('projectCsvRows', () => {
  it('แปลงวันที่เป็น พ.ศ. ในคอลัมน์วันเริ่ม/สิ้นสุด', () => {
    const rows = projectCsvRows(data, TODAY);
    const p1 = rows[1]; // 1 ต.ค. 2026 → 15 พ.ย. 2026 = พ.ศ. 2569 ทั้งคู่
    expect(String(p1[15])).toContain('2569');
    expect(String(p1[16])).toContain('2569');
    // โครงการ p9 จบ 31 พ.ค. 2027 = พ.ศ. 2570
    const p9 = rows.find((r) => String(r[1]).includes('พาณิชย์ออนไลน์'));
    expect(p9).toBeDefined();
    expect(String(p9![16])).toContain('2570');
  });
});
