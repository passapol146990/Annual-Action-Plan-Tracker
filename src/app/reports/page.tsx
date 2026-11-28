'use client';

import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { FileDown, FileJson, FileSpreadsheet, FileUp, RefreshCcw, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { usePlan } from '@/store/plan';
import type { PlanData } from '@/lib/schema';
import { summarize, toCsv } from '@/lib/report';
import { buildExport, parseImport, mergePlanData, type ImportMode, type ImportResult } from '@/lib/backup';
import { downloadFile } from '@/lib/download';
import { formatThaiDate, todayDate } from '@/lib/format';
import { AGENCY_NAME, DATA_VERSION } from '@/config/defaults';
import ConfirmDialog from '@/components/ConfirmDialog';
import { PageSkeleton } from '@/components/PageParts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

/** PDF ใช้ @react-pdf/renderer ซึ่งเข้ากันไม่กับ SSR โหลดฝั่ง Browser เท่านั้น */
const PdfExportDialog = dynamic(() => import('@/components/pdf/PdfExportDialog'), { ssr: false });

export default function ReportsPage() {
  const hydrated = usePlan((s) => s.hydrated);
  const projects = usePlan((s) => s.projects);
  const strategies = usePlan((s) => s.strategies);
  const fiscalYear = usePlan((s) => s.fiscalYear);
  const importData = usePlan((s) => s.importData);
  const resetToMock = usePlan((s) => s.resetToMock);

  const fileRef = useRef<HTMLInputElement>(null);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<{ data: PlanData; mode: ImportMode } | null>(null);

  if (!hydrated) return <PageSkeleton />;

  const plan = { version: DATA_VERSION, projects, strategies };

  const handleExportCsv = () => {
    const today = todayDate();
    const csv = toCsv(plan, today);
    const filename = `รายงานติดตามผล_ปีงบประมาณ${fiscalYear}.csv`;
    downloadFile(filename, csv, 'text/csv;charset=utf-8');
    toast.success(`ดาวน์โหลด ${filename} แล้ว (เปิดด้วย Excel ได้ เพราะใส่ BOM UTF-8 ให้แล้ว)`);
  };

  const handleExportJson = () => {
    const filename = `แผนปฏิบัติการ_ปีงบประมาณ${fiscalYear}.json`;
    downloadFile(filename, buildExport(plan, new Date().toISOString()), 'application/json');
    toast.success(`ดาวน์โหลด ${filename} แล้ว`);
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result: ImportResult = parseImport(String(reader.result ?? ''));
      if (!result.ok) {
        toast.error('นำเข้าไม่สำเร็จ', { description: result.error });
        return;
      }
      setPendingImport({ data: result.data, mode: 'replace' });
    };
    reader.onerror = () => toast.error('อ่านไฟล์ไม่สำเร็จ โปรดลองอีกครั้ง');
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">รายงานและการจัดการข้อมูล</h1>
        <p className="text-sm text-muted-foreground">ปีงบประมาณ {fiscalYear} • ทุกไฟล์สร้างและดาวน์โหลดในเครื่องของคุณ ไม่มีการส่งข้อมูลไปเซิร์ฟเวอร์</p>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* Export */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">ส่งออกข้อมูล (Export)</CardTitle>
            <CardDescription>ดาวน์โหลดรายงานและไฟล์ข้อมูลจากเบราว์เซอร์โดยตรง</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
              <div>
                <p className="flex items-center gap-2 text-sm font-medium">
                  <FileDown className="h-4 w-4 text-red-600" aria-hidden /> รายงาน PDF (ตารางโครงการ + สรุปภาพรวม)
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">ฟอนต์ไทย Sarabun แสดงสระ/วรรณยุกต์ถูกต้อง พร้อมพิมพ์ขนาด A4 แนวนอน</p>
              </div>
              <Button onClick={() => setPdfOpen(true)}>ดู/ดาวน์โหลด PDF</Button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
              <div>
                <p className="flex items-center gap-2 text-sm font-medium">
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" aria-hidden /> ไฟล์ CSV (เปิดด้วย Excel)
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">เข้ารหัส UTF-8 พร้อม BOM ภาษาไทยไม่เพี้ยน</p>
              </div>
              <Button variant="outline" onClick={handleExportCsv}>
                <FileSpreadsheet className="h-4 w-4" aria-hidden />
                ดาวน์โหลด CSV
              </Button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
              <div>
                <p className="flex items-center gap-2 text-sm font-medium">
                  <FileJson className="h-4 w-4 text-sky-600" aria-hidden /> ไฟล์ JSON (สำรองข้อมูลทั้งหมด)
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">ใช้นำเข้ากลับ (Import) เพื่อกู้ข้อมูลหรือย้ายไปใช้งานที่เบราว์เซอร์อื่น</p>
              </div>
              <Button variant="outline" onClick={handleExportJson}>
                <FileJson className="h-4 w-4" aria-hidden />
                ดาวน์โหลด JSON
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Import + Reset */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">นำเข้าข้อมูล (Import) และรีเซ็ต</CardTitle>
            <CardDescription>รองรับไฟล์ JSON ที่ Export จากระบบนี้เท่านั้น ตรวจความถูกต้องและเวอร์ชันก่อนนำเข้าเสมอ</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border border-border p-3">
              <p className="flex items-center gap-2 text-sm font-medium">
                <FileUp className="h-4 w-4 text-primary" aria-hidden /> นำเข้าไฟล์ JSON
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                รองรับเฉพาะไฟล์ที่สร้างจากปุ่มดาวน์โหลด JSON ของระบบนี้ ระบบจะตรวจความถูกต้องก่อนนำเข้าเสมอ
              </p>
              <Label
                htmlFor="import-file"
                className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-border bg-muted/40 px-4 py-3 text-sm font-medium text-muted-foreground hover:bg-accent focus-within:outline-none focus-within:ring-2 focus-within:ring-ring"
              >
                <Upload className="h-4 w-4" aria-hidden />
                คลิกเพื่อเลือกไฟล์ .json
                <input
                  id="import-file"
                  ref={fileRef}
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImportFile(file);
                    e.target.value = '';
                  }}
                />
              </Label>
            </div>

            <div className="rounded-lg border border-border p-3">
              <p className="flex items-center gap-2 text-sm font-medium">
                <RefreshCcw className="h-4 w-4 text-amber-600" aria-hidden /> รีเซ็ตข้อมูล
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                ลบข้อมูลปัจจุบันทั้งหมด แล้วโหลดข้อมูลตั้งต้นของระบบ ({projects.length} โครงการ) อีกครั้ง
              </p>
              <Button variant="destructive" className="mt-3" onClick={() => setResetOpen(true)}>
                รีเซ็ตข้อมูล
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dialog เลือกโหมดนำเข้า */}
      <Dialog open={pendingImport !== null} onOpenChange={(open) => !open && setPendingImport(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base">ไฟล์ถูกต้อง เลือกวิธีนำเข้า</DialogTitle>
            <DialogDescription>
              พบ {pendingImport?.data.projects.length ?? 0} โครงการในไฟล์ • โปรดเลือกวิธีนำข้อมูลจากไฟล์เข้าสู่ระบบ
              โดยข้อมูลปัจจุบันจะถูกเปลี่ยนตามวิธีที่เลือก
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm">
            <button
              type="button"
              className="w-full rounded-lg border border-border p-3 text-left hover:border-primary hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => {
                if (!pendingImport) return;
                importData(pendingImport.data, 'replace');
                setPendingImport(null);
              }}
            >
              <span className="font-semibold">แทนที่ทั้งหมด</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">ลบข้อมูลปัจจุบันในเบราว์เซอร์ แล้วใช้ข้อมูลจากไฟล์แทนทั้งหมด</span>
            </button>
            <button
              type="button"
              className="w-full rounded-lg border border-border p-3 text-left hover:border-primary hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => {
                if (!pendingImport) return;
                importData(pendingImport.data, 'merge');
                setPendingImport(null);
              }}
            >
              <span className="font-semibold">รวมข้อมูล</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                เพิ่มโครงการ/ยุทธศาสตร์จากไฟล์เข้าไป (รายการที่ id เดียวกันจะใช้ข้อมูลจากไฟล์)
              </span>
            </button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingImport(null)}>
              ยกเลิก
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog ยืนยันรีเซ็ต */}
      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="ยืนยันการรีเซ็ตข้อมูล"
        description="ข้อมูลปัจจุบันทั้งหมดจะถูกลบ แล้วโหลดข้อมูลตั้งต้นของระบบแทน หากยังต้องการเก็บข้อมูลปัจจุบันไว้ โปรดดาวน์โหลดไฟล์ JSON ก่อน"
        confirmLabel="ยืนยันรีเซ็ตข้อมูล"
        onConfirm={() => resetToMock()}
      />

      {/* PDF Dialog (client-only) */}
      <PdfExportDialog data={plan} fiscalYear={fiscalYear} open={pdfOpen} onOpenChange={setPdfOpen} />

      <p className="text-xs text-muted-foreground">
        พิมพ์รายงาน ณ {formatThaiDate(todayDate().toISOString().slice(0, 10))} • {AGENCY_NAME}
      </p>
    </div>
  );
}
