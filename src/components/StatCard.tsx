import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export default function StatCard({
  title,
  value,
  sub,
  icon: Icon,
  iconClassName = 'bg-primary/10 text-primary',
  children,
}: {
  title: string;
  value: string;
  sub?: string;
  icon: LucideIcon;
  iconClassName?: string;
  children?: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex items-start gap-3 p-4 sm:p-5">
        <span className={cn('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', iconClassName)}>
          <Icon className="h-4.5 w-4.5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground sm:text-sm">{title}</p>
          <p className="mt-1 truncate text-lg font-bold sm:text-xl" title={value}>
            {value}
          </p>
          {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
          {children}
        </div>
      </CardContent>
    </Card>
  );
}
