'use client';

import { useMemo } from 'react';
import { BlobProvider, PDFDownloadLink, PDFViewer } from '@react-pdf/renderer';
import { Download } from 'lucide-react';
import type { PlanData } from '@/lib/schema';
import { summarize } from '@/lib/report';
import { todayDate } from '@/lib/format';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import ProgressReportDoc from './ProgressReportDoc';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

/** พรีวิว + ดาวน์โหลดรายงาน PDF (สร้างฝั่ง Browser ทั้งหมด ไม่ผ่าน Server)
 *  ต้องโหลดด้วย next/dynamic { ssr: false } เท่านั้น */
export default function PdfExportDialog({
  data,
  fiscalYear,
  open,
  onOpenChange,
}: {
  data: PlanData;
  fiscalYear: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const today = useMemo(() => todayDate(), []);
  const summary = useMemo(() => summarize(data, today), [data, today]);
  const filename = `รายงานติดตามผล_ปีงบประมาณ${fiscalYear}.pdf`;
  const doc = useMemo(
    () => <ProgressReportDoc data={data} summary={summary} fiscalYear={fiscalYear} today={today} />,
    [data, summary, fiscalYear, today],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent wide className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="text-base">รายงานติดตามผลการดำเนินงาน (PDF)</DialogTitle>
          <DialogDescription>
            ปีงบประมาณ {fiscalYear} • {data.projects.length} โครงการ สร้างไฟล์ในเครื่องของคุณ ไม่ส่งข้อมูลออกจากเบราว์เซอร์
          </DialogDescription>
        </DialogHeader>

        <div className="h-[60vh] min-h-[360px] overflow-hidden rounded-lg border border-border bg-muted/40">
          <PDFViewer width="100%" height="100%" showToolbar={false}>
            {doc}
          </PDFViewer>
        </div>

        <div className="flex justify-end">
          <BlobProvider document={doc}>
            {({ url }) =>
              url ? (
                <a
                  href={url}
                  download={filename}
                  data-testid="pdf-download"
                  className={cn(buttonVariants(), 'inline-flex items-center gap-2')}
                >
                  <Download className="h-4 w-4" aria-hidden />
                  ดาวน์โหลด PDF
                </a>
              ) : (
                <button type="button" disabled className={cn(buttonVariants(), 'inline-flex items-center gap-2 opacity-60')}>
                  <Download className="h-4 w-4" aria-hidden /> กำลังสร้างไฟล์…
                </button>
              )
            }
          </BlobProvider>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** ลิงก์ดาวน์โหลด PDF ตรง ๆ (ไม่เปิดพรีวิว) ใช้เมื่อผู้ใช้ต้องการไฟล์ทันที */
export function PdfDownloadLink({ data, fiscalYear }: { data: PlanData; fiscalYear: number }) {
  const today = todayDate();
  const summary = summarize(data, today);
  return (
    <PDFDownloadLink
      document={<ProgressReportDoc data={data} summary={summary} fiscalYear={fiscalYear} today={today} />}
      fileName={`รายงานติดตามผล_ปีงบประมาณ${fiscalYear}.pdf`}
    >
      {({ loading }) => (
        <span className="inline-flex items-center gap-2">
          <Download className="h-4 w-4" aria-hidden />
          {loading ? 'กำลังสร้างไฟล์…' : 'PDF รายงานติดตามผล'}
        </span>
      )}
    </PDFDownloadLink>
  );
}
