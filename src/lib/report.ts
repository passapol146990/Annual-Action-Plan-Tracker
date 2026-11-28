import Papa from 'papaparse';
import { withStatus, sortBySeverity, statusSeverity, type ProjectWithStatus, type ProjectStatus } from './status';
import type { PlanData, Project } from './schema';
import { formatPercent, formatThaiDate } from './format';

export interface PlanSummary {
  totalProjects: number;
  totalBudget: number;
  totalDisbursed: number;
  /** % เบิกจ่ายเทียบงบประมาณรวม */
  disbursementPct: number;
  /** ความคืบหน้าเฉลี่ยถ่วงน้ำหนักตามงบประมาณ */
  weightedProgress: number;
  statusCounts: Record<ProjectStatus, number>;
  byStrategy: { id: string; name: string; budget: number; disbursed: number; projectCount: number }[];
}

/** สรุปข้อมูลภาพรวม (pure) */
export function summarize(data: PlanData, today: Date): PlanSummary {
  const items = data.projects.map((p) => withStatus(p, today));
  const totalBudget = data.projects.reduce((s, p) => s + p.budget, 0);
  const totalDisbursed = data.projects.reduce((s, p) => s + p.disbursed, 0);

  let weightedProgress: number;
  if (totalBudget > 0) {
    weightedProgress = data.projects.reduce((s, p) => s + p.progress * p.budget, 0) / totalBudget;
  } else {
    weightedProgress =
      data.projects.length > 0
        ? data.projects.reduce((s, p) => s + p.progress, 0) / data.projects.length
        : 0;
  }

  const statusCounts: Record<ProjectStatus, number> = { onTrack: 0, atRisk: 0, late: 0, done: 0 };
  for (const item of items) statusCounts[item.status] += 1;

  const byStrategy = data.strategies.map((strategy) => {
    const projects = data.projects.filter((p) => p.strategyId === strategy.id);
    return {
      id: strategy.id,
      name: strategy.name,
      budget: projects.reduce((s, p) => s + p.budget, 0),
      disbursed: projects.reduce((s, p) => s + p.disbursed, 0),
      projectCount: projects.length,
    };
  });

  return {
    totalProjects: data.projects.length,
    totalBudget,
    totalDisbursed,
    disbursementPct: totalBudget > 0 ? (totalDisbursed / totalBudget) * 100 : 0,
    weightedProgress,
    statusCounts,
    byStrategy,
  };
}

/** โครงการที่ล่าช้า/เสี่ยงล่าช้า เรียงตามความรุนแรง (pure) */
export function alertProjects(data: PlanData, today: Date): ProjectWithStatus<Project>[] {
  const items = data.projects.map((p) => withStatus(p, today));
  return sortBySeverity(items.filter((i) => statusSeverity(i.status) >= 2));
}

/* ------------------------------------------------------------------ */
/* CSV (UTF-8 + BOM, ป้องกัน CSV injection)                            */
/* ------------------------------------------------------------------ */

/** ป้องกัน CSV injection: ค่าที่ขึ้นต้นด้วย = + - @ หรืออักขระควบคุม ให้เติม ' ข้างหน้า */
export function escapeCsvCell(value: string): string {
  const v = String(value ?? '');
  if (/^[=+\-@\t\r]|^\s*[=+\-@]/.test(v)) {
    return `'${v}`;
  }
  return v;
}

const STATUS_LABELS: Record<ProjectStatus, string> = {
  onTrack: 'ตามแผน',
  atRisk: 'เสี่ยงล่าช้า',
  late: 'ล่าช้า',
  done: 'เสร็จสิ้น',
};

export function statusLabel(status: ProjectStatus): string {
  return STATUS_LABELS[status];
}

/** แถวข้อมูลโครงการสำหรับ CSV (แถวแรกคือ header ภาษาไทย) */
export function projectCsvRows(data: PlanData, today: Date): (string | number)[][] {
  const strategyName = (id: string) => data.strategies.find((s) => s.id === id)?.name ?? '';
  const items = data.projects.map((p) => withStatus(p, today));
  const header = [
    'ลำดับ',
    'ชื่อโครงการ',
    'ยุทธศาสตร์',
    'ตัวชี้วัด',
    'หน่วย',
    'ค่าเป้าหมาย',
    'ค่าที่ทำได้',
    'ผู้รับผิดชอบ',
    'หน่วยงาน',
    'งบประมาณ (บาท)',
    'เบิกจ่ายสะสม (บาท)',
    'เบิกจ่าย (%)',
    'ความคืบหน้า (%)',
    'ควรเป็นตามเวลา (%)',
    'สถานะ',
    'วันเริ่มต้น',
    'วันสิ้นสุด',
    'หมายเหตุ',
  ];
  const rows = items.map((item, i) => {
    const p = item.project;
    return [
      i + 1,
      p.name,
      strategyName(p.strategyId),
      p.indicator.name,
      p.indicator.unit,
      p.indicator.target,
      p.indicator.achieved,
      p.owner,
      p.department,
      p.budget,
      p.disbursed,
      p.budget > 0 ? formatPercent((p.disbursed / p.budget) * 100) : '-',
      p.progress,
      formatPercent(item.expected),
      statusLabel(item.status),
      formatThaiDate(p.startDate),
      formatThaiDate(p.endDate),
      p.note ?? '',
    ].map((cell) => escapeCsvCell(String(cell)));
  });
  return [header.map(escapeCsvCell), ...rows];
}

/** สร้างไฟล์ CSV ที่เปิดใน Excel ภาษาไทยได้ (UTF-8 + BOM) */
export function toCsv(data: PlanData, today: Date): string {
  const rows = projectCsvRows(data, today);
  const csv = Papa.unparse(rows as unknown[][]);
  return `\uFEFF${csv}`;
}
