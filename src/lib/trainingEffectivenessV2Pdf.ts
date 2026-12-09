import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  PRAKTIK_OJT_V2_ITEMS,
  PRAKTIK_OJT_V2_META,
  PRAKTIK_OJT_V2_SECTIONS,
  UJI_LISAN_V2_CATEGORIES,
  UJI_LISAN_V2_META,
  UJI_LISAN_V2_RUBRIK_SKOR,
  UJI_LISAN_V2_TOPICS,
} from '../data/trainingEffectivenessV2Data';
import type { PraktikOJTV2Record, UjiLisanV2Record } from '../types';

const HARA_RED: [number, number, number] = [150, 23, 27];
const HARA_DARK: [number, number, number] = [30, 41, 59];
const HARA_MUTED: [number, number, number] = [100, 116, 139];
const HARA_LIGHT_BG: [number, number, number] = [248, 250, 252];
const HARA_SOFT_RED: [number, number, number] = [254, 242, 242];
const HARA_GREEN: [number, number, number] = [22, 163, 74];
const HARA_AMBER: [number, number, number] = [217, 119, 6];

function sanitizeFilename(input: string): string {
  return (input || 'Kru')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

function formatDateId(dateStr?: string): string {
  if (!dateStr) return '....................';
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function addPageFooters(doc: jsPDF, docLabel: string) {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(12, pageHeight - 10, pageWidth - 12, pageHeight - 10);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...HARA_MUTED);
    doc.text(`HARA Chicken · ${docLabel} · Revisi v2`, 12, pageHeight - 6);
    doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - 12, pageHeight - 6, { align: 'right' });
  }
}

export function exportUjiLisanV2Pdf(record: UjiLisanV2Record): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(...HARA_RED);
  doc.rect(12, 10, pageWidth - 24, 18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('LEMBAR UJI LISAN KRU TRAINING', 16, 17.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text('HARA Chicken — Uji Lisan SOP (15 Topik Sampling dari 38 Topik · Revisi v2)', 16, 23.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('UJI SAMPLING: 15 / 38 TOPIK', pageWidth - 16, 17.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text('SKOR MAKS 75 · LULUS >= 57 (75%)', pageWidth - 16, 23.5, { align: 'right' });

  // Identitas Kru Table
  const outletLabel = record.nama_outlet
    ? `${record.nama_outlet} (${record.kode_outlet})`
    : record.kode_outlet || '-';

  autoTable(doc, {
    startY: 31,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      fontSize: 8.2,
      cellPadding: 2.2,
      textColor: HARA_DARK,
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    body: [
      [
        { content: 'Nama Kru', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG, cellWidth: 26 } },
        { content: record.nama_kru || '-', styles: { cellWidth: 44 } },
        { content: 'Outlet', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG, cellWidth: 20 } },
        { content: outletLabel, styles: { cellWidth: 42 } },
        { content: 'Tipe Outlet', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG, cellWidth: 22 } },
        {
          content: `${record.tipe_outlet === 'Regular' ? '[x]' : '[ ]'} Regular  ${
            record.tipe_outlet === 'Extra' ? '[x]' : '[ ]'
          } Extra`,
        },
      ],
      [
        { content: 'Penguji', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG } },
        { content: record.penguji || UJI_LISAN_V2_META.pengujiDefault },
        { content: 'Tanggal Uji', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG } },
        { content: formatDateId(record.tanggal_uji) },
        { content: 'Paket Soal', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG } },
        {
          content: `${record.paket_soal === 'A' ? '[x]' : '[ ]'} A  ${
            record.paket_soal === 'B' ? '[x]' : '[ ]'
          } B  ${record.paket_soal === 'C' ? '[x]' : '[ ]'} C`,
          styles: { fontStyle: 'bold' },
        },
      ],
      [
        { content: 'Status Kru', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG } },
        {
          content: `${record.status_kru === 'Kru Baru (Pra-Outlet)' ? '[x]' : '[ ]'} Kru Baru (Pra-Outlet)     ${
            record.status_kru === 'Sudah Kontrak (Eksisting)' ? '[x]' : '[ ]'
          } Sudah Kontrak (Eksisting)`,
          colSpan: 5,
        },
      ],
    ],
  });

  // 01. Pedoman Skor
  let y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...HARA_RED);
  doc.text('01. PEDOMAN SKOR (1 - 5) & ATURAN PELAKSANAAN', 12, y);

  autoTable(doc, {
    startY: y + 2,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    headStyles: {
      fillColor: HARA_DARK,
      textColor: 255,
      fontSize: 7.8,
      cellPadding: 1.8,
    },
    styles: {
      fontSize: 7.6,
      cellPadding: 1.7,
      textColor: HARA_DARK,
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    head: [['Skor', 'Kriteria Penilaian']],
    body: UJI_LISAN_V2_RUBRIK_SKOR.map((r) => [
      { content: `${r.skor}`, styles: { halign: 'center', fontStyle: 'bold', cellWidth: 14 } },
      `${r.kriteria}`,
    ]),
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 2.5;
  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      fontSize: 7.4,
      cellPadding: 2.2,
      fillColor: HARA_SOFT_RED,
      textColor: HARA_DARK,
      lineColor: [252, 165, 165],
      lineWidth: 0.25,
    },
    body: [[`Aturan Pelaksanaan (15 Topik · ±15-20 Menit/Kru): ${UJI_LISAN_V2_META.aturanPelaksanaan}`]],
  });

  // 02. Daftar 15 Topik Uji Lisan Aktif
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...HARA_RED);
  doc.text(
    `02. HASIL PENILAIAN 15 TOPIK UJI LISAN AKTIF — PAKET ${record.paket_soal} (SKOR MAKS 75)`,
    12,
    y
  );

  const selectedSet = new Set(record.selected_topic_nos || []);
  const tableRows: Array<Array<string | Record<string, unknown>>> = [];

  for (const cat of UJI_LISAN_V2_CATEGORIES) {
    const activeCatTopics = UJI_LISAN_V2_TOPICS.filter(
      (t) => t.kategoriKode === cat.kode && selectedSet.has(t.no)
    );
    tableRows.push([
      {
        content: `${cat.kode}. ${cat.label} (${cat.rentangNo} · ${cat.kuotaLabel} · Maks ${cat.skorMaks})`,
        colSpan: 6,
        styles: {
          fillColor: [241, 245, 249],
          textColor: HARA_RED,
          fontStyle: 'bold',
          fontSize: 7.8,
        },
      },
    ]);
    for (const topic of activeCatTopics) {
      const entry = record.items?.[topic.no];
      const skor = entry?.skor ?? 0;
      const isFailKritis = topic.isWajibKritis && skor > 0 && skor < UJI_LISAN_V2_META.minSkorKritis;
      tableRows.push([
        {
          content: String(topic.no),
          styles: { halign: 'center', fontStyle: 'bold', cellWidth: 9 },
        },
        {
          content: topic.isWajibKritis ? 'Wajib [K]' : `Paket [${record.paket_soal}]`,
          styles: {
            halign: 'center',
            fontStyle: topic.isWajibKritis ? 'bold' : 'normal',
            textColor: topic.isWajibKritis ? HARA_RED : HARA_DARK,
            cellWidth: 18,
          },
        },
        {
          content: topic.topik,
          styles: { fontStyle: 'bold', cellWidth: 36 },
        },
        {
          content: `${topic.parameterKunci}${
            topic.pertanyaanPendalaman ? `\nPendalaman: ${topic.pertanyaanPendalaman}` : ''
          }`,
          styles: { fontSize: 7.1 },
        },
        {
          content: skor > 0 ? `${skor} / 5` : '.... / 5',
          styles: {
            halign: 'center',
            fontStyle: 'bold',
            cellWidth: 15,
            textColor: isFailKritis ? HARA_RED : skor >= 4 ? HARA_GREEN : HARA_DARK,
          },
        },
        {
          content: entry?.catatan || '',
          styles: { cellWidth: 24, fontSize: 7.1 },
        },
      ]);
    }
  }

  autoTable(doc, {
    startY: y + 2,
    margin: { left: 12, right: 12, bottom: 14 },
    theme: 'grid',
    headStyles: {
      fillColor: HARA_RED,
      textColor: 255,
      fontSize: 7.6,
      cellPadding: 1.8,
    },
    styles: {
      fontSize: 7.4,
      cellPadding: 1.8,
      textColor: HARA_DARK,
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
      valign: 'top',
    },
    head: [['No', 'Uji / Paket', 'Topik Uji Lisan', 'Parameter Kunci SOP & Pendalaman', 'Skor', 'Catatan']],
    body: tableRows as never,
  });

  // 03. Rekap Nilai & Pengesahan
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  if (y > 205) {
    doc.addPage();
    y = 16;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...HARA_RED);
  doc.text('03. REKAP NILAI & PENGESAHAN', 12, y);

  const recapRows = UJI_LISAN_V2_CATEGORIES.map((cat) => {
    const activeTopics = UJI_LISAN_V2_TOPICS.filter(
      (t) => t.kategoriKode === cat.kode && selectedSet.has(t.no)
    );
    const catScore = activeTopics.reduce((sum, t) => sum + (record.items?.[t.no]?.skor || 0), 0);
    let kritisCheck = '—';
    if (cat.kritisNos.length > 0) {
      const passed = cat.kritisNos.every(
        (no) => (record.items?.[no]?.skor || 0) >= UJI_LISAN_V2_META.minSkorKritis
      );
      kritisCheck = `No. ${cat.kritisNos.join(', ')}: ${passed ? '[x] Ya' : '[x] Tidak'}`;
    }
    return [
      `${cat.kode}. ${cat.label} (${cat.rentangNo})`,
      cat.kuotaLabel,
      { content: String(cat.skorMaks), styles: { halign: 'center' } },
      { content: `${catScore}`, styles: { halign: 'center', fontStyle: 'bold' } },
      { content: kritisCheck, styles: { halign: 'center' } },
    ];
  });

  recapRows.push([
    { content: 'TOTAL (5 WAJIB [K] + 10 PAKET)', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG } } as never,
    { content: '15 Topik', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG } } as never,
    { content: '75', styles: { halign: 'center', fontStyle: 'bold', fillColor: HARA_LIGHT_BG } } as never,
    { content: `${record.total_skor} / 75`, styles: { halign: 'center', fontStyle: 'bold', fillColor: HARA_LIGHT_BG } } as never,
    {
      content: `Nilai: ${record.nilai_persen.toFixed(1)}% (${record.kritis_lulus_semua ? '5 [K] OK' : 'Ada [K] < 3'})`,
      styles: {
        halign: 'center',
        fontStyle: 'bold',
        fillColor: HARA_LIGHT_BG,
        textColor: record.keputusan === 'LULUS' ? HARA_GREEN : HARA_RED,
      },
    } as never,
  ]);

  autoTable(doc, {
    startY: y + 2,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    headStyles: {
      fillColor: HARA_DARK,
      textColor: 255,
      fontSize: 7.8,
      cellPadding: 2,
    },
    styles: {
      fontSize: 7.8,
      cellPadding: 2,
      textColor: HARA_DARK,
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    head: [['Kategori Materi', 'Kuota Uji', 'Skor Maks', 'Skor Kru', 'Cek Item Kritis [K] >= 3']],
    body: recapRows as never,
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 3;
  const keputusanText =
    `Rumus Nilai Akhir: Nilai (%) = (Total Skor Kru / 75) x 100%  (Ambang Lulus: Minimal 57 / 75 Poin atau >= 75% & Seluruh 5 Item [K] >= 3)\n` +
    `Keputusan Evaluasi:  ${record.keputusan === 'LULUS' ? '[x]' : '[ ]'} LULUS (MEMENUHI STANDAR SOP)     ${
      record.keputusan === 'REMEDIAL' ? '[x]' : '[ ]'
    } REMEDIAL / UJI ULANG\n` +
    `Catatan & Jadwal Uji Ulang (Maks. H+14): ${record.catatan_penguji || '-'}${
      record.jadwal_uji_ulang ? `  |  Jadwal Uji Ulang: ${formatDateId(record.jadwal_uji_ulang)}` : ''
    }`;

  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      fontSize: 7.8,
      cellPadding: 2.8,
      textColor: HARA_DARK,
      fillColor: record.keputusan === 'LULUS' ? [240, 253, 244] : HARA_SOFT_RED,
      lineColor: record.keputusan === 'LULUS' ? [134, 239, 172] : [252, 165, 165],
      lineWidth: 0.3,
    },
    body: [[keputusanText]],
  });

  // 3-Column Signature Block
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  if (y > 248) {
    doc.addPage();
    y = 16;
  }

  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 3,
      textColor: HARA_DARK,
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
      halign: 'center',
    },
    body: [
      [
        `Peserta Uji (Kru Training),\n\n\n\nNama: ${record.nama_kru || '........................'}\nTanggal: ${formatDateId(record.tanggal_uji)}`,
        `Penguji (Tim Penilai),\n\n\n\n${record.penguji || UJI_LISAN_V2_META.pengujiDefault}\nTanggal: ${formatDateId(record.tanggal_uji)}`,
        `Mengetahui (SPV Rekrutmen & Training),\n\n\n\n${record.spv_mengetahui || UJI_LISAN_V2_META.spvMengetahuiDefault}\nTanggal: ${formatDateId(record.tanggal_uji)}`,
      ],
    ],
  });

  addPageFooters(doc, 'Lembar Uji Lisan Kru Training');
  const filename = `Uji_Lisan_v2_${sanitizeFilename(record.nama_kru)}_${record.tanggal_uji || 'export'}.pdf`;
  doc.save(filename);
}

export function exportPraktikOJTV2Pdf(record: PraktikOJTV2Record): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(...HARA_RED);
  doc.rect(12, 10, pageWidth - 24, 18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('FORMULIR PRAKTIK KRU TRAINING', 16, 17.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text('HARA Chicken — Ceklis Praktik Kerja (OJT) · Revisi v2', 16, 23.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text('97 ITEM · LULUS >= 75%', pageWidth - 16, 17.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text(
    `CAPAIAN: ${record.capaian_persen.toFixed(1)}% (${record.keputusan})`,
    pageWidth - 16,
    23.5,
    { align: 'right' }
  );

  // Identitas Kru
  const outletLabel = record.nama_outlet
    ? `${record.nama_outlet} (${record.kode_outlet})`
    : record.kode_outlet || '-';

  autoTable(doc, {
    startY: 31,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      fontSize: 8.1,
      cellPadding: 2.1,
      textColor: HARA_DARK,
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    body: [
      [
        { content: 'Nama Kru', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG, cellWidth: 25 } },
        { content: record.nama_kru || '-', styles: { cellWidth: 44 } },
        { content: 'Outlet', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG, cellWidth: 22 } },
        { content: outletLabel, styles: { cellWidth: 42 } },
        { content: 'Tipe Outlet', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG, cellWidth: 21 } },
        {
          content: `${record.tipe_outlet === 'Regular' ? '[x]' : '[ ]'} Regular  ${
            record.tipe_outlet === 'Extra' ? '[x]' : '[ ]'
          } Extra`,
        },
      ],
      [
        { content: 'Mulai OJT', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG } },
        { content: formatDateId(record.mulai_ojt) },
        { content: 'Batas Evaluasi', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG } },
        {
          content: `${record.batas_evaluasi === 'H+30' ? '[x]' : '[ ]'} H+30   ${
            record.batas_evaluasi === 'H+14' ? '[x]' : '[ ]'
          } H+14`,
        },
        { content: 'Penilai', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG } },
        { content: record.penilai_nama || 'Kepala Outlet / SPV' },
      ],
      [
        { content: 'Status Kru', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG } },
        {
          content: `${record.status_kru === 'Kru Baru (Pra-Outlet)' ? '[x]' : '[ ]'} Kru Baru (Pra-Outlet)     ${
            record.status_kru === 'Sudah Kontrak (Eksisting)' ? '[x]' : '[ ]'
          } Sudah Kontrak (Eksisting)`,
          colSpan: 5,
        },
      ],
    ],
  });

  // Ketentuan Ceklis
  let y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 2.5;
  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      fontSize: 7.3,
      cellPadding: 2,
      fillColor: HARA_SOFT_RED,
      textColor: HARA_DARK,
      lineColor: [252, 165, 165],
      lineWidth: 0.2,
    },
    body: [[`Ketentuan Ceklis & Penilaian Praktik: ${PRAKTIK_OJT_V2_META.ketentuanCeklis}`]],
  });

  // 7 Sections (97 Items)
  for (const sec of PRAKTIK_OJT_V2_SECTIONS) {
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4.5;
    if (y > 260) {
      doc.addPage();
      y = 14;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(...HARA_RED);
    doc.text(`${sec.kode}. ${sec.label.toUpperCase()} (${sec.targetItem} ITEM)`, 12, y);

    const secItems = PRAKTIK_OJT_V2_ITEMS.filter((i) => i.bagianKode === sec.kode);
    const bodyRows: Array<Array<string | Record<string, unknown>>> = [];
    let lastSub: string | null = null;

    for (const item of secItems) {
      if (item.subBagian && item.subBagian !== lastSub) {
        lastSub = item.subBagian;
        bodyRows.push([
          {
            content: item.subBagian,
            colSpan: 6,
            styles: {
              fillColor: [241, 245, 249],
              textColor: HARA_DARK,
              fontStyle: 'bold',
              fontSize: 7.4,
            },
          },
        ]);
      }

      const entry = record.items?.[item.no];
      const status = entry?.status || 'belum';
      const statusDisplay =
        status === 'terlaksana' ? '[v] Selesai' : status === 'na' ? 'N/A' : '[ ] Belum';
      const statusColor =
        status === 'terlaksana' ? HARA_GREEN : status === 'na' ? HARA_AMBER : HARA_MUTED;

      bodyRows.push([
        { content: String(item.no), styles: { halign: 'center', fontStyle: 'bold', cellWidth: 9 } },
        {
          content: `${item.judul}: ${item.deskripsi}`,
          styles: { fontSize: 7.1 },
        },
        {
          content: statusDisplay,
          styles: {
            halign: 'center',
            fontStyle: status !== 'belum' ? 'bold' : 'normal',
            textColor: statusColor,
            cellWidth: 18,
          },
        },
        {
          content: entry?.tanggal ? formatDateId(entry.tanggal) : '',
          styles: { halign: 'center', cellWidth: 18, fontSize: 6.9 },
        },
        {
          content: entry?.paraf || '',
          styles: { halign: 'center', cellWidth: 13, fontSize: 7 },
        },
        {
          content: entry?.keterangan || '',
          styles: { cellWidth: 23, fontSize: 6.9 },
        },
      ]);
    }

    autoTable(doc, {
      startY: y + 1.8,
      margin: { left: 12, right: 12, bottom: 14 },
      theme: 'grid',
      headStyles: {
        fillColor: HARA_DARK,
        textColor: 255,
        fontSize: 7.4,
        cellPadding: 1.6,
      },
      styles: {
        fontSize: 7.2,
        cellPadding: 1.5,
        textColor: HARA_DARK,
        lineColor: [203, 213, 225],
        lineWidth: 0.2,
        valign: 'top',
      },
      head: [['No', 'Kegiatan Praktik & Standar Parameter SOP', 'Ceklis', 'Tanggal', 'Paraf', 'Ket. / N/A']],
      body: bodyRows as never,
    });
  }

  // 08. Rekap Penilaian & Pengesahan
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  if (y > 185) {
    doc.addPage();
    y = 16;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...HARA_RED);
  doc.text('08. REKAP PENILAIAN & PENGESAHAN', 12, y);

  const rekapRows = PRAKTIK_OJT_V2_SECTIONS.map((sec) => {
    const secItems = PRAKTIK_OJT_V2_ITEMS.filter((i) => i.bagianKode === sec.kode);
    let done = 0;
    let na = 0;
    for (const it of secItems) {
      const st = record.items?.[it.no]?.status || 'belum';
      if (st === 'terlaksana') done++;
      else if (st === 'na') na++;
    }
    const denom = Math.max(0, sec.targetItem - na);
    const pct = denom > 0 ? (done / denom) * 100 : 100;
    return [
      `${sec.kode}. ${sec.label}`,
      { content: String(sec.targetItem), styles: { halign: 'center' } },
      { content: String(done), styles: { halign: 'center', fontStyle: 'bold', textColor: HARA_GREEN } },
      { content: String(na), styles: { halign: 'center', textColor: HARA_AMBER } },
      { content: `${pct.toFixed(1)} %`, styles: { halign: 'center', fontStyle: 'bold' } },
    ];
  });

  rekapRows.push([
    { content: 'TOTAL', styles: { fontStyle: 'bold', fillColor: HARA_LIGHT_BG } } as never,
    { content: '97', styles: { halign: 'center', fontStyle: 'bold', fillColor: HARA_LIGHT_BG } } as never,
    { content: String(record.total_terlaksana), styles: { halign: 'center', fontStyle: 'bold', fillColor: HARA_LIGHT_BG, textColor: HARA_GREEN } } as never,
    { content: String(record.total_na), styles: { halign: 'center', fontStyle: 'bold', fillColor: HARA_LIGHT_BG, textColor: HARA_AMBER } } as never,
    {
      content: `${record.capaian_persen.toFixed(1)} %`,
      styles: {
        halign: 'center',
        fontStyle: 'bold',
        fillColor: HARA_LIGHT_BG,
        textColor: record.keputusan === 'TUNTAS' ? HARA_GREEN : HARA_RED,
      },
    } as never,
  ]);

  autoTable(doc, {
    startY: y + 2,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    headStyles: {
      fillColor: HARA_RED,
      textColor: 255,
      fontSize: 7.8,
      cellPadding: 2,
    },
    styles: {
      fontSize: 7.8,
      cellPadding: 2,
      textColor: HARA_DARK,
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    head: [['Bagian / Stasiun Evaluasi Praktik', 'Target Item', 'Terlaksana (v)', 'Item N/A', 'Capaian (%)']],
    body: rekapRows as never,
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 3;
  const keputusanBox =
    `Rumus Penilaian Praktik: Capaian (%) = [ Total Terlaksana (v) / (97 - Total Item N/A) ] x 100%  (Standar Lulus: Minimal 75% Item Berlaku Terceklis)\n` +
    `Keputusan Evaluasi Praktik:  ${record.keputusan === 'TUNTAS' ? '[x]' : '[ ]'} TUNTAS (LULUS PRAKTIK OJT)     ${
      record.keputusan === 'BELUM TUNTAS' ? '[x]' : '[ ]'
    } BELUM TUNTAS (PERLU PENDAMPINGAN ULANG)\n` +
    `Catatan Evaluasi Kepala Outlet / SPV: ${record.catatan_evaluasi || '-'}` +
    (record.verifikasi_status === 'Terverifikasi'
      ? `\nVerifikasi Tim Penilai: Terverifikasi oleh ${record.verifikator_nama} (${formatDateId(record.verifikasi_tanggal)})${
          record.verifikasi_catatan ? ` — ${record.verifikasi_catatan}` : ''
        }`
      : '');

  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      fontSize: 7.7,
      cellPadding: 2.6,
      textColor: HARA_DARK,
      fillColor: record.keputusan === 'TUNTAS' ? [240, 253, 244] : HARA_SOFT_RED,
      lineColor: record.keputusan === 'TUNTAS' ? [134, 239, 172] : [252, 165, 165],
      lineWidth: 0.3,
    },
    body: [[keputusanBox]],
  });

  // 3-Column Signature Block
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  if (y > 248) {
    doc.addPage();
    y = 16;
  }

  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 3,
      textColor: HARA_DARK,
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
      halign: 'center',
    },
    body: [
      [
        `Kru Training,\n\n\n\nNama: ${record.nama_kru || '........................'}\nTanggal: ${formatDateId(record.updated_at || record.mulai_ojt)}`,
        `Penilai (Kepala Outlet / SPV),\n\n\n\nNama: ${record.penilai_nama || '........................'}\nTanggal: ${formatDateId(record.updated_at || record.mulai_ojt)}`,
        `Verifikasi (Tim Penilai),\n\n\n\n${record.verifikator_nama || PRAKTIK_OJT_V2_META.verifikatorDefault}\nTanggal: ${formatDateId(record.verifikasi_tanggal)}`,
      ],
    ],
  });

  addPageFooters(doc, 'Formulir Praktik Kru Training (97 Item)');
  const filename = `Praktik_OJT_v2_${sanitizeFilename(record.nama_kru)}_${record.mulai_ojt || 'export'}.pdf`;
  doc.save(filename);
}
