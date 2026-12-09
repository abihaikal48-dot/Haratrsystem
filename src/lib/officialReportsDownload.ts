import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  OnboardingBatch,
  PenilaianPraktikOnboardingProduk,
  UjiLisanV2Record,
  PraktikOJTV2Record,
  HasilUjianKruMingguan,
} from '../types';

const HARA_RED: [number, number, number] = [150, 23, 27];
const HARA_GOLD: [number, number, number] = [180, 128, 36];
const HARA_DARK: [number, number, number] = [15, 23, 42];
const HARA_MUTED: [number, number, number] = [100, 116, 139];
const HARA_LIGHT: [number, number, number] = [248, 250, 252];

function safeFilename(input: string): string {
  return (input || 'Hara_Report')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

function fmtDate(iso?: string): string {
  if (!iso) return new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}

function addStandardHeader(doc: jsPDF, title: string, subtitle: string, rightTop: string, rightBottom: string) {
  const pw = doc.internal.pageSize.getWidth();
  doc.setFillColor(...HARA_RED);
  doc.rect(12, 10, pw - 24, 20, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text(title, 16, 18.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text(subtitle, 16, 25);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(rightTop, pw - 16, 18.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text(rightBottom, pw - 16, 25, { align: 'right' });
}

function addFooters(doc: jsPDF, docLabel: string) {
  const total = doc.getNumberOfPages();
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(12, ph - 11, pw - 12, ph - 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...HARA_MUTED);
    doc.text(`HARA Chicken · ${docLabel} · Dicetak ${fmtDate()}`, 12, ph - 6.5);
    doc.text(`Halaman ${i} dari ${total}`, pw - 12, ph - 6.5, { align: 'right' });
  }
}

export function downloadCsvReport(filename: string, headers: string[], rows: (string | number)[][]) {
  const csvRows = [
    headers.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(','),
    ...rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')),
  ];
  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeFilename(filename)}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ============================================================================
// 1. RAPOR KRU TERPADU (TC + UJI LISAN v2 + PRAKTIK 97 ITEM + RETENSI)
// ============================================================================
export interface RaporKruTerpaduPayload {
  namaKru: string;
  divisi: string;
  outletName: string;
  batchName: string;
  tcRecords: PenilaianPraktikOnboardingProduk[];
  latestLisan: UjiLisanV2Record | null;
  latestPraktik: PraktikOJTV2Record | null;
  latestExam: HasilUjianKruMingguan | null;
  tcAvg: number | null;
  ojtComposite: number | null;
  deltaRetensi: number | null;
  finalScore: number;
  predikat: string;
  trainerName: string;
}

export function downloadRaporKruTerpaduPdf(data: RaporKruTerpaduPayload): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pw = doc.internal.pageSize.getWidth();

  addStandardHeader(
    doc,
    'RAPOR KRU TERPADU — HARA CHICKEN',
    'Rekap Resmi Praktik Onboarding (TC), Uji Lisan SOP v2 & Praktik OJT 97 Item',
    `SKOR TERPADU: ${data.finalScore}/100`,
    `PREDIKAT: ${data.predikat.toUpperCase()}`
  );

  autoTable(doc, {
    startY: 34,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: { fontSize: 8.4, cellPadding: 2.5, textColor: HARA_DARK, lineColor: [203, 213, 225] },
    body: [
      [
        { content: 'Nama Lengkap Kru', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT, cellWidth: 36 } },
        { content: data.namaKru, styles: { fontStyle: 'bold' } },
        { content: 'Outlet Penempatan', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT, cellWidth: 36 } },
        { content: data.outletName },
      ],
      [
        { content: 'Divisi Utama', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT } },
        { content: data.divisi || 'Kitchen' },
        { content: 'Batch Onboarding', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT } },
        { content: data.batchName || 'Onboarding TC' },
      ],
      [
        { content: 'Skor Rata-rata TC', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT } },
        { content: data.tcAvg !== null ? `${data.tcAvg} / 100 (${data.tcRecords.length} sesi)` : 'Belum ada data TC' },
        { content: 'Skor OJT Cabang v2', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT } },
        { content: data.ojtComposite !== null ? `${data.ojtComposite}%` : 'Belum dievaluasi' },
      ],
      [
        { content: 'Uji Lisan v2 (38 Topik)', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT } },
        {
          content: data.latestLisan
            ? `${data.latestLisan.nilai_persen}% (${data.latestLisan.total_skor}/75) · ${data.latestLisan.keputusan}`
            : 'Belum diuji',
        },
        { content: 'Praktik OJT 97 Item', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT } },
        {
          content: data.latestPraktik
            ? `${data.latestPraktik.capaian_persen}% (${data.latestPraktik.total_terlaksana}/${data.latestPraktik.total_berlaku}) · ${data.latestPraktik.keputusan}`
            : 'Belum dinilai',
        },
      ],
      [
        { content: 'Delta Retensi (OJT - TC)', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT } },
        {
          content:
            data.deltaRetensi !== null
              ? `${data.deltaRetensi > 0 ? '+' : ''}${data.deltaRetensi} poin`
              : 'Menunggu kedua data lengkap',
        },
        { content: 'Keputusan Akhir', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT } },
        { content: `${data.predikat} (${data.finalScore}/100)`, styles: { fontStyle: 'bold', textColor: HARA_RED } },
      ],
    ],
  });

  const afterMetaY = (doc as any).lastAutoTable.finalY + 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...HARA_DARK);
  doc.text(`Rincian Penilaian Praktik Produk Onboarding TC (${data.tcRecords.length} Sesi)`, 12, afterMetaY);

  autoTable(doc, {
    startY: afterMetaY + 3,
    margin: { left: 12, right: 12 },
    theme: 'striped',
    headStyles: { fillColor: HARA_RED, textColor: [255, 255, 255], fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 2.2, textColor: HARA_DARK },
    head: [['No', 'Tanggal', 'Produk SOP', 'Prosedur', 'Waktu', 'Knowl.', 'Durasi/Target', 'Skor', 'Status']],
    body:
      data.tcRecords.length === 0
        ? [['-', '-', 'Belum ada riwayat praktik produk TC untuk kru ini', '-', '-', '-', '-', '-', '-']]
        : data.tcRecords.map((r, i) => [
            i + 1,
            (r.tanggal || '-').slice(0, 10),
            r.produk_nama || '-',
            r.skor_prosedur ?? r.skor_langkah_sop ?? '-',
            r.skor_waktu ?? '-',
            r.skor_knowledge ?? '-',
            `${r.waktu_detik ?? r.durasi_detik ?? 0}s / ${r.target_detik ?? r.standar_durasi_detik ?? 0}s`,
            Number(r.skor_akhir || 0),
            Number(r.skor_akhir || 0) >= 70 && !r.gagal_titik_kritis ? 'LULUS' : 'REMEDIAL',
          ]),
  });

  // Signature block
  const sigY = Math.min(252, (doc as any).lastAutoTable.finalY + 18);
  const colW = (pw - 24) / 3;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...HARA_DARK);
  doc.text('Trainer / Penguji,', 12 + colW * 0.5, sigY, { align: 'center' });
  doc.text('Kepala Outlet / Penilai OJT,', 12 + colW * 1.5, sigY, { align: 'center' });
  doc.text('Kru Bersangkutan,', 12 + colW * 2.5, sigY, { align: 'center' });

  doc.setDrawColor(148, 163, 184);
  doc.line(20, sigY + 18, 12 + colW - 8, sigY + 18);
  doc.line(12 + colW + 8, sigY + 18, 12 + colW * 2 - 8, sigY + 18);
  doc.line(12 + colW * 2 + 8, sigY + 18, pw - 20, sigY + 18);

  doc.setFont('helvetica', 'bold');
  doc.text(data.trainerName || 'Lead Trainer', 12 + colW * 0.5, sigY + 23, { align: 'center' });
  doc.text(data.latestPraktik?.penilai_nama || 'Kepala Outlet', 12 + colW * 1.5, sigY + 23, { align: 'center' });
  doc.text(data.namaKru, 12 + colW * 2.5, sigY + 23, { align: 'center' });

  addFooters(doc, 'Rapor Kru Terpadu');
  doc.save(`Rapor_Kru_${safeFilename(data.namaKru)}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// ============================================================================
// 2. LAPORAN BATCH ONBOARDING
// ============================================================================
export interface BatchCrewSummaryRow {
  namaKru: string;
  outlet: string;
  divisi: string;
  sesi: number;
  avgScore: number;
  sosPct: number;
  passPct: number;
  status: string;
}

export function downloadLaporanBatchPdf(payload: {
  batch: OnboardingBatch;
  rows: BatchCrewSummaryRow[];
  totalSesi: number;
  avgScore: number;
  passRate: number;
  sosRate: number;
}): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  addStandardHeader(
    doc,
    'LAPORAN BATCH ONBOARDING TC',
    `${payload.batch.nama_batch} (${payload.batch.nomor_batch}) · Lokasi: ${payload.batch.kode_outlet_lokasi || 'Kantor Lempongsari'}`,
    `RATA-RATA: ${payload.avgScore}/100`,
    `LULUS KKM 70: ${payload.passRate}% · SOS: ${payload.sosRate}%`
  );

  autoTable(doc, {
    startY: 34,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: { fontSize: 8.3, cellPadding: 2.4, textColor: HARA_DARK },
    body: [
      [
        { content: 'Periode Batch', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT, cellWidth: 32 } },
        { content: `${payload.batch.tanggal_mulai || '-'} s/d ${payload.batch.tanggal_selesai || '-'}` },
        { content: 'Lead Trainer', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT, cellWidth: 32 } },
        { content: payload.batch.lead_trainer || 'Tim Onboarding' },
      ],
      [
        { content: 'Status Batch', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT } },
        { content: payload.batch.status || 'Berjalan' },
        { content: 'Total Peserta / Sesi', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT } },
        { content: `${payload.rows.length} Kru · ${payload.totalSesi} Sesi Praktik` },
      ],
    ],
  });

  autoTable(doc, {
    startY: (doc as any).lastAutoTable.finalY + 6,
    margin: { left: 12, right: 12 },
    theme: 'striped',
    headStyles: { fillColor: HARA_RED, textColor: [255, 255, 255], fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 2.3, textColor: HARA_DARK },
    head: [['No', 'Nama Kru', 'Outlet Penempatan', 'Divisi', 'Sesi', 'Skor', 'SOS Tepat', 'Lulus', 'Status']],
    body:
      payload.rows.length === 0
        ? [['-', 'Belum ada peserta tercatat di batch ini', '-', '-', '-', '-', '-', '-', '-']]
        : payload.rows.map((r, i) => [
            i + 1,
            r.namaKru,
            r.outlet,
            r.divisi,
            r.sesi,
            r.sesi > 0 ? r.avgScore : '-',
            r.sesi > 0 ? `${r.sosPct}%` : '-',
            r.sesi > 0 ? `${r.passPct}%` : '-',
            r.status,
          ]),
  });

  addFooters(doc, `Laporan Batch ${payload.batch.nomor_batch}`);
  doc.save(`Laporan_Batch_${safeFilename(payload.batch.nomor_batch)}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// ============================================================================
// 3. REKAP PERFORMA OUTLET
// ============================================================================
export interface OutletRecapRow {
  kode: string;
  nama: string;
  tcSessions: number;
  tcAvg: number;
  lisanCount: number;
  lisanAvg: number;
  praktikCount: number;
  praktikAvg: number;
  examCount: number;
  examAvg: number;
  status: string;
}

export function downloadRekapOutletPdf(payload: {
  scopeTitle: string;
  rows: OutletRecapRow[];
}): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  addStandardHeader(
    doc,
    'REKAP PERFORMA TRAINING & OJT OUTLET',
    `Cakupan: ${payload.scopeTitle} · Komparasi Praktik TC, Uji Lisan v2, Praktik 97 Item & Ujian Kru`,
    `TOTAL CABANG: ${payload.rows.length}`,
    `DICETAK: ${fmtDate()}`
  );

  autoTable(doc, {
    startY: 34,
    margin: { left: 12, right: 12 },
    theme: 'striped',
    headStyles: { fillColor: HARA_RED, textColor: [255, 255, 255], fontSize: 8.2 },
    styles: { fontSize: 8, cellPadding: 2.3, textColor: HARA_DARK },
    head: [
      [
        'No',
        'Kode',
        'Nama Outlet',
        'Sesi TC',
        'Rata2 TC',
        'Uji Lisan v2',
        'Praktik 97 Item',
        'Ujian Kru',
        'Status Cabang',
      ],
    ],
    body: payload.rows.map((r, i) => [
      i + 1,
      r.kode,
      r.nama,
      r.tcSessions,
      r.tcSessions > 0 ? r.tcAvg : '-',
      r.lisanCount > 0 ? `${r.lisanAvg}% (${r.lisanCount})` : '-',
      r.praktikCount > 0 ? `${r.praktikAvg}% (${r.praktikCount})` : '-',
      r.examCount > 0 ? `${r.examAvg} (${r.examCount})` : '-',
      r.status,
    ]),
  });

  addFooters(doc, 'Rekap Performa Outlet');
  doc.save(`Rekap_Performa_Outlet_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// ============================================================================
// 4. SERTIFIKAT KELULUSAN KRU HARA CHICKEN (LANDSCAPE A4)
// ============================================================================
export function downloadSertifikatKelulusanPdf(payload: {
  namaKru: string;
  divisi: string;
  outletName: string;
  batchName: string;
  skorTerpadu: number;
  predikat: string;
  nomorSertifikat: string;
  tanggalTerbit: string;
  penandatanganSatu: string;
  jabatanSatu: string;
  penandatanganDua: string;
  jabatanDua: string;
}): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();

  // Warm certificate paper background
  doc.setFillColor(252, 250, 246);
  doc.rect(0, 0, pw, ph, 'F');

  // Outer Crimson Frame & Inner Gold Accent Frame
  doc.setDrawColor(...HARA_RED);
  doc.setLineWidth(2.4);
  doc.rect(10, 10, pw - 20, ph - 20);
  doc.setDrawColor(...HARA_GOLD);
  doc.setLineWidth(0.7);
  doc.rect(14, 14, pw - 28, ph - 28);

  // Top Header Ribbon
  doc.setFillColor(...HARA_RED);
  doc.rect(pw / 2 - 46, 20, 92, 9, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('HARA CHICKEN · TRAINING CENTER', pw / 2, 26, { align: 'center' });

  // Title
  doc.setTextColor(...HARA_DARK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.text('SERTIFIKAT KELULUSAN', pw / 2, 46, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...HARA_MUTED);
  doc.text(`No. Sertifikat: ${payload.nomorSertifikat}`, pw / 2, 54, { align: 'center' });

  doc.setFontSize(11);
  doc.setTextColor(...HARA_DARK);
  doc.text('Diberikan dengan hormat kepada:', pw / 2, 68, { align: 'center' });

  // Recipient Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(...HARA_RED);
  doc.text(payload.namaKru.toUpperCase(), pw / 2, 85, { align: 'center' });

  // Underline
  doc.setDrawColor(...HARA_GOLD);
  doc.setLineWidth(0.6);
  doc.line(pw / 2 - 75, 90, pw / 2 + 75, 90);

  // Body description
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(...HARA_DARK);
  doc.text(
    `Telah menyelesaikan Program Pelatihan Onboarding & Standarisasi SOP Operasional HARA Chicken`,
    pw / 2,
    102,
    { align: 'center' }
  );
  doc.text(
    `Divisi ${payload.divisi} · Penempatan ${payload.outletName} · ${payload.batchName}`,
    pw / 2,
    110,
    { align: 'center' }
  );

  // Score Box
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.roundedRect(pw / 2 - 68, 118, 136, 20, 3, 3, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...HARA_DARK);
  doc.text(
    `SKOR TERPADU: ${payload.skorTerpadu} / 100   ·   PREDIKAT: ${payload.predikat.toUpperCase()}`,
    pw / 2,
    130.5,
    { align: 'center' }
  );

  // Date & Signatures
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...HARA_MUTED);
  doc.text(`Yogyakarta, ${fmtDate(payload.tanggalTerbit)}`, pw / 2, 150, { align: 'center' });

  const leftSigX = pw * 0.28;
  const rightSigX = pw * 0.72;
  const sigBaseY = 178;

  doc.setDrawColor(148, 163, 184);
  doc.line(leftSigX - 36, sigBaseY, leftSigX + 36, sigBaseY);
  doc.line(rightSigX - 36, sigBaseY, rightSigX + 36, sigBaseY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...HARA_DARK);
  doc.text(payload.penandatanganSatu, leftSigX, sigBaseY + 6, { align: 'center' });
  doc.text(payload.penandatanganDua, rightSigX, sigBaseY + 6, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(...HARA_MUTED);
  doc.text(payload.jabatanSatu, leftSigX, sigBaseY + 11.5, { align: 'center' });
  doc.text(payload.jabatanDua, rightSigX, sigBaseY + 11.5, { align: 'center' });

  doc.save(`Sertifikat_HARA_${safeFilename(payload.namaKru)}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
