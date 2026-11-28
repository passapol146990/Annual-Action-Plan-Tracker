import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from '@react-pdf/renderer';
import type { PlanData, Project } from '@/lib/schema';
import type { PlanSummary } from '@/lib/report';
import { statusLabel } from '@/lib/report';
import { withStatus, type ProjectWithStatus } from '@/lib/status';
import { formatBaht, formatPercent, formatThaiDate, formatThaiDateFromDate } from '@/lib/format';
import { AGENCY_NAME } from '@/config/defaults';
import { registerPdfFonts } from './registerFonts';

registerPdfFonts();

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Sarabun',
    fontSize: 9,
    padding: 24,
    backgroundColor: '#ffffff',
    color: '#1f2937',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderBottomWidth: 2,
    borderBottomColor: '#1e3a8a',
    paddingBottom: 8,
    marginBottom: 10,
  },
  title: { fontSize: 15, fontWeight: 700, color: '#1e3a8a' },
  subtitle: { fontSize: 9, color: '#6b7280', marginTop: 2 },
  meta: { fontSize: 9, color: '#374151', textAlign: 'right' },
  summaryRow: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  summaryBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#dbe3f0',
    borderRadius: 6,
    padding: 7,
    backgroundColor: '#f5f8ff',
  },
  summaryLabel: { fontSize: 8, color: '#6b7280' },
  summaryValue: { fontSize: 12, fontWeight: 700, marginTop: 2, color: '#111827' },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#1e3a8a',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: 8.5,
    paddingVertical: 5,
    paddingHorizontal: 4,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: '#d1d5db',
    paddingVertical: 4,
    paddingHorizontal: 4,
    fontSize: 8.5,
  },
  rowAlt: { backgroundColor: '#f3f6fc' },
  cell: { paddingRight: 3 },
  textRight: { textAlign: 'right' },
  statusLate: { color: '#dc2626', fontWeight: 700 },
  statusRisk: { color: '#d97706', fontWeight: 700 },
  statusOk: { color: '#059669' },
  statusDone: { color: '#0284c7' },
  footer: {
    position: 'absolute',
    bottom: 18,
    left: 24,
    right: 24,
    fontSize: 7.5,
    color: '#9ca3af',
    borderTopWidth: 0.5,
    borderTopColor: '#e5e7eb',
    paddingTop: 6,
  },
});

const COLS = [16, 148, 52, 78, 62, 62, 40, 42, 42, 58, 84];

function statusStyle(status: ProjectWithStatus<Project>['status']) {
  switch (status) {
    case 'late':
      return styles.statusLate;
    case 'atRisk':
      return styles.statusRisk;
    case 'done':
      return styles.statusDone;
    default:
      return styles.statusOk;
  }
}

export interface ProgressReportDocProps {
  data: PlanData;
  summary: PlanSummary;
  fiscalYear: number;
  today: Date;
}

/** เทมเพลต PDF: รายงานติดตามผลการดำเนินงาน (สรุปภาพรวม + ตารางโครงการ + สถานะ) */
export function ProgressReportDoc({ data, summary, fiscalYear, today }: ProgressReportDocProps) {
  const items = data.projects
    .map((p) => withStatus(p, today))
    .sort((a, b) => a.project.strategyId.localeCompare(b.project.strategyId) || a.project.startDate.localeCompare(b.project.startDate));

  const strategyName = (id: string) => {
    const idx = data.strategies.findIndex((s) => s.id === id);
    return idx >= 0 ? `ยุทธ ${idx + 1}` : '-';
  };

  return (
    <Document
      title={`รายงานติดตามผลแผนปฏิบัติการประจำปี ปีงบประมาณ ${fiscalYear}`}
      creator={AGENCY_NAME}
    >
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.header} fixed>
          <View>
            <Text style={styles.title}>รายงานติดตามผลการดำเนินงานตามแผนปฏิบัติการประจำปี</Text>
            <Text style={styles.subtitle}>
              {AGENCY_NAME} • ปีงบประมาณ {fiscalYear} (1 ต.ค. {fiscalYear - 1} – 30 ก.ย. {fiscalYear})
            </Text>
          </View>
          <Text style={styles.meta}>พิมพ์เมื่อ {formatThaiDateFromDate(today)}</Text>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>โครงการทั้งหมด</Text>
            <Text style={styles.summaryValue}>{summary.totalProjects} โครงการ</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>งบประมาณรวม</Text>
            <Text style={styles.summaryValue}>{formatBaht(summary.totalBudget)}</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>เบิกจ่ายสะสม</Text>
            <Text style={styles.summaryValue}>
              {formatBaht(summary.totalDisbursed)} ({formatPercent(summary.disbursementPct)})
            </Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>ความคืบหน้าเฉลี่ยถ่วงน้ำหนักตามงบ</Text>
            <Text style={styles.summaryValue}>{formatPercent(summary.weightedProgress)}</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>ล่าช้า / เสี่ยงล่าช้า</Text>
            <Text style={[styles.summaryValue, { color: '#dc2626' }]}>
              {summary.statusCounts.late} / {summary.statusCounts.atRisk} โครงการ
            </Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>เสร็จสิ้น / ตามแผน</Text>
            <Text style={[styles.summaryValue, { color: '#0284c7' }]}>
              {summary.statusCounts.done} / {summary.statusCounts.onTrack} โครงการ
            </Text>
          </View>
        </View>

        <View style={styles.tableHeader} fixed>
          {['ลำดับ', 'ชื่อโครงการ', 'ยุทธศาสตร์', 'ผู้รับผิดชอบ', 'งบประมาณ (บาท)', 'เบิกจ่าย (บาท)', 'เบิกจ่าย %', 'คืบหน้า %', 'ควรเป็น %', 'สถานะ', 'ระยะเวลา (พ.ศ.)'].map(
            (h, i) => (
              <Text key={h} style={{ width: COLS[i], ...styles.cell, ...(i >= 4 && i <= 8 ? styles.textRight : {}) }}>
                {h}
              </Text>
            ),
          )}
        </View>

        {items.map((item, i) => (
          <View key={item.project.id} style={[styles.row, ...(i % 2 === 1 ? [styles.rowAlt] : [])]} wrap={false}>
            <Text style={{ width: COLS[0], ...styles.cell }}>{i + 1}</Text>
            <Text style={{ width: COLS[1], ...styles.cell, fontWeight: 600 }}>{item.project.name}</Text>
            <Text style={{ width: COLS[2], ...styles.cell }}>{strategyName(item.project.strategyId)}</Text>
            <Text style={{ width: COLS[3], ...styles.cell }}>{item.project.owner}</Text>
            <Text style={{ width: COLS[4], ...styles.cell, ...styles.textRight }}>{item.project.budget.toLocaleString('en-US')}</Text>
            <Text style={{ width: COLS[5], ...styles.cell, ...styles.textRight }}>{item.project.disbursed.toLocaleString('en-US')}</Text>
            <Text style={{ width: COLS[6], ...styles.cell, ...styles.textRight }}>
              {formatPercent(item.project.budget > 0 ? (item.project.disbursed / item.project.budget) * 100 : 0)}
            </Text>
            <Text style={{ width: COLS[7], ...styles.cell, ...styles.textRight }}>{formatPercent(item.project.progress)}</Text>
            <Text style={{ width: COLS[8], ...styles.cell, ...styles.textRight }}>{formatPercent(item.expected)}</Text>
            <Text style={{ width: COLS[9], ...styles.cell, ...statusStyle(item.status) }}>{statusLabel(item.status)}</Text>
            <Text style={{ width: COLS[10], ...styles.cell }}>
              {formatThaiDate(item.project.startDate)} – {formatThaiDate(item.project.endDate)}
            </Text>
          </View>
        ))}

        <Text style={styles.footer} fixed>
          หมายเหตุ: สถานะคำนวณจาก % ความคืบหน้าจริงเทียบ % ที่ควรเป็นตามเวลา ณ วันที่พิมพ์ • จัดทำโดย {AGENCY_NAME}
        </Text>
      </Page>
    </Document>
  );
}

export default ProgressReportDoc;
