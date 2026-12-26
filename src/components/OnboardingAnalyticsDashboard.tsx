import React, { useMemo, useState, useEffect } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  AreaChart, Area, ReferenceLine, Cell, PieChart, Pie
} from 'recharts';
import {
  BarChart3, Store, Users, Layers, Clock, CheckCircle2, AlertTriangle,
  Search, RotateCcw, Download, Calendar, ArrowUpDown, Award, UtensilsCrossed,
  Grid, ShieldAlert, GitCompare, HelpCircle
} from 'lucide-react';
import { db } from '../lib/storage';
import {
  Outlet, PenilaianPraktikOnboardingProduk
} from '../types';
import { BatchSearchDropdown } from './ui/BatchSearchDropdown';
import { HaraSelect } from './ui/HaraSelect';
import { getReadableOutletName, stripHaraPrefix } from '../lib/outletAutoCode';
import { HARA_ONBOARDING_PRODUCTS_MASTER } from '../data/haraOnboardingProducts';

interface OnboardingAnalyticsDashboardProps {
  initialOutletCode?: string;
  onSelectProductForPractice?: (productId?: string) => void;
}

type AnalyticsSubView = 'ringkasan' | 'matriks_cakupan' | 'titik_kritis_sos' | 'komparasi_batch';

const COLORS = {
  crimson: '#96171B',
  amber: '#D97706',
  emerald: '#059669',
  blue: '#2563EB',
  rose: '#E11D48',
};

const getScoreColor = (score: number, hasData = true) => {
  if (!hasData) return '#E2E8F0';
  if (score >= 85) return COLORS.emerald;
  if (score >= 70) return COLORS.amber;
  return COLORS.rose;
};

const normalizeStation = (raw?: string): 'Station 1' | 'Station 2' => {
  const s = (raw || '').toLowerCase();
  if (s.includes('2') || s.includes('3') || s.includes('geprek') || s.includes('goreng') || s.includes('tepung')) {
    return 'Station 2';
  }
  return 'Station 1';
};

export const OnboardingAnalyticsDashboard: React.FC<OnboardingAnalyticsDashboardProps> = ({
  initialOutletCode = 'ALL',
  onSelectProductForPractice,
}) => {
  const [tick, setTick] = useState(0);
  const [activeSubView, setActiveSubView] = useState<AnalyticsSubView>('ringkasan');

  // Full multi-dimensional analyst filters
  const [selectedBatchId, setSelectedBatchId] = useState<string>('ALL');
  const [selectedOutlet, setSelectedOutlet] = useState<string>(initialOutletCode || 'ALL');
  const [selectedKru, setSelectedKru] = useState<string>('ALL');
  const [selectedProduct, setSelectedProduct] = useState<string>('ALL');
  const [selectedDay, setSelectedDay] = useState<'ALL' | 'Day 1' | 'Day 2'>('ALL');
  const [selectedStation, setSelectedStation] = useState<'ALL' | 'Station 1' | 'Station 2'>('ALL');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  // Chart & table sorting/searching
  const [outletSort, setOutletSort] = useState<'score_desc' | 'score_asc' | 'sessions_desc' | 'name_asc'>('score_desc');
  const [outletChartSearch, setOutletChartSearch] = useState('');
  const [includeEmptyOutlets, setIncludeEmptyOutlets] = useState(true);
  const [productChartSearch, setProductChartSearch] = useState('');
  const [crewTableSearch, setCrewTableSearch] = useState('');
  const [crewTableSort, setCrewTableSort] = useState<'score_desc' | 'score_asc' | 'sessions_desc' | 'name_asc'>('score_desc');
  const [matrixFilterStatus, setMatrixFilterStatus] = useState<'ALL' | 'INCOMPLETE' | 'REMEDIAL'>('ALL');

  useEffect(() => {
    setSelectedOutlet(initialOutletCode || 'ALL');
  }, [initialOutletCode]);

  useEffect(() => {
    const unsub = db.subscribe('*', () => setTick((t) => t + 1));
    return unsub;
  }, []);

  const rawData = useMemo(() => {
    void tick;
    const outlets = db.getTable<Outlet>('outlets');
    const batches = db.getOnboardingBatches();
    const history = db.getTable<PenilaianPraktikOnboardingProduk>('penilaian_praktik_onboarding_produk');
    return { outlets, batches, history };
  }, [tick]);

  const resolveOutletKey = (val?: string): string => {
    const raw = (val || '').trim();
    if (!raw) return 'Kantor Lempongsari';
    const low = raw.toLowerCase();
    const matched = rawData.outlets.find(
      (o) =>
        o.kode_outlet.toLowerCase() === low ||
        o.nama_outlet.toLowerCase() === low ||
        stripHaraPrefix(o.nama_outlet).toLowerCase() === low
    );
    return matched ? matched.kode_outlet : raw;
  };

  // Master list of all outlets (master outlets + any placement outlet appearing in history)
  const allOutletEntries = useMemo(() => {
    const map = new Map<string, { kode: string; nama: string; shortName: string }>();
    rawData.outlets.forEach((o) => {
      map.set(o.kode_outlet, {
        kode: o.kode_outlet,
        nama: o.nama_outlet,
        shortName: stripHaraPrefix(o.nama_outlet),
      });
    });
    rawData.history.forEach((h) => {
      const key = resolveOutletKey(h.outlet_penempatan || h.nama_outlet || h.kode_outlet);
      if (!map.has(key)) {
        const readable = getReadableOutletName(key, rawData.outlets);
        map.set(key, {
          kode: key,
          nama: readable,
          shortName: stripHaraPrefix(readable),
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
  }, [rawData]);

  // Unique dropdown options for Kru & Products
  const allCrewNames = useMemo(() => {
    const set = new Set<string>();
    rawData.history.forEach((h) => {
      if (h.nama_kru) set.add(h.nama_kru.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [rawData.history]);

  const allProductNames = useMemo(() => {
    const set = new Set<string>();
    HARA_ONBOARDING_PRODUCTS_MASTER.forEach((p) => set.add(p.nama.trim()));
    rawData.history.forEach((h) => {
      if (h.produk_nama) set.add(h.produk_nama.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [rawData.history]);

  // Match helper for Batch
  const matchesBatch = (h: PenilaianPraktikOnboardingProduk): boolean => {
    if (selectedBatchId === 'ALL') return true;
    const chosen = rawData.batches.find((b) => b.id === selectedBatchId);
    if (!chosen) return true;
    const batchField = (h.nama_batch || h.batch_name || '').toLowerCase();
    const idMatch = h.batch_id === selectedBatchId;
    const labelMatch =
      batchField.includes((chosen.nomor_batch || '').toLowerCase()) ||
      batchField.includes((chosen.nama_batch || '').toLowerCase());
    const participantMatch = (chosen.peserta || []).some(
      (p) =>
        p.kru_id === h.kru_id ||
        p.nama_kru.toLowerCase().trim() === (h.nama_kru || '').toLowerCase().trim()
    );
    return idMatch || labelMatch || participantMatch;
  };

  // Filtered Practice Records (Single source of truth for ALL charts & tables!)
  const filteredRecords = useMemo(() => {
    return rawData.history.filter((h) => {
      if (!matchesBatch(h)) return false;

      if (selectedOutlet !== 'ALL') {
        const recKey = resolveOutletKey(h.outlet_penempatan || h.nama_outlet || h.kode_outlet);
        if (recKey.toLowerCase() !== selectedOutlet.toLowerCase()) return false;
      }

      if (selectedKru !== 'ALL') {
        if ((h.nama_kru || '').trim().toLowerCase() !== selectedKru.toLowerCase()) return false;
      }

      if (selectedProduct !== 'ALL') {
        if ((h.produk_nama || '').trim().toLowerCase() !== selectedProduct.toLowerCase()) return false;
      }

      if (selectedDay !== 'ALL') {
        const dayStr = (h.day || '').toLowerCase();
        if (selectedDay === 'Day 1' && !dayStr.includes('1')) return false;
        if (selectedDay === 'Day 2' && !dayStr.includes('2')) return false;
      }

      if (selectedStation !== 'ALL') {
        if (normalizeStation(h.station || h.station_label) !== selectedStation) return false;
      }

      const d = (h.tanggal || '').slice(0, 10);
      if (dateFrom && d && d < dateFrom) return false;
      if (dateTo && d && d > dateTo) return false;

      return true;
    });
  }, [rawData, selectedBatchId, selectedOutlet, selectedKru, selectedProduct, selectedDay, selectedStation, dateFrom, dateTo]);

  const hasActiveFilters =
    selectedBatchId !== 'ALL' ||
    selectedOutlet !== 'ALL' ||
    selectedKru !== 'ALL' ||
    selectedProduct !== 'ALL' ||
    selectedDay !== 'ALL' ||
    selectedStation !== 'ALL' ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const resetAllFilters = () => {
    setSelectedBatchId('ALL');
    setSelectedOutlet('ALL');
    setSelectedKru('ALL');
    setSelectedProduct('ALL');
    setSelectedDay('ALL');
    setSelectedStation('ALL');
    setDateFrom('');
    setDateTo('');
    setOutletChartSearch('');
    setProductChartSearch('');
    setCrewTableSearch('');
    setMatrixFilterStatus('ALL');
  };

  // 1. Core KPIs
  const kpi = useMemo(() => {
    const total = filteredRecords.length;
    if (total === 0) {
      return {
        total: 0,
        avgScore: 0,
        passPct: 0,
        passedCount: 0,
        remedialCount: 0,
        avgProsedur: 0,
        avgWaktu: 0,
        avgKnowledge: 0,
        sosCompliancePct: 0,
        uniqueOutlets: 0,
        uniqueCrew: 0,
        criticalFailCount: 0,
      };
    }

    let sumScore = 0;
    let sumP = 0;
    let sumW = 0;
    let sumK = 0;
    let passCount = 0;
    let sosOnTime = 0;
    let criticalFailCount = 0;
    const outletSet = new Set<string>();
    const crewSet = new Set<string>();

    filteredRecords.forEach((r) => {
      const sc = Number(r.skor_akhir || 0);
      sumScore += sc;
      sumP += Number(r.skor_prosedur ?? r.skor_langkah_sop ?? sc);
      sumW += Number(r.skor_waktu ?? sc);
      sumK += Number(r.skor_knowledge ?? sc);
      if (sc >= 70 && !r.gagal_titik_kritis) passCount += 1;
      if (r.gagal_titik_kritis) criticalFailCount += 1;
      const dur = Number(r.waktu_detik ?? r.durasi_detik ?? 0);
      const tgt = Number(r.target_detik ?? r.standar_durasi_detik ?? 99999);
      if (dur <= tgt) sosOnTime += 1;
      outletSet.add(resolveOutletKey(r.outlet_penempatan || r.nama_outlet || r.kode_outlet));
      if (r.nama_kru) crewSet.add(r.nama_kru.trim().toLowerCase());
    });

    return {
      total,
      avgScore: Math.round((sumScore / total) * 10) / 10,
      passPct: Math.round((passCount / total) * 100),
      passedCount: passCount,
      remedialCount: total - passCount,
      avgProsedur: Math.round(sumP / total),
      avgWaktu: Math.round(sumW / total),
      avgKnowledge: Math.round(sumK / total),
      sosCompliancePct: Math.round((sosOnTime / total) * 100),
      uniqueOutlets: outletSet.size,
      uniqueCrew: crewSet.size,
      criticalFailCount,
    };
  }, [filteredRecords]);

  // 2. ALL OUTLETS Analytics (ZERO TRUNCATION)
  const outletAnalytics = useMemo(() => {
    const byOutlet = new Map<
      string,
      { sum: number; count: number; pass: number; prosedur: number; waktu: number; knowledge: number }
    >();

    filteredRecords.forEach((r) => {
      const key = resolveOutletKey(r.outlet_penempatan || r.nama_outlet || r.kode_outlet);
      const cur = byOutlet.get(key) || { sum: 0, count: 0, pass: 0, prosedur: 0, waktu: 0, knowledge: 0 };
      const sc = Number(r.skor_akhir || 0);
      cur.sum += sc;
      cur.count += 1;
      if (sc >= 70 && !r.gagal_titik_kritis) cur.pass += 1;
      cur.prosedur += Number(r.skor_prosedur ?? r.skor_langkah_sop ?? sc);
      cur.waktu += Number(r.skor_waktu ?? sc);
      cur.knowledge += Number(r.skor_knowledge ?? sc);
      byOutlet.set(key, cur);
    });

    const baseList =
      includeEmptyOutlets && selectedOutlet === 'ALL'
        ? allOutletEntries
        : allOutletEntries.filter((o) => byOutlet.has(o.kode));

    const q = outletChartSearch.trim().toLowerCase();
    const rows = baseList
      .filter((o) => !q || o.nama.toLowerCase().includes(q) || o.kode.toLowerCase().includes(q))
      .map((o) => {
        const st = byOutlet.get(o.kode);
        const count = st?.count || 0;
        const avg = count > 0 ? Math.round((st!.sum / count) * 10) / 10 : 0;
        return {
          kode: o.kode,
          nama: o.nama,
          label: o.shortName.length > 22 ? `${o.shortName.slice(0, 21)}…` : o.shortName,
          avg,
          sesi: count,
          passPct: count > 0 ? Math.round((st!.pass / count) * 100) : 0,
          prosedur: count > 0 ? Math.round(st!.prosedur / count) : 0,
          waktu: count > 0 ? Math.round(st!.waktu / count) : 0,
          knowledge: count > 0 ? Math.round(st!.knowledge / count) : 0,
        };
      });

    return rows.sort((a, b) => {
      if (outletSort === 'score_desc') return b.avg - a.avg || b.sesi - a.sesi;
      if (outletSort === 'score_asc') {
        if (a.sesi === 0 && b.sesi > 0) return 1;
        if (b.sesi === 0 && a.sesi > 0) return -1;
        return a.avg - b.avg;
      }
      if (outletSort === 'sessions_desc') return b.sesi - a.sesi;
      return a.nama.localeCompare(b.nama, 'id');
    });
  }, [filteredRecords, allOutletEntries, includeEmptyOutlets, selectedOutlet, outletChartSearch, outletSort]);

  const outletChartHeight = Math.max(250, outletAnalytics.length * 32 + 32);

  // 3. ALL PRODUCTS Analytics
  const productAnalytics = useMemo(() => {
    const map = new Map<
      string,
      {
        sum: number;
        count: number;
        pass: number;
        durSum: number;
        targetSum: number;
        onTimeCount: number;
        criticalFailCount: number;
        prosedurSum: number;
        waktuSum: number;
        knowledgeSum: number;
      }
    >();

    filteredRecords.forEach((r) => {
      const name = r.produk_nama || 'Produk SOP';
      const cur = map.get(name) || {
        sum: 0,
        count: 0,
        pass: 0,
        durSum: 0,
        targetSum: 0,
        onTimeCount: 0,
        criticalFailCount: 0,
        prosedurSum: 0,
        waktuSum: 0,
        knowledgeSum: 0,
      };
      const sc = Number(r.skor_akhir || 0);
      const dur = Number(r.waktu_detik ?? r.durasi_detik ?? 0);
      const tgt = Number(r.target_detik ?? r.standar_durasi_detik ?? 0);
      cur.sum += sc;
      cur.count += 1;
      if (sc >= 70 && !r.gagal_titik_kritis) cur.pass += 1;
      if (r.gagal_titik_kritis) cur.criticalFailCount += 1;
      if (tgt > 0 && dur <= tgt) cur.onTimeCount += 1;
      cur.durSum += dur;
      cur.targetSum += tgt;
      cur.prosedurSum += Number(r.skor_prosedur ?? r.skor_langkah_sop ?? sc);
      cur.waktuSum += Number(r.skor_waktu ?? sc);
      cur.knowledgeSum += Number(r.skor_knowledge ?? sc);
      map.set(name, cur);
    });

    const q = productChartSearch.trim().toLowerCase();
    return Array.from(map.entries())
      .filter(([name]) => !q || name.toLowerCase().includes(q))
      .map(([name, st]) => {
        const avgDurasi = Math.round(st.durSum / st.count);
        const avgTarget = Math.round(st.targetSum / st.count);
        return {
          name,
          label: name.length > 26 ? `${name.slice(0, 25)}…` : name,
          avg: Math.round((st.sum / st.count) * 10) / 10,
          sesi: st.count,
          passPct: Math.round((st.pass / st.count) * 100),
          avgDurasi,
          avgTarget,
          deltaDetik: avgTarget > 0 ? avgDurasi - avgTarget : 0,
          onTimePct: Math.round((st.onTimeCount / st.count) * 100),
          overtimeCount: st.count - st.onTimeCount,
          criticalFailCount: st.criticalFailCount,
          avgProsedur: Math.round(st.prosedurSum / st.count),
          avgWaktu: Math.round(st.waktuSum / st.count),
          avgKnowledge: Math.round(st.knowledgeSum / st.count),
        };
      })
      .sort((a, b) => a.avg - b.avg);
  }, [filteredRecords, productChartSearch]);

  const productChartHeight = Math.max(240, productAnalytics.length * 32 + 32);

  // 4. Daily Trend & Station 1 vs Station 2 Comparison
  const dailyTrend = useMemo(() => {
    const map: Record<string, { sum: number; count: number; pass: number }> = {};
    filteredRecords.forEach((r) => {
      const d = (r.tanggal || '').slice(0, 10);
      if (!d) return;
      if (!map[d]) map[d] = { sum: 0, count: 0, pass: 0 };
      map[d].sum += Number(r.skor_akhir || 0);
      map[d].count += 1;
      if (Number(r.skor_akhir || 0) >= 70 && !r.gagal_titik_kritis) map[d].pass += 1;
    });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, st]) => {
        const dt = new Date(`${date}T00:00:00`);
        return {
          date,
          label: isNaN(dt.getTime()) ? date : dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
          avg: Math.round((st.sum / st.count) * 10) / 10,
          sesi: st.count,
          passPct: Math.round((st.pass / st.count) * 100),
        };
      });
  }, [filteredRecords]);

  const stationComparison = useMemo(() => {
    return (['Station 1', 'Station 2'] as const).map((st) => {
      const items = filteredRecords.filter((r) => normalizeStation(r.station || r.station_label) === st);
      const count = items.length;
      const avg = count > 0 ? Math.round((items.reduce((a, r) => a + Number(r.skor_akhir || 0), 0) / count) * 10) / 10 : 0;
      const pass = items.filter((r) => Number(r.skor_akhir || 0) >= 70 && !r.gagal_titik_kritis).length;
      return {
        station: st,
        avg,
        sesi: count,
        passPct: count > 0 ? Math.round((pass / count) * 100) : 0,
      };
    });
  }, [filteredRecords]);

  const gradeDistribution = useMemo(() => {
    const gradeA = filteredRecords.filter((r) => Number(r.skor_akhir || 0) >= 85 && !r.gagal_titik_kritis).length;
    const gradeB = filteredRecords.filter(
      (r) => Number(r.skor_akhir || 0) >= 70 && Number(r.skor_akhir || 0) < 85 && !r.gagal_titik_kritis
    ).length;
    const remedial = filteredRecords.length - gradeA - gradeB;
    return [
      { name: 'Grade A (Mahir ≥85)', value: gradeA, color: COLORS.emerald },
      { name: 'Grade B (Lulus 70–84)', value: gradeB, color: COLORS.amber },
      { name: 'Remedial (<70 / Kritis)', value: remedial, color: COLORS.rose },
    ].filter((g) => g.value > 0);
  }, [filteredRecords]);

  // 5. ALL CREW Diagnostic Table
  const crewDiagnostics = useMemo(() => {
    const map = new Map<
      string,
      {
        nama: string;
        outlet: string;
        outletKode: string;
        batch: string;
        sesi: number;
        sumScore: number;
        sumP: number;
        sumW: number;
        sumK: number;
        pass: number;
        sosPass: number;
        criticalFails: number;
      }
    >();

    filteredRecords.forEach((r) => {
      const nama = (r.nama_kru || 'Tanpa Nama').trim();
      const key = nama.toLowerCase();
      const outletKode = resolveOutletKey(r.outlet_penempatan || r.nama_outlet || r.kode_outlet);
      const outlet = getReadableOutletName(outletKode, rawData.outlets);
      const cur = map.get(key) || {
        nama,
        outlet,
        outletKode,
        batch: r.nama_batch || r.batch_name || 'Onboarding Umum',
        sesi: 0,
        sumScore: 0,
        sumP: 0,
        sumW: 0,
        sumK: 0,
        pass: 0,
        sosPass: 0,
        criticalFails: 0,
      };

      const sc = Number(r.skor_akhir || 0);
      cur.sesi += 1;
      cur.sumScore += sc;
      cur.sumP += Number(r.skor_prosedur ?? r.skor_langkah_sop ?? sc);
      cur.sumW += Number(r.skor_waktu ?? sc);
      cur.sumK += Number(r.skor_knowledge ?? sc);
      if (sc >= 70 && !r.gagal_titik_kritis) cur.pass += 1;
      if (r.gagal_titik_kritis) cur.criticalFails += 1;
      if (Number(r.waktu_detik ?? r.durasi_detik ?? 0) <= Number(r.target_detik ?? r.standar_durasi_detik ?? 99999)) {
        cur.sosPass += 1;
      }
      map.set(key, cur);
    });

    const q = crewTableSearch.trim().toLowerCase();
    const list = Array.from(map.values())
      .filter((c) => !q || c.nama.toLowerCase().includes(q) || c.outlet.toLowerCase().includes(q) || c.batch.toLowerCase().includes(q))
      .map((c) => ({
        ...c,
        avgScore: Math.round((c.sumScore / c.sesi) * 10) / 10,
        avgProsedur: Math.round(c.sumP / c.sesi),
        avgWaktu: Math.round(c.sumW / c.sesi),
        avgKnowledge: Math.round(c.sumK / c.sesi),
        passPct: Math.round((c.pass / c.sesi) * 100),
        sosPct: Math.round((c.sosPass / c.sesi) * 100),
      }));

    return list.sort((a, b) => {
      if (crewTableSort === 'score_desc') return b.avgScore - a.avgScore;
      if (crewTableSort === 'score_asc') return a.avgScore - b.avgScore;
      if (crewTableSort === 'sessions_desc') return b.sesi - a.sesi;
      return a.nama.localeCompare(b.nama, 'id');
    });
  }, [filteredRecords, rawData.outlets, crewTableSearch, crewTableSort]);

  // 6. Batch-to-Batch Comparison (across all registered batches)
  const batchComparison = useMemo(() => {
    return rawData.batches
      .map((b) => {
        const recs = rawData.history.filter((h) => {
          const bf = (h.nama_batch || h.batch_name || '').toLowerCase();
          return (
            h.batch_id === b.id ||
            bf.includes((b.nomor_batch || '').toLowerCase()) ||
            bf.includes((b.nama_batch || '').toLowerCase()) ||
            (b.peserta || []).some(
              (p) => p.kru_id === h.kru_id || p.nama_kru.toLowerCase().trim() === (h.nama_kru || '').toLowerCase().trim()
            )
          );
        });
        const sesi = recs.length;
        const avg = sesi > 0 ? Math.round((recs.reduce((a, r) => a + Number(r.skor_akhir || 0), 0) / sesi) * 10) / 10 : 0;
        const avgProsedur = sesi > 0 ? Math.round(recs.reduce((a, r) => a + Number(r.skor_prosedur ?? r.skor_langkah_sop ?? r.skor_akhir ?? 0), 0) / sesi) : 0;
        const avgWaktu = sesi > 0 ? Math.round(recs.reduce((a, r) => a + Number(r.skor_waktu ?? r.skor_akhir ?? 0), 0) / sesi) : 0;
        const avgKnowledge = sesi > 0 ? Math.round(recs.reduce((a, r) => a + Number(r.skor_knowledge ?? r.skor_akhir ?? 0), 0) / sesi) : 0;
        const pass = recs.filter((r) => Number(r.skor_akhir || 0) >= 70 && !r.gagal_titik_kritis).length;
        const onTime = recs.filter(
          (r) => Number(r.waktu_detik ?? r.durasi_detik ?? 0) <= Number(r.target_detik ?? r.standar_durasi_detik ?? 99999)
        ).length;
        const uniqueCrewTested = new Set(recs.map((r) => (r.nama_kru || '').trim().toLowerCase()).filter(Boolean)).size;
        return {
          id: b.id,
          nomor: b.nomor_batch,
          nama: b.nama_batch,
          tanggalMulai: b.tanggal_mulai || '',
          status: b.status,
          pesertaCount: Math.max(b.peserta?.length || 0, uniqueCrewTested),
          uniqueCrewTested,
          sesi,
          avg,
          avgProsedur,
          avgWaktu,
          avgKnowledge,
          passPct: sesi > 0 ? Math.round((pass / sesi) * 100) : 0,
          sosPct: sesi > 0 ? Math.round((onTime / sesi) * 100) : 0,
        };
      })
      .sort((a, b) => b.sesi - a.sesi);
  }, [rawData.batches, rawData.history]);

  // 7. Bottleneck Products (lowest score / slowest vs SOP target)
  const bottleneckProducts = useMemo(() => {
    return [...productAnalytics]
      .sort((a, b) => a.avg - b.avg || b.deltaDetik - a.deltaDetik)
      .slice(0, 6);
  }, [productAnalytics]);

  // 8. Priority Remedial Crew
  const remedialPriorityCrew = useMemo(() => {
    return crewDiagnostics
      .filter((c) => c.avgScore < 75 || c.criticalFails > 0)
      .sort((a, b) => a.avgScore - b.avgScore)
      .slice(0, 8);
  }, [crewDiagnostics]);

  // =========================================================================
  // NEW FEATURE 1: MATRIKS CAKUPAN KRU × PRODUK SOP (13 PRODUK MASTER)
  // =========================================================================
  const masterProductColumns = useMemo(() => {
    return HARA_ONBOARDING_PRODUCTS_MASTER.map((p) => ({
      id: p.id,
      name: p.nama,
      shortName: p.nama
        .replace(/^Crispy Chicken\s+/i, 'CC ')
        .replace(/^Nasi Ayam\s+/i, 'NA ')
        .replace(/^Sambal\s+/i, 'Sbl '),
      station: p.station,
      day: p.day,
    }));
  }, []);

  const coverageMatrixRows = useMemo(() => {
    const crewMap = new Map<
      string,
      {
        nama: string;
        outlet: string;
        batch: string;
        scoresByProduct: Map<string, { score: number; criticalFail: boolean; durasi: number; target: number }>;
      }
    >();

    // Also seed participants from selectedBatchId if a specific batch is selected so even 0-session crew show up!
    if (selectedBatchId !== 'ALL') {
      const batchObj = rawData.batches.find((b) => b.id === selectedBatchId);
      batchObj?.peserta?.forEach((p) => {
        const nama = (p.nama_kru || '').trim();
        if (!nama) return;
        const key = nama.toLowerCase();
        const outletKode = resolveOutletKey(p.kode_outlet);
        crewMap.set(key, {
          nama,
          outlet: getReadableOutletName(outletKode, rawData.outlets),
          batch: batchObj.nama_batch,
          scoresByProduct: new Map(),
        });
      });
    }

    filteredRecords.forEach((r) => {
      const nama = (r.nama_kru || 'Tanpa Nama').trim();
      const key = nama.toLowerCase();
      const outletKode = resolveOutletKey(r.outlet_penempatan || r.nama_outlet || r.kode_outlet);
      const outlet = getReadableOutletName(outletKode, rawData.outlets);
      const cur = crewMap.get(key) || {
        nama,
        outlet,
        batch: r.nama_batch || r.batch_name || 'Onboarding Umum',
        scoresByProduct: new Map(),
      };
      const prodKey = (r.produk_nama || '').trim().toLowerCase();
      const existing = cur.scoresByProduct.get(prodKey);
      const sc = Number(r.skor_akhir || 0);
      // Keep latest / highest evaluated entry for that product
      if (!existing || sc >= existing.score) {
        cur.scoresByProduct.set(prodKey, {
          score: sc,
          criticalFail: Boolean(r.gagal_titik_kritis),
          durasi: Number(r.waktu_detik ?? r.durasi_detik ?? 0),
          target: Number(r.target_detik ?? r.standar_durasi_detik ?? 0),
        });
      }
      crewMap.set(key, cur);
    });

    const totalMasterProducts = masterProductColumns.length;
    const q = crewTableSearch.trim().toLowerCase();

    return Array.from(crewMap.values())
      .filter((c) => !q || c.nama.toLowerCase().includes(q) || c.outlet.toLowerCase().includes(q) || c.batch.toLowerCase().includes(q))
      .map((c) => {
        let completedCount = 0;
        let sumScore = 0;
        let remedialCount = 0;
        const cells = masterProductColumns.map((col) => {
          const entry = c.scoresByProduct.get(col.name.trim().toLowerCase());
          if (entry) {
            completedCount += 1;
            sumScore += entry.score;
            if (entry.score < 70 || entry.criticalFail) remedialCount += 1;
          }
          return {
            productId: col.id,
            productName: col.name,
            score: entry ? Math.round(entry.score) : null,
            criticalFail: entry?.criticalFail || false,
          };
        });

        const avgScore = completedCount > 0 ? Math.round((sumScore / completedCount) * 10) / 10 : 0;
        const coveragePct = totalMasterProducts > 0 ? Math.round((completedCount / totalMasterProducts) * 100) : 0;

        return {
          nama: c.nama,
          outlet: c.outlet,
          batch: c.batch,
          cells,
          completedCount,
          missingCount: Math.max(0, totalMasterProducts - completedCount),
          totalMasterProducts,
          coveragePct,
          avgScore,
          remedialCount,
        };
      })
      .filter((row) => {
        if (matrixFilterStatus === 'INCOMPLETE') return row.missingCount > 0;
        if (matrixFilterStatus === 'REMEDIAL') return row.remedialCount > 0 || (row.completedCount > 0 && row.avgScore < 70);
        return true;
      })
      .sort((a, b) => b.completedCount - a.completedCount || b.avgScore - a.avgScore);
  }, [filteredRecords, selectedBatchId, rawData.batches, rawData.outlets, masterProductColumns, crewTableSearch, matrixFilterStatus]);

  // =========================================================================
  // NEW FEATURE 2: ANALISIS TITIK KRITIS, LANGKAH SOP & PERTANYAAN LISAN GAGAL
  // =========================================================================
  const stepFailureAnalytics = useMemo(() => {
    const stepMap = new Map<
      string,
      {
        produk: string;
        langkah: string;
        nomor: number;
        isKritis: boolean;
        totalTested: number;
        failCount: number;
      }
    >();

    const questionMap = new Map<
      string,
      {
        produk: string;
        question: string;
        totalAsked: number;
        failCount: number;
      }
    >();

    filteredRecords.forEach((r) => {
      const produk = r.produk_nama || 'Produk SOP';

      if (Array.isArray(r.checklist_langkah) && r.checklist_langkah.length > 0) {
        r.checklist_langkah.forEach((item) => {
          const key = `${produk}::${item.nomor}::${item.langkah}`;
          const cur = stepMap.get(key) || {
            produk,
            langkah: item.langkah,
            nomor: item.nomor,
            isKritis: Boolean(item.isKritis),
            totalTested: 0,
            failCount: 0,
          };
          cur.totalTested += 1;
          if (!item.tercapai) cur.failCount += 1;
          if (item.isKritis) cur.isKritis = true;
          stepMap.set(key, cur);
        });
      } else if (Array.isArray(r.titik_kritis_gagal_detail) && r.titik_kritis_gagal_detail.length > 0) {
        r.titik_kritis_gagal_detail.forEach((detail, idx) => {
          const key = `${produk}::KRITIS::${detail}`;
          const cur = stepMap.get(key) || {
            produk,
            langkah: detail,
            nomor: idx + 1,
            isKritis: true,
            totalTested: 1,
            failCount: 0,
          };
          cur.failCount += 1;
          stepMap.set(key, cur);
        });
      }

      if (Array.isArray(r.knowledge_questions) && r.knowledge_questions.length > 0) {
        r.knowledge_questions.forEach((q) => {
          const key = `${produk}::${q.question}`;
          const cur = questionMap.get(key) || {
            produk,
            question: q.question,
            totalAsked: 0,
            failCount: 0,
          };
          cur.totalAsked += 1;
          if (!q.passed) cur.failCount += 1;
          questionMap.set(key, cur);
        });
      }
    });

    const topFailedSteps = Array.from(stepMap.values())
      .filter((s) => s.failCount > 0)
      .map((s) => ({
        ...s,
        failPct: s.totalTested > 0 ? Math.round((s.failCount / s.totalTested) * 100) : 100,
      }))
      .sort((a, b) => Number(b.isKritis) - Number(a.isKritis) || b.failCount - a.failCount || b.failPct - a.failPct)
      .slice(0, 15);

    const topFailedQuestions = Array.from(questionMap.values())
      .filter((q) => q.failCount > 0)
      .map((q) => ({
        ...q,
        failPct: q.totalAsked > 0 ? Math.round((q.failCount / q.totalAsked) * 100) : 100,
      }))
      .sort((a, b) => b.failCount - a.failCount || b.failPct - a.failPct)
      .slice(0, 10);

    return { topFailedSteps, topFailedQuestions };
  }, [filteredRecords]);

  const handleExportCSV = () => {
    if (activeSubView === 'matriks_cakupan') {
      const headers = [
        'Nama Kru',
        'Outlet Penempatan',
        'Batch',
        'Produk Selesai',
        'Belum Dinilai',
        'Cakupan (%)',
        'Rata-rata Skor',
        ...masterProductColumns.map((c) => c.name),
      ];
      const rows = coverageMatrixRows.map((r) => [
        `"${r.nama.replace(/"/g, '""')}"`,
        `"${r.outlet.replace(/"/g, '""')}"`,
        `"${r.batch.replace(/"/g, '""')}"`,
        `${r.completedCount}/${r.totalMasterProducts}`,
        r.missingCount,
        r.coveragePct,
        r.avgScore,
        ...r.cells.map((cell) => (cell.score !== null ? cell.score : 'Belum')),
      ]);
      const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `matriks-cakupan-onboarding-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    const headers = [
      'Nama Kru', 'Outlet', 'Batch', 'Jumlah Sesi', 'Prosedur (50%)', 'Waktu (30%)',
      'Knowledge (20%)', 'Kepatuhan Stopwatch (%)', 'Skor Akhir', 'Kelulusan KKM 70 (%)'
    ];
    const rows = crewDiagnostics.map((c) => [
      `"${c.nama.replace(/"/g, '""')}"`,
      `"${c.outlet.replace(/"/g, '""')}"`,
      `"${c.batch.replace(/"/g, '""')}"`,
      c.sesi,
      c.avgProsedur,
      c.avgWaktu,
      c.avgKnowledge,
      c.sosPct,
      c.avgScore,
      c.passPct,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analitik-onboarding-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* =====================================================================
          MULTI-DIMENSIONAL ANALYST FILTER BAR + SUB-VIEW NAVIGATION
          ===================================================================== */}
      <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 size={17} className="text-[#96171B]" />
              <h3 className="font-['Outfit'] font-bold text-base text-slate-900">
                Analitik Praktik &amp; Batch Onboarding
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Pantau cakupan produk per kru, titik kritis SOP yang sering gagal, kecepatan masak (SOS), dan komparasi hasil antar batch.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <RotateCcw size={13} />
                <span>Reset Filter</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCSV}
              disabled={crewDiagnostics.length === 0 && coverageMatrixRows.length === 0}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download size={13} />
              <span>{activeSubView === 'matriks_cakupan' ? 'Unduh Matriks CSV' : 'Unduh Rekap CSV'}</span>
            </button>

            {onSelectProductForPractice && (
              <button
                type="button"
                onClick={() => onSelectProductForPractice()}
                className="px-3 py-1.5 rounded-xl bg-[#96171B] hover:bg-[#7A1216] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <UtensilsCrossed size={13} />
                <span>Buka Form Praktik</span>
              </button>
            )}
          </div>
        </div>

        {/* Sub-view Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-slate-100 border border-slate-200/80">
          {[
            {
              id: 'ringkasan' as AnalyticsSubView,
              label: 'Ringkasan & Grafik Utama',
              icon: BarChart3,
              badge: `${kpi.total} Sesi`,
            },
            {
              id: 'matriks_cakupan' as AnalyticsSubView,
              label: 'Matriks Cakupan Kru × Produk',
              icon: Grid,
              badge: `${coverageMatrixRows.length} Kru`,
            },
            {
              id: 'titik_kritis_sos' as AnalyticsSubView,
              label: 'Evaluasi Titik Kritis & Waktu Masak',
              icon: ShieldAlert,
              badge: `${stepFailureAnalytics.topFailedSteps.length} Temuan`,
            },
            {
              id: 'komparasi_batch' as AnalyticsSubView,
              label: 'Perbandingan Antar Batch',
              icon: GitCompare,
              badge: `${batchComparison.length} Batch`,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeSubView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubView(tab.id)}
                className={`px-3 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#96171B] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white/80 hover:text-slate-900'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filter Controls Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* 1. Batch */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Batch</label>
            <BatchSearchDropdown
              batches={rawData.batches}
              selectedBatchId={selectedBatchId}
              onSelectBatch={setSelectedBatchId}
              includeAllOption
              allOptionLabel="Semua Batch"
              compact
              className="w-full"
            />
          </div>

          {/* 2. Outlet */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Outlet ({allOutletEntries.length})
            </label>
            <HaraSelect
              value={selectedOutlet}
              onChange={setSelectedOutlet}
              options={[
                { value: 'ALL', label: `Semua Outlet (${allOutletEntries.length})` },
                ...allOutletEntries.map((o) => ({ value: o.kode, label: o.nama, sublabel: o.kode })),
              ]}
              searchable
              searchPlaceholder="Cari nama outlet..."
              compact
            />
          </div>

          {/* 3. Kru */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Kru ({allCrewNames.length})
            </label>
            <HaraSelect
              value={selectedKru}
              onChange={setSelectedKru}
              options={[
                { value: 'ALL', label: `Semua Kru (${allCrewNames.length})` },
                ...allCrewNames.map((nama) => ({ value: nama, label: nama })),
              ]}
              searchable
              searchPlaceholder="Cari nama kru..."
              compact
            />
          </div>

          {/* 4. Produk SOP */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Produk SOP ({allProductNames.length})
            </label>
            <HaraSelect
              value={selectedProduct}
              onChange={setSelectedProduct}
              options={[
                { value: 'ALL', label: `Semua Produk SOP (${allProductNames.length})` },
                ...allProductNames.map((prod) => ({ value: prod, label: prod })),
              ]}
              searchable
              searchPlaceholder="Cari produk SOP..."
              compact
            />
          </div>

          {/* 5. Hari */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Hari Praktik</label>
            <HaraSelect
              value={selectedDay}
              onChange={(val) => setSelectedDay(val as any)}
              options={[
                { value: 'ALL', label: 'Semua Hari' },
                { value: 'Day 1', label: 'Day 1' },
                { value: 'Day 2', label: 'Day 2' },
              ]}
              compact
            />
          </div>

          {/* 6. Stasiun */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Stasiun</label>
            <HaraSelect
              value={selectedStation}
              onChange={(val) => setSelectedStation(val as any)}
              options={[
                { value: 'ALL', label: 'Semua Stasiun' },
                { value: 'Station 1', label: 'Station 1' },
                { value: 'Station 2', label: 'Station 2' },
              ]}
              compact
            />
          </div>

          {/* 7. Dari Tanggal */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Calendar size={11} /> Dari Tanggal
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#96171B] font-semibold text-slate-800 outline-none text-base sm:text-xs"
            />
          </div>

          {/* 8. Sampai Tanggal */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Calendar size={11} /> Sampai Tanggal
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#96171B] font-semibold text-slate-800 outline-none text-base sm:text-xs"
            />
          </div>
        </div>
      </section>

      {/* =====================================================================
          KPI SUMMARY CARDS (ALWAYS VISIBLE ACROSS ALL TABS)
          ===================================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Total Sesi Uji</div>
          <div className="text-2xl font-black font-mono text-slate-900 mt-1 tabular-nums">{kpi.total}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{kpi.uniqueCrew} kru · {kpi.uniqueOutlets} outlet</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Rata-rata 50/30/20</div>
          <div className="text-2xl font-black font-mono text-[#96171B] mt-1 tabular-nums">{kpi.avgScore}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">P:{kpi.avgProsedur} · W:{kpi.avgWaktu} · K:{kpi.avgKnowledge}</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Kelulusan (KKM 70)</div>
          <div className="text-2xl font-black font-mono text-emerald-700 mt-1 tabular-nums">{kpi.passPct}%</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{kpi.passedCount} lulus · {kpi.remedialCount} remedial</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Ketepatan Waktu Masak</div>
          <div className="text-2xl font-black font-mono text-amber-700 mt-1 tabular-nums">{kpi.sosCompliancePct}%</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Sesuai target durasi SOS</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs col-span-2 lg:col-span-1">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Station 1 vs 2</div>
          <div className="flex items-baseline gap-2 mt-1 font-mono tabular-nums">
            <span className="text-lg font-black text-slate-900">S1: {stationComparison[0].avg}</span>
            <span className="text-slate-300">|</span>
            <span className="text-lg font-black text-[#96171B]">S2: {stationComparison[1].avg}</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {stationComparison[0].sesi}x S1 · {stationComparison[1].sesi}x S2
          </div>
        </div>
      </div>

      {/* =====================================================================
          TAB 2: MATRIKS CAKUPAN KRU × PRODUK SOP (BARU)
          ===================================================================== */}
      {activeSubView === 'matriks_cakupan' && (
        <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Grid size={16} className="text-[#96171B]" />
                <h4 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                  Matriks Kelengkapan Praktik Kru × {masterProductColumns.length} Produk SOP
                </h4>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Cek produk mana saja yang sudah atau belum dinilai untuk setiap peserta. Klik angka skor atau kolom kosong untuk memfilter.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <HaraSelect
                value={matrixFilterStatus}
                onChange={(val) => setMatrixFilterStatus(val as any)}
                options={[
                  { value: 'ALL', label: 'Semua Peserta' },
                  { value: 'INCOMPLETE', label: 'Belum Lengkap 13 Produk' },
                  { value: 'REMEDIAL', label: 'Ada Produk Remedial (<70)' },
                ]}
                compact
                className="w-[205px]"
              />

              <div className="relative">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={crewTableSearch}
                  onChange={(e) => setCrewTableSearch(e.target.value)}
                  placeholder="Cari nama kru / outlet..."
                  className="pl-7 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs outline-none focus:bg-white focus:border-[#96171B] w-48"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/70">
            <span className="font-bold text-slate-800">Keterangan Skor:</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" /> Mahir (≥85)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" /> Lulus (70–84)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-600" /> Remedial (&lt;70 / Gagal Kritis)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-200 border border-slate-300" /> Belum Dinilai (—)
            </span>
          </div>

          <div className="overflow-x-auto max-h-[540px] overflow-y-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 text-[10.5px] font-bold sticky top-0 z-10 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 sticky left-0 bg-slate-50 z-20 border-r border-slate-200 min-w-[175px]">
                    Nama Kru &amp; Outlet
                  </th>
                  <th className="py-2.5 px-2.5 text-center border-r border-slate-200 min-w-[78px]">
                    Cakupan
                  </th>
                  <th className="py-2.5 px-2.5 text-center border-r border-slate-200 min-w-[68px]">
                    Rata-rata
                  </th>
                  {masterProductColumns.map((col) => (
                    <th
                      key={col.id}
                      title={`${col.name} (${col.station} · ${col.day})`}
                      className="py-2 px-1.5 text-center border-r border-slate-100 min-w-[66px] max-w-[76px]"
                    >
                      <div className="truncate font-bold text-slate-800">{col.shortName}</div>
                      <div className="text-[9px] text-slate-400 font-normal">{col.station === 'Station 1' ? 'S1' : 'S2'}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coverageMatrixRows.length === 0 ? (
                  <tr>
                    <td colSpan={masterProductColumns.length + 3} className="py-10 text-center text-slate-400">
                      Tidak ada peserta yang sesuai dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  coverageMatrixRows.map((row) => (
                    <tr key={row.nama} className="hover:bg-slate-50/90 transition-colors">
                      <td className="py-2 px-3 sticky left-0 bg-white z-10 border-r border-slate-200">
                        <div className="font-bold text-slate-900 truncate max-w-[165px]">{row.nama}</div>
                        <div className="text-[10px] text-slate-500 truncate max-w-[165px]">{row.outlet}</div>
                      </td>
                      <td className="py-2 px-2.5 text-center font-mono border-r border-slate-200 tabular-nums">
                        <div className="font-bold text-slate-900">
                          {row.completedCount}/{row.totalMasterProducts}
                        </div>
                        <div className="text-[10px] text-slate-500">{row.coveragePct}%</div>
                      </td>
                      <td className="py-2 px-2.5 text-center font-mono font-black border-r border-slate-200 tabular-nums">
                        {row.completedCount > 0 ? (
                          <span
                            className={
                              row.avgScore >= 85
                                ? 'text-emerald-700'
                                : row.avgScore >= 70
                                ? 'text-amber-700'
                                : 'text-rose-700'
                            }
                          >
                            {row.avgScore}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      {row.cells.map((cell) => {
                        const hasScore = cell.score !== null;
                        const isRemedial = hasScore && (cell.score! < 70 || cell.criticalFail);
                        const isMahir = hasScore && cell.score! >= 85 && !cell.criticalFail;
                        return (
                          <td
                            key={cell.productId}
                            onClick={() => {
                              if (onSelectProductForPractice && !hasScore) {
                                onSelectProductForPractice(cell.productId);
                              } else {
                                setSelectedProduct((prev) => (prev === cell.productName ? 'ALL' : cell.productName));
                              }
                            }}
                            title={
                              hasScore
                                ? `${row.nama} · ${cell.productName}: Skor ${cell.score}${cell.criticalFail ? ' (Gagal Titik Kritis)' : ''}`
                                : `${row.nama} belum dinilai pada ${cell.productName}`
                            }
                            className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100 cursor-pointer"
                          >
                            {hasScore ? (
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-bold ${
                                  isRemedial
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : isMahir
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {cell.score}
                              </span>
                            ) : (
                              <span className="text-slate-300 hover:text-[#96171B] text-[11px]">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* =====================================================================
          TAB 3: EVALUASI TITIK KRITIS, LANGKAH SOP & WAKTU MASAK (BARU)
          ===================================================================== */}
      {activeSubView === 'titik_kritis_sos' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 7 Cols: Top Failed SOP Steps & Critical Points */}
            <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldAlert size={16} className="text-[#96171B]" />
                    <h4 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                      Langkah SOP &amp; Titik Kritis Paling Sering Terlewat
                    </h4>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Temuan nyata dari daftar periksa langkah praktik kru di lapangan untuk fokus materi evaluasi trainer.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-rose-700 tabular-nums">
                  {kpi.criticalFailCount} Sesi Gagal Kritis
                </span>
              </div>

              {stepFailureAnalytics.topFailedSteps.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Belum ada catatan kegagalan langkah spesifik pada filter ini.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {stepFailureAnalytics.topFailedSteps.map((item, idx) => (
                    <div
                      key={`${item.produk}-${item.nomor}-${idx}`}
                      className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-bold text-[#96171B]">{item.produk}</span>
                          <span className="text-[10.5px] font-mono text-slate-500">Langkah #{item.nomor}</span>
                          {item.isKritis && (
                            <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-bold">
                              Titik Kritis
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-900 leading-snug">{item.langkah}</p>
                      </div>
                      <div className="text-right shrink-0 font-mono tabular-nums">
                        <div className="text-sm font-black text-rose-700">{item.failCount}x Gagal</div>
                        <div className="text-[10.5px] text-slate-500">
                          {item.failPct}% dari {item.totalTested} uji
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Right 5 Cols: Top Failed Oral Questions */}
            <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <HelpCircle size={16} className="text-[#96171B]" />
                    <h4 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                      Pertanyaan Lisan Produk Sering Salah
                    </h4>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pertanyaan pengetahuan produk (bobot 20%) yang paling sering belum dijawab tepat oleh kru.
                  </p>
                </div>
              </div>

              {stepFailureAnalytics.topFailedQuestions.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Belum ada catatan kegagalan pertanyaan lisan pada filter ini.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {stepFailureAnalytics.topFailedQuestions.map((q, idx) => (
                    <div
                      key={`${q.produk}-${idx}`}
                      className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="text-[11px] font-bold text-[#96171B]">{q.produk}</div>
                        <p className="text-xs font-semibold text-slate-900 leading-snug">{q.question}</p>
                      </div>
                      <div className="text-right shrink-0 font-mono tabular-nums">
                        <div className="text-sm font-black text-amber-700">{q.failCount}x Salah</div>
                        <div className="text-[10.5px] text-slate-500">{q.failPct}% gagal</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Speed of Service (SOS) Breakdown Table per Product */}
          <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-[#96171B]" />
                  <h4 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                    Evaluasi Kecepatan Masak (Speed of Service) per Produk SOP
                  </h4>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perbandingan rata-rata waktu penyelesaian aktual dengan target durasi standar SOP di setiap produk.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10.5px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Produk SOP</th>
                    <th className="py-2.5 px-3 text-center">Total Uji</th>
                    <th className="py-2.5 px-3 text-center">Target Standar</th>
                    <th className="py-2.5 px-3 text-center">Durasi Aktual</th>
                    <th className="py-2.5 px-3 text-center">Selisih Waktu</th>
                    <th className="py-2.5 px-3 text-center">Tepat Waktu (%)</th>
                    <th className="py-2.5 px-3 text-center">Sesi Overtime</th>
                    <th className="py-2.5 px-3 text-center">Rata-rata Skor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {productAnalytics.map((p) => {
                    const isOver = p.deltaDetik > 0;
                    return (
                      <tr key={p.name} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-3 font-bold text-slate-900">{p.name}</td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums">{p.sesi}x</td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-600">{p.avgTarget} dtk</td>
                        <td className="py-2.5 px-3 text-center font-mono font-bold tabular-nums text-slate-900">
                          {p.avgDurasi} dtk
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-bold tabular-nums">
                          <span className={isOver ? 'text-rose-700' : 'text-emerald-700'}>
                            {isOver ? `+${p.deltaDetik} dtk` : `${p.deltaDetik} dtk`}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-bold tabular-nums">
                          <span className={p.onTimePct >= 80 ? 'text-emerald-700' : p.onTimePct >= 60 ? 'text-amber-700' : 'text-rose-700'}>
                            {p.onTimePct}%
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums text-rose-700">
                          {p.overtimeCount} sesi
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-black tabular-nums text-[#96171B]">
                          {p.avg}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* =====================================================================
          TAB 4: PERBANDINGAN ANTAR BATCH (BARU)
          ===================================================================== */}
      {activeSubView === 'komparasi_batch' && (
        <div className="space-y-5">
          <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <GitCompare size={16} className="text-[#96171B]" />
                  <h4 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                    Tabel Perbandingan Hasil Antar Batch Onboarding ({batchComparison.length} Batch)
                  </h4>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bandingkan rata-rata skor prosedur, ketepatan waktu masak, pemahaman lisan, dan kelulusan KKM 70 di setiap angkatan batch.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10.5px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Nama Batch</th>
                    <th className="py-2.5 px-3 text-center">Peserta</th>
                    <th className="py-2.5 px-3 text-center">Total Sesi Uji</th>
                    <th className="py-2.5 px-3 text-center">Prosedur (50%)</th>
                    <th className="py-2.5 px-3 text-center">Waktu (30%)</th>
                    <th className="py-2.5 px-3 text-center">Lisan (20%)</th>
                    <th className="py-2.5 px-3 text-center">Tepat SOS</th>
                    <th className="py-2.5 px-3 text-center">Lulus KKM 70</th>
                    <th className="py-2.5 px-3 text-center">Skor Akhir</th>
                    <th className="py-2.5 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {batchComparison.map((b) => (
                    <tr
                      key={b.id}
                      className={`hover:bg-slate-50/90 transition-colors ${
                        selectedBatchId === b.id ? 'bg-red-50/60' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{b.nama}</div>
                        <div className="text-[10.5px] text-slate-500 font-mono">
                          {b.nomor} {b.tanggalMulai ? `· ${b.tanggalMulai}` : ''}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums font-semibold">
                        {b.pesertaCount} kru
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-slate-900">
                        {b.sesi}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums">{b.sesi > 0 ? b.avgProsedur : '—'}</td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums">{b.sesi > 0 ? b.avgWaktu : '—'}</td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums">{b.sesi > 0 ? b.avgKnowledge : '—'}</td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                        {b.sesi > 0 ? `${b.sosPct}%` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-emerald-700">
                        {b.sesi > 0 ? `${b.passPct}%` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-black tabular-nums text-[#96171B]">
                        {b.sesi > 0 ? b.avg : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBatchId(b.id);
                            setActiveSubView('matriks_cakupan');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#96171B] hover:text-white text-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          Lihat Matriks Kru
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* =====================================================================
          TAB 1 (DEFAULT): RINGKASAN & GRAFIK UTAMA
          ===================================================================== */}
      {activeSubView === 'ringkasan' && (
        <>
          {/* DIAGNOSTIK CEPAT: BOTTLENECK PRODUK, KOMPARASI BATCH & PRIORITAS REMEDIAL */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* 1. Produk Bottleneck & Waktu */}
            <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Clock size={15} className="text-[#96171B]" />
                  <h4 className="font-['Outfit'] font-bold text-xs sm:text-sm text-slate-900">
                    Produk Skor Terendah &amp; Waktu Masak
                  </h4>
                </div>
                <span className="text-[10.5px] font-mono text-slate-400">Perlu Latihan</span>
              </div>
              {bottleneckProducts.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">Belum ada sesi praktik.</div>
              ) : (
                <div className="space-y-2">
                  {bottleneckProducts.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => setSelectedProduct((prev) => (prev === p.name ? 'ALL' : p.name))}
                      className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-red-50/50 border border-slate-100 transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{p.name}</div>
                        <div className="text-[10.5px] text-slate-500 font-mono tabular-nums">
                          {p.avgDurasi}s / target {p.avgTarget}s · {p.sesi}x uji
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`text-sm font-black font-mono tabular-nums ${
                            p.avg < 70 ? 'text-rose-700' : p.avg < 85 ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {p.avg}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono tabular-nums">{p.passPct}% lulus</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* 2. Komparasi Performa Batch */}
            <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Layers size={15} className="text-[#96171B]" />
                  <h4 className="font-['Outfit'] font-bold text-xs sm:text-sm text-slate-900">
                    Perbandingan Antar Batch
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSubView('komparasi_batch')}
                  className="text-[11px] font-bold text-[#96171B] hover:underline cursor-pointer"
                >
                  Lihat Detail
                </button>
              </div>
              <div className="space-y-2 max-h-[265px] overflow-y-auto pr-1">
                {batchComparison.slice(0, 6).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBatchId((prev) => (prev === b.id ? 'ALL' : b.id))}
                    className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      selectedBatchId === b.id
                        ? 'bg-red-50/70 border-[#96171B]/40'
                        : 'bg-slate-50 hover:bg-slate-100/70 border-slate-100'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{b.nama}</div>
                      <div className="text-[10.5px] text-slate-500 font-mono tabular-nums">
                        {b.pesertaCount} kru · {b.sesi} sesi · SOS {b.sosPct}%
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-black font-mono text-[#96171B] tabular-nums">
                        {b.sesi > 0 ? b.avg : '—'}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono tabular-nums">
                        {b.sesi > 0 ? `${b.passPct}% lulus` : 'Belum uji'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* 3. Prioritas Remedial TC */}
            <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={15} className="text-rose-600" />
                  <h4 className="font-['Outfit'] font-bold text-xs sm:text-sm text-slate-900">
                    Kru Prioritas Pendampingan
                  </h4>
                </div>
                <span className="text-[10.5px] font-mono text-rose-600 font-bold tabular-nums">
                  {remedialPriorityCrew.length} kru
                </span>
              </div>
              {remedialPriorityCrew.length === 0 ? (
                <div className="py-8 text-center text-xs text-emerald-700 font-semibold bg-emerald-50/60 rounded-xl border border-emerald-100">
                  Seluruh kru pada filter ini mencapai skor ≥ 75 tanpa gagal titik kritis.
                </div>
              ) : (
                <div className="space-y-2 max-h-[265px] overflow-y-auto pr-1">
                  {remedialPriorityCrew.map((c) => (
                    <button
                      key={c.nama}
                      type="button"
                      onClick={() => setSelectedKru((prev) => (prev === c.nama ? 'ALL' : c.nama))}
                      className="w-full text-left p-2.5 rounded-xl bg-rose-50/50 hover:bg-rose-50 border border-rose-100 transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{c.nama}</div>
                        <div className="text-[10.5px] text-slate-500 truncate">
                          {c.outlet} · {c.sesi}x uji{c.criticalFails > 0 ? ` · ${c.criticalFails} kritis` : ''}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-black font-mono text-rose-700 tabular-nums">{c.avgScore}</div>
                        <div className="text-[10px] text-rose-600 font-semibold">
                          {c.avgScore < 70 || c.criticalFails > 0 ? 'Remedial' : 'Pantau'}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* GRAFIK SELURUH OUTLET */}
          <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <Store size={16} className="text-[#96171B]" />
                  <h4 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                    Performa Onboarding per Outlet Penempatan ({outletAnalytics.length} Outlet)
                  </h4>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Klik batang outlet mana saja untuk langsung memfilter seluruh grafik &amp; tabel ke outlet tersebut.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeEmptyOutlets}
                    onChange={(e) => setIncludeEmptyOutlets(e.target.checked)}
                    className="rounded text-[#96171B] focus:ring-[#96171B]"
                  />
                  <span>Tampilkan outlet 0 sesi</span>
                </label>

                <HaraSelect
                  value={outletSort}
                  onChange={(val) => setOutletSort(val as any)}
                  options={[
                    { value: 'score_desc', label: 'Skor Tertinggi' },
                    { value: 'score_asc', label: 'Skor Terendah' },
                    { value: 'sessions_desc', label: 'Sesi Terbanyak' },
                    { value: 'name_asc', label: 'Nama A–Z' },
                  ]}
                  icon={<ArrowUpDown size={12} />}
                  compact
                  className="w-[155px]"
                />

                <div className="relative">
                  <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={outletChartSearch}
                    onChange={(e) => setOutletChartSearch(e.target.value)}
                    placeholder="Cari outlet di grafik..."
                    className="pl-7 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs outline-none focus:bg-white focus:border-[#96171B] w-44"
                  />
                </div>
              </div>
            </div>

            {outletAnalytics.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Tidak ada data outlet yang sesuai filter saat ini.
              </div>
            ) : (
              <div className="max-h-[460px] overflow-y-auto pr-2 rounded-xl border border-slate-100 bg-slate-50/40 p-2">
                <div style={{ height: outletChartHeight }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={outletAnalytics} layout="vertical" margin={{ top: 8, right: 32, left: 6, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                      <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis
                        type="category"
                        dataKey="label"
                        width={160}
                        tick={{ fontSize: 11, fill: '#1E293B', fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(150, 23, 27, 0.06)' }}
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const d = payload[0].payload;
                          return (
                            <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-xs space-y-1 min-w-[200px]">
                              <div className="font-bold text-slate-900">{d.nama}</div>
                              <div className="text-[11px] text-slate-500">Sesi Praktik: <strong>{d.sesi}</strong> · Lulus: <strong>{d.passPct}%</strong></div>
                              <div className="pt-1 border-t border-slate-100 grid grid-cols-3 gap-2 text-[11px]">
                                <div>Prosedur: <strong>{d.prosedur}</strong></div>
                                <div>Waktu: <strong>{d.waktu}</strong></div>
                                <div>Lisan: <strong>{d.knowledge}</strong></div>
                              </div>
                              <div className="font-black text-[#96171B] pt-1">Skor Akhir: {d.avg}/100</div>
                            </div>
                          );
                        }}
                      />
                      <ReferenceLine x={70} stroke={COLORS.crimson} strokeDasharray="4 4" strokeWidth={1.5} />
                      <Bar
                        dataKey="avg"
                        radius={[0, 6, 6, 0]}
                        barSize={18}
                        className="cursor-pointer"
                        onClick={(data: any) => {
                          if (data?.kode) {
                            setSelectedOutlet((prev) => (prev === data.kode ? 'ALL' : data.kode));
                          }
                        }}
                      >
                        {outletAnalytics.map((entry) => (
                          <Cell key={entry.kode} fill={getScoreColor(entry.avg, entry.sesi > 0)} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </section>

          {/* ROW 2: SELURUH PRODUK SOP + TREN HARIAN & DISTRIBUSI GRADE */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* ALL Products SOP Chart */}
            <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <Layers size={15} className="text-[#96171B]" />
                    <h4 className="font-['Outfit'] font-bold text-sm text-slate-900">
                      Skor Praktik per Produk SOP ({productAnalytics.length} Produk)
                    </h4>
                  </div>
                  <p className="text-[11px] text-slate-500">Klik produk untuk memfilter analitik khusus produk tersebut.</p>
                </div>
                <div className="relative">
                  <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={productChartSearch}
                    onChange={(e) => setProductChartSearch(e.target.value)}
                    placeholder="Cari produk..."
                    className="pl-7 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs outline-none focus:bg-white focus:border-[#96171B] w-40"
                  />
                </div>
              </div>

              {productAnalytics.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">Belum ada data produk pada filter ini.</div>
              ) : (
                <div className="max-h-[380px] overflow-y-auto pr-2">
                  <div style={{ height: productChartHeight }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={productAnalytics} layout="vertical" margin={{ top: 4, right: 24, left: 4, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis
                          type="category"
                          dataKey="label"
                          width={165}
                          tick={{ fontSize: 11, fill: '#1E293B', fontWeight: 600 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const d = payload[0].payload;
                            return (
                              <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-xs space-y-1">
                                <div className="font-bold text-slate-900">{d.name}</div>
                                <div>Rata-rata Skor: <strong className="text-[#96171B]">{d.avg}/100</strong></div>
                                <div>Total Uji: <strong>{d.sesi}x</strong> · Lulus KKM 70: <strong>{d.passPct}%</strong></div>
                                <div className="text-slate-500">Durasi Rata-rata: {d.avgDurasi} dtk (Target: {d.avgTarget} dtk)</div>
                              </div>
                            );
                          }}
                        />
                        <ReferenceLine x={70} stroke={COLORS.crimson} strokeDasharray="4 4" />
                        <Bar
                          dataKey="avg"
                          radius={[0, 6, 6, 0]}
                          barSize={16}
                          className="cursor-pointer"
                          onClick={(data: any) => {
                            if (data?.name) {
                              setSelectedProduct((prev) => (prev === data.name ? 'ALL' : data.name));
                            }
                          }}
                        >
                          {productAnalytics.map((entry) => (
                            <Cell key={entry.name} fill={getScoreColor(entry.avg, true)} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </section>

            {/* Right column: Daily Trend + Grade Pie */}
            <div className="lg:col-span-5 space-y-5">
              {/* Daily Trend */}
              <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <Clock size={15} className="text-[#96171B]" />
                  <h4 className="font-['Outfit'] font-bold text-sm text-slate-900">
                    Tren Skor Harian
                  </h4>
                </div>
                {dailyTrend.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">Belum ada data tanggal.</div>
                ) : (
                  <div className="h-[185px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dailyTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                        <defs>
                          <linearGradient id="onbAnalyticsGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={COLORS.crimson} stopOpacity={0.22} />
                            <stop offset="95%" stopColor={COLORS.crimson} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                        <XAxis dataKey="label" tick={{ fontSize: 10.5, fill: '#64748B' }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 10.5, fill: '#64748B' }} />
                        <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                        <ReferenceLine y={70} stroke={COLORS.amber} strokeDasharray="4 4" />
                        <Area type="monotone" dataKey="avg" name="Rata-rata Skor" stroke={COLORS.crimson} strokeWidth={2.2} fill="url(#onbAnalyticsGrad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>

              {/* Grade Distribution */}
              <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <Award size={15} className="text-[#96171B]" />
                  <h4 className="font-['Outfit'] font-bold text-sm text-slate-900">
                    Distribusi Hasil &amp; Bobot 50/30/20
                  </h4>
                </div>
                {gradeDistribution.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">Belum ada data evaluasi.</div>
                ) : (
                  <div className="flex items-center gap-4">
                    <div className="w-28 h-28 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={gradeDistribution} dataKey="value" nameKey="name" innerRadius={28} outerRadius={50} paddingAngle={3}>
                            {gradeDistribution.map((g) => (
                              <Cell key={g.name} fill={g.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex-1 space-y-2 text-xs">
                      {gradeDistribution.map((g) => (
                        <div key={g.name} className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: g.color }} />
                            {g.name}
                          </span>
                          <span className="font-mono font-bold text-slate-900 tabular-nums">{g.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>

          {/* TABEL DIAGNOSTIK SELURUH KRU */}
          <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <Users size={16} className="text-[#96171B]" />
                  <h4 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                    Rekap Nilai Praktik per Kru ({crewDiagnostics.length} Peserta)
                  </h4>
                </div>
                <p className="text-xs text-slate-500">Klik nama kru untuk memfokuskan seluruh analitik khusus pada kru tersebut.</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="relative">
                  <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={crewTableSearch}
                    onChange={(e) => setCrewTableSearch(e.target.value)}
                    placeholder="Cari kru / outlet / batch..."
                    className="pl-7 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs outline-none focus:bg-white focus:border-[#96171B] w-48"
                  />
                </div>

                <HaraSelect
                  value={crewTableSort}
                  onChange={(val) => setCrewTableSort(val as any)}
                  options={[
                    { value: 'score_desc', label: 'Skor Tertinggi' },
                    { value: 'score_asc', label: 'Skor Terendah' },
                    { value: 'sessions_desc', label: 'Uji Terbanyak' },
                    { value: 'name_asc', label: 'Nama A–Z' },
                  ]}
                  compact
                  className="w-[155px]"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-[420px] overflow-y-auto rounded-xl border border-slate-100">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10.5px] font-bold sticky top-0 z-10 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Nama Kru</th>
                    <th className="py-2.5 px-3">Outlet Penempatan</th>
                    <th className="py-2.5 px-3 text-center">Produk Diuji</th>
                    <th className="py-2.5 px-3 text-center">Prosedur (50%)</th>
                    <th className="py-2.5 px-3 text-center">Waktu (30%)</th>
                    <th className="py-2.5 px-3 text-center">Lisan (20%)</th>
                    <th className="py-2.5 px-3 text-center">Tepat SOS</th>
                    <th className="py-2.5 px-3 text-center">Skor Akhir</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {crewDiagnostics.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-400">
                        Tidak ada catatan kru yang sesuai dengan filter.
                      </td>
                    </tr>
                  ) : (
                    crewDiagnostics.map((c, idx) => {
                      const isPass = c.avgScore >= 70 && c.criticalFails === 0;
                      const isGradeA = c.avgScore >= 85 && c.criticalFails === 0;
                      return (
                        <tr
                          key={`${c.nama}-${idx}`}
                          onClick={() => setSelectedKru((prev) => (prev === c.nama ? 'ALL' : c.nama))}
                          className={`hover:bg-red-50/40 transition-colors cursor-pointer ${
                            selectedKru === c.nama ? 'bg-red-50/70' : ''
                          }`}
                        >
                          <td className="py-2.5 px-3 font-mono text-slate-400 tabular-nums">{idx + 1}</td>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-900">{c.nama}</div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[180px]">{c.batch}</div>
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 font-medium">{c.outlet}</td>
                          <td className="py-2.5 px-3 text-center font-mono font-semibold tabular-nums">{c.sesi} produk</td>
                          <td className="py-2.5 px-3 text-center font-mono tabular-nums">{c.avgProsedur}</td>
                          <td className="py-2.5 px-3 text-center font-mono tabular-nums">{c.avgWaktu}</td>
                          <td className="py-2.5 px-3 text-center font-mono tabular-nums">{c.avgKnowledge}</td>
                          <td className="py-2.5 px-3 text-center font-mono tabular-nums">{c.sosPct}%</td>
                          <td className="py-2.5 px-3 text-center font-mono font-black tabular-nums">
                            <span className={isGradeA ? 'text-emerald-700' : isPass ? 'text-amber-700' : 'text-rose-700'}>
                              {c.avgScore}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-bold border ${
                                isGradeA
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : isPass
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-rose-50 text-rose-800 border-rose-200'
                              }`}
                            >
                              {isPass ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
                              <span>{isGradeA ? 'Mahir' : isPass ? 'Lulus' : 'Remedial'}</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
