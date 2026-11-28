import { AlertTriangle, BadgeCheck, CircleCheck, OctagonAlert } from 'lucide-react';
import type { ProjectStatus } from '@/lib/status';
import { cn } from '@/lib/utils';

/** สถานะไม่พึ่งสีอย่างเดียว มีทั้งไอคอนและข้อความกำกับ (accessibility) */
const STATUS_META: Record<ProjectStatus, { label: string; icon: React.ComponentType<{ className?: string }>; className: string }> = {
  done: {
    label: 'เสร็จสิ้น',
    icon: BadgeCheck,
    className: 'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950 dark:text-sky-200 dark:border-sky-800',
  },
  onTrack: {
    label: 'ตามแผน',
    icon: CircleCheck,
    className: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800',
  },
  atRisk: {
    label: 'เสี่ยงล่าช้า',
    icon: AlertTriangle,
    className: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-800',
  },
  late: {
    label: 'ล่าช้า',
    icon: OctagonAlert,
    className: 'bg-red-100 text-red-900 border-red-300 dark:bg-red-950 dark:text-red-200 dark:border-red-800',
  },
};

export function statusTextLabel(status: ProjectStatus): string {
  return STATUS_META[status].label;
}

export default function StatusBadge({ status, className }: { status: ProjectStatus; className?: string }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold',
        meta.className,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {meta.label}
    </span>
  );
}
