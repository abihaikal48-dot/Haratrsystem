import React, { useEffect, useMemo, useState } from 'react';
import {
  FileCheck,
  Download,
  Award,
  Layers,
  Store,
  User,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Clock,
  GraduationCap,
} from 'lucide-react';
import { db } from '../../lib/storage';
import type {
  AppUser,
  Kru,
  Outlet,
  OnboardingBatch,
  PenilaianPraktikOnboardingProduk,
  UjiLisanV2Record,
  PraktikOJTV2Record,
  HasilUjianKruMingguan,
} from '../../types';
import { getReadableOutletName, stripHaraPrefix } from '../../lib/outletAutoCode';
import { getRolePermission } from '../../lib/rbac';
import { PageHeaderBanner } from '../PageHeaderBanner';
import { HaraSelect } from '../ui/HaraSelect';
import { BatchSearchDropdown } from '../ui/BatchSearchDropdown';
import {
  downloadRaporKruTerpaduPdf,
  downloadLaporanBatchPdf,
  downloadRekapOutletPdf,
  downloadSertifikatKelulusanPdf,
  downloadCsvReport,
  type BatchCrewSummaryRow,
  type OutletRecapRow,
} from '../../lib/officialReportsDownload';

export type ReportCenterTab = 'rapor_kru' | 'laporan_batch' | 'rekap_outlet' | 'sertifikat';

interface UnifiedLaporanEksekutifViewProps {
  selectedOutletCode?: string;
  currentUser?: AppUser;
  initialMode?: ReportCenterTab | 'dossier_cabang' | 'rapor_kru';
}

const normalizeOutletKey = (raw: string | undefined, outlets: Outlet[]): string => {
  const clean = (raw || '').trim();
  if (!clean) return 'Kantor Lempongsari';
  const low = clean.toLowerCase();
  const match = outlets.find(
    (o) =>
      o.kode_outlet.toLowerCase() === low ||
      o.nama_outlet.toLowerCase() === low ||
      stripHaraPrefix(o.nama_outlet).toLowerCase() === low
  );
  return match ? match.kode_outlet : clean;
};

export const UnifiedLaporanEksekutifView: React.FC<UnifiedLaporanEksekutifViewProps> = ({
  selectedOutletCode = 'ALL',
  currentUser,
  initialMode = 'rapor_kru',
}) => {
  const normalizedInitial: ReportCenterTab =
    initialMode === 'dossier_cabang' ? 'rekap_outlet' : (initialMode as ReportCenterTab);

  const [activeTab, setActiveTab] = useState<ReportCenterTab>(normalizedInitial);
  const [tick, setTick] = useState(0);
  const [selectedCrewName, setSelectedCrewName] = useState<string>('');
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [outletScopeFilter, setOutletScopeFilter] = useState<string>(selectedOutletCode || 'ALL');
  const [certSignerOne, setCertSignerOne] = useState<string>(currentUser?.nama || 'Lead Trainer HARA');
  const [certSignerTwo, setCertSignerTwo] = useState<string>('HRD & People Development');
  const [certDate, setCertDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [downloadToast, setDownloadToast] = useState<string | null>(null);

  const rolePerm = getRolePermission(currentUser?.role);
  const isLockedSingleOutlet = !rolePerm.canSwitchGlobalOutlet && Boolean(currentUser?.kode_outlet);
  const effectiveOutletScope = isLockedSingleOutlet
    ? currentUser!.kode_outlet
    : outletScopeFilter;

  useEffect(() => {
    if (!isLockedSingleOutlet) {
      setOutletScopeFilter(selectedOutletCode || 'ALL');
    }
  }, [selectedOutletCode, isLockedSingleOutlet]);

  useEffect(() => {
    const unsub = db.subscribe('*', () => setTick((t) => t + 1));
    return unsub;
  }, []);

  const showToast = (msg: string) => {
    setDownloadToast(msg);
    window.setTimeout(() => setDownloadToast(null), 3200);
  };

  const dataset = useMemo(() => {
    void tick;
    const outlets = db.getTable<Outlet>('outlets');
    const kru = db.getTable<Kru>('kru');
    const batches = db.getOnboardingBatches();
    const tcRecords = db.getTable<PenilaianPraktikOnboardingProduk>('penilaian_praktik_onboarding_produk');
    const lisanRecords = db.getTable<UjiLisanV2Record>('uji_lisan_v2');
    const praktikRecords = db.getTable<PraktikOJTV2Record>('praktik_ojt_v2');
    const examRecords = db.getTable<HasilUjianKruMingguan>('hasil_ujian_mingguan');

    const matchesScope = (rawOutlet?: string) => {
      if (!effectiveOutletScope || effectiveOutletScope === 'ALL') return true;
      const target = normalizeOutletKey(effectiveOutletScope, outlets).toLowerCase();
      const val = normalizeOutletKey(rawOutlet, outlets).toLowerCase();
      return val === target || (rawOutlet || '').toLowerCase() === effectiveOutletScope.toLowerCase();
    };

    // Build unified crew index from all real tables
    const crewIndexMap = new Map<
      string,
      { namaKru: string; divisi: string; outletCode: string; outletName: string; batchName: string }
    >();

    kru.forEach((k) => {
      if (!matchesScope(k.kode_outlet)) return;
      const key = k.nama_kru.trim().toLowerCase();
      if (!key) return;
      const oc = normalizeOutletKey(k.kode_outlet, outlets);
      crewIndexMap.set(key, {
        namaKru: k.nama_kru.trim(),
        divisi: k.divisi || 'Kitchen',
        outletCode: oc,
        outletName: getReadableOutletName(oc, outlets),
        batchName: 'Master Kru',
      });
    });

    tcRecords.forEach((r) => {
      const oc = normalizeOutletKey(r.outlet_penempatan || r.nama_outlet || r.kode_outlet, outlets);
      if (!matchesScope(oc)) return;
      const nama = (r.nama_kru || '').trim();
      if (!nama) return;
      const key = nama.toLowerCase();
      const prev = crewIndexMap.get(key);
      crewIndexMap.set(key, {
        namaKru: prev?.namaKru || nama,
        divisi: prev?.divisi || r.divisi || 'Kitchen',
        outletCode: oc,
        outletName: getReadableOutletName(oc, outlets),
        batchName: r.nama_batch || r.batch_name || prev?.batchName || 'Onboarding TC',
      });
    });

    lisanRecords.forEach((r) => {
      const oc = normalizeOutletKey(r.kode_outlet || r.nama_outlet, outlets);
      if (!matchesScope(oc)) return;
      const nama = (r.nama_kru || '').trim();
      if (!nama) return;
      const key = nama.toLowerCase();
      if (!crewIndexMap.has(key)) {
        crewIndexMap.set(key, {
          namaKru: nama,
          divisi: 'Kitchen',
          outletCode: oc,
          outletName: getReadableOutletName(oc, outlets),
          batchName: 'OJT Cabang',
        });
      }
    });

    praktikRecords.forEach((r) => {
      const oc = normalizeOutletKey(r.kode_outlet || r.nama_outlet, outlets);
      if (!matchesScope(oc)) return;
      const nama = (r.nama_kru || '').trim();
      if (!nama) return;
      const key = nama.toLowerCase();
      if (!crewIndexMap.has(key)) {
        crewIndexMap.set(key, {
          namaKru: nama,
          divisi: 'Kitchen',
          outletCode: oc,
          outletName: getReadableOutletName(oc, outlets),
          batchName: 'OJT Cabang',
        });
      }
    });

    const crewDirectory = Array.from(crewIndexMap.values()).sort((a, b) =>
      a.namaKru.localeCompare(b.namaKru, 'id')
    );

    return {
      outlets,
      batches,
      tcRecords,
      lisanRecords,
      praktikRecords,
      examRecords,
      crewDirectory,
      matchesScope,
    };
  }, [tick, effectiveOutletScope]);

  // Auto-select first available crew & batch
  useEffect(() => {
    if (!selectedCrewName && dataset.crewDirectory.length > 0) {
      setSelectedCrewName(dataset.crewDirectory[0].namaKru);
    }
  }, [dataset.crewDirectory, selectedCrewName]);

  useEffect(() => {
    if (!selectedBatchId && dataset.batches.length > 0) {
      setSelectedBatchId(dataset.batches[0].id);
    }
  }, [dataset.batches, selectedBatchId]);

  // =========================================================================
  // 1. RAPOR KRU TERPADU & SERTIFIKAT DATA (REAL LIVE DATA)
  // =========================================================================
  const selectedCrewReport = useMemo(() => {
    const info =
      dataset.crewDirectory.find((c) => c.namaKru === selectedCrewName) ||
      dataset.crewDirectory[0] ||
      null;
    if (!info) return null;

    const key = info.namaKru.toLowerCase();
    const tcRecords = dataset.tcRecords
      .filter((r) => (r.nama_kru || '').trim().toLowerCase() === key)
      .sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || ''));

    const latestLisan =
      dataset.lisanRecords
        .filter((r) => (r.nama_kru || '').trim().toLowerCase() === key)
        .sort((a, b) => (b.tanggal_uji || b.created_at || '').localeCompare(a.tanggal_uji || a.created_at || ''))[0] ||
      null;

    const latestPraktik =
      dataset.praktikRecords
        .filter((r) => (r.nama_kru || '').trim().toLowerCase() === key)
        .sort((a, b) => (b.updated_at || b.created_at || '').localeCompare(a.updated_at || a.created_at || ''))[0] ||
      null;

    const latestExam =
      dataset.examRecords
        .filter((r) => (r.nama_kru || '').trim().toLowerCase() === key)
        .sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || ''))[0] || null;

    const tcAvg =
      tcRecords.length > 0
        ? Math.round((tcRecords.reduce((a, r) => a + Number(r.skor_akhir || 0), 0) / tcRecords.length) * 10) / 10
        : null;

    const lisanPct = latestLisan ? Number(latestLisan.nilai_persen || 0) : null;
    const praktikPct = latestPraktik ? Number(latestPraktik.capaian_persen || 0) : null;

    let ojtComposite: number | null = null;
    if (lisanPct !== null && praktikPct !== null) {
      ojtComposite = Math.round((lisanPct * 0.4 + praktikPct * 0.6) * 10) / 10;
    } else if (lisanPct !== null) {
      ojtComposite = lisanPct;
    } else if (praktikPct !== null) {
      ojtComposite = praktikPct;
    }

    const deltaRetensi =
      tcAvg !== null && ojtComposite !== null ? Math.round((ojtComposite - tcAvg) * 10) / 10 : null;

    const scoreParts: number[] = [];
    if (tcAvg !== null) scoreParts.push(tcAvg);
    if (ojtComposite !== null) scoreParts.push(ojtComposite);
    if (scoreParts.length === 0 && latestExam) scoreParts.push(Number(latestExam.skor_akhir_komposit || 0));

    const finalScore =
      scoreParts.length > 0
        ? Math.round((scoreParts.reduce((a, b) => a + b, 0) / scoreParts.length) * 10) / 10
        : 0;

    const predikat =
      scoreParts.length === 0
        ? 'Belum Dinilai'
        : finalScore >= 85
        ? 'Sangat Kompeten (Grade A)'
        : finalScore >= 70
        ? 'Kompeten (Lulus KKM)'
        : 'Perlu Pembinaan / Remedial';

    return {
      namaKru: info.namaKru,
      divisi: info.divisi,
      outletName: info.outletName,
      batchName: info.batchName,
      tcRecords,
      latestLisan,
      latestPraktik,
      latestExam,
      tcAvg,
      ojtComposite,
      deltaRetensi,
      finalScore,
      predikat,
      trainerName: currentUser?.nama || 'Lead Trainer',
    };
  }, [dataset, selectedCrewName, currentUser?.nama]);

  // =========================================================================
  // 2. LAPORAN BATCH ONBOARDING DATA
  // =========================================================================
  const selectedBatchReport = useMemo(() => {
    const batch = dataset.batches.find((b) => b.id === selectedBatchId) || dataset.batches[0] || null;
    if (!batch) return null;

    const batchRecords = dataset.tcRecords.filter((h) => {
      const bf = (h.nama_batch || h.batch_name || '').toLowerCase();
      return (
        h.batch_id === batch.id ||
        bf.includes((batch.nomor_batch || '').toLowerCase()) ||
        bf.includes((batch.nama_batch || '').toLowerCase()) ||
        (batch.peserta || []).some(
          (p) => p.kru_id === h.kru_id || p.nama_kru.toLowerCase().trim() === (h.nama_kru || '').toLowerCase().trim()
        )
      );
    });

    const crewMap = new Map<
      string,
      { namaKru: string; outlet: string; divisi: string; sum: number; sesi: number; pass: number; sos: number }
    >();

    (batch.peserta || []).forEach((p) => {
      const key = p.nama_kru.trim().toLowerCase();
      crewMap.set(key, {
        namaKru: p.nama_kru.trim(),
        outlet: getReadableOutletName(p.kode_outlet, dataset.outlets),
        divisi: p.divisi || 'Kitchen',
        sum: 0,
        sesi: 0,
        pass: 0,
        sos: 0,
      });
    });

    batchRecords.forEach((r) => {
      const nama = (r.nama_kru || '').trim();
      if (!nama) return;
      const key = nama.toLowerCase();
      const oc = normalizeOutletKey(r.outlet_penempatan || r.nama_outlet || r.kode_outlet, dataset.outlets);
      const cur = crewMap.get(key) || {
        namaKru: nama,
        outlet: getReadableOutletName(oc, dataset.outlets),
        divisi: r.divisi || 'Kitchen',
        sum: 0,
        sesi: 0,
        pass: 0,
        sos: 0,
      };
      const sc = Number(r.skor_akhir || 0);
      cur.sesi += 1;
      cur.sum += sc;
      if (sc >= 70 && !r.gagal_titik_kritis) cur.pass += 1;
      if (Number(r.waktu_detik ?? r.durasi_detik ?? 0) <= Number(r.target_detik ?? r.standar_durasi_detik ?? 99999)) {
        cur.sos += 1;
      }
      crewMap.set(key, cur);
    });

    const rows: BatchCrewSummaryRow[] = Array.from(crewMap.values())
      .map((c) => {
        const avgScore = c.sesi > 0 ? Math.round((c.sum / c.sesi) * 10) / 10 : 0;
        const passPct = c.sesi > 0 ? Math.round((c.pass / c.sesi) * 100) : 0;
        const sosPct = c.sesi > 0 ? Math.round((c.sos / c.sesi) * 100) : 0;
        const status =
          c.sesi === 0 ? 'Belum Uji' : avgScore >= 85 ? 'Grade A' : avgScore >= 70 ? 'Lulus' : 'Remedial';
        return {
          namaKru: c.namaKru,
          outlet: c.outlet,
          divisi: c.divisi,
          sesi: c.sesi,
          avgScore,
          sosPct,
          passPct,
          status,
        };
      })
      .sort((a, b) => b.avgScore - a.avgScore);

    const totalSesi = batchRecords.length;
    const avgScore =
      totalSesi > 0
        ? Math.round((batchRecords.reduce((a, r) => a + Number(r.skor_akhir || 0), 0) / totalSesi) * 10) / 10
        : 0;
    const passCount = batchRecords.filter((r) => Number(r.skor_akhir || 0) >= 70 && !r.gagal_titik_kritis).length;
    const sosCount = batchRecords.filter(
      (r) => Number(r.waktu_detik ?? r.durasi_detik ?? 0) <= Number(r.target_detik ?? r.standar_durasi_detik ?? 99999)
    ).length;

    return {
      batch,
      rows,
      totalSesi,
      avgScore,
      passRate: totalSesi > 0 ? Math.round((passCount / totalSesi) * 100) : 0,
      sosRate: totalSesi > 0 ? Math.round((sosCount / totalSesi) * 100) : 0,
    };
  }, [dataset, selectedBatchId]);

  // =========================================================================
  // 3. REKAP PERFORMA OUTLET DATA
  // =========================================================================
  const outletRecapRows: OutletRecapRow[] = useMemo(() => {
    const map = new Map<string, { kode: string; nama: string }>();
    dataset.outlets.forEach((o) => {
      if (dataset.matchesScope(o.kode_outlet)) {
        map.set(o.kode_outlet, { kode: o.kode_outlet, nama: o.nama_outlet });
      }
    });

    return Array.from(map.values())
      .map((o) => {
        const key = o.kode.toLowerCase();
        const tc = dataset.tcRecords.filter(
          (r) => normalizeOutletKey(r.outlet_penempatan || r.nama_outlet || r.kode_outlet, dataset.outlets).toLowerCase() === key
        );
        const lisan = dataset.lisanRecords.filter(
          (r) => normalizeOutletKey(r.kode_outlet || r.nama_outlet, dataset.outlets).toLowerCase() === key
        );
        const praktik = dataset.praktikRecords.filter(
          (r) => normalizeOutletKey(r.kode_outlet || r.nama_outlet, dataset.outlets).toLowerCase() === key
        );
        const exams = dataset.examRecords.filter(
          (r) => normalizeOutletKey(r.kode_outlet, dataset.outlets).toLowerCase() === key
        );

        const tcAvg = tc.length > 0 ? Math.round(tc.reduce((a, r) => a + Number(r.skor_akhir || 0), 0) / tc.length) : 0;
        const lisanAvg = lisan.length > 0 ? Math.round(lisan.reduce((a, r) => a + Number(r.nilai_persen || 0), 0) / lisan.length) : 0;
        const praktikAvg =
          praktik.length > 0 ? Math.round(praktik.reduce((a, r) => a + Number(r.capaian_persen || 0), 0) / praktik.length) : 0;
        const examAvg =
          exams.length > 0 ? Math.round(exams.reduce((a, r) => a + Number(r.skor_akhir_komposit || 0), 0) / exams.length) : 0;

        const activeAvgs = [
          tc.length > 0 ? tcAvg : null,
          lisan.length > 0 ? lisanAvg : null,
          praktik.length > 0 ? praktikAvg : null,
          exams.length > 0 ? examAvg : null,
        ].filter((v): v is number => v !== null);
        const overall = activeAvgs.length > 0 ? Math.round(activeAvgs.reduce((a, b) => a + b, 0) / activeAvgs.length) : 0;

        const status =
          activeAvgs.length === 0
            ? 'Belum Ada Data'
            : overall >= 85
            ? 'Unggul'
            : overall >= 70
            ? 'Lulus KKM'
            : 'Perlu Pembinaan';

        return {
          kode: o.kode,
          nama: o.nama,
          tcSessions: tc.length,
          tcAvg,
          lisanCount: lisan.length,
          lisanAvg,
          praktikCount: praktik.length,
          praktikAvg,
          examCount: exams.length,
          examAvg,
          status,
        };
      })
      .sort((a, b) => b.tcSessions + b.lisanCount + b.praktikCount - (a.tcSessions + a.lisanCount + a.praktikCount));
  }, [dataset]);

  const certNumber = useMemo(() => {
    const cleanInitial = (selectedCrewReport?.namaKru || 'KRU')
      .replace(/[^A-Za-z]/g, '')
      .slice(0, 3)
      .toUpperCase();
    const yr = certDate.slice(0, 4);
    const mo = certDate.slice(5, 7);
    return `HC/TC/${yr}/${mo}/${cleanInitial || 'KRU'}-01`;
  }, [selectedCrewReport?.namaKru, certDate]);

  return (
    <div className="space-y-5">
      {downloadToast && (
        <div className="fixed bottom-20 sm:bottom-6 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-semibold border border-slate-700">
          <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
          <span>{downloadToast}</span>
        </div>
      )}

      <PageHeaderBanner
        category="PUSAT UNDUH LAPORAN RESMI"
        title="Rapor Kru & Cetak Dokumen Resmi"
        description="Pilih dokumen yang dibutuhkan, tinjau ringkasan data aktual, lalu unduh langsung sebagai PDF resmi atau spreadsheet CSV."
        icon={<FileCheck size={22} />}
        tabs={[
          { id: 'rapor_kru', label: 'Rapor Kru Terpadu', icon: User },
          { id: 'laporan_batch', label: 'Laporan Batch', icon: Layers },
          { id: 'rekap_outlet', label: 'Rekap Outlet', icon: Store },
          { id: 'sertifikat', label: 'Sertifikat Kelulusan', icon: Award },
        ]}
        activeTab={activeTab}
        onSelectTab={(id) => setActiveTab(id as ReportCenterTab)}
      />

      {/* =====================================================================
          TAB 1: RAPOR KRU TERPADU
          ===================================================================== */}
      {activeTab === 'rapor_kru' && (
        <section className="rounded-2xl bg-white border border-slate-200 shadow-2xs p-4 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="w-full md:max-w-md space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Pilih Kru ({dataset.crewDirectory.length} Kru Terdaftar)
              </label>
              <HaraSelect
                value={selectedCrewName}
                onChange={setSelectedCrewName}
                options={dataset.crewDirectory.map((c) => ({
                  value: c.namaKru,
                  label: c.namaKru,
                  sublabel: `${c.outletName} · ${c.divisi} · ${c.batchName}`,
                }))}
                placeholder="Pilih kru untuk diunduh rapornya..."
                searchable
                searchPlaceholder="Cari nama kru atau outlet..."
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!selectedCrewReport}
                onClick={() => {
                  if (!selectedCrewReport) return;
                  downloadCsvReport(
                    `Rapor_Kru_${selectedCrewReport.namaKru}`,
                    ['Tanggal', 'Produk SOP', 'Prosedur', 'Waktu', 'Knowledge', 'Durasi (dtk)', 'Target (dtk)', 'Skor Akhir'],
                    selectedCrewReport.tcRecords.map((r) => [
                      (r.tanggal || '').slice(0, 10),
                      r.produk_nama || '-',
                      r.skor_prosedur ?? r.skor_langkah_sop ?? 0,
                      r.skor_waktu ?? 0,
                      r.skor_knowledge ?? 0,
                      r.waktu_detik ?? r.durasi_detik ?? 0,
                      r.target_detik ?? r.standar_durasi_detik ?? 0,
                      Number(r.skor_akhir || 0),
                    ])
                  );
                  showToast(`CSV Rapor ${selectedCrewReport.namaKru} berhasil diunduh.`);
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <FileSpreadsheet size={15} />
                <span>Unduh CSV</span>
              </button>

              <button
                type="button"
                disabled={!selectedCrewReport}
                onClick={() => {
                  if (!selectedCrewReport) return;
                  downloadRaporKruTerpaduPdf(selectedCrewReport);
                  showToast(`PDF Rapor Terpadu ${selectedCrewReport.namaKru} berhasil diunduh.`);
                }}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#96171B] hover:bg-[#7A1216] disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Download size={15} />
                <span>Unduh Rapor PDF Resmi</span>
              </button>
            </div>
          </div>

          {!selectedCrewReport ? (
            <div className="py-12 text-center text-xs text-slate-400">
              Belum ada data kru pada cakupan outlet saat ini.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Factual Summary KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl bg-red-50/50 border border-red-100">
                  <div className="text-[11px] font-semibold text-slate-500">Skor Terpadu</div>
                  <div className="text-2xl font-black font-mono text-[#96171B] tabular-nums mt-0.5">
                    {selectedCrewReport.finalScore}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-700 mt-0.5">{selectedCrewReport.predikat}</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] font-semibold text-slate-500">Praktik Onboarding (TC)</div>
                  <div className="text-2xl font-black font-mono text-slate-900 tabular-nums mt-0.5">
                    {selectedCrewReport.tcAvg !== null ? selectedCrewReport.tcAvg : '—'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{selectedCrewReport.tcRecords.length} sesi tercatat</div>
                </div>
                <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100">
                  <div className="text-[11px] font-semibold text-slate-500">Uji Lisan SOP v2</div>
                  <div className="text-2xl font-black font-mono text-blue-700 tabular-nums mt-0.5">
                    {selectedCrewReport.latestLisan ? `${selectedCrewReport.latestLisan.nilai_persen}%` : '—'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {selectedCrewReport.latestLisan ? selectedCrewReport.latestLisan.keputusan : 'Belum diuji'}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-100">
                  <div className="text-[11px] font-semibold text-slate-500">Praktik OJT 97 Item</div>
                  <div className="text-2xl font-black font-mono text-emerald-700 tabular-nums mt-0.5">
                    {selectedCrewReport.latestPraktik ? `${selectedCrewReport.latestPraktik.capaian_persen}%` : '—'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {selectedCrewReport.latestPraktik ? selectedCrewReport.latestPraktik.keputusan : 'Belum dinilai'}
                  </div>
                </div>
              </div>

              {/* Practice Breakdown Table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>Riwayat Praktik Produk TC — {selectedCrewReport.namaKru} ({selectedCrewReport.outletName})</span>
                  <span className="font-mono text-slate-500 tabular-nums">{selectedCrewReport.tcRecords.length} sesi</span>
                </div>
                <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-white text-slate-500 uppercase text-[10.5px] font-bold border-b border-slate-100 sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Tanggal</th>
                        <th className="py-2 px-3">Produk SOP</th>
                        <th className="py-2 px-3 text-center">Prosedur</th>
                        <th className="py-2 px-3 text-center">Waktu</th>
                        <th className="py-2 px-3 text-center">Knowl.</th>
                        <th className="py-2 px-3 text-center">Durasi / Target</th>
                        <th className="py-2 px-3 text-center">Skor Akhir</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedCrewReport.tcRecords.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-6 text-center text-slate-400">
                            Belum ada riwayat sesi praktik produk TC untuk kru ini.
                          </td>
                        </tr>
                      ) : (
                        selectedCrewReport.tcRecords.map((r) => (
                          <tr key={r.id} className="hover:bg-slate-50">
                            <td className="py-2 px-3 font-mono text-slate-500 tabular-nums">{(r.tanggal || '-').slice(0, 10)}</td>
                            <td className="py-2 px-3 font-semibold text-slate-900">{r.produk_nama}</td>
                            <td className="py-2 px-3 text-center font-mono tabular-nums">{r.skor_prosedur ?? r.skor_langkah_sop ?? '-'}</td>
                            <td className="py-2 px-3 text-center font-mono tabular-nums">{r.skor_waktu ?? '-'}</td>
                            <td className="py-2 px-3 text-center font-mono tabular-nums">{r.skor_knowledge ?? '-'}</td>
                            <td className="py-2 px-3 text-center font-mono tabular-nums text-slate-600">
                              {r.waktu_detik ?? r.durasi_detik ?? 0}s / {r.target_detik ?? r.standar_durasi_detik ?? 0}s
                            </td>
                            <td className="py-2 px-3 text-center font-mono font-black tabular-nums text-[#96171B]">
                              {Number(r.skor_akhir || 0)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          TAB 2: LAPORAN BATCH ONBOARDING
          ===================================================================== */}
      {activeTab === 'laporan_batch' && (
        <section className="rounded-2xl bg-white border border-slate-200 shadow-2xs p-4 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="w-full md:max-w-md space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Pilih Batch Onboarding ({dataset.batches.length} Batch)
              </label>
              <BatchSearchDropdown
                batches={dataset.batches}
                selectedBatchId={selectedBatchId}
                onSelectBatch={setSelectedBatchId}
                className="w-full"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!selectedBatchReport}
                onClick={() => {
                  if (!selectedBatchReport) return;
                  downloadCsvReport(
                    `Laporan_Batch_${selectedBatchReport.batch.nomor_batch}`,
                    ['Nama Kru', 'Outlet', 'Divisi', 'Jumlah Sesi', 'Rata-rata Skor', 'SOS Tepat (%)', 'Lulus (%)', 'Status'],
                    selectedBatchReport.rows.map((r) => [
                      r.namaKru,
                      r.outlet,
                      r.divisi,
                      r.sesi,
                      r.avgScore,
                      r.sosPct,
                      r.passPct,
                      r.status,
                    ])
                  );
                  showToast(`CSV Batch ${selectedBatchReport.batch.nomor_batch} berhasil diunduh.`);
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <FileSpreadsheet size={15} />
                <span>Unduh CSV</span>
              </button>

              <button
                type="button"
                disabled={!selectedBatchReport}
                onClick={() => {
                  if (!selectedBatchReport) return;
                  downloadLaporanBatchPdf(selectedBatchReport);
                  showToast(`PDF Laporan Batch ${selectedBatchReport.batch.nomor_batch} berhasil diunduh.`);
                }}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#96171B] hover:bg-[#7A1216] disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Download size={15} />
                <span>Unduh Laporan Batch PDF</span>
              </button>
            </div>
          </div>

          {!selectedBatchReport ? (
            <div className="py-12 text-center text-xs text-slate-400">Belum ada batch onboarding terdaftar.</div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] font-semibold text-slate-500">Peserta Batch</div>
                  <div className="text-2xl font-black font-mono text-slate-900 tabular-nums mt-0.5">
                    {selectedBatchReport.rows.length}
                  </div>
                  <div className="text-[11px] text-slate-500">{selectedBatchReport.totalSesi} sesi praktik</div>
                </div>
                <div className="p-4 rounded-xl bg-red-50/50 border border-red-100">
                  <div className="text-[11px] font-semibold text-slate-500">Rata-rata Skor Batch</div>
                  <div className="text-2xl font-black font-mono text-[#96171B] tabular-nums mt-0.5">
                    {selectedBatchReport.avgScore}
                  </div>
                  <div className="text-[11px] text-slate-500">Skala 0–100 (50/30/20)</div>
                </div>
                <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-100">
                  <div className="text-[11px] font-semibold text-slate-500">Kelulusan KKM 70</div>
                  <div className="text-2xl font-black font-mono text-emerald-700 tabular-nums mt-0.5">
                    {selectedBatchReport.passRate}%
                  </div>
                  <div className="text-[11px] text-slate-500">Tanpa gagal titik kritis</div>
                </div>
                <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-100">
                  <div className="text-[11px] font-semibold text-slate-500">Kepatuhan Stopwatch</div>
                  <div className="text-2xl font-black font-mono text-amber-700 tabular-nums mt-0.5">
                    {selectedBatchReport.sosRate}%
                  </div>
                  <div className="text-[11px] text-slate-500">Tepat waktu target SOS</div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-[360px] overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[10.5px] font-bold sticky top-0 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Nama Kru</th>
                      <th className="py-2.5 px-3">Outlet Penempatan</th>
                      <th className="py-2.5 px-3 text-center">Sesi</th>
                      <th className="py-2.5 px-3 text-center">Rata-rata Skor</th>
                      <th className="py-2.5 px-3 text-center">SOS Tepat</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedBatchReport.rows.map((r, i) => (
                      <tr key={`${r.namaKru}-${i}`} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono text-slate-400 tabular-nums">{i + 1}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">{r.namaKru}</td>
                        <td className="py-2.5 px-3 text-slate-700">{r.outlet}</td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums">{r.sesi}</td>
                        <td className="py-2.5 px-3 text-center font-mono font-black tabular-nums text-[#96171B]">
                          {r.sesi > 0 ? r.avgScore : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums">{r.sesi > 0 ? `${r.sosPct}%` : '—'}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-lg text-[10.5px] font-bold border ${
                              r.status === 'Grade A'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : r.status === 'Lulus'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : r.status === 'Remedial'
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : 'bg-slate-50 text-slate-400 border-slate-200'
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          TAB 3: REKAP PERFORMA OUTLET
          ===================================================================== */}
      {activeTab === 'rekap_outlet' && (
        <section className="rounded-2xl bg-white border border-slate-200 shadow-2xs p-4 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="w-full md:max-w-md space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Cakupan Outlet {isLockedSingleOutlet ? '(Terkunci Sesuai Peran)' : ''}
              </label>
              <HaraSelect
                value={effectiveOutletScope}
                disabled={isLockedSingleOutlet}
                onChange={setOutletScopeFilter}
                options={[
                  { value: 'ALL', label: `Seluruh Jaringan (${dataset.outlets.length} Outlet)` },
                  ...dataset.outlets.map((o) => ({
                    value: o.kode_outlet,
                    label: o.nama_outlet,
                    sublabel: o.kode_outlet,
                  })),
                ]}
                searchable
                searchPlaceholder="Cari outlet..."
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={outletRecapRows.length === 0}
                onClick={() => {
                  downloadCsvReport(
                    'Rekap_Performa_Outlet',
                    ['Kode Outlet', 'Nama Outlet', 'Sesi TC', 'Rata2 TC', 'Uji Lisan v2 (%)', 'Praktik 97 Item (%)', 'Ujian Kru', 'Status'],
                    outletRecapRows.map((r) => [
                      r.kode,
                      r.nama,
                      r.tcSessions,
                      r.tcAvg,
                      r.lisanAvg,
                      r.praktikAvg,
                      r.examAvg,
                      r.status,
                    ])
                  );
                  showToast('CSV Rekap Performa Outlet berhasil diunduh.');
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <FileSpreadsheet size={15} />
                <span>Unduh CSV</span>
              </button>

              <button
                type="button"
                disabled={outletRecapRows.length === 0}
                onClick={() => {
                  downloadRekapOutletPdf({
                    scopeTitle:
                      effectiveOutletScope === 'ALL'
                        ? `Seluruh Jaringan (${outletRecapRows.length} Outlet)`
                        : getReadableOutletName(effectiveOutletScope, dataset.outlets),
                    rows: outletRecapRows,
                  });
                  showToast('PDF Rekap Performa Outlet berhasil diunduh.');
                }}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#96171B] hover:bg-[#7A1216] disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Download size={15} />
                <span>Unduh Rekap Outlet PDF</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-[420px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10.5px] font-bold sticky top-0 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Nama Outlet</th>
                  <th className="py-2.5 px-3 text-center">Praktik TC</th>
                  <th className="py-2.5 px-3 text-center">Uji Lisan v2</th>
                  <th className="py-2.5 px-3 text-center">Praktik 97 Item</th>
                  <th className="py-2.5 px-3 text-center">Ujian Kru</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {outletRecapRows.map((r, i) => (
                  <tr key={r.kode} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-mono text-slate-400 tabular-nums">{i + 1}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900">{r.nama}</div>
                      <div className="text-[10px] font-mono text-slate-400">{r.kode}</div>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                      {r.tcSessions > 0 ? `${r.tcAvg} (${r.tcSessions}x)` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono tabular-nums text-blue-700 font-semibold">
                      {r.lisanCount > 0 ? `${r.lisanAvg}% (${r.lisanCount})` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono tabular-nums text-emerald-700 font-semibold">
                      {r.praktikCount > 0 ? `${r.praktikAvg}% (${r.praktikCount})` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                      {r.examCount > 0 ? `${r.examAvg} (${r.examCount}x)` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-lg text-[10.5px] font-bold border ${
                          r.status === 'Unggul'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : r.status === 'Lulus KKM'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : r.status === 'Perlu Pembinaan'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : 'bg-slate-50 text-slate-400 border-slate-200'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* =====================================================================
          TAB 4: SERTIFIKAT KELULUSAN KRU HARA CHICKEN
          ===================================================================== */}
      {activeTab === 'sertifikat' && (
        <section className="rounded-2xl bg-white border border-slate-200 shadow-2xs p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 pb-4 border-b border-slate-100">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Penerima Sertifikat
              </label>
              <HaraSelect
                value={selectedCrewName}
                onChange={setSelectedCrewName}
                options={dataset.crewDirectory.map((c) => ({
                  value: c.namaKru,
                  label: c.namaKru,
                  sublabel: `${c.outletName} · ${c.divisi}`,
                }))}
                searchable
                searchPlaceholder="Cari nama kru..."
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Tanggal Terbit
              </label>
              <input
                type="date"
                value={certDate}
                onChange={(e) => setCertDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#96171B]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Penandatangan 1 (Trainer)
              </label>
              <input
                type="text"
                value={certSignerOne}
                onChange={(e) => setCertSignerOne(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-base sm:text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#96171B]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Penandatangan 2 (HRD / Operasional)
              </label>
              <input
                type="text"
                value={certSignerTwo}
                onChange={(e) => setCertSignerTwo(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-base sm:text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#96171B]"
              />
            </div>
          </div>

          {selectedCrewReport && (
            <div className="space-y-4">
              {/* Compact Certificate Visual Card */}
              <div className="rounded-2xl border-2 border-[#96171B] bg-[#FCFAF6] p-6 sm:p-8 text-center space-y-3 relative">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#96171B] text-white text-[10.5px] font-bold tracking-widest uppercase">
                  <GraduationCap size={13} />
                  <span>HARA CHICKEN · TRAINING CENTER</span>
                </div>
                <div className="font-['Outfit'] font-black text-2xl sm:text-3xl text-slate-900 tracking-tight">
                  SERTIFIKAT KELULUSAN
                </div>
                <div className="text-xs font-mono text-slate-500">No. {certNumber}</div>
                <div className="pt-2 text-xs text-slate-600">Diberikan kepada:</div>
                <div className="font-['Outfit'] font-black text-2xl sm:text-3xl text-[#96171B] uppercase">
                  {selectedCrewReport.namaKru}
                </div>
                <div className="text-xs text-slate-700 max-w-xl mx-auto">
                  Divisi <strong>{selectedCrewReport.divisi}</strong> · Penempatan{' '}
                  <strong>{selectedCrewReport.outletName}</strong> · {selectedCrewReport.batchName}
                </div>
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 font-mono tabular-nums">
                  <span>Skor Terpadu: {selectedCrewReport.finalScore}/100</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-[#96171B]">{selectedCrewReport.predikat}</span>
                </div>
              </div>

              {selectedCrewReport.finalScore < 70 && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                  <AlertTriangle size={15} className="text-amber-700 shrink-0" />
                  <span>
                    Catatan: Skor terpadu kru ini saat ini di bawah KKM 70 ({selectedCrewReport.finalScore}/100). Anda tetap dapat mengunduh draf sertifikat jika diperlukan.
                  </span>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    downloadSertifikatKelulusanPdf({
                      namaKru: selectedCrewReport.namaKru,
                      divisi: selectedCrewReport.divisi,
                      outletName: selectedCrewReport.outletName,
                      batchName: selectedCrewReport.batchName,
                      skorTerpadu: selectedCrewReport.finalScore,
                      predikat: selectedCrewReport.predikat,
                      nomorSertifikat: certNumber,
                      tanggalTerbit: certDate,
                      penandatanganSatu: certSignerOne,
                      jabatanSatu: 'Lead Trainer HARA Chicken',
                      penandatanganDua: certSignerTwo,
                      jabatanDua: 'People Development & Operasional',
                    });
                    showToast(`Sertifikat Kelulusan ${selectedCrewReport.namaKru} (A4 Landscape PDF) berhasil diunduh.`);
                  }}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#96171B] hover:bg-[#7A1216] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Download size={16} />
                  <span>Unduh Sertifikat Kelulusan (PDF Landscape A4)</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
