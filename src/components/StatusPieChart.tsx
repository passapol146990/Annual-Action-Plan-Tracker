'use client';

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { PlanSummary } from '@/lib/report';
import type { ProjectStatus } from '@/lib/status';

const STATUS_COLORS: Record<ProjectStatus, string> = {
  onTrack: '#10b981',
  atRisk: '#f59e0b',
  late: '#ef4444',
  done: '#0ea5e9',
};

const STATUS_THAI: Record<ProjectStatus, string> = {
  onTrack: 'ตามแผน',
  atRisk: 'เสี่ยงล่าช้า',
  late: 'ล่าช้า',
  done: 'เสร็จสิ้น',
};

/** กราฟวงกลม (โดนัท): สัดส่วนโครงการตามสถานะ */
export default function StatusPieChart({ summary }: { summary: PlanSummary }) {
  const data = (Object.keys(STATUS_COLORS) as ProjectStatus[])
    .map((status) => ({
      name: STATUS_THAI[status],
      value: summary.statusCounts[status],
      status,
    }))
    .filter((d) => d.value > 0);

  const total = summary.totalProjects;

  return (
    <div className="h-72 w-full" role="img" aria-label="กราฟวงกลมแสดงสัดส่วนโครงการตามสถานะ">
      {total === 0 ? (
        <p className="flex h-full items-center justify-center text-sm text-muted-foreground">ไม่มีข้อมูลโครงการ</p>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={90}
              paddingAngle={2}
              label={({ name, value }) => `${name} ${value}`}
              labelLine={false}
            >
              {data.map((d) => (
                <Cell key={d.status} fill={STATUS_COLORS[d.status]} stroke="var(--card)" strokeWidth={2} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value, name) => [`${value} โครงการ`, String(name)]}
              contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
