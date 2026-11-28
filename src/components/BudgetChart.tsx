'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatBaht } from '@/lib/format';
import type { PlanSummary } from '@/lib/report';

/** กราฟแท่ง: งบประมาณแผน vs เบิกจ่ายสะสม แยกตามยุทธศาสตร์ (หน่วย: ล้านบาท) */
export default function BudgetChart({ summary }: { summary: PlanSummary }) {
  const data = summary.byStrategy.map((s, i) => ({
    name: `ยุทธ ${i + 1}`,
    fullName: s.name,
    งบแผน: +(s.budget / 1_000_000).toFixed(2),
    เบิกจ่าย: +(s.disbursed / 1_000_000).toFixed(2),
    budget: s.budget,
    disbursed: s.disbursed,
    count: s.projectCount,
  }));

  return (
    <div className="h-72 w-full" role="img" aria-label="กราฟแท่งเปรียบเทียบงบประมาณตามแผนและเบิกจ่ายสะสมรายยุทธศาสตร์">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
          <YAxis
            tick={{ fontSize: 11 }}
            stroke="var(--muted-foreground)"
            tickFormatter={(v: number) => `${v}`}
            label={{ value: 'ล้านบาท', position: 'insideTopRight', fontSize: 11, fill: 'var(--muted-foreground)' }}
          />
          <Tooltip
            formatter={(value, name, item) => {
              const p = item?.payload as (typeof data)[number];
              const raw = name === 'งบแผน' ? p.budget : p.disbursed;
              return [formatBaht(raw), String(name)];
            }}
            labelFormatter={(label, payload) => {
              const p = payload?.[0]?.payload as (typeof data)[number] | undefined;
              return p ? `${p.fullName} (${p.count} โครงการ)` : String(label);
            }}
            contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="งบแผน" fill="#4b6ce6" radius={[4, 4, 0, 0]} maxBarSize={48} />
          <Bar dataKey="เบิกจ่าย" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={48} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
