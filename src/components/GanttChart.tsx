'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, CalendarDays, Wallet } from 'lucide-react';
import {
  columnLabels,
  computeBar,
  todayPosition,
  totalColumns,
  type GanttView,
} from '@/lib/gantt';
import type { Project, Strategy } from '@/lib/schema';
import { withStatus, type ProjectWithStatus } from '@/lib/status';
import { formatBahtShort, formatBaht, formatPercent, formatThaiDate } from '@/lib/format';
import StatusBadge, { statusTextLabel } from '@/components/StatusBadge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

const BAR_COLORS: Record<string, { bg: string; fill: string }> = {
  onTrack: { bg: 'bg-emerald-500/25 border-emerald-500', fill: 'bg-emerald-600' },
  atRisk: { bg: 'bg-amber-500/25 border-amber-500', fill: 'bg-amber-600' },
  late: { bg: 'bg-red-500/25 border-red-500', fill: 'bg-red-600' },
  done: { bg: 'bg-sky-500/25 border-sky-500', fill: 'bg-sky-600' },
};

const NAME_COL = 'w-40 sm:w-56 md:w-64 shrink-0';
const NAME_COL_GRID = 'grid-cols-[10rem_1fr] sm:grid-cols-[14rem_1fr] md:grid-cols-[16rem_1fr]';

interface GanttChartProps {
  projects: Project[];
  strategies: Strategy[];
  fiscalYear: number;
  view: GanttView;
  today: Date;
}

/** Gantt Chart เขียนเองด้วย CSS Grid + absolute positioning (ไม่ใช้ไลบรารีสำเร็จรูป)
 *  - กลุ่มตามยุทธศาสตร์, สีตามสถานะ, % คืบหน้าในแท่ง, เส้น "วันนี้", Tooltip, คลิกเปิดรายละเอียด
 *  - เลื่อนแนวนอนบนมือถือ (overflow-x-auto), ตัดขอบโครงการที่เลยช่วงปีงบประมาณ */
export default function GanttChart({ projects, strategies, fiscalYear, view, today }: GanttChartProps) {
  const [selected, setSelected] = useState<ProjectWithStatus<Project> | null>(null);
  const cols = totalColumns(view);
  const labels = columnLabels(view);
  const todayPos = todayPosition(fiscalYear, view, today);

  const rows = useMemo(
    () =>
      projects
        .map((p) => withStatus(p, today))
        .sort((a, b) => a.project.startDate.localeCompare(b.project.startDate)),
    [projects, today],
  );

  const grouped = useMemo(
    () =>
      strategies
        .map((s) => ({ strategy: s, items: rows.filter((r) => r.project.strategyId === s.id) }))
        .filter((g) => g.items.length > 0),
    [strategies, rows],
  );

  const rowComponent = (item: ProjectWithStatus<Project>) => {
    const bar = computeBar(item.project.startDate, item.project.endDate, fiscalYear, view);
    if (!bar) return null;
    const colors = BAR_COLORS[item.status];
    const leftPct = (bar.left / cols) * 100;
    const widthPct = (bar.width / cols) * 100;
    const showLabelInside = widthPct >= 9;
    return (
      <div key={item.project.id} className={cn('grid items-stretch border-t border-border/70', NAME_COL_GRID)}>
        <div className="flex items-center gap-2 px-2 py-1.5">
          <span
            className={cn('h-2.5 w-2.5 shrink-0 rounded-full border', colors.bg, colors.fill)}
            aria-hidden
          />
          <button
            type="button"
            className="line-clamp-2 text-left text-xs font-medium leading-snug hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
            onClick={() => setSelected(item)}
            aria-label={`รายละเอียดโครงการ ${item.project.name}`}
          >
            {item.project.name}
          </button>
        </div>
        <div className="relative h-11 border-l border-border">
          {/* พื้นหลังคอลัมน์ */}
          <div
            className="absolute inset-0 grid"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
            aria-hidden
          >
            {Array.from({ length: cols }).map((_, i) => (
              <div key={i} className="border-r border-border/50" />
            ))}
          </div>
          {/* เส้น "วันนี้" */}
          {todayPos !== null && (
            <div
              className="absolute top-0 z-10 h-full w-0.5 bg-red-500/80"
              style={{ left: `calc(${(todayPos / cols) * 100}% - 1px)` }}
              aria-hidden
            />
          )}
          {/* แท่งโครงการ + tooltip */}
          <div
            className="group absolute inset-y-1.5 z-20"
            style={{ left: `${leftPct}%`, width: `${widthPct}%`, minWidth: 8 }}
          >
            <button
              type="button"
              onClick={() => setSelected(item)}
              aria-label={`${item.project.name}, ${statusTextLabel(item.status)}, ความคืบหน้า ${item.project.progress}%, เริ่ม ${formatThaiDate(item.project.startDate)} สิ้นสุด ${formatThaiDate(item.project.endDate)}`}
              className={cn(
                'relative h-full w-full cursor-pointer rounded border-y border-l overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                colors.bg,
                bar.clippedEnd ? 'rounded-r-none border-r-0' : 'rounded-r border-r',
              )}
            >
              <div
                className={cn('absolute inset-y-0 left-0 opacity-90', colors.fill)}
                style={{ width: `${item.project.progress}%` }}
                aria-hidden
              />
              {showLabelInside && (
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white drop-shadow">
                  {item.project.progress}%
                </span>
              )}
            </button>
            {!showLabelInside && (
              <span className="absolute inset-y-0 left-full ml-1 hidden items-center text-[10px] font-semibold text-muted-foreground sm:flex">
                {item.project.progress}%
              </span>
            )}
            {/* Tooltip */}
            <div className="gantt-tooltip invisible left-0 bottom-full mb-1 max-w-md rounded-lg border border-border bg-card p-2.5 text-left opacity-0 shadow-xl transition-opacity group-hover:visible group-hover:opacity-100">
              <p className="text-xs font-bold">{item.project.name}</p>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                <CalendarDays className="h-3 w-3" aria-hidden />
                {formatThaiDate(item.project.startDate)} – {formatThaiDate(item.project.endDate)}
                <span className="text-border">|</span>
                {formatBahtShort(item.project.budget)}
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <Progress value={item.project.progress} markerValue={item.expected} className="h-1.5" />
                <span className="text-[11px] font-semibold">{formatPercent(item.project.progress)}</span>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                ควรเป็นตามเวลา {formatPercent(item.expected)} • เบิกจ่าย {formatPercent(item.project.budget > 0 ? (item.project.disbursed / item.project.budget) * 100 : 0)}
                {bar.clippedStart && ' • เริ่มก่อนปีงบที่เลือก'}
                {bar.clippedEnd && ' • จบหลังปีงบที่เลือก'}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="overflow-x-auto thin-scrollbar print-full rounded-xl border border-border bg-card">
        <div className="min-w-[720px]">
          {/* แถวหัวตาราง */}
          <div className={cn('grid border-b border-border bg-muted/60', NAME_COL_GRID)}>
            <div className="flex items-center px-2 py-2 text-xs font-semibold text-muted-foreground">
              โครงการ ({rows.length})
            </div>
            <div
              className="grid border-l border-border"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
            >
              {labels.map((label, i) => (
                <div
                  key={label}
                  className="relative border-r border-border/60 px-1 py-2 text-center text-[11px] font-semibold text-muted-foreground"
                >
                  {view === 'month' ? (
                    <span>
                      {label}
                      <span className="block text-[9px] font-normal opacity-70">
                        {fiscalMonthYearLabel(fiscalYear, i)}
                      </span>
                    </span>
                  ) : (
                    label
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* กลุ่มยุทธศาสตร์ */}
          {grouped.map(({ strategy, items }) => (
            <div key={strategy.id}>
              <div className="border-t border-border bg-secondary/60 px-2 py-1.5">
                <p className="text-xs font-bold">{strategy.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {items.length} โครงการ • งบประมาณ {formatBahtShort(items.reduce((s, i) => s + i.project.budget, 0))}
                </p>
              </div>
              {items.map(rowComponent)}
            </div>
          ))}

          {/* แถวหมายเหตุเส้นวันนี้ */}
          {todayPos !== null && (
            <div className={cn('grid border-t border-border bg-muted/40', NAME_COL_GRID)}>
              <div className="flex items-center gap-1.5 px-2 py-1.5 text-[11px] text-muted-foreground">
                <span className="inline-block h-0.5 w-4 bg-red-500" aria-hidden /> วันนี้
              </div>
              <div className="border-l border-border/50" />
            </div>
          )}
        </div>
      </div>

      {/* คำอธิบายสี */}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        {Object.entries(BAR_COLORS).map(([status, c]) => (
          <span key={status} className="inline-flex items-center gap-1">
            <span className={cn('h-3 w-5 rounded border', c.bg, c.fill.replace('600', '500/50'))} aria-hidden />
            {statusTextLabel(status as ProjectWithStatus<Project>['status'])}
          </span>
        ))}
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-3 w-0.5 bg-red-500" aria-hidden /> เส้นวันนี้
        </span>
        <span className="inline-flex items-center gap-1">
          <ArrowLeftRight className="h-3 w-3" aria-hidden /> แท่งตัดขอบ = เริ่มก่อน/จบหลังปีงบประมาณที่เลือก
        </span>
        <span>คลิกแท่งหรือชื่อเพื่อดูรายละเอียด • เลื่อนแนวนอนเพื่อดูทั้งปีงบประมาณ</span>
      </div>

      {/* Dialog รายละเอียด */}
      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base">{selected.project.name}</DialogTitle>
                <DialogDescription className="flex items-center gap-2 pt-1">
                  <StatusBadge status={selected.status} />
                  <span>{statusTextLabel(selected.status)}</span>
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2 text-sm">
                <p>
                  <span className="text-muted-foreground">ระยะเวลา: </span>
                  {formatThaiDate(selected.project.startDate)} – {formatThaiDate(selected.project.endDate)} (พ.ศ.)
                </p>
                <p>
                  <span className="text-muted-foreground">ผู้รับผิดชอบ: </span>
                  {selected.project.owner} • {selected.project.department}
                </p>
                <p className="flex items-center gap-1">
                  <Wallet className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                  <span className="text-muted-foreground">งบประมาณ: </span>
                  {formatBaht(selected.project.budget)} • เบิกจ่ายแล้ว {formatBaht(selected.project.disbursed)}
                </p>
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      ความคืบหน้า {formatPercent(selected.project.progress)} (ควรเป็น {formatPercent(selected.expected)})
                    </span>
                    <span className="text-muted-foreground">
                      เบิกจ่าย{' '}
                      {formatPercent(
                        selected.project.budget > 0 ? (selected.project.disbursed / selected.project.budget) * 100 : 0,
                      )}
                    </span>
                  </div>
                  <Progress value={selected.project.progress} markerValue={selected.expected} />
                </div>
                {selected.project.note && (
                  <p className="rounded-md bg-muted p-2 text-xs text-muted-foreground">{selected.project.note}</p>
                )}
              </div>
              <Link
                href={`/projects/${selected.project.id}`}
                onClick={() => setSelected(null)}
                className="inline-flex w-full items-center justify-center rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                เปิดหน้าโครงการเพื่ออัปเดตความคืบหน้า →
              </Link>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** ปี พ.ศ. ของแต่ละเดือนในหัวตาราง (ต.ค.–ธ.ค. = ปีงบ−1, ม.ค.–ก.ย. = ปีงบ) */
function fiscalMonthYearLabel(fy: number, monthIndex: number): string {
  const be = monthIndex <= 2 ? fy - 1 : fy;
  return `${be}`;
}
