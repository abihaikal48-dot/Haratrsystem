import { PenilaianPraktikOnboardingProduk } from '../types';
import { authFetch } from './authSession';

export const GOOGLE_SHEET_WEBHOOK_STORAGE_KEY = 'hara_google_sheet_webhook_url';
export const GOOGLE_SHEET_DOC_STORAGE_KEY = 'hara_google_sheet_doc_url';
export const DEFAULT_GOOGLE_SHEET_WEBHOOK = 'https://script.google.com/macros/s/AKfycbyOdNACeBvN7gDxGPV0THoUDyYxTbr9CYm7aI8BtRAd4dV_Dz0gFmV4fjoEJDjkWWfPFg/exec';

export function getSavedGoogleSheetWebhook(): string {
  try {
    const val = localStorage.getItem(GOOGLE_SHEET_WEBHOOK_STORAGE_KEY);
    if (val && val.trim().startsWith('http')) return val.trim();
  } catch {
    // fallback
  }
  return DEFAULT_GOOGLE_SHEET_WEBHOOK;
}

export function saveGoogleSheetWebhook(url: string): void {
  try {
    localStorage.setItem(GOOGLE_SHEET_WEBHOOK_STORAGE_KEY, url.trim());
  } catch {
    // Ignore storage errors
  }
}

export function getSavedGoogleSheetDocUrl(): string {
  try {
    return localStorage.getItem(GOOGLE_SHEET_DOC_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveGoogleSheetDocUrl(url: string): void {
  try {
    localStorage.setItem(GOOGLE_SHEET_DOC_STORAGE_KEY, url.trim());
  } catch {
    // Ignore storage errors
  }
}

export const getGoogleSheetWebhookUrl = getSavedGoogleSheetWebhook;
export const saveGoogleSheetWebhookUrl = saveGoogleSheetWebhook;
export const getGoogleSheetDocUrl = getSavedGoogleSheetDocUrl;

export const OUTLET_REAL_NAME_MAP: Record<string, string> = {
  'gto': 'Gito Gati',
  'glg': 'Glagahsari',
  'brb': 'Borobudur',
  'pdg': 'Pandega',
  'pdw': 'Pandowoharjo',
  'jmb': 'Jambon',
  'pwj': 'Purworejo',
  'srg': 'Sorogenen',
  'mjl': 'Monjali',
  'smo': 'Mobile Outlet',
  'mobile': 'Mobile Outlet',
  'mobile outlet': 'Mobile Outlet',
  'gdn': 'Area Godean',
  'kmd': 'Kamdanen',
  'lmp': 'Kantor Lempongsari',
  'krt': 'Kertek',
  'kertek': 'Kertek',
  'rsi': 'RSI',
  'mgl': 'Magelang Tidar',
  'tidar': 'Magelang Tidar',
  'magelang tidar': 'Magelang Tidar',
  'jkl13': 'Jakal 13',
  'jakal 13': 'Jakal 13',
  'wns': 'Jl Wonosari',
  'wonosari': 'Jl Wonosari',
  'jl wonosari': 'Jl Wonosari',
  'prg': 'Jl Parangtritis',
  'parangtritis': 'Jl Parangtritis',
  'jl parangtritis': 'Jl Parangtritis',
  'event : jl parangtritis': 'Event : Jl Parangtritis',
  'event jl parangtritis': 'Event : Jl Parangtritis',
  'rgl': 'Ronggolawe',
  'ronggolawe': 'Ronggolawe',
  'hc-mgl01': 'Magelang Tidar',
  'hc-ptp01': 'Patangpuluhan',
  'patangpuluhan': 'Patangpuluhan',
  'hc-kds01': 'Kadisoka',
  'kadisoka': 'Kadisoka',
  'hc-myg01': 'Mayungan',
  'mayungan': 'Mayungan',
  'hc-krp01': 'Krapyak',
  'krapyak': 'Krapyak',
  'hc-btnt01': 'Bantul Niten',
  'bantul niten': 'Bantul Niten',
  'hc-bki01': 'Baki',
  'baki': 'Baki',
  'hc-pool01': 'Crew Support Mobile Outlet (Tim Pooling)',
  'pooling': 'Crew Support Mobile Outlet (Tim Pooling)',
  'crew support mobile outlet (tim pooling)': 'Crew Support Mobile Outlet (Tim Pooling)',
  'hc-plg01': 'Palagan',
  'palagan': 'Palagan',
  'kepala outlet palagan': 'Palagan',
  'hc-cdc01': 'Condongcatur',
  'condongcatur': 'Condongcatur',
  'hc-prb01': 'Prambanan',
  'prambanan': 'Prambanan',
  'hc-brb01': 'Berbah',
  'berbah': 'Berbah',
  'hc-dma01': 'Jl Damai',
  'jl damai': 'Jl Damai',
  'hc-ply01': 'Playen',
  'playen': 'Playen',
  'hc-krg01': 'Kronggahan',
  'kronggahan': 'Kronggahan',
  'hc-plr01': 'Pleret',
  'pleret': 'Pleret',
  'hc-jkl13': 'Jakal 13',
  'hc-cbg01': 'Cebongan',
  'cebongan': 'Cebongan',
  'hc-glg01': 'Glagahsari',
  'glagahsari': 'Glagahsari',
  'hc-wtj01': 'Wates Sutijab',
  'wates sutijab': 'Wates Sutijab',
  'hc-nlg01': 'Nologaten',
  'nologaten': 'Nologaten',
  'hq-spv01': 'SPV Area',
  'spv area': 'SPV Area',
  'out-001': 'Gito Gati',
  'out-002': 'Glagahsari',
  'out-003': 'Borobudur',
  'out-004': 'Pandega',
  'out-005': 'Pandowoharjo',
  'out-006': 'Jambon',
  'out-007': 'Purworejo',
  'out-008': 'Sorogenen',
  'out-009': 'Monjali',
  'out-010': 'Mobile Outlet',
  'out-011': 'Area Godean',
  'out-012': 'Kamdanen',
  'out-tc': 'Kantor Lempongsari',
};

export function resolveRealOutletName(raw?: string): string {
  if (!raw) return 'Kantor Lempongsari';
  const clean = raw.trim().toLowerCase();
  if (OUTLET_REAL_NAME_MAP[clean]) {
    return OUTLET_REAL_NAME_MAP[clean];
  }
  const knownRealNames = [
    'Kertek', 'Borobudur', 'RSI', 'Magelang Tidar', 'Jakal 13',
    'Patangpuluhan', 'Kadisoka', 'Mayungan', 'Krapyak', 'Bantul Niten',
    'Baki', 'Condongcatur', 'Prambanan', 'Berbah', 'Jl Damai', 'Playen', 'Kronggahan',
    'Pleret', 'Cebongan', 'Wates Sutijab', 'Nologaten',
    'Crew Support Mobile Outlet (Tim Pooling)', 'SPV Area', 'Pooling', 'Palagan',
    'Mobile Outlet', 'Jl Wonosari', 'Jl Parangtritis', 'Event : Jl Parangtritis',
    'Ronggolawe', 'Gito Gati', 'Glagahsari', 'Pandega', 'Pandowoharjo',
    'Jambon', 'Purworejo', 'Sorogenen', 'Monjali', 'Area Godean', 'Kamdanen', 'Kantor Lempongsari'
  ];
  for (const n of knownRealNames) {
    if (clean.includes(n.toLowerCase())) return n;
  }
  return raw;
}

/**
 * Kirim rekaman penilaian ke Google Spreadsheet via Webhook Google Apps Script.
 * Menggunakan mode 'no-cors' agar request dari browser diizinkan tanpa CORS preflight block.
 */
export async function syncPenilaianToGoogleSheets(
  penilaian: PenilaianPraktikOnboardingProduk,
  customWebhookUrl?: string
): Promise<{ success: boolean; message: string }> {
  const webhookUrl = customWebhookUrl || getSavedGoogleSheetWebhook();
  if (!webhookUrl) {
    return {
      success: false,
      message: 'URL Webhook Google Sheets belum diatur di Pengaturan Koneksi.',
    };
  }

  const kruNama = penilaian.nama_kru || penilaian.kru_nama || 'Kru HARA';
  const lokasiTC = penilaian.lokasi_tc || 'Kantor Lempongsari';
  const rawOutlet = penilaian.outlet_penempatan || penilaian.nama_outlet || penilaian.kode_outlet || penilaian.outlet || 'Gito Gati';
  const outletPenempatan = resolveRealOutletName(rawOutlet);
  const stasiun = penilaian.station_label || penilaian.station || penilaian.posisi_stasiun || '-';
  const durasi = penilaian.waktu_detik ?? penilaian.durasi_detik ?? 0;
  const target = penilaian.target_detik ?? penilaian.standar_durasi_detik ?? 0;
  const durasiMenitTeks = (durasi / 60).toFixed(1) + ' menit';
  const targetMenitTeks = (target / 60).toFixed(1) + ' menit';
  const statusWaktu = penilaian.status_waktu || (durasi && target ? (durasi <= target ? 'Tepat Waktu' : 'Terlambat') : 'Tepat Waktu');
  const skorLangkah = penilaian.skor_prosedur ?? penilaian.skor_langkah_sop ?? penilaian.skor_langkah_teknis ?? 85;
  const skorWaktu = penilaian.skor_waktu ?? 85;
  const skorKnowledge = penilaian.skor_knowledge ?? 85;
  const skorKebersihan = penilaian.skor_kebersihan ?? 90;
  const skorKerjasama = penilaian.skor_kerjasama ?? 90;
  const totalSkor =
    penilaian.skor_akhir ??
    penilaian.total_skor ??
    Math.round(skorLangkah * 0.5 + skorWaktu * 0.3 + skorKnowledge * 0.2);
  const kelulusan = penilaian.status_kelulusan || penilaian.status || (totalSkor >= 70 ? 'Lulus Kompeten' : 'Perlu Remedial');
  const trainer = penilaian.penilai_nama || penilaian.nama_trainer || penilaian.trainer_nama || 'Trainer HARA';
  const catatan = penilaian.catatan || penilaian.catatan_evaluasi || '-';

  const payload = {
    action: 'ADD_PENILAIAN',
    timestamp: new Date().toISOString(),
    id: penilaian.id,
    tanggal: penilaian.tanggal,
    batch_id: penilaian.batch_id || penilaian.batch_name || 'Batch 30-31 Okt 2026',
    kru_nama: kruNama,
    kru_id: penilaian.kru_id || '-',
    lokasi_tc: lokasiTC,
    outlet_penempatan: outletPenempatan,
    outlet: outletPenempatan,
    posisi_stasiun: stasiun,
    produk_nama: penilaian.produk_nama,
    durasi_detik: durasi,
    target_detik: target,
    durasi_menit: Number((durasi / 60).toFixed(1)),
    target_menit: Number((target / 60).toFixed(1)),
    durasi_menit_teks: durasiMenitTeks,
    target_menit_teks: targetMenitTeks,
    status_waktu: statusWaktu,
    skor_langkah_teknis: skorLangkah,
    skor_waktu: skorWaktu,
    skor_knowledge: skorKnowledge,
    skor_kebersihan_5s: skorKebersihan,
    skor_kerjasama_tim: skorKerjasama,
    total_skor: totalSkor,
    status_kelulusan: kelulusan,
    trainer_nama: trainer,
    catatan_evaluasi: catatan,
  };

  // 1. Coba kirim lewat Backend Proxy Server (Lebih aman, tidak bocor di Network tab browser)
  try {
    const { proxyGoogleSheetSync } = await import('./serverSync');
    const proxyRes = await proxyGoogleSheetSync(payload, webhookUrl);
    if (proxyRes.success) {
      return proxyRes;
    }
  } catch {
    // Fallback ke direct fetch jika backend server proxy tidak merespon
  }

  // 2. Fallback direct browser fetch (mode 'no-cors')
  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      mode: 'no-cors',
    });

    return {
      success: true,
      message: 'Berhasil dikirim ke Google Spreadsheet.',
    };
  } catch (error: any) {
    console.error('Error sync ke Google Sheet:', error);
    return {
      success: false,
      message: `Gagal sinkronisasi: ${error?.message || 'Koneksi terputus'}`,
    };
  }
}

/**
 * Uji kirim sinyal ping ke Webhook Google Apps Script
 */
export async function testGoogleSheetWebhook(webhookUrl: string): Promise<{ success: boolean; message: string }> {
  if (!webhookUrl || !webhookUrl.startsWith('https://script.google.com/')) {
    return {
      success: false,
      message: 'URL tidak valid. Harus diawali dengan https://script.google.com/macros/s/...',
    };
  }

  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'PING', timestamp: new Date().toISOString() }),
      mode: 'no-cors',
    });
    return {
      success: true,
      message: 'Sinyal Webhook terkirim! Periksa baris log pada Google Spreadsheet Anda.',
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Gagal menghubungi URL: ${err?.message || 'Error jaringan'}`,
    };
  }
}

/**
 * Ekspor daftar penilaian langsung ke format CSV (bisa langsung dibuka di Excel & Google Sheets)
 * Lengkap dengan Nilai Sikap 5S, Kerjasama Tim, Outlet Penempatan, dan Lokasi TC
 */
export function exportPenilaianToCSV(data: PenilaianPraktikOnboardingProduk[], filename = 'Laporan_Penilaian_Onboarding_HARA.csv'): void {
  if (!data || data.length === 0) {
    console.warn('Belum ada data penilaian untuk diekspor.');
    return;
  }

  const headers = [
    'No',
    'ID Penilaian',
    'Tanggal Uji',
    'Batch Onboarding',
    'Nama Kru (Peserta)',
    'Lokasi Pelatihan (TC)',
    'Outlet Penempatan',
    'Stasiun Kerja',
    'Menu / SOP Produk',
    'Durasi Aktual (Menit)',
    'Target SOS (Menit)',
    'Status Kecepatan',
    'Skor Prosedur Kerja SOP (50%)',
    'Skor Waktu SOS (30%)',
    'Skor Knowledge SOP (20%)',
    'Skor Sikap 5S & Kebersihan',
    'Skor Kerjasama Tim',
    'Total Skor Akhir',
    'Status Kelulusan',
    'Trainer / Asesor',
    'Catatan Evaluasi',
  ];

  const rows = data.map((item, idx) => {
    const kruNama = item.nama_kru || item.kru_nama || 'Kru HARA';
    const lokasiTC = item.lokasi_tc || 'Kantor Lempongsari';
    const rawOutlet = item.outlet_penempatan || item.nama_outlet || item.kode_outlet || item.outlet || 'Gito Gati';
    const outletPenempatan = resolveRealOutletName(rawOutlet);
    const stasiun = item.station_label || item.station || item.posisi_stasiun || '-';
    const durasi = item.waktu_detik ?? item.durasi_detik ?? 0;
    const target = item.target_detik ?? item.standar_durasi_detik ?? 0;
    const durasiMenitTeks = (durasi / 60).toFixed(1) + ' menit';
    const targetMenitTeks = (target / 60).toFixed(1) + ' menit';
    const statusWaktu = item.status_waktu || (durasi && target ? (durasi <= target ? 'Tepat Waktu' : 'Terlambat') : 'Tepat Waktu');
    const skorLangkah = item.skor_prosedur ?? item.skor_langkah_sop ?? item.skor_langkah_teknis ?? 85;
    const skorWaktu = item.skor_waktu ?? 85;
    const skorKnowledge = item.skor_knowledge ?? 85;
    const skorKebersihan = item.skor_kebersihan ?? 90;
    const skorKerjasama = item.skor_kerjasama ?? 90;
    const totalSkor =
      item.skor_akhir ??
      item.total_skor ??
      Math.round(skorLangkah * 0.5 + skorWaktu * 0.3 + skorKnowledge * 0.2);
    const kelulusan = item.status_kelulusan || item.status || (totalSkor >= 70 ? 'Lulus' : 'Remedial');
    const trainer = item.penilai_nama || item.nama_trainer || item.trainer_nama || 'Trainer HARA';
    const catatan = item.catatan || item.catatan_evaluasi || '-';

    return [
      idx + 1,
      `"${item.id}"`,
      `"${item.tanggal}"`,
      `"${item.batch_id || item.batch_name || 'Batch 30-31 Okt 2026'}"`,
      `"${kruNama.replace(/"/g, '""')}"`,
      `"${lokasiTC.replace(/"/g, '""')}"`,
      `"${outletPenempatan.replace(/"/g, '""')}"`,
      `"${stasiun.replace(/"/g, '""')}"`,
      `"${(item.produk_nama || '').replace(/"/g, '""')}"`,
      `"${durasiMenitTeks}"`,
      `"${targetMenitTeks}"`,
      `"${statusWaktu}"`,
      skorLangkah,
      skorWaktu,
      skorKnowledge,
      skorKebersihan,
      skorKerjasama,
      totalSkor,
      `"${kelulusan}"`,
      `"${trainer.replace(/"/g, '""')}"`,
      `"${catatan.replace(/"/g, '""')}"`,
    ].join(',');
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Memicu sinkronisasi otomatis seluruh tabel operasional ke Google Sheets via server proxy /api/webhook/auto-sync
 */
export async function syncAllDataToGoogleSheets(
  tablesPayload: Record<string, any[]>,
  customWebhookUrl?: string
): Promise<{ success: boolean; message: string; syncedCount?: number }> {
  const webhookUrl = (customWebhookUrl || getSavedGoogleSheetWebhook()).trim();
  if (!webhookUrl || !webhookUrl.startsWith('https://script.google.com/')) {
    return {
      success: false,
      message: 'URL Web App Google Apps Script belum valid. Pastikan diawali https://script.google.com/macros/s/...',
    };
  }

  try {
    const res = await authFetch('/api/webhook/auto-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        webhookUrl,
        tables: tablesPayload,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      return {
        success: true,
        message: data.message || 'Seluruh data berhasil disinkronkan otomatis ke Google Sheets!',
        syncedCount: data.syncedCount,
      };
    }
    return {
      success: false,
      message: data.message || 'Gagal memicu sinkronisasi otomatis ke Google Sheets.',
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Gagal menghubungi server webhook: ${err?.message || 'Koneksi error'}`,
    };
  }
}

/**
 * Template Kode Google Apps Script Lengkap (Code.gs) untuk Google Sheets.
 * Otomatis membuat seluruh tab sheet terstruktur, styling header, UPSERT anti-duplikat berdasarkan ID,
 * mendukung BULK_SYNC, UPSERT_RECORD, DELETE_RECORD, PING, serta membangun Dashboard Analitik otomatis.
 */
export const HARA_APPS_SCRIPT_TEMPLATE = `/**
 * ============================================================================
 * HARA CHICKEN TRAINER & OPS - GOOGLE APPS SCRIPT AUTO-SYNC ENGINE (Code.gs)
 * ============================================================================
 * Cara Pemasangan Otomatis:
 * 1. Buka Google Sheets baru (mis. "HARA Chicken - Master Database & Analitik")
 * 2. Klik menu Extensions -> Apps Script
 * 3. Hapus semua kode bawaan, lalu Tempel (Paste) seluruh skrip ini
 * 4. Klik Simpan (Ctrl+S), lalu jalankan fungsi "initializeAllHaraSheets" sekali (opsional)
 * 5. Klik Deploy -> New deployment -> Type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Salin URL Web App (/exec) dan tempel ke menu Pengaturan Sistem aplikasi HARA
 * ============================================================================
 */

var HARA_SHEETS_CONFIG = {
  penilaian_praktik_onboarding_produk: {
    sheetName: "Data Penilaian Praktik",
    color: "#96171B",
    headers: [
      "ID", "Waktu Sync", "Tanggal Uji", "Batch ID", "Nama Kru",
      "Lokasi TC", "Outlet Penempatan", "Stasiun", "Produk SOP",
      "Durasi (Detik)", "Target (Detik)", "Skor Prosedur", "Skor Waktu",
      "Skor Knowledge", "Kebersihan 5S", "Kerjasama Tim", "Total Skor",
      "Status Kelulusan", "Trainer", "Catatan"
    ],
    mapRow: function(r, nowIso) {
      return [
        r.id || "",
        nowIso,
        r.tanggal || "",
        r.batch_id || r.nama_batch || "",
        r.nama_kru || r.kru_nama || "",
        r.lokasi_tc || "Kantor Lempongsari",
        r.outlet_penempatan || r.nama_outlet || r.kode_outlet || "",
        r.station_label || r.station || r.posisi_stasiun || "",
        r.produk_nama || "",
        Number(r.waktu_detik || r.durasi_detik || 0),
        Number(r.target_detik || r.standar_durasi_detik || 0),
        Number(r.skor_prosedur || r.skor_langkah_teknis || 0),
        Number(r.skor_waktu || 0),
        Number(r.skor_knowledge || 0),
        Number(r.skor_kebersihan || r.skor_kebersihan_5s || 0),
        Number(r.skor_kerjasama || r.skor_kerjasama_tim || 0),
        Number(r.skor_akhir || r.total_skor || 0),
        r.status_kelulusan || r.status || "",
        r.penilai_nama || r.trainer_nama || "",
        r.catatan || r.catatan_evaluasi || ""
      ];
    }
  },
  kru: {
    sheetName: "Data Kru",
    color: "#1E293B",
    headers: ["ID", "Waktu Sync", "Nama Kru", "Jabatan", "Divisi", "Outlet", "Status Karyawan", "Status Aktif", "Catatan"],
    mapRow: function(r, nowIso) {
      return [
        r.id || "", nowIso, r.nama_kru || r.nama || "", r.jabatan || "Crew Store",
        r.divisi || "", r.kode_outlet || "", r.status_karyawan || "Karyawan Baru",
        r.status_aktif || "Aktif", r.catatan || ""
      ];
    }
  },
  onboarding_batches: {
    sheetName: "Batch Onboarding",
    color: "#B45309",
    headers: ["ID", "Waktu Sync", "Nomor Batch", "Nama Batch", "Tanggal Mulai", "Tanggal Selesai", "Lokasi TC", "Status", "Jumlah Peserta", "Lead Trainer"],
    mapRow: function(r, nowIso) {
      var pesertaCount = Array.isArray(r.peserta) ? r.peserta.length : 0;
      return [
        r.id || "", nowIso, r.nomor_batch || "", r.nama_batch || "",
        r.tanggal_mulai || "", r.tanggal_selesai || "", r.kode_outlet_lokasi || "Kantor Lempongsari",
        r.status || "Berjalan", pesertaCount, r.lead_trainer || "Haikal Abi"
      ];
    }
  },
  outlets: {
    sheetName: "Data Outlet",
    color: "#0F766E",
    headers: ["ID", "Waktu Sync", "Kode Outlet", "Nama Outlet", "Alamat", "Kepala Outlet", "Area Supervisor", "Status"],
    mapRow: function(r, nowIso) {
      return [
        r.id || "", nowIso, r.kode_outlet || "", r.nama_outlet || "",
        r.alamat || "", r.kepala_outlet || "", r.area_supervisor || "", r.status_aktif || "Aktif"
      ];
    }
  },
  penilaian_sikap_kebersihan_kru: {
    sheetName: "Sikap & 5S Kru",
    color: "#047857",
    headers: ["ID", "Waktu Sync", "Tanggal", "Batch ID", "Nama Kru", "Outlet", "Shift", "Grooming", "Resik", "Attitude", "Disiplin", "Total", "Predikat", "Penilai"],
    mapRow: function(r, nowIso) {
      return [
        r.id || "", nowIso, r.tanggal || "", r.batch_id || "", r.nama_kru || "",
        r.nama_outlet || r.kode_outlet || "", r.shift || "",
        Number(r.skor_grooming || 0), Number(r.skor_resik || 0), Number(r.skor_attitude || 0),
        Number(r.skor_disiplin || 0), Number(r.skor_total || 0), r.status_kelulusan || "", r.penilai_nama || ""
      ];
    }
  },
  penilaian_jobdesk_stasiun: {
    sheetName: "Jobdesk Stasiun",
    color: "#4338CA",
    headers: ["ID", "Waktu Sync", "Tanggal", "Batch", "Outlet", "Stasiun", "Shift", "Daftar Kru", "Skor 5S", "Skor Kerjasama", "Skor Akhir", "Penilai"],
    mapRow: function(r, nowIso) {
      var kruList = Array.isArray(r.kru_names) ? r.kru_names.join(", ") : (r.kru_names || "");
      return [
        r.id || "", nowIso, r.tanggal || "", r.batch_name || r.batch_id || "",
        r.nama_outlet || r.kode_outlet || "", r.stasiun || "", r.shift || "",
        kruList, Number(r.skor_5s_kebersihan || 0), Number(r.skor_kerjasama_komunikasi || 0),
        Number(r.skor_akhir || 0), r.penilai_nama || ""
      ];
    }
  },
  attitude_hara: {
    sheetName: "Attitude HARA",
    color: "#7C3AED",
    headers: ["ID", "Waktu Sync", "Tanggal", "Nama Kru", "Outlet", "Divisi", "Higienis", "Antusias", "Resik", "Amanah", "Rata-rata", "Catatan"],
    mapRow: function(r, nowIso) {
      return [
        r.id || "", nowIso, r.tanggal || "", r.nama_kru || "", r.kode_outlet || "",
        r.divisi || "", Number(r.skor_h_higienis || 0), Number(r.skor_a_antusias || 0),
        Number(r.skor_r_resik || 0), Number(r.skor_a_amanah || 0), Number(r.skor_rata_rata || 0), r.catatan_perilaku || ""
      ];
    }
  },
  hasil_ujian_mingguan: {
    sheetName: "Hasil Ujian Mingguan",
    color: "#0369A1",
    headers: ["ID", "Waktu Sync", "Tanggal", "Nama Kru", "Outlet", "Divisi", "Minggu Ke", "Tipe Ujian", "Skor", "Status Kelulusan"],
    mapRow: function(r, nowIso) {
      return [
        r.id || "", nowIso, r.tanggal || "", r.nama_kru || "", r.kode_outlet || "",
        r.divisi || "", Number(r.minggu_ke || 1), r.tipe_ujian || "Teori",
        Number(r.skor || 0), r.status_kelulusan || ""
      ];
    }
  },
  tna: {
    sheetName: "TNA & Gap",
    color: "#BE123C",
    headers: ["ID", "Waktu Sync", "Tanggal", "Outlet", "Divisi", "Sumber Temuan", "Deskripsi Gap", "Prioritas", "Tindak Lanjut", "Status"],
    mapRow: function(r, nowIso) {
      return [
        r.id || "", nowIso, r.tanggal || "", r.kode_outlet || "", r.divisi || "",
        r.sumber_temuan || "", r.deskripsi_gap || "", r.prioritas || "Sedang",
        r.rencana_tindak_lanjut || "", r.status || "Belum"
      ];
    }
  }
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("HARA Auto-Sync")
    .addItem("Inisialisasi Semua Sheet HARA", "initializeAllHaraSheets")
    .addItem("Perbarui Dashboard Analitik", "rebuildDashboardWrapper")
    .addToUi();
}

function initializeAllHaraSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  for (var key in HARA_SHEETS_CONFIG) {
    ensureSheetWithHeaders(ss, HARA_SHEETS_CONFIG[key]);
  }
  ensureLogSheet(ss);
  setupAnalitikSheet(ss);
}

function rebuildDashboardWrapper() {
  setupAnalitikSheet(SpreadsheetApp.getActiveSpreadsheet());
}

function ensureSheetWithHeaders(ss, cfg) {
  var sheet = ss.getSheetByName(cfg.sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(cfg.sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(cfg.headers);
    var headerRange = sheet.getRange(1, 1, 1, cfg.headers.length);
    headerRange.setBackground(cfg.color || "#96171B").setFontColor("#ffffff").setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureLogSheet(ss) {
  var logSheet = ss.getSheetByName("Log Sinkronisasi");
  if (!logSheet) {
    logSheet = ss.insertSheet("Log Sinkronisasi");
    logSheet.appendRow(["Waktu", "Event / Action", "Tabel", "Jumlah Baris", "Keterangan"]);
    logSheet.getRange("A1:E1").setBackground("#0F172A").setFontColor("#ffffff").setFontWeight("bold");
    logSheet.setFrozenRows(1);
  }
  return logSheet;
}

function upsertRowById(sheet, idVal, rowValues) {
  var lastRow = sheet.getLastRow();
  if (idVal && lastRow > 1) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(idVal)) {
        sheet.getRange(i + 2, 1, 1, rowValues.length).setValues([rowValues]);
        return "UPDATED";
      }
    }
  }
  sheet.appendRow(rowValues);
  return "INSERTED";
}

function deleteRowById(sheet, idVal) {
  var lastRow = sheet.getLastRow();
  if (!idVal || lastRow <= 1) return false;
  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(idVal)) {
      sheet.deleteRow(i + 2);
      return true;
    }
  }
  return false;
}

function doGet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var summary = {};
  for (var key in HARA_SHEETS_CONFIG) {
    var s = ss.getSheetByName(HARA_SHEETS_CONFIG[key].sheetName);
    summary[key] = s ? Math.max(0, s.getLastRow() - 1) : 0;
  }
  return ContentService.createTextOutput(JSON.stringify({
    status: "OK",
    app: "HARA Chicken Trainer & Ops Webhook",
    spreadsheetName: ss.getName(),
    rows: summary,
    timestamp: new Date().toISOString()
  })).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(15000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    var data = JSON.parse(rawBody);
    var nowIso = new Date().toISOString();
    var action = String(data.action || data.event || "UPSERT_RECORD").toUpperCase();

    if (action === "PING" || action === "TEST_CONNECTION" || action === "TEST_WEBHOOK_PING") {
      initializeAllHaraSheets();
      var logSheet = ensureLogSheet(ss);
      logSheet.appendRow([nowIso, action, "SYSTEM", 0, data.message || "Tes koneksi webhook berhasil"]);
      return ContentService.createTextOutput(JSON.stringify({ status: "PONG", message: "Webhook HARA aktif & semua sheet siap!" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var totalProcessed = 0;

    if (action === "BULK_SYNC" && data.tables) {
      for (var tblKey in data.tables) {
        var cfgBulk = HARA_SHEETS_CONFIG[tblKey];
        var list = data.tables[tblKey];
        if (!cfgBulk || !Array.isArray(list) || list.length === 0) continue;
        var sheetBulk = ensureSheetWithHeaders(ss, cfgBulk);
        for (var j = 0; j < list.length; j++) {
          var item = list[j];
          if (!item) continue;
          upsertRowById(sheetBulk, item.id || ("row-" + j), cfgBulk.mapRow(item, nowIso));
          totalProcessed++;
        }
      }
      ensureLogSheet(ss).appendRow([nowIso, "BULK_SYNC", "ALL_TABLES", totalProcessed, "Sinkronisasi penuh otomatis"]);
      setupAnalitikSheet(ss);
      return ContentService.createTextOutput(JSON.stringify({ status: "SUCCESS", processed: totalProcessed }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var tableName = data.table || (action === "ADD_PENILAIAN" ? "penilaian_praktik_onboarding_produk" : "penilaian_praktik_onboarding_produk");
    var cfg = HARA_SHEETS_CONFIG[tableName];
    var record = data.payload && typeof data.payload === "object" ? data.payload : data;

    if (cfg && record) {
      var targetSheet = ensureSheetWithHeaders(ss, cfg);
      if (action === "DELETE_RECORD" || action === "DELETE") {
        deleteRowById(targetSheet, record.id);
      } else {
        upsertRowById(targetSheet, record.id, cfg.mapRow(record, nowIso));
        totalProcessed = 1;
      }
      ensureLogSheet(ss).appendRow([nowIso, action, tableName, totalProcessed, record.nama_kru || record.nama_batch || record.id || "-"]);
      setupAnalitikSheet(ss);
    }

    return ContentService.createTextOutput(JSON.stringify({ status: "SUCCESS", processed: totalProcessed }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ status: "ERROR", message: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function setupAnalitikSheet(ss) {
  var sheetAnalitik = ss.getSheetByName("Dashboard Analitik");
  if (!sheetAnalitik) {
    sheetAnalitik = ss.insertSheet("Dashboard Analitik");
  }
  sheetAnalitik.clearContents();
  var rows = [
    ["DASHBOARD ANALITIK OTOMATIS - HARA CHICKEN", "NILAI LIVE"],
    ["Total Penilaian Praktik SOP", "=MAX(0, COUNTA('Data Penilaian Praktik'!A2:A))"],
    ["Penilaian Kompeten / Lulus", "=COUNTIF('Data Penilaian Praktik'!R2:R, \"*Kompeten*\") + COUNTIF('Data Penilaian Praktik'!R2:R, \"*Lulus*\")"],
    ["Rata-rata Skor Akhir Praktik", "=IFERROR(AVERAGE('Data Penilaian Praktik'!Q2:Q), 0)"],
    ["Total Data Kru Terdaftar", "=MAX(0, COUNTA('Data Kru'!A2:A))"],
    ["Total Batch Onboarding", "=MAX(0, COUNTA('Batch Onboarding'!A2:A))"],
    ["Total Outlet Terdaftar", "=MAX(0, COUNTA('Data Outlet'!A2:A))"],
    ["Rata-rata Sikap & 5S Kru", "=IFERROR(AVERAGE('Sikap & 5S Kru'!L2:L), 0)"],
    ["Rata-rata Attitude HARA", "=IFERROR(AVERAGE('Attitude HARA'!K2:K), 0)"],
    ["Rata-rata Skor Ujian Mingguan", "=IFERROR(AVERAGE('Hasil Ujian Mingguan'!I2:I), 0)"],
    ["Terakhir Diperbarui", new Date().toLocaleString("id-ID")]
  ];
  sheetAnalitik.getRange(1, 1, rows.length, 2).setValues(rows);
  sheetAnalitik.getRange("A1:B1").setBackground("#96171B").setFontColor("#ffffff").setFontWeight("bold");
  sheetAnalitik.getRange("A2:A11").setFontWeight("bold");
  sheetAnalitik.setColumnWidth(1, 280);
  sheetAnalitik.setColumnWidth(2, 180);
}
`;

