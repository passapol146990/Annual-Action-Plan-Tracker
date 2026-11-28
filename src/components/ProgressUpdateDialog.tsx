'use client';

import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle } from 'lucide-react';
import { progressUpdateFormSchema, type ProgressUpdateFormValues } from '@/lib/schema';
import type { Project } from '@/lib/schema';
import { usePlan } from '@/store/plan';
import { formatBaht, formatPercent, todayISO } from '@/lib/format';
import { expectedProgress } from '@/lib/status';
import { todayDate } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const inputClass = 'bg-background';

/** Dialog อัปเดต % ความคืบหน้า / ยอดเบิกจ่ายสะสม / ค่าตัวชี้วัด พร้อมเตือนเมื่อเบิกเกินงบ */
export default function ProgressUpdateDialog({
  project,
  open,
  onOpenChange,
}: {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const addProgressUpdate = usePlan((s) => s.addProgressUpdate);

  const defaultValues = useMemo<ProgressUpdateFormValues>(
    () => ({
      date: todayISO(),
      progress: project.progress,
      disbursed: project.disbursed,
      achieved: project.indicator.achieved,
      note: '',
    }),
    [project],
  );

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProgressUpdateFormValues>({
    resolver: zodResolver(progressUpdateFormSchema),
    defaultValues,
  });

  useEffect(() => {
    if (open) reset(defaultValues);
  }, [open, defaultValues, reset]);

  const disbursed = watch('disbursed');
  const progress = watch('progress');
  const overBudget = Number(disbursed) > project.budget;
  const expected = expectedProgress(project.startDate, project.endDate, todayDate());

  const onSubmit = (values: ProgressUpdateFormValues) => {
    addProgressUpdate(project.id, {
      date: values.date,
      progress: values.progress,
      disbursed: values.disbursed,
      achieved: values.achieved,
      note: values.note || undefined,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base">อัปเดตความคืบหน้า {project.name}</DialogTitle>
          <DialogDescription>
            งบประมาณ {formatBaht(project.budget)} • % ควรเป็นตามเวลาวันนี้ {formatPercent(expected)}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pu-date">วันที่อัปเดต *</Label>
              <Input id="pu-date" type="date" className={inputClass} {...register('date')} />
              {errors.date && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.date.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pu-progress">% ความคืบหน้า (0–100) *</Label>
              <Input id="pu-progress" type="number" min={0} max={100} step="any" className={inputClass} {...register('progress')} />
              {errors.progress && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.progress.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pu-disbursed">ยอดเบิกจ่ายสะสม (บาท) *</Label>
              <Input id="pu-disbursed" type="number" min={0} step="any" className={inputClass} {...register('disbursed')} />
              {errors.disbursed && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.disbursed.message}</p>}
              <p className="text-[11px] text-muted-foreground">
                = {formatPercent(project.budget > 0 ? (Number(disbursed || 0) / project.budget) * 100 : 0, 1)} ของงบประมาณ
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pu-achieved">ค่าตัวชี้วัดที่ทำได้ *</Label>
              <Input id="pu-achieved" type="number" min={0} step="any" className={inputClass} {...register('achieved')} />
              {errors.achieved && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.achieved.message}</p>}
              <p className="text-[11px] text-muted-foreground">
                เป้าหมาย {project.indicator.target.toLocaleString('th-TH')} {project.indicator.unit}
              </p>
            </div>
          </div>

          {overBudget && (
            <p className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-2.5 text-xs font-medium text-amber-900 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              ยอดเบิกจ่ายเกินงบประมาณ {formatBaht(Number(disbursed) - project.budget)} บันทึกได้ แต่ระบบจะแสดงสถานะ "เบิกเกินงบ" จนกว่าจะปรับแผน
            </p>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="pu-note">หมายเหตุการอัปเดต</Label>
            <Textarea id="pu-note" className={inputClass} placeholder="เช่น เหตุผลความล่าช้า/ความก้าวหน้า (ไม่บังคับ)" {...register('note')} />
            {errors.note && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.note.message}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              ยกเลิก
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'กำลังบันทึก…' : 'บันทึกการอัปเดต'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
