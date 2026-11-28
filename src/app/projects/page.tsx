'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { FolderKanban, Plus, Search } from 'lucide-react';
import { usePlan } from '@/store/plan';
import { withStatus } from '@/lib/status';
import type { ProjectStatus } from '@/lib/status';
import { formatBaht, formatPercent, formatThaiDate, todayDate } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import { PageSkeleton, EmptyState } from '@/components/PageParts';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function ProjectsPage() {
  const hydrated = usePlan((s) => s.hydrated);
  const projects = usePlan((s) => s.projects);
  const strategies = usePlan((s) => s.strategies);
  const fiscalYear = usePlan((s) => s.fiscalYear);

  const [query, setQuery] = useState('');
  const [strategyFilter, setStrategyFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | ''>('');

  const today = useMemo(() => todayDate(), []);

  const items = useMemo(() => {
    return projects
      .filter((p) => p.fiscalYear === fiscalYear)
      .map((p) => withStatus(p, today))
      .filter((item) => {
        if (strategyFilter && item.project.strategyId !== strategyFilter) return false;
        if (statusFilter && item.status !== statusFilter) return false;
        if (query) {
          const q = query.toLowerCase();
          return (
            item.project.name.toLowerCase().includes(q) ||
            item.project.owner.toLowerCase().includes(q) ||
            item.project.department.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort(
        (a, b) =>
          a.project.strategyId.localeCompare(b.project.strategyId) ||
          a.project.startDate.localeCompare(b.project.startDate),
      );
  }, [projects, fiscalYear, strategyFilter, statusFilter, query, today]);

  if (!hydrated) return <PageSkeleton />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">รายการโครงการ</h1>
          <p className="text-sm text-muted-foreground">ปีงบประมาณ {fiscalYear} • พบ {items.length} โครงการ</p>
        </div>
        <Link
          href="/projects/new"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4" aria-hidden />
          เพิ่มโครงการ
        </Link>
      </div>

      {/* ตัวกรอง */}
      <div className="no-print flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-3">
        <div className="min-w-48 flex-1 space-y-1">
          <Label htmlFor="search">ค้นหา</Label>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              id="search"
              className="pl-8 bg-background"
              placeholder="ชื่อโครงการ / ผู้รับผิดชอบ / หน่วยงาน"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
        <div className="w-56 space-y-1">
          <Label htmlFor="p-strategy">ยุทธศาสตร์</Label>
          <Select id="p-strategy" value={strategyFilter} onChange={(e) => setStrategyFilter(e.target.value)}>
            <option value="">ทุกยุทธศาสตร์</option>
            {strategies.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-36 space-y-1">
          <Label htmlFor="p-status">สถานะ</Label>
          <Select
            id="p-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ProjectStatus | '')}
          >
            <option value="">ทุกสถานะ</option>
            <option value="onTrack">ตามแผน</option>
            <option value="atRisk">เสี่ยงล่าช้า</option>
            <option value="late">ล่าช้า</option>
            <option value="done">เสร็จสิ้น</option>
          </Select>
        </div>
      </div>

      {projects.filter((p) => p.fiscalYear === fiscalYear).length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={`ยังไม่มีโครงการในปีงบประมาณ ${fiscalYear}`}
          description="เพิ่มโครงการแรกของคุณ หรือเปลี่ยนปีงบประมาณจากหน้า Gantt"
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Search}
          title="ไม่พบโครงการที่ตรงกับเงื่อนไข"
          description="ลองล้างตัวกรองหรือค้นหาด้วยคำอื่น"
        />
      ) : (
        <div className="rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-56">ชื่อโครงการ</TableHead>
                <TableHead className="min-w-40">ระยะเวลา (พ.ศ.)</TableHead>
                <TableHead className="text-right">งบประมาณ</TableHead>
                <TableHead className="text-right">เบิกจ่าย</TableHead>
                <TableHead className="text-right">คืบหน้า</TableHead>
                <TableHead>สถานะ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => {
                const disbursePct = item.project.budget > 0 ? (item.project.disbursed / item.project.budget) * 100 : 0;
                const over = item.project.disbursed > item.project.budget;
                return (
                  <TableRow key={item.project.id}>
                    <TableCell>
                      <Link
                        href={`/projects/${item.project.id}`}
                        className="font-medium hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {item.project.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.project.owner} • {item.project.department}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs">
                      {formatThaiDate(item.project.startDate)} – {formatThaiDate(item.project.endDate)}
                    </TableCell>
                    <TableCell className="text-right text-xs">{formatBaht(item.project.budget)}</TableCell>
                    <TableCell className="text-right text-xs">
                      {formatBaht(item.project.disbursed)}
                      <span className={`block text-[11px] ${over ? 'font-bold text-red-600 dark:text-red-400' : 'text-muted-foreground'}`}>
                        {formatPercent(disbursePct)}
                        {over && ' (เกินงบ!)'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-xs">
                      {formatPercent(item.project.progress)}
                      <span className="block text-[11px] text-muted-foreground">ควรเป็น {formatPercent(item.expected)}</span>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={item.status} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <p className="no-print text-xs text-muted-foreground">
        เคล็ดลับ: คลิกชื่อโครงการเพื่อดูรายละเอียด อัปเดตความคืบหน้า/เบิกจ่าย และดูประวัติการอัปเดต •{' '}
        <Link
          href="/reports"
          className="font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          จัดการข้อมูล/สำรองข้อมูลที่หน้ารายงาน
        </Link>
      </p>
    </div>
  );
}
