'use client';

import { useMemo, useState } from 'react';
import { CalendarRange, Printer } from 'lucide-react';
import { usePlan } from '@/store/plan';
import { intersectsFiscalYear, type GanttView } from '@/lib/gantt';
import { computeStatus, type ProjectStatus } from '@/lib/status';
import { todayDate } from '@/lib/format';
import GanttChart from '@/components/GanttChart';
import { PageSkeleton, EmptyState } from '@/components/PageParts';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { statusTextLabel } from '@/components/StatusBadge';
import { FISCAL_YEARS } from '@/config/defaults';
import { cn } from '@/lib/utils';

const VIEWS: { value: GanttView; label: string }[] = [
  { value: 'month', label: 'รายเดือน' },
  { value: 'quarter', label: 'รายไตรมาส' },
];

const STATUS_OPTIONS: { value: ProjectStatus | ''; label: string }[] = [
  { value: '', label: 'ทุกสถานะ' },
  { value: 'onTrack', label: 'ตามแผน' },
  { value: 'atRisk', label: 'เสี่ยงล่าช้า' },
  { value: 'late', label: 'ล่าช้า' },
  { value: 'done', label: 'เสร็จสิ้น' },
];

export default function GanttPage() {
  const hydrated = usePlan((s) => s.hydrated);
  const projects = usePlan((s) => s.projects);
  const strategies = usePlan((s) => s.strategies);
  const fiscalYear = usePlan((s) => s.fiscalYear);
  const setFiscalYear = usePlan((s) => s.setFiscalYear);

  const [view, setView] = useState<GanttView>('month');
  const [strategyFilter, setStrategyFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | ''>('');

  const today = useMemo(() => todayDate(), []);

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (p.fiscalYear !== fiscalYear && !intersectsFiscalYear(p.startDate, p.endDate, fiscalYear)) return false;
      if (strategyFilter && p.strategyId !== strategyFilter) return false;
      return true;
    });
  }, [projects, fiscalYear, strategyFilter, statusFilter]);

  const statusFiltered = useMemo(
    () =>
      filtered.filter((p) => {
        if (!statusFilter) return true;
        return computeStatus(p, today) === statusFilter;
      }),
    [filtered, statusFilter, today],
  );

  if (!hydrated) return <PageSkeleton />;

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">แผนภูมิ Gantt ความคืบหน้าโครงการ</h1>
          <p className="text-sm text-muted-foreground">
            ปีงบประมาณ {fiscalYear} (1 ต.ค. {fiscalYear - 1} – 30 ก.ย. {fiscalYear}) • แสดง {statusFiltered.length} โครงการ
          </p>
        </div>
        <Button variant="outline" onClick={() => window.print()} aria-label="พิมพ์ Gantt Chart">
          <Printer className="h-4 w-4" aria-hidden />
          พิมพ์
        </Button>
      </div>

      {/* ตัวควบคุม */}
      <div className="no-print flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-3">
        <div className="space-y-1">
          <Label>มุมมอง</Label>
          <div className="flex overflow-hidden rounded-md border border-border" role="group" aria-label="เลือกมุมมอง Gantt">
            {VIEWS.map((v) => (
              <button
                key={v.value}
                type="button"
                onClick={() => setView(v.value)}
                aria-pressed={view === v.value}
                className={cn(
                  'px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:z-10',
                  view === v.value
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card text-muted-foreground hover:bg-accent',
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        <div className="w-40 space-y-1">
          <Label htmlFor="fy-select">ปีงบประมาณ</Label>
          <Select id="fy-select" value={fiscalYear} onChange={(e) => setFiscalYear(Number(e.target.value))}>
            {FISCAL_YEARS.map((fy) => (
              <option key={fy} value={fy}>
                {fy}
              </option>
            ))}
          </Select>
        </div>

        <div className="w-56 space-y-1">
          <Label htmlFor="strategy-filter">ยุทธศาสตร์</Label>
          <Select id="strategy-filter" value={strategyFilter} onChange={(e) => setStrategyFilter(e.target.value)}>
            <option value="">ทุกยุทธศาสตร์</option>
            {strategies.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="w-36 space-y-1">
          <Label htmlFor="status-filter">สถานะ</Label>
          <Select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ProjectStatus | '')}
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {statusFiltered.length === 0 ? (
        <EmptyState
          icon={CalendarRange}
          title="ไม่มีโครงการที่ตรงกับเงื่อนไข"
          description="ลองเปลี่ยนปีงบประมาณ/ยุทธศาสตร์/สถานะ หรือเพิ่มโครงการใหม่ในปีงบประมาณนี้"
        />
      ) : (
        <GanttChart
          projects={statusFiltered}
          strategies={strategies}
          fiscalYear={fiscalYear}
          view={view}
          today={today}
        />
      )}
    </div>
  );
}
