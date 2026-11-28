import { describe, expect, it } from 'vitest';
import { buildEnvelope, isExpired, parseEnvelope, type StoredEnvelope } from '@/lib/storage';
import { createMockData } from '@/data/mock';
import { STORAGE_TTL_MS } from '@/config/defaults';
import { computeStatus } from '@/lib/status';

const NOW = new Date(2026, 10, 28, 12, 0, 0).getTime(); // 28 พ.ย. 2026 12:00

const validData = createMockData();

describe('buildEnvelope', () => {
  it('บันทึกครั้งแรก: createdAt = now, expiresAt = now + 24 ชม.', () => {
    const env = buildEnvelope(validData, NOW, null);
    expect(env.createdAt).toBe(NOW);
    expect(env.expiresAt).toBe(NOW + STORAGE_TTL_MS);
    expect(env.version).toBe(1);
    expect(env.data.projects).toHaveLength(validData.projects.length);
  });

  it('แก้ไขซ้ำ: คง createdAt เดิม (TTL ไม่ขยับ)', () => {
    const first = buildEnvelope(validData, NOW, null);
    const later = NOW + 3 * 60 * 60 * 1000; // แก้ไขครั้งที่สอง 3 ชม. ต่อมา
    const second = buildEnvelope(validData, later, first);
    expect(second.createdAt).toBe(NOW);
    expect(second.expiresAt).toBe(NOW + STORAGE_TTL_MS);
  });
});

describe('isExpired', () => {
  const env = buildEnvelope(validData, NOW, null);

  it('ก่อนหมดอายุ = false', () => {
    expect(isExpired(env, NOW + STORAGE_TTL_MS - 1)).toBe(false);
  });

  it('พอดี expiresAt (ขอบบน) = true', () => {
    expect(isExpired(env, NOW + STORAGE_TTL_MS)).toBe(true);
  });

  it('หลังหมดอายุ = true', () => {
    expect(isExpired(env, NOW + STORAGE_TTL_MS + 60_000)).toBe(true);
  });
});

describe('parseEnvelope', () => {
  const validEnvelope: StoredEnvelope = buildEnvelope(validData, NOW, null);

  it('raw = null → empty', () => {
    expect(parseEnvelope(null, NOW).status).toBe('empty');
  });

  it('envelope ถูกต้อง → ok พร้อมข้อมูล', () => {
    const result = parseEnvelope(JSON.stringify(validEnvelope), NOW + 1000);
    expect(result.status).toBe('ok');
    expect(result.envelope?.data.projects[0].id).toBe('p1');
  });

  it('JSON เสียหาย → corrupt', () => {
    expect(parseEnvelope('{ไม่ใช่ json', NOW).status).toBe('corrupt');
    expect(parseEnvelope('undefined', NOW).status).toBe('corrupt');
  });

  it('โครงสร้างผิด (ขาดฟิลด์/ข้อมูลผิด schema) → corrupt', () => {
    expect(parseEnvelope(JSON.stringify({ version: 1, data: { projects: [] } }), NOW).status).toBe('corrupt');
    const bad = { ...validEnvelope, data: { ...validData, projects: [{ id: 'x' }] } };
    expect(parseEnvelope(JSON.stringify(bad), NOW).status).toBe('corrupt');
  });

  it('เวอร์ชันไม่ตรง → invalid', () => {
    const wrong = { ...validEnvelope, version: 999 };
    expect(parseEnvelope(JSON.stringify(wrong), NOW).status).toBe('invalid');
  });

  it('หมดอายุแล้ว → expired', () => {
    const result = parseEnvelope(JSON.stringify(validEnvelope), validEnvelope.expiresAt);
    expect(result.status).toBe('expired');
  });

  it('ยังไม่หมดอายุ (ก่อน expiresAt 1 มิลลิวินาที) → ok', () => {
    const result = parseEnvelope(JSON.stringify(validEnvelope), validEnvelope.expiresAt - 1);
    expect(result.status).toBe('ok');
  });

  it('ข้อมูลที่แก้ไขแล้วยังคงอยู่หลัง reload (จำลอง save → load)', () => {
    const edited = { ...validData, projects: validData.projects.filter((p) => p.id !== 'p3') };
    edited.projects[0].progress = 77;
    const env = buildEnvelope(edited, NOW, null);
    const result = parseEnvelope(JSON.stringify(env), NOW + 5000);
    expect(result.status).toBe('ok');
    expect(result.envelope?.data.projects).toHaveLength(edited.projects.length);
    expect(result.envelope?.data.projects[0].progress).toBe(77);
    // สถานะคำนวณจากข้อมูลที่โหลดได้ปกติ
    const p1 = result.envelope!.data.projects[0];
    expect(computeStatus(p1, new Date(2026, 10, 28))).toBeDefined();
  });
});
