import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** สถานะว่าง (ไม่มีข้อมูล/ไม่มีผลลัพธ์จากการกรอง) */
export function EmptyState({
  title,
  description,
  icon: Icon,
  className,
  children,
}: {
  title: string;
  description?: string;
  icon: React.ComponentType<{ className?: string }>;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-10 text-center', className)}>
      <Icon className="h-10 w-10 text-muted-foreground/60" aria-hidden />
      <p className="mt-3 font-semibold">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

/** Loading state มาตรฐานของหน้า (แสดงระหว่างรอ hydration) */
export function PageSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="กำลังโหลดข้อมูล">
      <Skeleton className="h-8 w-64" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-72 w-full" />
      <span className="sr-only">กำลังโหลดข้อมูลจากเบราว์เซอร์…</span>
    </div>
  );
}
