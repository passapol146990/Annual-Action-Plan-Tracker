import { z } from 'zod';
import { planDataSchema, type PlanData } from './schema';
import { DATA_VERSION } from '@/config/defaults';

/** โครงสร้างไฟล์ Export JSON */
export interface ExportPayload {
  version: number;
  exportedAt: string;
  data: PlanData;
}

const importPayloadSchema = z.object({
  version: z.number().int(),
  exportedAt: z.string().optional(),
  data: planDataSchema,
});

/** (pure) สร้างเนื้อหาไฟล์ JSON สำหรับ Export */
export function buildExport(data: PlanData, exportedAtISO: string): string {
  const payload: ExportPayload = { version: DATA_VERSION, exportedAt: exportedAtISO, data };
  return JSON.stringify(payload, null, 2);
}

export type ImportResult =
  | { ok: true; data: PlanData }
  | { ok: false; error: string };

/** (pure) parse + validate ไฟล์ JSON ที่ Import เข้ามา (พร้อมตรวจเวอร์ชัน) */
export function parseImport(text: string): ImportResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'ไฟล์ไม่ใช่ JSON ที่ถูกต้อง โปรดตรวจว่าเป็นไฟล์ที่ Export จากระบบนี้' };
  }
  const parsed = importPayloadSchema.safeParse(json);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'โครงสร้างข้อมูลในไฟล์ไม่ถูกต้อง (ต้องเป็นไฟล์ JSON ที่ Export จากระบบนี้และครบทุกฟิลด์)',
    };
  }
  const payload = parsed.data;
  if (payload.version !== DATA_VERSION) {
    return {
      ok: false,
      error: `เวอร์ชันข้อมูลไม่รองรับ (ไฟล์ v${payload.version} ระบบรองรับ v${DATA_VERSION})`,
    };
  }
  const data = fixMissingStrategies(payload.data);
  return { ok: true, data };
}

/** ถ้ามีโครงการอ้างถึงยุทธศาสตร์ที่ไม่มีในไฟล์ ให้เติมยุทธศาสตร์กำกับไว้ก่อน (กันข้อมูลค้าง) */
export function fixMissingStrategies(data: PlanData): PlanData {
  const have = new Set(data.strategies.map((s) => s.id));
  const missing = [...new Set(data.projects.map((p) => p.strategyId).filter((id) => !have.has(id)))];
  if (missing.length === 0) return data;
  return {
    ...data,
    strategies: [
      ...data.strategies,
      ...missing.map((id) => ({ id, name: `ยุทธศาสตร์ไม่ระบุ (${id})` })),
    ],
  };
}

export type ImportMode = 'replace' | 'merge';

/** (pure) รวมข้อมูลที่ Import กับข้อมูลปัจจุบัน
 *  - union ตาม id ทั้งโครงการและยุทธศาสตร์ (รายการจากไฟล์ชนะถ้า id ซ้ำ) */
export function mergePlanData(current: PlanData, imported: PlanData): PlanData {
  const projects = [...imported.projects];
  for (const p of current.projects) {
    if (!imported.projects.some((ip) => ip.id === p.id)) projects.push(p);
  }
  const strategies = [...imported.strategies];
  for (const s of current.strategies) {
    if (!imported.strategies.some((is) => is.id === s.id)) strategies.push(s);
  }
  return { version: DATA_VERSION, projects, strategies };
}
