import * as React from 'react';
import { cn } from '@/lib/utils';

/** Progress bar แบบเรียบง่าย (ไม่ต้องใช้ radix) */
export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number; // 0..100
  colorClassName?: string;
  markerValue?: number; // เส้น marker (เช่น % ที่ควรเป็นตามเวลา)
  markerClassName?: string;
}

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value, colorClassName = 'bg-primary', markerValue, markerClassName = 'bg-foreground/70', ...props }, ref) => {
    const clamped = Math.min(100, Math.max(0, value ?? 0));
    const marker = markerValue !== undefined ? Math.min(100, Math.max(0, markerValue)) : null;
    return (
      <div
        ref={ref}
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn('relative h-2.5 w-full overflow-hidden rounded-full bg-secondary', className)}
        {...props}
      >
        <div className={cn('h-full rounded-full transition-all', colorClassName)} style={{ width: `${clamped}%` }} />
        {marker !== null && (
          <div
            aria-hidden
            className={cn('absolute top-0 h-full w-0.5', markerClassName)}
            style={{ left: `calc(${marker}% - 1px)` }}
            title="เส้น % ที่ควรเป็นตามเวลา"
          />
        )}
      </div>
    );
  },
);
Progress.displayName = 'Progress';

export { Progress };
