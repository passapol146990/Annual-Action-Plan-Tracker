'use client';

import { useEffect } from 'react';
import { usePlan } from '@/store/plan';
import { TTL_CHECK_INTERVAL_MS } from '@/config/defaults';

/** โหลดข้อมูลจาก localStorage หลัง mount (กัน hydration mismatch)
 *  และตรวจ TTL เป็นระยะ (ทุก 1 นาที + เมื่อกลับมาที่แท็บ) */
export default function AppProvider({ children }: { children: React.ReactNode }) {
  const hydrate = usePlan((s) => s.hydrate);
  const checkTtl = usePlan((s) => s.checkTtl);

  useEffect(() => {
    hydrate();
    const interval = setInterval(checkTtl, TTL_CHECK_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkTtl();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [hydrate, checkTtl]);

  return <>{children}</>;
}
