import { describe, expect, it } from 'vitest';
import { buildExport, mergePlanData, parseImport } from '@/lib/backup';
import { createMockData } from '@/data/mock';

const data = createMockData();
const EXPORTED_AT = '2026-11-28T10:00:00.000Z';

describe('buildExport + parseImport (roundtrip)', () => {
  it('Export → Import ได้ข้อมูลครบถ้วน', () => {
    const json = buildExport(data, EXPORTED_AT);
    const result = parseImport(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.projects).toHaveLength(data.projects.length);
      expect(result.data.strategies).toHaveLength(data.strategies.length);
      expect(result.data.projects[0]).toEqual(data.projects[0]);
    }
  });

  it('Import ไฟล์ที่ไม่ใช่ JSON → ปฏิเสธพร้อมข้อความไทย', () => {
    const result = parseImport('นี่ไม่ใช่ json');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('JSON');
  });

  it('Import JSON ที่โครงสร้างผิด → ปฏิเสธพร้อมข้อความไทย', () => {
    const result = parseImport(JSON.stringify({ foo: 'bar' }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.length).toBeGreaterThan(0);
  });

  it('Import ไฟล์ที่ไม่มี data → ปฏิเสธ', () => {
    const result = parseImport(JSON.stringify({ version: 1 }));
    expect(result.ok).toBe(false);
  });

  it('Import เวอร์ชันไม่รองรับ → ปฏิเสธพร้อมแจ้งเวอร์ชัน', () => {
    const json = JSON.stringify({ version: 99, exportedAt: EXPORTED_AT, data });
    const result = parseImport(json);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('เวอร์ชัน');
  });

  it('Import ข้อมูลที่วันที่ผิดรูปแบบ → ปฏิเสธ', () => {
    const bad = { version: 1, data: { ...data, projects: [{ ...data.projects[0], startDate: '32/13/2026' }] } };
    const result = parseImport(JSON.stringify(bad));
    expect(result.ok).toBe(false);
  });

  it('Import ข้อมูลที่เบิกจ่ายติดลบ → ปฏิเสธ', () => {
    const bad = { version: 1, data: { ...data, projects: [{ ...data.projects[0], disbursed: -5 }] } };
    const result = parseImport(JSON.stringify(bad));
    expect(result.ok).toBe(false);
  });

  it('โครงการอ้างยุทธศาสตร์ที่ไม่มี → เติมยุทธศาสตร์กำกับอัตโนมัติ', () => {
    const bad = {
      version: 1,
      data: { version: 1, projects: [data.projects[0]], strategies: [] as { id: string; name: string }[] },
    };
    // strategies ต้องมี >= 1 ตาม schema จึงเติม dummy ก่อนแล้วลบออกจาก projects
    (bad.data.strategies as { id: string; name: string }[]).push({ id: 'dummy', name: 'x' });
    const json = JSON.stringify(bad);
    const result = parseImport(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      const names = result.data.strategies.map((s) => s.id);
      expect(names).toContain('s1'); // ถูกเติมให้ p1
    }
  });
});

describe('mergePlanData', () => {
  it('รวมข้อมูล: union ตาม id, รายการจากไฟล์ชนะเมื่อ id ซ้ำ', () => {
    const imported = createMockData();
    imported.projects = [imported.projects[0]];
    imported.projects[0].progress = 99;
    imported.strategies = [imported.strategies[0]];

    const merged = mergePlanData(data, imported);
    expect(merged.projects).toHaveLength(data.projects.length); // p1 ซ้ำจึงไม่เพิ่มจำนวน
    const p1 = merged.projects.find((p) => p.id === 'p1')!;
    expect(p1.progress).toBe(99); // ไฟล์ชนะ
    expect(merged.strategies).toHaveLength(data.strategies.length);
  });

  it('รวมโครงการใหม่ที่ไม่มีในปัจจุบัน', () => {
    const imported = createMockData();
    const newProject = { ...imported.projects[0], id: 'p-new', name: 'โครงการจากไฟล์' };
    imported.projects = [newProject];
    const merged = mergePlanData(data, imported);
    expect(merged.projects.some((p) => p.id === 'p-new')).toBe(true);
    expect(merged.projects).toHaveLength(data.projects.length + 1);
  });
});
