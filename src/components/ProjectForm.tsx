'use client';

import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Save } from 'lucide-react';
import { projectFormSchema, type ProjectFormValues } from '@/lib/schema';
import type { Project } from '@/lib/schema';
import { usePlan } from '@/store/plan';
import { fiscalYearRange, formatThaiDate, todayISO, toISODate } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const inputClass = 'bg-background';

export default function ProjectForm({ project }: { project?: Project }) {
  const router = useRouter();
  const strategies = usePlan((s) => s.strategies);
  const storeFiscalYear = usePlan((s) => s.fiscalYear);
  const addProject = usePlan((s) => s.addProject);
  const updateProject = usePlan((s) => s.updateProject);

  const fiscalYear = project?.fiscalYear ?? storeFiscalYear;

  const defaultValues: ProjectFormValues = useMemo(
    () =>
      project
        ? {
            name: project.name,
            strategyId: project.strategyId,
            indicatorName: project.indicator.name,
            indicatorUnit: project.indicator.unit,
            indicatorTarget: project.indicator.target,
            indicatorAchieved: project.indicator.achieved,
            budget: project.budget,
            owner: project.owner,
            department: project.department,
            startDate: project.startDate,
            endDate: project.endDate,
            note: project.note ?? '',
          }
        : {
            name: '',
            strategyId: '',
            indicatorName: '',
            indicatorUnit: '',
            indicatorTarget: 0,
            indicatorAchieved: 0,
            budget: 0,
            owner: '',
            department: '',
            startDate: todayISO(),
            endDate: todayISO(),
            note: '',
          },
    [project],
  );

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues,
  });

  const startDate = watch('startDate');
  const endDate = watch('endDate');

  // เตือน (ไม่บังคับ) เมื่อวันที่อยู่นอกช่วงปีงบประมาณที่เลือก
  const range = fiscalYearRange(fiscalYear);
  const outOfFy =
    (startDate && (startDate < toISODate(range.start) || startDate > toISODate(range.end))) ||
    (endDate && (endDate < toISODate(range.start) || endDate > toISODate(range.end)));

  const onSubmit = (values: ProjectFormValues) => {
    const payload = {
      fiscalYear,
      name: values.name,
      strategyId: values.strategyId,
      indicator: {
        name: values.indicatorName,
        unit: values.indicatorUnit,
        target: values.indicatorTarget,
        achieved: values.indicatorAchieved,
      },
      budget: values.budget,
      owner: values.owner,
      department: values.department,
      startDate: values.startDate,
      endDate: values.endDate,
      note: values.note || '',
    };
    if (project) {
      updateProject(project.id, payload);
      router.push(`/projects/${project.id}`);
    } else {
      const id = addProject({ ...payload, progress: 0, disbursed: 0, updates: [] });
      router.push(`/projects/${id}`);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">ข้อมูลโครงการ</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">ชื่อโครงการ *</Label>
            <Input id="name" className={inputClass} placeholder="เช่น ยกระดับระบบงานหน้าเคาน์เตอร์" {...register('name')} />
            {errors.name && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="strategyId">ยุทธศาสตร์ *</Label>
            <Select id="strategyId" className={inputClass} {...register('strategyId')}>
              <option value="">เลือกยุทธศาสตร์</option>
              {strategies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            {errors.strategyId && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.strategyId.message}</p>}
          </div>

          <fieldset className="space-y-3 rounded-lg border border-border p-3 sm:p-4">
            <legend className="px-1 text-sm font-semibold">ตัวชี้วัดของโครงการ</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="indicatorName">ชื่อตัวชี้วัด *</Label>
                <Input id="indicatorName" className={inputClass} placeholder="เช่น จำนวนหน่วยงานที่ใช้ระบบ" {...register('indicatorName')} />
                {errors.indicatorName && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.indicatorName.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="indicatorUnit">หน่วย *</Label>
                <Input id="indicatorUnit" className={inputClass} placeholder="เช่น หน่วยงาน / คน / ราย" {...register('indicatorUnit')} />
                {errors.indicatorUnit && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.indicatorUnit.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="indicatorTarget">ค่าเป้าหมาย *</Label>
                <Input id="indicatorTarget" type="number" min={0} step="any" className={inputClass} {...register('indicatorTarget')} />
                {errors.indicatorTarget && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.indicatorTarget.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="indicatorAchieved">ค่าที่ทำได้ (ปัจจุบัน)</Label>
                <Input id="indicatorAchieved" type="number" min={0} step="any" className={inputClass} {...register('indicatorAchieved')} />
                {errors.indicatorAchieved && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.indicatorAchieved.message}</p>}
              </div>
            </div>
          </fieldset>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="budget">งบประมาณ (บาท) *</Label>
              <Input id="budget" type="number" min={0} step="any" className={inputClass} placeholder="เช่น 1200000" {...register('budget')} />
              {errors.budget && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.budget.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="owner">ผู้รับผิดชอบ *</Label>
              <Input id="owner" className={inputClass} placeholder="ชื่อ-นามสกุล" {...register('owner')} />
              {errors.owner && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.owner.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="department">หน่วยงาน *</Label>
              <Input id="department" className={inputClass} placeholder="เช่น กองแผนงานและงบประมาณ" {...register('department')} />
              {errors.department && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.department.message}</p>}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="startDate">วันที่เริ่มต้น *</Label>
              <Input id="startDate" type="date" className={inputClass} {...register('startDate')} />
              {errors.startDate && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.startDate.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endDate">วันที่สิ้นสุด *</Label>
              <Input id="endDate" type="date" className={inputClass} {...register('endDate')} />
              {errors.endDate && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.endDate.message}</p>}
            </div>
          </div>

          {outOfFy && (
            <p className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              วันที่ที่เลือกอยู่นอกช่วงปีงบประมาณ {fiscalYear} (พ.ศ.) ซึ่งเริ่ม {formatThaiDate(toISODate(range.start))} ถึง {formatThaiDate(toISODate(range.end))} บันทึกได้ แต่โครงการอาจไม่แสดงใน Gantt ของปีงบนี้
            </p>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="note">หมายเหตุ</Label>
            <Textarea id="note" className={inputClass} placeholder="เช่น ปัจจัยเสี่ยง/การปรับแผน (ไม่บังคับ)" {...register('note')} />
            {errors.note && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.note.message}</p>}
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
          ยกเลิก
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          <Save className="h-4 w-4" aria-hidden />
          {isSubmitting ? 'กำลังบันทึก…' : project ? 'บันทึกการแก้ไข' : 'บันทึกโครงการใหม่'}
        </Button>
      </div>
    </form>
  );
}
