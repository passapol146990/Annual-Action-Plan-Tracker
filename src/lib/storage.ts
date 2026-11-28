import { z } from 'zod';
import { planDataSchema, type PlanData } from './schema';
import { DATA_VERSION, STORAGE_KEY, STORAGE_TTL_MS } from '@/config/defaults';

/** โครงสร้างข้อมูลที่เก็บใน localStorage */
export interface StoredEnvelope {
  version: number;
  data: PlanData;
  /** เวลา (ms) ที่ผู้ใช้แก้ไขครั้งแรกหลังโหลด Mock */
  createdAt: number;
  /** เวลา (ms) ที่ข้อมูลจะหมดอายุ = createdAt + TTL */
  expiresAt: number;
}

export type LoadStatus = 'ok' | 'expired' | 'corrupt' | 'invalid' | 'empty';

export interface LoadResult {
  status: LoadStatus;
  envelope?: StoredEnvelope;
}

/** (pure) สร้าง envelope สำหรับบันทึก
 *  - ถ้ามี previous (ยังไม่หมดอายุ) → คง createdAt/expiresAt เดิม (TTL นับจากการแก้ไขครั้งแรก)
 *  - ถ้าไม่มี → createdAt = now และ expiresAt = now + TTL */
export function buildEnvelope(
  data: PlanData,
  now: number,
  previous?: { createdAt: number; expiresAt: number } | null,
): StoredEnvelope {
  if (previous && Number.isFinite(previous.createdAt) && previous.createdAt > 0) {
    return { version: DATA_VERSION, data, createdAt: previous.createdAt, expiresAt: previous.expiresAt };
  }
  return { version: DATA_VERSION, data, createdAt: now, expiresAt: now + STORAGE_TTL_MS };
}

/** (pure) ข้อมูลหมดอายุหรือยัง เกิน expiresAt ถือว่าหมด */
export function isExpired(envelope: Pick<StoredEnvelope, 'expiresAt'>, now: number): boolean {
  return now >= envelope.expiresAt;
}

/** (pure) parse + validate ข้อความจาก localStorage เป็น envelope */
export function parseEnvelope(raw: string | null, now: number): LoadResult {
  if (!raw) return { status: 'empty' };
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { status: 'corrupt' };
  }
  const envelopeSchema = z.object({
    version: z.number().int(),
    data: planDataSchema,
    createdAt: z.number().int(),
    expiresAt: z.number().int(),
  });
  const parsed = envelopeSchema.safeParse(json);
  if (!parsed.success) return { status: 'corrupt' };
  const envelope = parsed.data;
  if (envelope.version !== DATA_VERSION) return { status: 'invalid' };
  if (isExpired(envelope, now)) return { status: 'expired' };
  return { status: 'ok', envelope };
}

/* ------------------------------------------------------------------ */
/* ฝั่ง side-effect (เรียกเฉพาะ client) รองรับ localStorage ใช้ไม่ได้  */
/* ------------------------------------------------------------------ */

/** ตรวจว่า localStorage ใช้ได้จริง (โหมด private บางเบราว์เซอร์ throw ตอนเขียน) */
export function isStorageAvailable(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const probe = `${STORAGE_KEY}.probe`;
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** บันทึก envelope คืน true ถ้าสำเร็จ, false ถ้าเขียนไม่ได้ (เต็ม/ห้ามเขียน) */
export function writeEnvelope(envelope: StoredEnvelope): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

export function clearStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ไม่มีอะไรต้องทำเพิ่ม
  }
}

/** โหลดข้อมูลจาก localStorage ผู้เรียกต้องจัดการผลลัพธ์แต่ละสถานะเอง */
export function loadEnvelope(now: number): LoadResult {
  return parseEnvelope(readRaw(), now);
}
