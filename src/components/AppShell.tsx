'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarRange,
  FileText,
  FolderKanban,
  Menu,
  Moon,
  Sun,
  Target,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePlan } from '@/store/plan';
import { summarize } from '@/lib/report';
import { todayDate } from '@/lib/format';
import { AGENCY_NAME } from '@/config/defaults';

const NAV_ITEMS = [
  { href: '/', label: 'ภาพรวม', description: 'สรุปงบประมาณและความคืบหน้า', icon: BarChart3 },
  { href: '/gantt', label: 'Gantt Chart', description: 'ไทม์ไลน์โครงการรายไตรมาส', icon: CalendarRange },
  { href: '/projects', label: 'โครงการ', description: 'จัดการรายการและสถานะ', icon: FolderKanban },
  { href: '/reports', label: 'รายงาน', description: 'ส่งออก PDF, CSV และ JSON', icon: FileText },
];

const THEME_KEY = 'aap-theme';

/** ธีมสว่าง/มืด: เก็บใน localStorage แล้วสลับ class บน <html> */
function useTheme() {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
  }, []);
  const toggle = () => {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
    } catch {
      // localStorage ใช้ไม่ได้ก็ปล่อยผ่าน (ธีมไม่ persist)
    }
    setDark(next);
  };
  return { dark, toggle };
}

const STATUS_META = [
  { key: 'done', label: 'เสร็จสิ้น', dot: 'bg-sky-500' },
  { key: 'onTrack', label: 'ตามแผน', dot: 'bg-emerald-500' },
  { key: 'atRisk', label: 'เสี่ยงล่าช้า', dot: 'bg-amber-500' },
  { key: 'late', label: 'ล่าช้า', dot: 'bg-red-500' },
] as const;

function isActivePath(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

/** เนื้อหา sidebar ใช้ร่วมกันทั้งจอใหญ่ (ติดข้าง) และจอเล็ก (ลิ้นชัก) */
function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const hydrated = usePlan((s) => s.hydrated);
  const projects = usePlan((s) => s.projects);
  const strategies = usePlan((s) => s.strategies);
  const fiscalYear = usePlan((s) => s.fiscalYear);
  const { dark, toggle } = useTheme();

  const overview = useMemo(() => {
    if (!hydrated) return null;
    return summarize({ version: 1, projects, strategies }, todayDate());
  }, [hydrated, projects, strategies]);
  const progress = overview ? Math.round(overview.weightedProgress) : 0;

  return (
    <>
      <div className="flex items-center gap-2.5 px-4 pb-4 pt-5">
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary text-primary-foreground shadow-sm">
          <span className="absolute inset-x-0 bottom-0 h-1/2 bg-black/10" aria-hidden />
          <CalendarRange className="relative h-5 w-5" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-sm font-bold">ติดตามแผนปฏิบัติการ</span>
          <span className="truncate text-[11px] text-muted-foreground">Annual Action Plan Tracker</span>
        </span>
      </div>

      <div className="px-4 pb-4">
        <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/70 px-3 py-2">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Target className="h-3.5 w-3.5" aria-hidden />
            ปีงบประมาณ
          </span>
          <span className="text-sm font-semibold tabular-nums">{hydrated ? fiscalYear : '…'}</span>
        </div>
      </div>

      <nav aria-label="เมนูหลัก" className="flex flex-col gap-1 px-2">
        <p className="px-2 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          เมนูหลัก
        </p>
        {NAV_ITEMS.map(({ href, label, description, icon: Icon }) => {
          const active = isActivePath(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group relative flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-foreground/80 hover:bg-accent hover:text-accent-foreground',
              )}
            >
              <span
                className={cn(
                  'absolute inset-y-2 left-0 w-1 rounded-r-full transition-opacity',
                  active ? 'bg-primary-foreground/70' : 'bg-primary opacity-0 group-hover:opacity-100',
                )}
                aria-hidden
              />
              <Icon className={cn('mt-0.5 h-4.5 w-4.5 shrink-0', active ? '' : 'text-muted-foreground group-hover:text-accent-foreground')} aria-hidden />
              <span className="flex min-w-0 flex-col">
                <span className="text-sm font-semibold leading-tight">{label}</span>
                <span className={cn('mt-0.5 truncate text-[11px]', active ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
                  {description}
                </span>
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-5 px-4">
        <div className="rounded-xl border border-border bg-card p-3 shadow-sm">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold text-muted-foreground">ความคืบหน้ารวม</span>
            <span className="text-lg font-bold tabular-nums text-primary">
              {overview ? progress : 0}
              <span className="ml-0.5 text-xs font-semibold text-muted-foreground">%</span>
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary/70 to-primary transition-[width] duration-500"
              style={{ width: `${overview ? progress : 0}%` }}
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {STATUS_META.map(({ key, label, dot }) => (
              <div key={key} className="flex items-center gap-1.5 rounded-md bg-muted/60 px-2 py-1">
                <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dot)} aria-hidden />
                <span className="truncate text-[11px] text-muted-foreground">{label}</span>
                <span className="ml-auto text-[11px] font-semibold tabular-nums">
                  {overview ? overview.statusCounts[key] : 0}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-[11px] text-muted-foreground">
            <span>โครงการทั้งหมด</span>
            <span className="font-semibold tabular-nums text-foreground">{overview ? overview.totalProjects : 0}</span>
          </div>
        </div>
      </div>

      <div className="mt-auto border-t border-border px-3 py-3">
        <button
          type="button"
          onClick={toggle}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
          {dark ? 'โหมดสว่าง' : 'โหมดมืด'}
        </button>
        <p className="mt-1.5 truncate px-2.5 text-[11px] leading-snug text-muted-foreground/80">{AGENCY_NAME}</p>
      </div>
    </>
  );
}

/** โครงหลักของแอป: sidebar ซ้าย (จอใหญ่) + top bar พร้อมลิ้นชัก (จอเล็ก) */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { dark, toggle } = useTheme();

  // ปิดลิ้นชักเมื่อเปลี่ยนหน้า
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // ล็อกการเลื่อนหน้าเว็บขณะเปิดลิ้นชัก + ปิดด้วย Escape
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const current = NAV_ITEMS.find((item) => isActivePath(pathname, item.href));

  return (
    <div className="flex min-h-screen">
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto border-r border-border bg-card lg:flex thin-scrollbar">
        <SidebarContent />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-card/95 px-3 py-2 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="เปิดเมนู"
            aria-expanded={open}
            className="-ml-1 rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-bold">{current?.label ?? 'ติดตามแผนปฏิบัติการ'}</span>
            <span className="truncate text-[11px] text-muted-foreground">ติดตามแผนปฏิบัติการประจำปี</span>
          </span>
          <button
            type="button"
            onClick={toggle}
            aria-label={dark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
            className="ml-auto rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 sm:px-6 sm:py-6">{children}</main>
      </div>

      {open && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="ปิดเมนู"
            onClick={() => setOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-black/50"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="เมนูหลัก"
            className="drawer-panel absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-border bg-card shadow-xl thin-scrollbar"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="ปิดเมนู"
              className="absolute right-2 top-3 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
