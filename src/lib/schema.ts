import { z } from 'zod';
import { parseISODate } from './format';

/** ISO date string รูปแบบ YYYY-MM-DD (ค.ศ.) และต้องเป็นวันที่ที่มีจริง */
export const isoDateSchema = z
  .string({ required_error: 'โปรดระบุวันที่' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'รูปแบบวันที่ไม่ถูกต้อง (ต้องเป็น YYYY-MM-DD)')
  .refine((v) => parseISODate(v) !== null, 'วันที่ไม่มีอยู่จริง');

export const strategySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
});

export const indicatorSchema = z.object({
  name: z.string().min(1),
  unit: z.string().min(1),
  target: z.number().finite().nonnegative(),
  achieved: z.number().finite().nonnegative(),
});

export const progressEntrySchema = z.object({
  id: z.string().min(1),
  /** วันที่บันทึกการอัปเดต (ISO, ค.ศ.) */
  date: isoDateSchema,
  /** % ความคืบหน้า ณ วันที่อัปเดต */
  progress: z.number().min(0).max(100),
  /** ยอดเบิกจ่ายสะสม (บาท) ณ วันที่อัปเดต */
  disbursed: z.number().min(0),
  /** ค่าตัวชี้วัดที่ทำได้ ณ วันที่อัปเดต */
  achieved: z.number().finite().nonnegative().optional(),
  note: z.string().max(1000).optional(),
});

export const projectSchema = z.object({
  id: z.string().min(1),
  /** ปีงบประมาณ (พ.ศ.) เช่น 2570 */
  fiscalYear: z.number().int(),
  name: z.string().min(1),
  strategyId: z.string().min(1),
  indicator: indicatorSchema,
  /** งบประมาณทั้งโครงการ (บาท) */
  budget: z.number().finite().min(0),
  owner: z.string().min(1),
  department: z.string().min(1),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  note: z.string().optional(),
  /** % ความคืบหน้าปัจจุบัน */
  progress: z.number().min(0).max(100),
  /** ยอดเบิกจ่ายสะสมปัจจุบัน (บาท) */
  disbursed: z.number().finite().min(0),
  updates: z.array(progressEntrySchema).default([]),
  createdAt: z.number().int().default(0),
  updatedAt: z.number().int().default(0),
});

export const planDataSchema = z.object({
  version: z.number().int(),
  projects: z.array(projectSchema),
  strategies: z.array(strategySchema).min(1, 'ต้องมียุทธศาสตร์อย่างน้อย 1 รายการ'),
});

export type Strategy = z.infer<typeof strategySchema>;
export type Indicator = z.infer<typeof indicatorSchema>;
export type ProgressEntry = z.infer<typeof progressEntrySchema>;
export type Project = z.infer<typeof projectSchema>;
export type PlanData = z.infer<typeof planDataSchema>;

/** id แบบสุ่มสำหรับโครงการ/รายการอัปเดต (ใช้ฝั่ง client) */
export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/* ------------------------------------------------------------------ */
/* Schema สำหรับฟอร์ม (ค่าจาก input เป็น string จึงใช้ coerce)           */
/* ------------------------------------------------------------------ */

const requiredText = (label: string) =>
  z.string().trim().min(1, `โปรดระบุ${label}`).max(200, `ยาวเกิน 200 ตัวอักษร`);

const nonNegativeNumber = (label: string, max = 1_000_000_000_000) =>
  z.coerce
    .number({ invalid_type_error: `${label}ต้องเป็นตัวเลข`, required_error: `โปรดระบุ${label}` })
    .min(0, `${label}ต้องไม่ติดลบ`)
    .max(max, `${label}มีค่ามากเกินไป`);

export const projectFormSchema = z
  .object({
    name: requiredText('ชื่อโครงการ'),
    strategyId: z.string().min(1, 'โปรดเลือกยุทธศาสตร์'),
    indicatorName: requiredText('ชื่อตัวชี้วัด'),
    indicatorUnit: requiredText('หน่วยของตัวชี้วัด'),
    indicatorTarget: nonNegativeNumber('ค่าเป้าหมาย'),
    indicatorAchieved: nonNegativeNumber('ค่าที่ทำได้'),
    budget: nonNegativeNumber('งบประมาณ'),
    owner: requiredText('ผู้รับผิดชอบ'),
    department: requiredText('หน่วยงาน'),
    startDate: isoDateSchema,
    endDate: isoDateSchema,
    note: z.string().max(1000, 'หมายเหตุยาวเกิน 1,000 ตัวอักษร').optional(),
  })
  .refine((d) => d.endDate >= d.startDate, {
    message: 'วันสิ้นสุดต้องไม่ก่อนวันเริ่มต้น',
    path: ['endDate'],
  });

export type ProjectFormValues = z.infer<typeof projectFormSchema>;

export const progressUpdateFormSchema = z.object({
  date: isoDateSchema,
  progress: z.coerce
    .number({ invalid_type_error: 'ความคืบหน้าต้องเป็นตัวเลข' })
    .min(0, 'ความคืบหน้าต้องไม่ติดลบ')
    .max(100, 'ความคืบหน้าต้องไม่เกิน 100'),
  disbursed: nonNegativeNumber('ยอดเบิกจ่ายสะสม'),
  achieved: nonNegativeNumber('ค่าตัวชี้วัดที่ทำได้'),
  note: z.string().max(1000, 'หมายเหตุยาวเกิน 1,000 ตัวอักษร').optional(),
});

export type ProgressUpdateFormValues = z.infer<typeof progressUpdateFormSchema>;
