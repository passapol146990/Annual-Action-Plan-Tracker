import { AGENCY_NAME } from '@/config/defaults';

export default function AppFooter() {
  const year = new Date().getFullYear() + 543;
  return (
    <footer className="no-print border-t border-border bg-muted/40">
      <div className="mx-auto max-w-7xl space-y-1 px-3 py-5 text-xs text-muted-foreground sm:px-6">
        <p className="font-medium text-foreground/80">
          {AGENCY_NAME} ระบบติดตามแผนปฏิบัติการประจำปี (Annual Action Plan Tracker)
        </p>
        <p>สงวนลิขสิทธิ์ © {year} {AGENCY_NAME} พัฒนาเพื่อการติดตามและรายงานผลการดำเนินงานตามแผนปฏิบัติการประจำปี</p>
      </div>
    </footer>
  );
}
