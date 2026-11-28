'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  Pencil,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { usePlan } from '@/store/plan';
import { withStatus, statusDetailText } from '@/lib/status';
import { formatBaht, formatPercent, formatThaiDate, formatThaiDateFromDate, todayDate } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import ProgressUpdateDialog from '@/components/ProgressUpdateDialog';
import ConfirmDialog from '@/components/ConfirmDialog';
import { PageSkeleton, EmptyState } from '@/components/PageParts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-1.5 sm:flex-row sm:items-baseline sm:gap-3">
      <span className="w-36 shrink-0 text-xs font-medium text-muted-foreground">{label}</span>
      <span className="text-sm">{value}</span>
    </div>
  );
}

export default function ProjectDetailPage() {
  const hydrated = usePlan((s) => s.hydrated);
  const projects = usePlan((s) => s.projects);
  const strategies = usePlan((s) => s.strategies);
  const deleteProject = usePlan((s) => s.deleteProject);
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const [updateOpen, setUpdateOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const today = useMemo(() => todayDate(), []);
  const project = projects.find((p) => p.id === params?.id);

  if (!hydrated) return <PageSkeleton />;

  if (!project) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="ไม่พบโครงการ"
        description="โครงการอาจถูกลบไปแล้ว หรืออยู่นอกปีงบประมาณที่เลือก"
      >
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden /> กลับหน้ารายการโครงการ
        </Link>
      </EmptyState>
    );
  }

  const item = withStatus(project, today);
  const strategy = strategies.find((s) => s.id === project.strategyId);
  const disbursePct = project.budget > 0 ? (project.disbursed / project.budget) * 100 : project.disbursed > 0 ? Infinity : 0;
  const overBudget = project.disbursed > project.budget;
  const indicatorPct = project.indicator.target > 0 ? (project.indicator.achieved / project.indicator.target) * 100 : 0;
  const updates = [...project.updates].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-4">
      {/* หัวเรื่อง + ปุ่มจัดการ */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> รายการโครงการ
          </Link>
          <h1 className="mt-1 text-xl font-bold sm:text-2xl">{project.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={item.status} />
            <span className="text-xs text-muted-foreground">{statusDetailText(item)}</span>
          </div>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <Button onClick={() => setUpdateOpen(true)}>
            <TrendingUp className="h-4 w-4" aria-hidden />
            อัปเดตความคืบหน้า
          </Button>
          <Link
            href={`/projects/${project.id}/edit`}
            className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Pencil className="h-4 w-4" aria-hidden />
            แก้ไข
          </Link>
          <Button variant="destructive" onClick={() => setDeleteOpen(true)} aria-label={`ลบโครงการ ${project.name}`}>
            <Trash2 className="h-4 w-4" aria-hidden />
            ลบ
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* ข้อมูลทั่วไป */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardList className="h-4 w-4 text-primary" aria-hidden />
              ข้อมูลโครงการ
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border/60">
            <InfoRow label="ยุทธศาสตร์" value={strategy ? strategy.name : 'ไม่ระบุ'} />
            <InfoRow label="ผู้รับผิดชอบ" value={project.owner} />
            <InfoRow label="หน่วยงานเจ้าของผลงาน" value={project.department} />
            <InfoRow
              label="ระยะเวลาดำเนินงาน"
              value={
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                  {formatThaiDate(project.startDate)} – {formatThaiDate(project.endDate)} (ปีงบ {project.fiscalYear})
                </span>
              }
            />
            <InfoRow
              label="หมายเหตุ"
              value={project.note ? <span className="whitespace-pre-wrap">{project.note}</span> : <span className="text-muted-foreground">ไม่มีหมายเหตุ</span>}
            />
          </CardContent>
        </Card>

        <div className="space-y-3">
          {/* งบประมาณ */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Wallet className="h-4 w-4 text-amber-600" aria-hidden />
                งบประมาณและเบิกจ่าย
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm text-muted-foreground">เบิกจ่ายสะสม</span>
                <span className="text-right text-sm">
                  <strong className="text-base">{formatBaht(project.disbursed)}</strong>
                  <span className="text-muted-foreground"> / {formatBaht(project.budget)}</span>
                </span>
              </div>
              <Progress
                value={Math.min(100, disbursePct === Infinity ? 100 : disbursePct)}
                colorClassName={overBudget ? 'bg-red-500' : 'bg-amber-500'}
              />
              <div className="flex items-center justify-between text-xs">
                <span className={overBudget ? 'font-bold text-red-600 dark:text-red-400' : 'text-muted-foreground'}>
                  {disbursePct === Infinity ? 'ยังไม่มีงบประมาณ' : `เบิกจ่ายแล้ว ${formatPercent(disbursePct)} ของงบประมาณ`}
                  {overBudget && ' (เกินงบประมาณ)!'}
                </span>
                {overBudget && (
                  <span className="rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-semibold text-red-800 dark:bg-red-950 dark:text-red-200">
                    เกินงบ {formatBaht(project.disbursed - project.budget)}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>

          {/* ตัวชี้วัด */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Target className="h-4 w-4 text-sky-600" aria-hidden />
                ตัวชี้วัดของโครงการ
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm">
                <span className="font-medium">{project.indicator.name || 'ไม่ระบุ'}</span>
                {project.indicator.unit && <span className="text-muted-foreground"> (หน่วย: {project.indicator.unit})</span>}
              </p>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="text-muted-foreground">ผลการดำเนินงาน</span>
                <span>
                  <strong>{project.indicator.achieved.toLocaleString('th-TH')}</strong>
                  <span className="text-muted-foreground"> / เป้าหมาย {project.indicator.target.toLocaleString('th-TH')}</span>
                </span>
              </div>
              <Progress value={Math.min(100, indicatorPct)} colorClassName="bg-sky-500" />
              <p className="text-xs text-muted-foreground">ทำได้ {formatPercent(indicatorPct)} ของเป้าหมาย</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ความคืบหน้าเทียบแผน */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">ความคืบหน้าเทียบ % ที่ควรเป็นตามเวลา</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Progress value={project.progress} markerValue={item.expected} colorClassName="bg-emerald-500" />
          <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
            <span>
              คืบหน้าจริง <strong className="text-foreground">{formatPercent(project.progress)}</strong>
            </span>
            <span>
              ควรเป็นตามเวลาวันนี้ ({formatThaiDateFromDate(today)}){' '}
              <strong className="text-foreground">{formatPercent(item.expected)}</strong>
            </span>
            <span className={item.status === 'late' ? 'font-bold text-red-600 dark:text-red-400' : ''}>
              {statusDetailText(item)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* ประวัติการอัปเดต */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">ประวัติการอัปเดตความคืบหน้า ({updates.length} รายการ)</CardTitle>
        </CardHeader>
        <CardContent>
          {updates.length === 0 ? (
            <p className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
              ยังไม่มีประวัติการอัปเดต กดปุ่ม “อัปเดตความคืบหน้า” เพื่อบันทึกครั้งแรก
            </p>
          ) : (
            <ol>
              {updates.map((u, i) => (
                <li key={u.id} className={i < updates.length - 1 ? 'border-b border-border/60' : ''}>
                  <div className="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5">
                    <div className="flex min-w-28 flex-col">
                      <span className="text-sm font-medium">{formatThaiDate(u.date)}</span>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-sm">
                        <span>
                          คืบหน้า <strong>{formatPercent(u.progress)}</strong>
                        </span>
                        <span>
                          เบิกจ่าย <strong>{formatBaht(u.disbursed)}</strong>
                        </span>
                        {u.achieved !== undefined && (
                          <span>
                            ตัวชี้วัด <strong>{u.achieved.toLocaleString('th-TH')}</strong>
                            {project.indicator.unit && ` ${project.indicator.unit}`}
                          </span>
                        )}
                      </div>
                      {u.note && <p className="whitespace-pre-wrap text-xs text-muted-foreground">{u.note}</p>}
                    </div>
                    {i < updates.length - 1 && updates[i + 1] && (
                      <span className="hidden text-xs text-muted-foreground sm:inline">
                        {u.disbursed - updates[i + 1].disbursed >= 0 ? '+' : ''}
                        {formatBaht(u.disbursed - updates[i + 1].disbursed)}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      {/* Dialogs */}
      <ProgressUpdateDialog open={updateOpen} onOpenChange={setUpdateOpen} project={project} />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="ยืนยันการลบโครงการ"
        description={`ต้องการลบ “${project.name}” ใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้`}
        confirmLabel="ลบโครงการ"
        onConfirm={() => {
          deleteProject(project.id);
          router.push('/projects');
        }}
      />
    </div>
  );
}
