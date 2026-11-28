'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import {
  CalendarCheck,
  CircleDollarSign,
  FolderKanban,
  Gauge,
  OctagonAlert,
  Plus,
  TrendingDown,
} from 'lucide-react';
import { usePlan } from '@/store/plan';
import { summarize, alertProjects, statusLabel } from '@/lib/report';
import { withStatus, statusDetailText } from '@/lib/status';
import { formatBaht, formatBahtShort, formatPercent, formatThaiDate, todayDate } from '@/lib/format';
import StatCard from '@/components/StatCard';
import StatusBadge from '@/components/StatusBadge';
import BudgetChart from '@/components/BudgetChart';
import StatusPieChart from '@/components/StatusPieChart';
import { PageSkeleton, EmptyState } from '@/components/PageParts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { ProjectStatus } from '@/lib/status';

const STATUS_CHIP_CLASS: Record<ProjectStatus, string> = {
  done: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
  onTrack: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
  atRisk: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  late: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
};

export default function DashboardPage() {
  const hydrated = usePlan((s) => s.hydrated);
  const projects = usePlan((s) => s.projects);
  const strategies = usePlan((s) => s.strategies);
  const fiscalYear = usePlan((s) => s.fiscalYear);

  const today = useMemo(() => todayDate(), []);
  const summary = useMemo(() => summarize({ version: 1, projects, strategies }, today), [projects, strategies, today]);
  const alerts = useMemo(() => alertProjects({ version: 1, projects, strategies }, today), [projects, strategies, today]);

  if (!hydrated) return <PageSkeleton />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">ภาพรวมการดำเนินงาน</h1>
          <p className="text-sm text-muted-foreground">ปีงบประมาณ {fiscalYear} (พ.ศ.) • ข้อมูล ณ {formatThaiDate(today.toISOString().slice(0, 10))}</p>
        </div>
        <Link
          href="/projects/new"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4" aria-hidden />
          เพิ่มโครงการ
        </Link>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="ยังไม่มีโครงการในปีงบประมาณนี้"
          description="เริ่มต้นด้วยการเพิ่มโครงการใหม่ หรือโหลดข้อมูลตั้งต้นจากหน้ารายงาน"
        >
          <Link
            href="/projects/new"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <Plus className="h-4 w-4" aria-hidden /> เพิ่มโครงการแรก
          </Link>
        </EmptyState>
      ) : (
        <>
          {/* การ์ดสรุป */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="โครงการทั้งหมด"
              value={`${summary.totalProjects} โครงการ`}
              sub={`ปีงบประมาณ ${fiscalYear}`}
              icon={FolderKanban}
            >
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(Object.keys(summary.statusCounts) as ProjectStatus[]).map((status) => (
                  <span
                    key={status}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${STATUS_CHIP_CLASS[status]}`}
                    title={statusLabel(status)}
                  >
                    {statusLabel(status)} {summary.statusCounts[status]}
                  </span>
                ))}
              </div>
            </StatCard>
            <StatCard
              title="งบประมาณรวม"
              value={formatBahtShort(summary.totalBudget)}
              sub={formatBaht(summary.totalBudget)}
              icon={CircleDollarSign}
              iconClassName="bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300"
            />
            <StatCard
              title="เบิกจ่ายสะสม"
              value={formatBahtShort(summary.totalDisbursed)}
              sub={`${formatPercent(summary.disbursementPct)} ของงบประมาณรวม`}
              icon={TrendingDown}
              iconClassName="bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
            >
              <Progress
                value={Math.min(100, summary.disbursementPct)}
                className="mt-2"
                colorClassName={summary.disbursementPct > 100 ? 'bg-red-500' : 'bg-amber-500'}
              />
            </StatCard>
            <StatCard
              title="ความคืบหน้าเฉลี่ย (ถ่วงน้ำหนักตามงบ)"
              value={formatPercent(summary.weightedProgress)}
              sub="ถ่วงน้ำหนักด้วยงบประมาณของแต่ละโครงการ"
              icon={Gauge}
              iconClassName="bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
            >
              <Progress value={summary.weightedProgress} className="mt-2" colorClassName="bg-emerald-500" />
            </StatCard>
          </div>

          {/* กราฟ */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <Card className="print-avoid-break">
              <CardHeader>
                <CardTitle className="text-base">งบประมาณแผน vs เบิกจ่าย ตามยุทธศาสตร์</CardTitle>
                <CardDescription>เปรียบเทียบงบประมาณที่ตั้งไว้กับยอดเบิกจ่ายสะสม (ล้านบาท)</CardDescription>
              </CardHeader>
              <CardContent>
                <BudgetChart summary={summary} />
              </CardContent>
            </Card>
            <Card className="print-avoid-break">
              <CardHeader>
                <CardTitle className="text-base">สัดส่วนสถานะโครงการ</CardTitle>
                <CardDescription>คำนวณอัตโนมัติจาก % ความคืบหน้าจริงเทียบ % ที่ควรเป็นตามเวลา</CardDescription>
              </CardHeader>
              <CardContent>
                <StatusPieChart summary={summary} />
              </CardContent>
            </Card>
          </div>

          {/* โครงการที่ต้องเฝ้าระวัง */}
          <Card className="print-avoid-break">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <OctagonAlert className="h-4.5 w-4.5 text-red-600" aria-hidden />
                โครงการล่าช้า / เสี่ยงล่าช้า ({alerts.length} โครงการ)
              </CardTitle>
              <CardDescription>เรียงตามความรุนแรง: ล่าช้ากว่าแผนมากที่สุดขึ้นก่อน</CardDescription>
            </CardHeader>
            <CardContent>
              {alerts.length === 0 ? (
                <p className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
                  <CalendarCheck className="h-4 w-4" aria-hidden />
                  ไม่มีโครงการล่าช้าหรือเสี่ยงล่าช้า ทุกโครงการอยู่ในเกณฑ์ที่ดี
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {alerts.map((item) => (
                    <li key={item.project.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                      <StatusBadge status={item.status} />
                      <Link
                        href={`/projects/${item.project.id}`}
                        className="min-w-0 flex-1 truncate text-sm font-medium hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {item.project.name}
                      </Link>
                      <span className="text-xs text-muted-foreground">
                        {statusDetailText(item)} • คืบหน้า {formatPercent(item.project.progress)} (ควรเป็น {formatPercent(item.expected)})
                      </span>
                      <span className="text-xs text-muted-foreground">
                        สิ้นสุด {formatThaiDate(item.project.endDate)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
