'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, CalendarRange, FileText, FolderKanban, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const NAV_ITEMS = [
  { href: '/', label: 'ภาพรวม', icon: BarChart3 },
  { href: '/gantt', label: 'Gantt Chart', icon: CalendarRange },
  { href: '/projects', label: 'โครงการ', icon: FolderKanban },
  { href: '/reports', label: 'รายงาน', icon: FileText },
];

const THEME_KEY = 'aap-theme';

/** ธีมสว่าง/มืด (nice-to-have): เก็บใน localStorage, สลับ class บน <html> */
export function useTheme() {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
  }, []);
  const toggle = () => {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
    } catch {
      // localStorage ใช้ไม่ได้ก็ปล่อยผ่าน (ธีมไม่ persist)
    }
    setDark(next);
  };
  return { dark, toggle };
}

export default function MainNav() {
  const pathname = usePathname();
  const { dark, toggle } = useTheme();

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="no-print border-b border-border bg-card">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2 sm:px-6 sm:py-3">
        <Link href="/" className="mr-2 flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <CalendarRange className="h-4.5 w-4.5" aria-hidden />
          </span>
          <span className="hidden flex-col leading-tight sm:flex">
            <span className="text-sm font-bold">ติดตามแผนปฏิบัติการประจำปี</span>
            <span className="text-[11px] text-muted-foreground">Annual Action Plan Tracker</span>
          </span>
        </Link>

        <nav aria-label="เมนูหลัก" className="flex flex-1 items-center gap-1 overflow-x-auto thin-scrollbar">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? 'page' : undefined}
              className={cn(
                'flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isActive(href)
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>

        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          aria-label={dark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
          title={dark ? 'โหมดสว่าง' : 'โหมดมืด'}
          className="shrink-0"
        >
          {dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
        </Button>
      </div>
    </header>
  );
}
