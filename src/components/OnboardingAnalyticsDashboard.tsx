import React, { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Cell,
  AreaChart,
  Area,
  PieChart,
  Pie,
  ReferenceLine,
} from 'recharts';
import {
  Store,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Users,
  UtensilsCrossed,
  Printer,
  TrendingUp,
  Award,
  Search,
  RefreshCw,
  BarChart2,
  Layers,
  Eye,
  FileText,
  ClipboardCheck,
} from 'lucide-react';
import { db } from '../lib/storage';
import {
  PenilaianPraktikOnboardingProduk,
  PenilaianJobdeskStasiun,
  PenilaianSikapKebersihanKru,
  PenilaianTimStasiun,
  Outlet,
  Kru,
  OnboardingBatch,
} from '../types';
import { HARA_ONBOARDING_PRODUCTS_MASTER } from '../data/haraOnboardingProducts';
import { generateOnboardingBatchPDF } from '../lib/pdfGenerator';
import { matchesSelectedBatch } from '../lib/batchFilter';
import { resolveRealOutletName } from '../lib/googleSheetSync';
import { MiniCertificateModal } from './trainer/MiniCertificateModal';
import { CrewOnboardingReportModal } from './trainer/CrewOnboardingReportModal';

type PeriodMode = 'all' | 'batch' | 'month' | 'custom';

interface OnboardingAnalyticsDashboardProps {
  initialOutletCode?: string;
  onSelectProductForPractice?: (productName: string) => void;
}

const formatMinSec = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}m ${r}d`;
};

export const OnboardingAnalyticsDashboard: React.FC<OnboardingAnalyticsDashboardProps> = ({
  initialOutletCode = 'ALL',
  onSelectProductForPractice,
}) => {
  // Filter states
  const [periodMode, setPeriodMode] = useState<PeriodMode>('all');
  const [selectedBatchId, setSelectedBatchId] = useState<string>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [customStartDate, setCustomStartDate] = useState<string>('2026-01-01');
  const [customEndDate, setCustomEndDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [selectedOutlet, setSelectedOutlet] = useState<string>(initialOutletCode);
  const [selectedDayFilter, setSelectedDayFilter] = useState<'ALL' | 'Day 1' | 'Day 2'>('ALL');
  const [selectedKruFilter, setSelectedKruFilter] = useState<string>('ALL');
  const [selectedProductFilter, setSelectedProductFilter] = useState<string>('ALL');
  const [searchKru, setSearchKru] = useState<string>('');
  const [searchProduct, setSearchProduct] = useState<string>('');

  // Modals
  const [selectedCrewForReport, setSelectedCrewForReport] = useState<{
    kruNama: string;
    kodeOutlet?: string;
  } | null>(null);

  const [selectedCrewForCert, setSelectedCrewForCert] = useState<{
    kruNama: string;
    kodeOutlet?: string;
    skorAkhir: number;
    statusKelulusan: string;
  } | null>(null);

  // Live Data Subscription
  const [allAssessments, setAllAssessments] = useState<PenilaianPraktikOnboardingProduk[]>(
    () => db.getPenilaianPraktikProduk()
  );
  const [allJobdeskAssessments, setAllJobdeskAssessments] = useState<PenilaianJobdeskStasiun[]>(
    () => db.getPenilaianJobdeskStasiun()
  );
  const [allSikapNotes, setAllSikapNotes] = useState<PenilaianSikapKebersihanKru[]>(
    () => db.getPenilaianSikapKebersihanKru()
  );
  const [allTimNotes, setAllTimNotes] = useState<PenilaianTimStasiun[]>(
    () => db.getPenilaianTimStasiun()
  );
  const [outlets, setOutlets] = useState<Outlet[]>(() => db.getTable<Outlet>('outlets'));
  const [batches, setBatches] = useState<OnboardingBatch[]>(() => db.getOnboardingBatches());
  const [allKru, setAllKru] = useState<Kru[]>(() => db.getTable<Kru>('kru'));

  const reloadData = () => {
    setAllAssessments(db.getPenilaianPraktikProduk());
    setAllJobdeskAssessments(db.getPenilaianJobdeskStasiun());
    setAllSikapNotes(db.getPenilaianSikapKebersihanKru());
    setAllTimNotes(db.getPenilaianTimStasiun());
    setOutlets(db.getTable<Outlet>('outlets'));
    setBatches(db.getOnboardingBatches());
    setAllKru(db.getTable<Kru>('kru'));
  };

  React.useEffect(() => {
    const unsub = db.subscribe('*', reloadData);
    return () => unsub();
  }, []);

  // Daftar produk unik yang benar-benar ada di data + master
  const uniqueProductOptions = useMemo(() => {
    const set = new Set<string>();
    HARA_ONBOARDING_PRODUCTS_MASTER.forEach((p) => set.add(p.nama));
    allAssessments.forEach((a) => {
      if (a.produk_nama?.trim()) set.add(a.produk_nama.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allAssessments]);

  // Filtered Assessments (100% Data Riil)
  const filteredAssessments = useMemo(() => {
    return allAssessments.filter((item) => {
      if (selectedOutlet !== 'ALL') {
        const selectedObj = outlets.find((o) => o.kode_outlet === selectedOutlet);
        const targetNorm = resolveRealOutletName(selectedObj?.nama_outlet || selectedOutlet).toLowerCase();
        const itemNorm = resolveRealOutletName(item.outlet_penempatan || item.nama_outlet || item.kode_outlet).toLowerCase();
        if (
          item.kode_outlet !== selectedOutlet &&
          item.outlet_penempatan !== selectedOutlet &&
          itemNorm !== targetNorm
        ) {
          return false;
        }
      }
      if (selectedBatchId !== 'ALL' && !matchesSelectedBatch(item, selectedBatchId, batches)) {
        return false;
      }
      if (selectedDayFilter !== 'ALL' && item.day && item.day !== selectedDayFilter) {
        return false;
      }
      if (
        selectedKruFilter !== 'ALL' &&
        (item.nama_kru || '').toLowerCase().trim() !== selectedKruFilter.toLowerCase().trim()
      ) {
        return false;
      }
      if (
        selectedProductFilter !== 'ALL' &&
        (item.produk_nama || '').toLowerCase().trim() !== selectedProductFilter.toLowerCase().trim()
      ) {
        return false;
      }

      const itemYMD = (item.tanggal || item.created_at || '').slice(0, 10);
      if (periodMode === 'month' && itemYMD) {
        if (itemYMD.slice(0, 7) !== selectedMonth) return false;
      } else if (periodMode === 'custom' && itemYMD) {
        if (itemYMD < customStartDate || itemYMD > customEndDate) return false;
      }
      return true;
    });
  }, [
    allAssessments,
    outlets,
    batches,
    selectedOutlet,
    selectedBatchId,
    selectedDayFilter,
    selectedKruFilter,
    selectedProductFilter,
    periodMode,
    selectedMonth,
    customStartDate,
    customEndDate,
  ]);

  // =========================================================================
  // KPI UTAMA (100% DATA RIIL, KKM 70)
  // =========================================================================
  const kpi = useMemo(() => {
    const totalSesi = filteredAssessments.length;
    const uniqueKruCount = new Set(
      filteredAssessments.map((a) => (a.nama_kru || '').toLowerCase().trim()).filter(Boolean)
    ).size;
    const uniqueOutletCount = new Set(
      filteredAssessments.map((a) =>
        resolveRealOutletName(a.outlet_penempatan || a.nama_outlet || a.kode_outlet || 'Kantor Lempongsari').toLowerCase()
      )
    ).size;

    const mahir = filteredAssessments.filter((a) => a.skor_akhir >= 85 && !a.gagal_titik_kritis).length;
    const lulus = filteredAssessments.filter((a) => a.skor_akhir >= 70 && a.skor_akhir < 85 && !a.gagal_titik_kritis).length;
    const remedial = totalSesi - mahir - lulus;

    const avgSkor = totalSesi > 0
      ? Number((filteredAssessments.reduce((s, a) => s + (a.skor_akhir ?? 0), 0) / totalSesi).toFixed(1))
      : 0;
    const passRate = totalSesi > 0 ? Math.round(((mahir + lulus) / totalSesi) * 100) : 0;

    const timed = filteredAssessments.filter(
      (a) => (a.waktu_detik || a.durasi_detik || 0) > 0 && (a.target_detik || a.standar_durasi_detik || 0) > 0
    );
    const onTimeCount = timed.filter(
      (a) => (a.waktu_detik || a.durasi_detik || 0) <= (a.target_detik || a.standar_durasi_detik || 0)
    ).length;
    const onTimeRate = timed.length > 0 ? Math.round((onTimeCount / timed.length) * 100) : 0;
    const avgDeviationSec = timed.length > 0
      ? Math.round(
          timed.reduce(
            (s, a) => s + ((a.waktu_detik || a.durasi_detik || 0) - (a.target_detik || a.standar_durasi_detik || 0)),
            0
          ) / timed.length
        )
      : 0;

    const criticalFailCount = filteredAssessments.filter((a) => a.gagal_titik_kritis).length;

    return {
      totalSesi,
      uniqueKruCount,
      uniqueOutletCount,
      mahir,
      lulus,
      remedial,
      avgSkor,
      passRate,
      onTimeRate,
      onTimeCount,
      timedTotal: timed.length,
      avgDeviationSec,
      criticalFailCount,
    };
  }, [filteredAssessments]);

  // =========================================================================
  // 1. GRAFIK PERFORMA PER OUTLET (100% DATA RIIL)
  // =========================================================================
  const outletAnalytics = useMemo(() => {
    const map = new Map<
      string,
      {
        nama: string;
        kode: string;
        records: PenilaianPraktikOnboardingProduk[];
      }
    >();

    filteredAssessments.forEach((a) => {
      const label = resolveRealOutletName(a.outlet_penempatan || a.nama_outlet || a.kode_outlet || 'Kantor Lempongsari');
      const key = label.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { nama: label, kode: a.kode_outlet || label, records: [] });
      }
      map.get(key)!.records.push(a);
    });

    return Array.from(map.values())
      .map((entry) => {
        const n = entry.records.length;
        const avgSkor = Number((entry.records.reduce((s, r) => s + (r.skor_akhir ?? 0), 0) / n).toFixed(1));
        const passed = entry.records.filter((r) => (r.skor_akhir ?? 0) >= 70 && !r.gagal_titik_kritis).length;
        const passRate = Math.round((passed / n) * 100);
        const uniqueKru = new Set(entry.records.map((r) => (r.nama_kru || '').toLowerCase().trim())).size;

        const timed = entry.records.filter(
          (r) => (r.waktu_detik || r.durasi_detik || 0) > 0 && (r.target_detik || r.standar_durasi_detik || 0) > 0
        );
        const onTimeRate = timed.length > 0
          ? Math.round(
              (timed.filter((r) => (r.waktu_detik || r.durasi_detik || 0) <= (r.target_detik || r.standar_durasi_detik || 0)).length /
                timed.length) *
                100
            )
          : 0;

        // Produk terendah di outlet ini
        const prodMap = new Map<string, { sum: number; count: number }>();
        entry.records.forEach((r) => {
          const pName = r.produk_nama || 'Produk';
          const p = prodMap.get(pName) || { sum: 0, count: 0 };
          p.sum += r.skor_akhir ?? 0;
          p.count += 1;
          prodMap.set(pName, p);
        });
        let weakestProduct = '—';
        let lowestAvg = 101;
        prodMap.forEach((v, k) => {
          const avg = v.sum / v.count;
          if (avg < lowestAvg) {
            lowestAvg = avg;
            weakestProduct = `${k} (${Math.round(avg)})`;
          }
        });

        return {
          kode: entry.kode,
          nama: entry.nama,
          shortName: entry.nama.replace(/^Hara Chicken\s+/i, '').slice(0, 15),
          kruDinilai: uniqueKru,
          totalSesi: n,
          rataSkor: avgSkor,
          passRate,
          onTimeRate,
          weakestProduct,
          status: avgSkor >= 85 ? 'Mahir' : avgSkor >= 70 ? 'Lulus KKM' : 'Perlu Latihan',
        };
      })
      .sort((a, b) => b.totalSesi - a.totalSesi);
  }, [filteredAssessments]);

  // =========================================================================
  // 2. GRAFIK PERFORMA PER PRODUK (SATUAN & GABUNGAN, 100% DATA RIIL)
  // =========================================================================
  const productAnalytics = useMemo(() => {
    const map = new Map<
      string,
      {
        nama: string;
        tipe: 'satuan' | 'gabungan';
        station: string;
        records: PenilaianPraktikOnboardingProduk[];
      }
    >();

    filteredAssessments.forEach((a) => {
      const pName = (a.produk_nama || '').trim();
      if (!pName) return;
      const key = pName.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          nama: pName,
          tipe: a.tipe_produk === 'gabungan' || pName.toLowerCase().includes('gabungan') ? 'gabungan' : 'satuan',
          station: (a.station || a.station_label || 'Station 2').includes('1') ? 'Station 1' : 'Station 2',
          records: [],
        });
      }
      map.get(key)!.records.push(a);
    });

    const list = Array.from(map.values()).map((entry) => {
      const n = entry.records.length;
      const avgSkor = Number((entry.records.reduce((s, r) => s + (r.skor_akhir ?? 0), 0) / n).toFixed(1));
      const avgProsedur = Math.round(
        entry.records.reduce((s, r) => s + (r.skor_prosedur ?? r.skor_langkah_sop ?? r.skor_akhir ?? 0), 0) / n
      );
      const avgWaktu = Math.round(
        entry.records.reduce((s, r) => s + (r.skor_waktu ?? r.skor_kecepatan ?? 0), 0) / n
      );
      const avgKnowledge = Math.round(
        entry.records.reduce((s, r) => s + (r.skor_knowledge ?? 0), 0) / n
      );

      const timed = entry.records.filter(
        (r) => (r.waktu_detik || r.durasi_detik || 0) > 0 && (r.target_detik || r.standar_durasi_detik || 0) > 0
      );
      const avgActualSec = timed.length > 0
        ? Math.round(timed.reduce((s, r) => s + (r.waktu_detik || r.durasi_detik || 0), 0) / timed.length)
        : 0;
      const avgTargetSec = timed.length > 0
        ? Math.round(timed.reduce((s, r) => s + (r.target_detik || r.standar_durasi_detik || 0), 0) / timed.length)
        : 0;
      const onTimeCount = timed.filter(
        (r) => (r.waktu_detik || r.durasi_detik || 0) <= (r.target_detik || r.standar_durasi_detik || 0)
      ).length;
      const onTimeRate = timed.length > 0 ? Math.round((onTimeCount / timed.length) * 100) : 0;
      const remedialCount = entry.records.filter((r) => (r.skor_akhir ?? 0) < 70 || r.gagal_titik_kritis).length;

      return {
        nama: entry.nama,
        shortName: entry.nama.replace(/\(.*\)/, '').trim().slice(0, 18),
        tipe: entry.tipe,
        station: entry.station,
        totalSesi: n,
        avgSkor,
        avgProsedur,
        avgWaktu,
        avgKnowledge,
        targetMenit: Number((avgTargetSec / 60).toFixed(1)),
        actualMenit: Number((avgActualSec / 60).toFixed(1)),
        avgTargetSec,
        avgActualSec,
        deviasiDetik: avgActualSec - avgTargetSec,
        onTimeRate,
        remedialCount,
        hasTiming: timed.length > 0,
      };
    });

    const filtered = searchProduct.trim()
      ? list.filter((p) => p.nama.toLowerCase().includes(searchProduct.toLowerCase()))
      : list;

    return filtered.sort((a, b) => b.totalSesi - a.totalSesi);
  }, [filteredAssessments, searchProduct]);

  // =========================================================================
  // 3. GRAFIK WAKTU TARGET VS AKTUAL (100% DATA RIIL)
  // =========================================================================
  const timeChartData = useMemo(() => {
    return productAnalytics.filter((p) => p.hasTiming).slice(0, 10);
  }, [productAnalytics]);

  const recentTimedSessions = useMemo(() => {
    return filteredAssessments
      .filter((a) => (a.waktu_detik || a.durasi_detik || 0) > 0 && (a.target_detik || a.standar_durasi_detik || 0) > 0)
      .slice(0, 6)
      .map((a) => {
        const act = a.waktu_detik || a.durasi_detik || 0;
        const target = a.target_detik || a.standar_durasi_detik || 0;
        return {
          id: a.id,
          namaKru: a.nama_kru,
          produk: a.produk_nama,
          outlet: resolveRealOutletName(a.outlet_penempatan || a.nama_outlet || a.kode_outlet),
          actualText: formatMinSec(act),
          targetText: formatMinSec(target),
          diff: act - target,
          skorWaktu: a.skor_waktu ?? 0,
        };
      });
  }, [filteredAssessments]);

  // =========================================================================
  // 4. GRAFIK STATION 1 VS STATION 2 & RADAR 50/30/20
  // =========================================================================
  const stationComparisonData = useMemo(() => {
    const groups: Record<'Station 1' | 'Station 2', PenilaianPraktikOnboardingProduk[]> = {
      'Station 1': [],
      'Station 2': [],
    };
    filteredAssessments.forEach((a) => {
      const raw = `${a.station || ''} ${a.station_label || ''}`.toLowerCase();
      if (raw.includes('1')) groups['Station 1'].push(a);
      else groups['Station 2'].push(a);
    });

    return (['Station 1', 'Station 2'] as const).map((st) => {
      const list = groups[st];
      const n = list.length;
      return {
        stasiun: st,
        desc: st === 'Station 1' ? 'Nasi, Minuman, Sambal & Penyajian' : 'Tepung, Goreng, Geprek & Topping',
        Prosedur: n > 0 ? Math.round(list.reduce((s, r) => s + (r.skor_prosedur ?? r.skor_langkah_sop ?? r.skor_akhir ?? 0), 0) / n) : 0,
        Waktu: n > 0 ? Math.round(list.reduce((s, r) => s + (r.skor_waktu ?? r.skor_kecepatan ?? 0), 0) / n) : 0,
        Knowledge: n > 0 ? Math.round(list.reduce((s, r) => s + (r.skor_knowledge ?? 0), 0) / n) : 0,
        SkorAkhir: n > 0 ? Math.round(list.reduce((s, r) => s + (r.skor_akhir ?? 0), 0) / n) : 0,
        totalSesi: n,
      };
    });
  }, [filteredAssessments]);

  const radarData = useMemo(() => {
    const n = filteredAssessments.length;
    if (n === 0) {
      return [
        { subject: 'Prosedur (50%)', score: 0, kkm: 70 },
        { subject: 'Waktu (30%)', score: 0, kkm: 70 },
        { subject: 'Knowledge (20%)', score: 0, kkm: 70 },
        { subject: 'Tepat Waktu', score: 0, kkm: 70 },
        { subject: 'Lulus KKM 70', score: 0, kkm: 70 },
      ];
    }
    const avgProsedur = Math.round(filteredAssessments.reduce((s, r) => s + (r.skor_prosedur ?? r.skor_langkah_sop ?? r.skor_akhir ?? 0), 0) / n);
    const avgWaktu = Math.round(filteredAssessments.reduce((s, r) => s + (r.skor_waktu ?? r.skor_kecepatan ?? 0), 0) / n);
    const avgKnowledge = Math.round(filteredAssessments.reduce((s, r) => s + (r.skor_knowledge ?? 0), 0) / n);
    return [
      { subject: 'Prosedur (50%)', score: avgProsedur, kkm: 70 },
      { subject: 'Waktu (30%)', score: avgWaktu, kkm: 70 },
      { subject: 'Knowledge (20%)', score: avgKnowledge, kkm: 70 },
      { subject: 'Tepat Waktu', score: kpi.onTimeRate, kkm: 70 },
      { subject: 'Lulus KKM 70', score: kpi.passRate, kkm: 70 },
    ];
  }, [filteredAssessments, kpi]);

  // =========================================================================
  // 5. TREN TANGGAL & DISTRIBUSI KELULUSAN + PERBANDINGAN BATCH
  // =========================================================================
  const dateTrendData = useMemo(() => {
    const map = new Map<string, { date: string; sum: number; count: number; onTime: number }>();
    filteredAssessments.forEach((a) => {
      const d = (a.tanggal || a.created_at || '').slice(0, 10);
      if (!d) return;
      const entry = map.get(d) || { date: d, sum: 0, count: 0, onTime: 0 };
      entry.sum += a.skor_akhir ?? 0;
      entry.count += 1;
      const act = a.waktu_detik || a.durasi_detik || 0;
      const tgt = a.target_detik || a.standar_durasi_detik || 0;
      if (act > 0 && tgt > 0 && act <= tgt) entry.onTime += 1;
      map.set(d, entry);
    });

    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-12)
      .map((r) => {
        const dt = new Date(r.date);
        const label = Number.isNaN(dt.getTime())
          ? r.date
          : dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
        return {
          label,
          RataSkor: Math.round(r.sum / r.count),
          TepatWaktu: Math.round((r.onTime / r.count) * 100),
          sesi: r.count,
        };
      });
  }, [filteredAssessments]);

  const graduationPieData = useMemo(
    () => [
      { name: 'Mahir (≥85)', value: kpi.mahir, color: '#059669' },
      { name: 'Lulus (70–84)', value: kpi.lulus, color: '#D97706' },
      { name: 'Remedial (<70)', value: kpi.remedial, color: '#DC2626' },
    ].filter((d) => d.value > 0),
    [kpi]
  );

  // =========================================================================
  // 6. DIAGNOSTIK KRU INDIVIDU & RINGKASAN CATATAN TRAINER
  // =========================================================================
  const crewDiagnostics = useMemo(() => {
    const map = new Map<
      string,
      {
        kruId: string;
        nama: string;
        outlet: string;
        records: PenilaianPraktikOnboardingProduk[];
      }
    >();

    filteredAssessments.forEach((r) => {
      const key = (r.nama_kru || '').toLowerCase().trim();
      if (!key) return;
      if (!map.has(key)) {
        map.set(key, {
          kruId: r.kru_id || key,
          nama: r.nama_kru,
          outlet: resolveRealOutletName(r.outlet_penempatan || r.nama_outlet || r.kode_outlet || 'Kantor Lempongsari'),
          records: [],
        });
      }
      map.get(key)!.records.push(r);
    });

    const list = Array.from(map.values()).map((c) => {
      const n = c.records.length;
      const avgSkor = Number((c.records.reduce((s, r) => s + (r.skor_akhir ?? 0), 0) / n).toFixed(1));
      const avgProsedur = Math.round(c.records.reduce((s, r) => s + (r.skor_prosedur ?? r.skor_langkah_sop ?? r.skor_akhir ?? 0), 0) / n);
      const avgWaktu = Math.round(c.records.reduce((s, r) => s + (r.skor_waktu ?? r.skor_kecepatan ?? 0), 0) / n);
      const avgKnowledge = Math.round(c.records.reduce((s, r) => s + (r.skor_knowledge ?? 0), 0) / n);
      const hasCriticalFail = c.records.some((r) => r.gagal_titik_kritis);
      const remedialProds = c.records
        .filter((r) => (r.skor_akhir ?? 0) < 70 || r.gagal_titik_kritis)
        .map((r) => `${r.produk_nama} (${r.skor_akhir})`);

      let statusPredikat: 'Kompeten Mandiri' | 'Lulus Pendampingan' | 'Remedial' = 'Kompeten Mandiri';
      if (avgSkor < 70 || hasCriticalFail) {
        statusPredikat = 'Remedial';
      } else if (avgSkor < 85) {
        statusPredikat = 'Lulus Pendampingan';
      }

      return {
        kruId: c.kruId,
        nama: c.nama,
        outlet: c.outlet,
        totalProdukDiuji: n,
        avgProsedur,
        avgWaktu,
        avgKnowledge,
        avgSkor,
        statusPredikat,
        remedialProds,
      };
    });

    const searched = searchKru.trim()
      ? list.filter(
          (k) =>
            k.nama.toLowerCase().includes(searchKru.toLowerCase()) ||
            k.outlet.toLowerCase().includes(searchKru.toLowerCase())
        )
      : list;

    return searched.sort((a, b) => b.avgSkor - a.avgSkor);
  }, [filteredAssessments, searchKru]);

  const recentTrainerNotes = useMemo(() => {
    const items: Array<{ id: string; subjek: string; stasiun: string; tipe: string; isi: string; tanggal: string }> = [];
    filteredAssessments.forEach((a) => {
      if (a.catatan_kebersihan?.trim()) {
        items.push({
          id: `pk-k-${a.id}`,
          subjek: a.nama_kru,
          stasiun: (a.station || 'Station 2').includes('1') ? 'Station 1' : 'Station 2',
          tipe: 'Kebersihan',
          isi: a.catatan_kebersihan.trim(),
          tanggal: a.tanggal,
        });
      }
      if (a.catatan_kerjasama?.trim()) {
        items.push({
          id: `pk-t-${a.id}`,
          subjek: a.nama_kru,
          stasiun: (a.station || 'Station 2').includes('1') ? 'Station 1' : 'Station 2',
          tipe: 'Kerjasama',
          isi: a.catatan_kerjasama.trim(),
          tanggal: a.tanggal,
        });
      }
    });
    allSikapNotes.forEach((s) => {
      if (s.catatan?.trim()) {
        items.push({
          id: `sk-${s.id}`,
          subjek: s.nama_kru,
          stasiun: (s.station || 'Station 1').includes('2') ? 'Station 2' : 'Station 1',
          tipe: 'Kebersihan',
          isi: s.catatan.trim(),
          tanggal: s.tanggal,
        });
      }
    });
    allTimNotes.forEach((t) => {
      if (t.catatan_trainer?.trim()) {
        items.push({
          id: `tm-${t.id}`,
          subjek: t.anggota_kru_nama?.join(', ') || 'Tim Stasiun',
          stasiun: String(t.stasiun || 'Station 1').includes('2') ? 'Station 2' : 'Station 1',
          tipe: 'Kerjasama',
          isi: t.catatan_trainer.trim(),
          tanggal: t.tanggal,
        });
      }
    });
    allJobdeskAssessments.forEach((j) => {
      if (j.catatan_trainer?.trim()) {
        items.push({
          id: `jd-${j.id}`,
          subjek: j.anggota_kru_nama?.join(', ') || 'Tim Stasiun',
          stasiun: String(j.stasiun || 'Station 1').includes('2') ? 'Station 2' : 'Station 1',
          tipe: 'Kerjasama',
          isi: j.catatan_trainer.trim(),
          tanggal: j.tanggal,
        });
      }
    });
    return items.slice(0, 6);
  }, [filteredAssessments, allSikapNotes, allTimNotes, allJobdeskAssessments]);

  const handlePrintBatchPDF = () => {
    if (batches.length > 0) {
      const b = batches.find((x) => x.id === selectedBatchId) || batches[0];
      const out = outlets.find((o) => o.kode_outlet === b.kode_outlet_lokasi);
      generateOnboardingBatchPDF(b, out);
    } else {
      window.print();
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      {/* HEADER & FILTER BAR */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-[#96171B] flex items-center justify-center shrink-0">
              <BarChart2 size={18} />
            </div>
            <div>
              <h2 className="font-['Outfit'] text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Analitik Onboarding &amp; Praktik Produk
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Grafik nyata performa per outlet, per produk (satuan &amp; gabungan), ketepatan waktu stopwatch, dan perbandingan Station 1 vs Station 2 (Bobot 50/30/20 · KKM 70).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onSelectProductForPractice && (
              <button
                type="button"
                onClick={() => onSelectProductForPractice('')}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-200 cursor-pointer"
              >
                Form Penilaian
              </button>
            )}
            <button
              type="button"
              onClick={reloadData}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-200 cursor-pointer inline-flex items-center gap-1.5"
            >
              <RefreshCw size={13} />
              <span>Segarkan</span>
            </button>
            <button
              type="button"
              onClick={handlePrintBatchPDF}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#96171B] hover:bg-[#7A1216] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer size={13} />
              <span>Cetak Laporan</span>
            </button>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Outlet</label>
            <select
              value={selectedOutlet}
              onChange={(e) => setSelectedOutlet(e.target.value)}
              className="w-full min-h-[38px] px-2.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-800 focus:outline-none focus:border-[#96171B]"
            >
              <option value="ALL">Semua Outlet</option>
              {outlets.map((o, idx) => (
                <option key={`${o.kode_outlet}-${o.id || idx}`} value={o.kode_outlet}>
                  {o.nama_outlet}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Batch</label>
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="w-full min-h-[38px] px-2.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-800 focus:outline-none focus:border-[#96171B]"
            >
              <option value="ALL">Semua Batch</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nomor_batch} - {b.nama_batch}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Peserta</label>
            <select
              value={selectedKruFilter}
              onChange={(e) => setSelectedKruFilter(e.target.value)}
              className="w-full min-h-[38px] px-2.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-800 focus:outline-none focus:border-[#96171B]"
            >
              <option value="ALL">Semua Peserta</option>
              {allKru.map((k) => (
                <option key={k.id} value={k.nama_kru}>
                  {k.nama_kru}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Produk</label>
            <select
              value={selectedProductFilter}
              onChange={(e) => setSelectedProductFilter(e.target.value)}
              className="w-full min-h-[38px] px-2.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-800 focus:outline-none focus:border-[#96171B]"
            >
              <option value="ALL">Semua Produk</option>
              {uniqueProductOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Hari</label>
            <div className="grid grid-cols-3 gap-1">
              {(['ALL', 'Day 1', 'Day 2'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDayFilter(d)}
                  className={`min-h-[38px] rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                    selectedDayFilter === d
                      ? 'bg-[#96171B] text-white border-[#96171B]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {d === 'ALL' ? 'Semua' : d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Periode</label>
            <select
              value={periodMode}
              onChange={(e) => setPeriodMode(e.target.value as PeriodMode)}
              className="w-full min-h-[38px] px-2.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-800 focus:outline-none focus:border-[#96171B]"
            >
              <option value="all">Semua Waktu</option>
              <option value="month">Per Bulan</option>
              <option value="custom">Rentang Tanggal</option>
            </select>
          </div>
        </div>

        {periodMode === 'month' && (
          <div className="flex items-center gap-2 text-xs pt-1">
            <label className="font-semibold text-slate-600">Pilih Bulan:</label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white text-slate-800"
            />
          </div>
        )}

        {periodMode === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
            <label className="font-semibold text-slate-600">Dari:</label>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white text-slate-800"
            />
            <label className="font-semibold text-slate-600">Sampai:</label>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white text-slate-800"
            />
          </div>
        )}
      </section>

      {/* 4 KPI SUMMARY CARDS */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Total Sesi Praktik</span>
            <ClipboardCheck size={16} className="text-slate-400" />
          </div>
          <div className="font-['Outfit'] text-3xl font-extrabold text-slate-900 tabular-nums leading-none">
            {kpi.totalSesi}
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            {kpi.uniqueKruCount} peserta · {kpi.uniqueOutletCount} outlet
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Rata-Rata &amp; Kelulusan</span>
            <Award size={16} className="text-[#96171B]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-['Outfit'] text-3xl font-extrabold text-slate-900 tabular-nums leading-none">
              {kpi.totalSesi > 0 ? kpi.avgSkor : '—'}
            </span>
            <span className="text-xs font-bold text-emerald-700 tabular-nums">
              {kpi.passRate}% lulus
            </span>
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            Mahir {kpi.mahir} · Lulus {kpi.lulus} · Remedial {kpi.remedial}
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Ketepatan Waktu Stopwatch</span>
            <Clock size={16} className="text-emerald-600" />
          </div>
          <div className="font-['Outfit'] text-3xl font-extrabold text-slate-900 tabular-nums leading-none">
            {kpi.onTimeRate}%
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            {kpi.onTimeCount}/{kpi.timedTotal} tepat waktu · selisih {kpi.avgDeviationSec >= 0 ? `+${kpi.avgDeviationSec}` : kpi.avgDeviationSec}d
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Pelanggaran Titik Kritis</span>
            <AlertTriangle size={16} className={kpi.criticalFailCount > 0 ? 'text-rose-600' : 'text-slate-400'} />
          </div>
          <div className="font-['Outfit'] text-3xl font-extrabold text-slate-900 tabular-nums leading-none">
            {kpi.criticalFailCount}
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            {kpi.totalSesi > 0 ? `${Math.round((kpi.criticalFailCount / kpi.totalSesi) * 100)}%` : '0%'} dari seluruh sesi
          </p>
        </div>
      </section>

      {/* ROW 1 CHARTS: PERFORMA PER OUTLET + PERFORMA PER PRODUK */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Grafik 1: Per Outlet */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-['Outfit'] font-bold text-base text-slate-900 flex items-center gap-2">
                <Store size={16} className="text-[#96171B]" />
                <span>Grafik Performa per Outlet</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan nilai rata-rata praktik &amp; persentase kelulusan (KKM 70)
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {outletAnalytics.length} outlet
            </span>
          </div>

          <div className="h-[270px] w-full">
            {outletAnalytics.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={outletAnalytics.slice(0, 10)} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="shortName" tick={{ fontSize: 10, fill: '#475569' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                  <ReferenceLine y={70} stroke="#B91C1C" strokeDasharray="4 4" />
                  <Bar dataKey="rataSkor" name="Rata-rata Skor" fill="#96171B" radius={[4, 4, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="passRate" name="% Lulus KKM 70" fill="#0F172A" radius={[4, 4, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                Belum ada data penilaian pada filter ini.
              </div>
            )}
          </div>
        </div>

        {/* Grafik 2: Per Produk */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-['Outfit'] font-bold text-base text-slate-900 flex items-center gap-2">
                <UtensilsCrossed size={16} className="text-[#96171B]" />
                <span>Grafik Performa per Produk</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Rata-rata skor setiap produk satuan &amp; gabungan (Hijau ≥85, Merah Marun 70–84, Merah &lt;70)
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {productAnalytics.length} produk
            </span>
          </div>

          <div className="h-[270px] w-full">
            {productAnalytics.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productAnalytics.slice(0, 10)} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="shortName" tick={{ fontSize: 10, fill: '#475569' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                  <ReferenceLine y={70} stroke="#B91C1C" strokeDasharray="4 4" />
                  <Bar dataKey="avgSkor" name="Rata-rata Skor" radius={[4, 4, 0, 0]} maxBarSize={28}>
                    {productAnalytics.slice(0, 10).map((entry, idx) => (
                      <Cell
                        key={`prod-c-${idx}`}
                        fill={entry.avgSkor >= 85 ? '#059669' : entry.avgSkor >= 70 ? '#96171B' : '#DC2626'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                Belum ada data produk pada filter ini.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ROW 2 CHARTS: EFISIENSI WAKTU TARGET VS AKTUAL + LOG STOPWATCH TERBARU */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-['Outfit'] font-bold text-base text-slate-900 flex items-center gap-2">
                <Clock size={16} className="text-[#96171B]" />
                <span>Grafik Efisiensi Waktu (Target SOP vs Aktual)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan waktu standar dan durasi stopwatch aktual per produk (dalam menit)
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-emerald-700 font-bold">
              {kpi.onTimeRate}% tepat waktu
            </span>
          </div>

          <div className="h-[260px] w-full">
            {timeChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={timeChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="shortName" tick={{ fontSize: 10, fill: '#475569' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="m" />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                  <Bar dataKey="targetMenit" name="Target SOP (Menit)" fill="#94A3B8" radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="actualMenit" name="Aktual Stopwatch (Menit)" fill="#96171B" radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                Belum ada rekaman waktu stopwatch pada filter ini.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-3">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-['Outfit'] font-bold text-base text-slate-900">
              Rekaman Waktu Terbaru
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Selisih waktu aktual terhadap standar SOP per sesi
            </p>
          </div>

          {recentTimedSessions.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
              Belum ada rekaman waktu.
            </div>
          ) : (
            <div className="space-y-2">
              {recentTimedSessions.map((s) => {
                const isLate = s.diff > 0;
                return (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{s.namaKru}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {s.produk} · {s.outlet}
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <div className="font-bold text-slate-900">
                        {s.actualText} <span className="text-slate-400 font-normal">/ {s.targetText}</span>
                      </div>
                      <div className={`text-[11px] font-semibold ${isLate ? 'text-rose-700' : 'text-emerald-700'}`}>
                        {isLate ? `Lewat +${s.diff}d` : `Tepat (${s.diff}d)`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ROW 3 CHARTS: STATION 1 VS STATION 2 + RADAR 5 DIMENSI */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-['Outfit'] font-bold text-base text-slate-900 flex items-center gap-2">
              <Layers size={16} className="text-[#96171B]" />
              <span>Perbandingan Station 1 vs Station 2</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Rincian nilai Prosedur (50%), Waktu (30%), dan Knowledge (20%) di masing-masing stasiun
            </p>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stationComparisonData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="stasiun" tick={{ fontSize: 11, fill: '#475569' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <ReferenceLine y={70} stroke="#B91C1C" strokeDasharray="4 4" />
                <Bar dataKey="Prosedur" name="Prosedur (50%)" fill="#96171B" radius={[4, 4, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Waktu" name="Waktu (30%)" fill="#0F172A" radius={[4, 4, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Knowledge" name="Knowledge (20%)" fill="#D97706" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-['Outfit'] font-bold text-base text-slate-900">
              Profil 5 Dimensi Kompetensi
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Keseimbangan komponen nilai praktik terhadap garis KKM 70
            </p>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                <PolarGrid stroke="#E2E8F0" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#475569' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Radar name="Aktual" dataKey="score" stroke="#96171B" fill="#96171B" fillOpacity={0.25} />
                <Radar name="KKM 70" dataKey="kkm" stroke="#64748B" fill="none" strokeDasharray="3 3" />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* ROW 4 CHARTS: TREN SKOR PER TANGGAL + DISTRIBUSI KELULUSAN */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-['Outfit'] font-bold text-base text-slate-900 flex items-center gap-2">
              <TrendingUp size={16} className="text-[#96171B]" />
              <span>Tren Nilai &amp; Ketepatan Waktu per Tanggal</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Perkembangan nilai rata-rata dan % tepat waktu dari waktu ke waktu
            </p>
          </div>

          <div className="h-[250px] w-full">
            {dateTrendData.length >= 2 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dateTrendData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="anaGradSkor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#96171B" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#96171B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#475569' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                  <ReferenceLine y={70} stroke="#B91C1C" strokeDasharray="4 4" />
                  <Area type="monotone" dataKey="RataSkor" name="Rata-rata Skor" stroke="#96171B" strokeWidth={2} fill="url(#anaGradSkor)" />
                  <Area type="monotone" dataKey="TepatWaktu" name="% Tepat Waktu" stroke="#0F172A" strokeWidth={2} fill="none" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                Membutuhkan minimal 2 tanggal penilaian untuk menampilkan grafik tren.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-['Outfit'] font-bold text-base text-slate-900">
              Distribusi Status Kelulusan
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Proporsi hasil praktik berdasarkan batas KKM 70
            </p>
          </div>

          <div className="h-[210px] w-full">
            {graduationPieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={graduationPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {graduationPieData.map((entry, idx) => (
                      <Cell key={`grad-pie-${idx}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                Belum ada data kelulusan.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* TABEL RINGKASAN PER PRODUK */}
      <section className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-['Outfit'] font-bold text-base text-slate-900">
              Rincian Nilai per Produk ({productAnalytics.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Detail komponen Prosedur, Waktu, Knowledge, serta ketepatan waktu tiap produk
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchProduct}
              onChange={(e) => setSearchProduct(e.target.value)}
              placeholder="Cari nama produk..."
              className="w-full min-h-[36px] pl-8 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#96171B]"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="p-3">Nama Produk</th>
                <th className="p-3">Stasiun</th>
                <th className="p-3 text-center">Sesi</th>
                <th className="p-3 text-center">Prosedur</th>
                <th className="p-3 text-center">Waktu</th>
                <th className="p-3 text-center">Knowledge</th>
                <th className="p-3 text-center">Rata-Rata</th>
                <th className="p-3 text-center">Tepat Waktu</th>
                {onSelectProductForPractice && <th className="p-3 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {productAnalytics.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-500">
                    Belum ada produk yang dinilai pada filter ini.
                  </td>
                </tr>
              ) : (
                productAnalytics.map((p) => (
                  <tr key={p.nama} className="hover:bg-slate-50">
                    <td className="p-3 font-bold text-slate-900">
                      {p.nama}
                      {p.tipe === 'gabungan' && (
                        <span className="ml-2 text-[10px] font-semibold text-amber-800">(Gabungan)</span>
                      )}
                    </td>
                    <td className="p-3 text-slate-600">{p.station}</td>
                    <td className="p-3 text-center font-mono tabular-nums text-slate-700">{p.totalSesi}</td>
                    <td className="p-3 text-center font-mono tabular-nums text-slate-700">{p.avgProsedur}</td>
                    <td className="p-3 text-center font-mono tabular-nums text-slate-700">{p.avgWaktu}</td>
                    <td className="p-3 text-center font-mono tabular-nums text-slate-700">{p.avgKnowledge}</td>
                    <td className="p-3 text-center font-mono tabular-nums font-bold">
                      <span className={p.avgSkor >= 85 ? 'text-emerald-700' : p.avgSkor >= 70 ? 'text-slate-900' : 'text-rose-700'}>
                        {p.avgSkor}
                      </span>
                    </td>
                    <td className="p-3 text-center font-mono tabular-nums text-slate-700">
                      {p.hasTiming ? `${p.onTimeRate}%` : '—'}
                    </td>
                    {onSelectProductForPractice && (
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectProductForPractice(p.nama)}
                          className="text-xs font-semibold text-[#96171B] hover:underline cursor-pointer"
                        >
                          Uji Produk
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* TABEL DIAGNOSTIK PESERTA & CATATAN TRAINER */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-['Outfit'] font-bold text-base text-slate-900 flex items-center gap-2">
                <Users size={16} className="text-[#96171B]" />
                <span>Diagnostik Peserta ({crewDiagnostics.length})</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik Rapor untuk melihat detail nilai &amp; sertifikat kelulusan tiap kru
              </p>
            </div>
            <div className="relative w-full sm:w-56">
              <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchKru}
                onChange={(e) => setSearchKru(e.target.value)}
                placeholder="Cari peserta / outlet..."
                className="w-full min-h-[36px] pl-8 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#96171B]"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Peserta &amp; Outlet</th>
                  <th className="p-3 text-center">Produk</th>
                  <th className="p-3 text-center">50 / 30 / 20</th>
                  <th className="p-3 text-center">Skor Akhir</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-right">Rapor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {crewDiagnostics.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-500">
                      Belum ada data peserta pada filter ini.
                    </td>
                  </tr>
                ) : (
                  crewDiagnostics.slice(0, 20).map((c) => (
                    <tr key={c.kruId + c.nama} className="hover:bg-slate-50">
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{c.nama}</div>
                        <div className="text-[11px] text-slate-500">{c.outlet}</div>
                      </td>
                      <td className="p-3 text-center font-mono tabular-nums text-slate-700">
                        {c.totalProdukDiuji}
                      </td>
                      <td className="p-3 text-center font-mono tabular-nums text-slate-600">
                        {c.avgProsedur} · {c.avgWaktu} · {c.avgKnowledge}
                      </td>
                      <td className="p-3 text-center font-mono tabular-nums font-bold">
                        <span className={c.avgSkor >= 85 ? 'text-emerald-700' : c.avgSkor >= 70 ? 'text-slate-900' : 'text-rose-700'}>
                          {c.avgSkor}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`font-semibold text-[11px] ${
                            c.statusPredikat === 'Kompeten Mandiri'
                              ? 'text-emerald-700'
                              : c.statusPredikat === 'Lulus Pendampingan'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {c.statusPredikat}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCrewForReport({ kruNama: c.nama, kodeOutlet: c.outlet })
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#96171B] hover:underline cursor-pointer"
                        >
                          <Eye size={13} />
                          <span>Rapor</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Catatan Kebersihan & Kerjasama Trainer Terbaru */}
        <div className="lg:col-span-4 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-3">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-['Outfit'] font-bold text-base text-slate-900 flex items-center gap-2">
              <FileText size={16} className="text-[#96171B]" />
              <span>Catatan Kebersihan &amp; Tim</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Catatan trainer saja (tidak dihitung ke skor nilai)
            </p>
          </div>

          {recentTrainerNotes.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
              Belum ada catatan kebersihan atau kerjasama tim tersimpan.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentTrainerNotes.map((n) => (
                <div key={n.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 truncate">{n.subjek}</span>
                    <span className="text-[10.5px] text-slate-500 shrink-0 tabular-nums">{n.tanggal}</span>
                  </div>
                  <div className="text-[11px] font-semibold text-[#96171B]">
                    {n.tipe} · {n.stasiun}
                  </div>
                  <p className="text-slate-700 leading-relaxed">{n.isi}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Mini Certificate Modal */}
      {selectedCrewForCert && (
        <MiniCertificateModal
          kruNama={selectedCrewForCert.kruNama}
          kodeOutlet={selectedCrewForCert.kodeOutlet}
          skorAkhir={selectedCrewForCert.skorAkhir}
          statusKelulusan={selectedCrewForCert.statusKelulusan}
          trainerNama="Haikal Abi"
          onClose={() => setSelectedCrewForCert(null)}
        />
      )}

      {/* Crew Onboarding Report Modal */}
      {selectedCrewForReport && (
        <CrewOnboardingReportModal
          kruNama={selectedCrewForReport.kruNama}
          kodeOutlet={selectedCrewForReport.kodeOutlet}
          assessments={allAssessments}
          onClose={() => setSelectedCrewForReport(null)}
          onOpenCertificate={() => {
            const crewRecords = allAssessments.filter(
              (a) => a.nama_kru.toLowerCase().trim() === selectedCrewForReport.kruNama.toLowerCase().trim()
            );
            const avg = crewRecords.length > 0
              ? Number((crewRecords.reduce((s, r) => s + r.skor_akhir, 0) / crewRecords.length).toFixed(1))
              : 0;
            setSelectedCrewForCert({
              kruNama: selectedCrewForReport.kruNama,
              kodeOutlet: selectedCrewForReport.kodeOutlet,
              skorAkhir: avg,
              statusKelulusan: avg >= 85 ? 'Kompeten Mandiri' : avg >= 70 ? 'Lulus Pendampingan' : 'Remedial',
            });
            setSelectedCrewForReport(null);
          }}
        />
      )}
    </div>
  );
};
