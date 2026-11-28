'use client';

import { create } from 'zustand';
import { toast } from 'sonner';
import { createMockData } from '@/data/mock';
import { DEFAULT_FISCAL_YEAR, STORAGE_TTL_MS } from '@/config/defaults';
import {
  buildEnvelope,
  clearStorage,
  isStorageAvailable,
  loadEnvelope,
  writeEnvelope,
  type StoredEnvelope,
} from '@/lib/storage';
import { mergePlanData, type ImportMode } from '@/lib/backup';
import { formatBaht, formatThaiDate } from '@/lib/format';
import { newId, type PlanData, type Project, type ProgressEntry, type Strategy } from '@/lib/schema';

interface PlanStore {
  /** โหลดข้อมูลจาก localStorage แล้ว (กัน hydration mismatch: หน้าต้องรอ flag นี้) */
  hydrated: boolean;
  projects: Project[];
  strategies: Strategy[];
  /** ปีงบประมาณที่กำลังดู (พ.ศ.) */
  fiscalYear: number;
  /** เวลา (ms) ที่ข้อมูลที่แก้ไขจะหมดอายุ null = ยังไม่มีการแก้ไข */
  expiresAt: number | null;
  /** ข้อความเตือนเรื่อง storage (ใช้ไม่ได้/เต็ม) */
  storageWarning: string | null;
  hydrate: () => void;
  setFiscalYear: (fy: number) => void;
  addProject: (input: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateProject: (id: string, patch: Partial<Omit<Project, 'id' | 'updates'>>) => void;
  deleteProject: (id: string) => void;
  addProgressUpdate: (
    id: string,
    entry: { date: string; progress: number; disbursed: number; achieved?: number; note?: string },
  ) => void;
  resetToMock: () => void;
  importData: (data: PlanData, mode: ImportMode) => void;
  checkTtl: () => void;
}

/** meta ของ envelope ปัจจุบัน (createdAt/expiresAt) อยู่นอก store เพราะไม่ต้อง trigger re-render */
let envelopeMeta: { createdAt: number; expiresAt: number } | null = null;

function toPlanData(projects: Project[], strategies: Strategy[]): PlanData {
  return { version: 1, projects, strategies };
}

export const usePlan = create<PlanStore>((set, get) => {
  /** บันทึกสถานะปัจจุบันลง localStorage คืน expiresAt ใหม่ (หรือ null ถ้าเขียนไม่ได้) */
  const persist = (): number | null => {
    const { projects, strategies } = get();
    const now = Date.now();
    const envelope = buildEnvelope(toPlanData(projects, strategies), now, envelopeMeta);
    if (writeEnvelope(envelope)) {
      envelopeMeta = { createdAt: envelope.createdAt, expiresAt: envelope.expiresAt };
      return envelope.expiresAt;
    }
    set({
      storageWarning:
        'ไม่สามารถบันทึกลง localStorage ได้ (พื้นที่เต็มหรือเบราว์เซอร์ไม่อนุญาต) ข้อมูลจะอยู่เฉพาะช่วงที่เปิดหน้านี้',
    });
    return null;
  };

  const applyData = (data: PlanData, persistIt: boolean) => {
    if (persistIt) {
      const previous = envelopeMeta;
      envelopeMeta = null; // ให้เริ่มนับ createdAt ใหม่เสมอเมื่อเปลี่ยนชุดข้อมูลทั้งชุด
      set({ projects: data.projects, strategies: data.strategies });
      const expiresAt = persist();
      if (expiresAt === null) envelopeMeta = previous; // คง meta เดิมถ้าเขียนไม่สำเร็จ
      set({ expiresAt });
    } else {
      set({ projects: data.projects, strategies: data.strategies });
    }
  };

  const useMock = () => {
    const mock = createMockData();
    set({ projects: mock.projects, strategies: mock.strategies, expiresAt: null });
  };

  return {
    hydrated: false,
    projects: [],
    strategies: [],
    fiscalYear: DEFAULT_FISCAL_YEAR,
    expiresAt: null,
    storageWarning: null,

    hydrate: () => {
      if (get().hydrated) return;
      const now = Date.now();

      if (!isStorageAvailable()) {
        useMock();
        set({
          hydrated: true,
          storageWarning:
            'เบราว์เซอร์ของคุณไม่อนุญาตให้ใช้ localStorage ระบบจะทำงานแบบ in-memory ข้อมูลจะหายเมื่อปิดหน้านี้',
        });
        toast.warning('localStorage ใช้ไม่ได้ ทำงานแบบ in-memory แทน');
        return;
      }

      const result = loadEnvelope(now);
      switch (result.status) {
        case 'ok': {
          envelopeMeta = { createdAt: result.envelope!.createdAt, expiresAt: result.envelope!.expiresAt };
          set({
            projects: result.envelope!.data.projects,
            strategies: result.envelope!.data.strategies,
            expiresAt: result.envelope!.expiresAt,
            hydrated: true,
          });
          break;
        }
        case 'expired': {
          clearStorage();
          envelopeMeta = null;
          useMock();
          set({ hydrated: true });
          toast.info('ข้อมูลในเครื่องหมดอายุการใช้งาน ระบบจึงโหลดข้อมูลตั้งต้นใหม่ให้อัตโนมัติ');
          break;
        }
        case 'corrupt': {
          clearStorage();
          envelopeMeta = null;
          useMock();
          set({ hydrated: true });
          toast.error('ข้อมูลที่เก็บไว้ในเครื่องเสียหาย จึงล้างและโหลดข้อมูลตั้งต้นแทน');
          break;
        }
        case 'invalid': {
          clearStorage();
          envelopeMeta = null;
          useMock();
          set({ hydrated: true });
          toast.error('ข้อมูลที่เก็บไว้เป็นเวอร์ชันที่ไม่รองรับ จึงล้างและโหลดข้อมูลตั้งต้นแทน');
          break;
        }
        default: {
          useMock();
          set({ hydrated: true });
        }
      }
    },

    setFiscalYear: (fy) => set({ fiscalYear: fy }),

    addProject: (input) => {
      const now = Date.now();
      const project: Project = {
        ...input,
        id: newId(),
        createdAt: now,
        updatedAt: now,
        updates: input.updates ?? [],
      };
      set({ projects: [...get().projects, project] });
      const expiresAt = persist();
      if (expiresAt) set({ expiresAt });
      toast.success('เพิ่มโครงการใหม่แล้ว');
      return project.id;
    },

    updateProject: (id, patch) => {
      set({
        projects: get().projects.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p)),
      });
      const expiresAt = persist();
      if (expiresAt) set({ expiresAt });
      toast.success('บันทึกการแก้ไขแล้ว');
    },

    deleteProject: (id) => {
      set({ projects: get().projects.filter((p) => p.id !== id) });
      const expiresAt = persist();
      if (expiresAt) set({ expiresAt });
      toast.success('ลบโครงการแล้ว');
    },

    addProgressUpdate: (id, entry) => {
      const record: ProgressEntry = { ...entry, id: newId() };
      let overBudget = 0;
      set({
        projects: get().projects.map((p) => {
          if (p.id !== id) return p;
          if (entry.disbursed > p.budget) overBudget = entry.disbursed - p.budget;
          return {
            ...p,
            progress: entry.progress,
            disbursed: entry.disbursed,
            indicator: entry.achieved !== undefined ? { ...p.indicator, achieved: entry.achieved } : p.indicator,
            updates: [...p.updates, record],
            updatedAt: Date.now(),
          };
        }),
      });
      const expiresAt = persist();
      if (expiresAt) set({ expiresAt });
      toast.success(`บันทึกการอัปเดต ${formatThaiDate(entry.date)} แล้ว`);
      if (overBudget > 0) {
        toast.warning(`ยอดเบิกจ่ายเกินงบประมาณ ${formatBaht(overBudget)} โปรดตรวจสอบ/ขออนุมัติปรับแผน`);
      }
    },

    resetToMock: () => {
      clearStorage();
      envelopeMeta = null;
      useMock();
      toast.success('รีเซ็ตเป็นข้อมูลตั้งต้นแล้ว');
    },

    importData: (data, mode) => {
      if (mode === 'replace') {
        applyData(data, true);
        toast.success('นำเข้าข้อมูลสำเร็จ (แทนที่ทั้งหมด)');
      } else {
        const merged = mergePlanData(toPlanData(get().projects, get().strategies), data);
        applyData(merged, true);
        toast.success('นำเข้าข้อมูลสำเร็จ (รวมข้อมูล)');
      }
    },

    checkTtl: () => {
      if (!get().hydrated) return;
      if (envelopeMeta && Date.now() >= envelopeMeta.expiresAt) {
        clearStorage();
        envelopeMeta = null;
        useMock();
        toast.info('ข้อมูลในเครื่องหมดอายุการใช้งาน ระบบจึงโหลดข้อมูลตั้งต้นใหม่');
      }
    },
  };
});

/** เวลาที่เหลือจนหมดอายุ (มิลลิวินาที) */
export function ttlRemainingMs(expiresAt: number | null): number | null {
  if (expiresAt === null) return null;
  return Math.max(0, expiresAt - Date.now());
}

export const TTL_MS = STORAGE_TTL_MS;
export type { StoredEnvelope };
