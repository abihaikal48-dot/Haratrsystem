import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  AllocationPlanResult,
  AllocatorDay,
  EquipmentCapacityConfig,
} from './smartTaskAllocator';

const BRAND_CRIMSON: [number, number, number] = [150, 23, 27]; // #96171B
const BRAND_SLATE: [number, number, number] = [15, 23, 42]; // #0F172A
const MUTED_SLATE: [number, number, number] = [100, 116, 139]; // #64748B
const LIGHT_BG: [number, number, number] = [248, 250, 252]; // #F8FAFC
const BORDER_SLATE: [number, number, number] = [226, 232, 240]; // #E2E8F0

export interface KitchenSheetPdfParams {
  batchName: string;
  batchNumber?: string;
  day: AllocatorDay;
  plan: AllocationPlanResult;
  equipmentCapacity: EquipmentCapacityConfig;
}

/**
 * Generates a single-page A4 Landscape printable sheet designed to be taped on the training kitchen wall.
 */
export function exportSmartTaskAllocatorPdf(params: KitchenSheetPdfParams): void {
  const { batchName, batchNumber, day, plan, equipmentCapacity } = params;
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297
  const pageHeight = doc.internal.pageSize.getHeight(); // 210
  const marginX = 10;

  // Top crimson bar
  doc.setFillColor(...BRAND_CRIMSON);
  doc.rect(0, 0, pageWidth, 4, 'F');

  // Title Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...BRAND_SLATE);
  doc.text(`HARA TROS · PEMBAGIAN TUGAS & STATION (${day.toUpperCase()})`, marginX, 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED_SLATE);
  const subTitle = [
    batchNumber ? `Batch: ${batchNumber} · ${batchName}` : `Batch: ${batchName}`,
    `SOP: HC-SOP-11-PKP`,
    `Dicetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`,
  ].join('   |   ');
  doc.text(subTitle, marginX, 16);

  // Right-aligned compact summary pill box
  const summaryRight = `${plan.presentCount}/${plan.totalCount} Hadir  ·  ${plan.ratioLabel}`;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...BRAND_CRIMSON);
  doc.text(summaryRight, pageWidth - marginX, 11.5, { align: 'right' });

  const volumeSummary =
    day === 'Day I'
      ? `Day I Bag. II: ${plan.day1Bag2Total} porsi (${plan.autoScaleTierLabel})`
      : `All Crew: Enoki ${plan.presentCount} & Kentang ${plan.presentCount}  ·  Minuman: ${plan.day2DrinksTotal} gelas`;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED_SLATE);
  doc.text(volumeSummary, pageWidth - marginX, 16, { align: 'right' });

  doc.setDrawColor(...BORDER_SLATE);
  doc.setLineWidth(0.3);
  doc.line(marginX, 18.5, pageWidth - marginX, 18.5);

  // Build rows sorted SK I then SK II
  const ordered = plan.isMergedSingleSK
    ? plan.participants
    : [
        ...plan.participants.filter((p) => p.sk === 'SK I'),
        ...plan.participants.filter((p) => p.sk === 'SK II'),
      ];

  const tableBody = ordered.map((p, idx) => {
    const skLabel = plan.isMergedSingleSK ? '1 SK' : p.effectiveSK;
    let taskText = '';
    if (day === 'Day I') {
      const b1 = p.day1Bag1.map((t) => t.shortName).join(', ');
      const b2 = p.day1Bag2
        .map((t) => (t.qty > 1 ? `${t.shortName} ×${t.qty}` : t.shortName))
        .join(', ');
      taskText = `Bag I: ${b1 || '-'}${b2 ? `\nBag II: ${b2}` : ''}`;
    } else {
      const mn = p.day2Main.map((t) => t.shortName).join(', ');
      const dr = p.day2Drinks
        .map((t) => (t.qty > 1 ? `${t.shortName} ×${t.qty}` : t.shortName))
        .join(', ');
      taskText = `All Crew: Enoki (PERTAMA), Kentang${mn ? `\nUtama: ${mn}` : ''}${
        dr ? `\nMinuman: ${dr}` : ''
      }`;
    }
    const est = day === 'Day I' ? `${p.activeMinutesDay1} mnt` : `${p.activeMinutesDay2} mnt`;
    const notes = p.balancerNotes.length > 0 ? p.balancerNotes.join(' · ') : '—';
    return [String(idx + 1), skLabel, `${p.nama_kru}\n(${p.kode_outlet})`, taskText, est, notes];
  });

  autoTable(doc, {
    startY: 21,
    margin: { left: marginX, right: marginX },
    head: [['No', 'SK', 'Nama Kru (Outlet)', `Daftar Tugas ${day}`, 'Beban', 'Catatan Balancing']],
    body: tableBody,
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      textColor: BRAND_SLATE,
      lineColor: BORDER_SLATE,
      lineWidth: 0.2,
      valign: 'top',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: BRAND_CRIMSON,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'left',
      cellPadding: 2,
    },
    alternateRowStyles: {
      fillColor: LIGHT_BG,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
      2: { cellWidth: 44, fontStyle: 'bold' },
      3: { cellWidth: 131 },
      4: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
      5: { cellWidth: 62 },
    },
  });

  // Lower section: Equipment Sequence + Blender Waves / Kill-Switches
  const afterTableY = Math.min(((doc as any).lastAutoTable?.finalY || 110) + 5, 146);
  const gap = 4;
  const colCount = day === 'Day II' ? 3 : 2;
  const boxW = (pageWidth - marginX * 2 - gap * (colCount - 1)) / colCount;
  const boxH = Math.max(38, pageHeight - afterTableY - 12);

  const drawPanelBox = (
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
    lines: string[]
  ) => {
    doc.setFillColor(...LIGHT_BG);
    doc.setDrawColor(...BORDER_SLATE);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, y, w, h, 1.5, 1.5, 'FD');

    doc.setFillColor(...BRAND_SLATE);
    doc.rect(x, y, w, 5.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(255, 255, 255);
    doc.text(title, x + 2.5, y + 3.9);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...BRAND_SLATE);
    let cursorY = y + 9;
    const maxY = y + h - 2;
    lines.forEach((rawLine) => {
      if (cursorY > maxY) return;
      const wrapped = doc.splitTextToSize(rawLine, w - 5);
      wrapped.forEach((ln: string) => {
        if (cursorY <= maxY) {
          doc.text(ln, x + 2.5, cursorY);
          cursorY += 3.2;
        }
      });
      cursorY += 0.7;
    });
  };

  const fryerSteps = day === 'Day I' ? plan.fryerTimelineDay1 : plan.fryerTimelineDay2;
  const fryerLines = [
    ...fryerSteps.map(
      (s) => `${s.order}. ${s.title} — ${s.tempOrZone} (${s.duration}): ${s.detail}`
    ),
    `Kapasitas: ${equipmentCapacity.deep_fryer} Deep Fryer · ${equipmentCapacity.kompor_dua_tungku * 2} Tungku · ${equipmentCapacity.wastafel} Wastafel`,
  ];

  drawPanelBox(marginX, afterTableY, boxW, boxH, `URUTAN DEEP FRYER & ALAT (${day})`, fryerLines);

  if (day === 'Day II') {
    const waveLines = plan.blenderWaves.map((w) => {
      const names =
        w.assignments.length > 0
          ? w.assignments.map((a) => `${a.nama_kru} (${a.qty}×)`).join(', ')
          : 'Tidak ada';
      return `Gelombang ${w.wave} (${w.flavor}): ${names}${w.rizeAfterLabel ? `  ->  ${w.rizeAfterLabel}` : ''}`;
    });
    waveLines.push('Orange & Susu Coklat bebas blender (non-blender).');
    waveLines.push('Bubuk coklat & MS wajib dilarutkan 50 ml air hangat dulu.');
    drawPanelBox(
      marginX + boxW + gap,
      afterTableY,
      boxW,
      boxH,
      `ANTRIAN ${equipmentCapacity.blender} BLENDER (3 GELOMBANG · 2× BILAS)`,
      waveLines
    );

    const ksLines = plan.killSwitchesDay2.map((k, i) => `${i + 1}. ${k}`);
    drawPanelBox(
      marginX + (boxW + gap) * 2,
      afterTableY,
      boxW,
      boxH,
      'KILL-SWITCH SOP (HC-SOP-11-PKP)',
      ksLines
    );
  } else {
    const ksLines = plan.killSwitchesDay1.map((k, i) => `${i + 1}. ${k}`);
    drawPanelBox(
      marginX + boxW + gap,
      afterTableY,
      boxW,
      boxH,
      'KILL-SWITCH SOP (HC-SOP-11-PKP)',
      ksLines
    );
  }

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...MUTED_SLATE);
  doc.text(
    'Dokumen Operasional Dapur Training HARA Chicken · Standar HC-SOP-11-PKP · Tempel di area meja preparasi.',
    marginX,
    pageHeight - 5
  );
  doc.text('Halaman 1 / 1', pageWidth - marginX, pageHeight - 5, { align: 'right' });

  const safeBatch = (batchNumber || batchName || 'batch').replace(/[^a-zA-Z0-9_-]+/g, '_');
  doc.save(`HARA_Pembagi_Tugas_${safeBatch}_${day.replace(/\s+/g, '')}.pdf`);
}
