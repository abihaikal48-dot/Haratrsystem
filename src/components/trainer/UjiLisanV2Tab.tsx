import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileDown,
  Info,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import {
  getDefaultTopicNosForPaket,
  UJI_LISAN_V2_CATEGORIES,
  UJI_LISAN_V2_META,
  UJI_LISAN_V2_RUBRIK_SKOR,
  UJI_LISAN_V2_TOPICS,
  type UjiLisanKategoriKode,
  type UjiLisanPaket,
} from '../../data/trainingEffectivenessV2Data';
import { db } from '../../lib/storage';
import { getRolePermission } from '../../lib/rbac';
import { exportUjiLisanV2Pdf } from '../../lib/trainingEffectivenessV2Pdf';
import { HaraSelect } from '../ui/HaraSelect';
import type {
  AppUser,
  Kru,
  Outlet,
  StatusKruV2,
  TipeOutletV2,
  UjiLisanV2ItemEntry,
  UjiLisanV2Record,
} from '../../types';

interface UjiLisanV2TabProps {
  currentUser: AppUser;
  preselectedCrewName?: string;
  preselectedOutletCode?: string;
  onDataChanged?: () => void;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

const addDaysIso = (baseIso: string, days: number) => {
  const d = new Date(baseIso || todayIso());
  if (Number.isNaN(d.getTime())) return todayIso();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export const UjiLisanV2Tab: React.FC<UjiLisanV2TabProps> = ({
  currentUser,
  preselectedCrewName,
  preselectedOutletCode,
  onDataChanged,
}) => {
  const canEdit = getRolePermission(currentUser.role).canFillUjiLisanV2;
  const isKepalaOutlet = currentUser.role === 'Kepala Outlet';
  const lockedOutletCode = isKepalaOutlet && currentUser.kode_outlet ? currentUser.kode_outlet : '';

  const [records, setRecords] = useState<UjiLisanV2Record[]>([]);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [crewList, setCrewList] = useState<Kru[]>([]);

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [namaKru, setNamaKru] = useState('');
  const [kruId, setKruId] = useState('');
  const [kodeOutlet, setKodeOutlet] = useState(lockedOutletCode || '');
  const [tipeOutlet, setTipeOutlet] = useState<TipeOutletV2>('Regular');
  const [statusKru, setStatusKru] = useState<StatusKruV2>('Kru Baru (Pra-Outlet)');
  const [penguji, setPenguji] = useState(
    currentUser.role === 'Trainer' ? currentUser.nama : UJI_LISAN_V2_META.pengujiDefault
  );
  const [spvMengetahui, setSpvMengetahui] = useState(UJI_LISAN_V2_META.spvMengetahuiDefault);
  const [tanggalUji, setTanggalUji] = useState(todayIso());
  const [paketSoal, setPaketSoal] = useState<UjiLisanPaket>('A');
  const [selectedTopicNos, setSelectedTopicNos] = useState<number[]>(() =>
    getDefaultTopicNosForPaket('A')
  );
  const [items, setItems] = useState<Record<number, UjiLisanV2ItemEntry>>({});
  const [catatanPenguji, setCatatanPenguji] = useState('');
  const [jadwalUjiUlang, setJadwalUjiUlang] = useState('');

  // UI state
  const [showRubrik, setShowRubrik] = useState(false);
  const [swapCategory, setSwapCategory] = useState<UjiLisanKategoriKode | null>(null);
  const [searchHistory, setSearchHistory] = useState('');
  const [filterKeputusan, setFilterKeputusan] = useState<'ALL' | 'LULUS' | 'REMEDIAL'>('ALL');
  const [toastMsg, setToastMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadData = () => {
    const allRecs = db.getTable<UjiLisanV2Record>('uji_lisan_v2');
    const scoped = lockedOutletCode
      ? allRecs.filter((r) => r.kode_outlet === lockedOutletCode)
      : allRecs;
    setRecords(
      [...scoped].sort((a, b) =>
        (b.tanggal_uji || b.created_at || '').localeCompare(a.tanggal_uji || a.created_at || '')
      )
    );
    setOutlets(db.getTable<Outlet>('outlets'));
    const allCrew = db.getTable<Kru>('kru');
    setCrewList(
      lockedOutletCode ? allCrew.filter((c) => c.kode_outlet === lockedOutletCode) : allCrew
    );
  };

  useEffect(() => {
    loadData();
    const unsub = db.subscribe('uji_lisan_v2', loadData);
    return () => unsub();
  }, [lockedOutletCode]);

  // Apply preselected crew when navigating from Ringkasan Efektivitas
  useEffect(() => {
    if (!preselectedCrewName) return;
    const allRecs = db.getTable<UjiLisanV2Record>('uji_lisan_v2');
    const existing = allRecs
      .filter((r) => r.nama_kru.toLowerCase() === preselectedCrewName.toLowerCase())
      .sort((a, b) => (b.tanggal_uji || '').localeCompare(a.tanggal_uji || ''))[0];
    if (existing) {
      loadRecordIntoForm(existing);
    } else {
      resetForm(preselectedCrewName, preselectedOutletCode || lockedOutletCode);
    }
  }, [preselectedCrewName, preselectedOutletCode]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToastMsg({ type, text });
    window.setTimeout(() => setToastMsg(null), 3500);
  };

  const resetForm = (prefillName = '', prefillOutlet = lockedOutletCode || '') => {
    setEditingId(null);
    setNamaKru(prefillName);
    const matchedCrew = crewList.find(
      (c) => c.nama_kru.toLowerCase() === prefillName.toLowerCase()
    );
    setKruId(matchedCrew?.id || '');
    setKodeOutlet(prefillOutlet || matchedCrew?.kode_outlet || lockedOutletCode || '');
    setTipeOutlet('Regular');
    setStatusKru('Kru Baru (Pra-Outlet)');
    setPenguji(currentUser.role === 'Trainer' ? currentUser.nama : UJI_LISAN_V2_META.pengujiDefault);
    setSpvMengetahui(UJI_LISAN_V2_META.spvMengetahuiDefault);
    setTanggalUji(todayIso());
    setPaketSoal('A');
    setSelectedTopicNos(getDefaultTopicNosForPaket('A'));
    setItems({});
    setCatatanPenguji('');
    setJadwalUjiUlang('');
    setSwapCategory(null);
  };

  const loadRecordIntoForm = (rec: UjiLisanV2Record) => {
    setEditingId(rec.id);
    setNamaKru(rec.nama_kru);
    setKruId(rec.kru_id || '');
    setKodeOutlet(rec.kode_outlet);
    setTipeOutlet(rec.tipe_outlet || 'Regular');
    setStatusKru(rec.status_kru || 'Kru Baru (Pra-Outlet)');
    setPenguji(rec.penguji || UJI_LISAN_V2_META.pengujiDefault);
    setSpvMengetahui(rec.spv_mengetahui || UJI_LISAN_V2_META.spvMengetahuiDefault);
    setTanggalUji(rec.tanggal_uji || todayIso());
    setPaketSoal(rec.paket_soal || 'A');
    setSelectedTopicNos(
      rec.selected_topic_nos?.length === 15
        ? rec.selected_topic_nos
        : getDefaultTopicNosForPaket(rec.paket_soal || 'A')
    );
    setItems(rec.items || {});
    setCatatanPenguji(rec.catatan_penguji || '');
    setJadwalUjiUlang(rec.jadwal_uji_ulang || '');
    setSwapCategory(null);
  };

  const handlePaketChange = (nextPaket: UjiLisanPaket) => {
    if (!canEdit) return;
    setPaketSoal(nextPaket);
    setSelectedTopicNos(getDefaultTopicNosForPaket(nextPaket));
    setSwapCategory(null);
  };

  const handleCrewPick = (pickedName: string) => {
    setNamaKru(pickedName);
    const matched = crewList.find((c) => c.nama_kru === pickedName);
    if (matched) {
      setKruId(matched.id);
      if (!lockedOutletCode) setKodeOutlet(matched.kode_outlet);
    } else {
      setKruId('');
    }
  };

  const handleTogglePaketTopic = (catKode: UjiLisanKategoriKode, topicNo: number) => {
    if (!canEdit) return;
    const cat = UJI_LISAN_V2_CATEGORIES.find((c) => c.kode === catKode);
    if (!cat) return;
    const topic = UJI_LISAN_V2_TOPICS.find((t) => t.no === topicNo);
    if (!topic || topic.isWajibKritis) return;

    const currentCatSelected = selectedTopicNos.filter((no) => {
      const t = UJI_LISAN_V2_TOPICS.find((x) => x.no === no);
      return t && t.kategoriKode === catKode && !t.isWajibKritis;
    });

    if (currentCatSelected.includes(topicNo)) {
      if (currentCatSelected.length <= 1) return; // keep at least 1 while swapping
      setSelectedTopicNos((prev) => prev.filter((n) => n !== topicNo));
    } else {
      let nextCatSelected = [...currentCatSelected, topicNo];
      if (nextCatSelected.length > cat.paketQuota) {
        nextCatSelected = nextCatSelected.slice(nextCatSelected.length - cat.paketQuota);
      }
      const otherNos = selectedTopicNos.filter((no) => {
        const t = UJI_LISAN_V2_TOPICS.find((x) => x.no === no);
        return !(t && t.kategoriKode === catKode && !t.isWajibKritis);
      });
      setSelectedTopicNos([...otherNos, ...nextCatSelected].sort((a, b) => a - b));
    }
  };

  const handleSetScore = (topicNo: number, skor: number) => {
    if (!canEdit) return;
    setItems((prev) => ({
      ...prev,
      [topicNo]: {
        no: topicNo,
        skor,
        catatan: prev[topicNo]?.catatan || '',
      },
    }));
  };

  const handleSetTopicNote = (topicNo: number, catatan: string) => {
    if (!canEdit) return;
    setItems((prev) => ({
      ...prev,
      [topicNo]: {
        no: topicNo,
        skor: prev[topicNo]?.skor || 0,
        catatan,
      },
    }));
  };

  // Live Calculations
  const metrics = useMemo(() => {
    const selectedSet = new Set(selectedTopicNos);
    let totalSkor = 0;
    let filledCount = 0;

    for (const no of selectedTopicNos) {
      const s = items[no]?.skor || 0;
      if (s > 0) filledCount++;
      totalSkor += s;
    }

    const nilaiPersen = Number(((totalSkor / UJI_LISAN_V2_META.skorMaks) * 100).toFixed(1));
    const kritisGagalNos = UJI_LISAN_V2_META.kritisNos.filter(
      (no) => (items[no]?.skor || 0) < UJI_LISAN_V2_META.minSkorKritis
    );
    const kritisScoredFailNos = UJI_LISAN_V2_META.kritisNos.filter((no) => {
      const s = items[no]?.skor || 0;
      return s > 0 && s < UJI_LISAN_V2_META.minSkorKritis;
    });
    const kritisLulusSemua = kritisGagalNos.length === 0;
    const keputusan: 'LULUS' | 'REMEDIAL' =
      totalSkor >= UJI_LISAN_V2_META.passingSkor && kritisLulusSemua ? 'LULUS' : 'REMEDIAL';

    const categoryRecaps = UJI_LISAN_V2_CATEGORIES.map((cat) => {
      const catTopics = UJI_LISAN_V2_TOPICS.filter(
        (t) => t.kategoriKode === cat.kode && selectedSet.has(t.no)
      );
      const skor = catTopics.reduce((acc, t) => acc + (items[t.no]?.skor || 0), 0);
      const kritisOk =
        cat.kritisNos.length === 0
          ? null
          : cat.kritisNos.every((no) => (items[no]?.skor || 0) >= UJI_LISAN_V2_META.minSkorKritis);
      return {
        ...cat,
        activeTopics: catTopics,
        skor,
        kritisOk,
      };
    });

    return {
      totalSkor,
      filledCount,
      nilaiPersen,
      kritisGagalNos,
      kritisScoredFailNos,
      kritisLulusSemua,
      keputusan,
      categoryRecaps,
    };
  }, [selectedTopicNos, items]);

  const buildCurrentRecord = (): UjiLisanV2Record => {
    const matchedOutlet = outlets.find((o) => o.kode_outlet === kodeOutlet);
    const activeItems: Record<number, UjiLisanV2ItemEntry> = {};
    for (const no of selectedTopicNos) {
      activeItems[no] = items[no] || { no, skor: 0, catatan: '' };
    }
    return {
      id: editingId || `ulv2_${Date.now()}`,
      kru_id: kruId || undefined,
      nama_kru: namaKru.trim(),
      kode_outlet: kodeOutlet || lockedOutletCode || '-',
      nama_outlet: matchedOutlet?.nama_outlet || kodeOutlet || '-',
      tipe_outlet: tipeOutlet,
      status_kru: statusKru,
      penguji: penguji.trim() || UJI_LISAN_V2_META.pengujiDefault,
      spv_mengetahui: spvMengetahui.trim() || UJI_LISAN_V2_META.spvMengetahuiDefault,
      tanggal_uji: tanggalUji || todayIso(),
      paket_soal: paketSoal,
      selected_topic_nos: [...selectedTopicNos].sort((a, b) => a - b),
      items: activeItems,
      total_skor: metrics.totalSkor,
      nilai_persen: metrics.nilaiPersen,
      kritis_lulus_semua: metrics.kritisLulusSemua,
      kritis_gagal_nos: metrics.kritisGagalNos,
      keputusan: metrics.keputusan,
      catatan_penguji: catatanPenguji.trim() || undefined,
      jadwal_uji_ulang:
        metrics.keputusan === 'REMEDIAL'
          ? jadwalUjiUlang || addDaysIso(tanggalUji, 14)
          : jadwalUjiUlang || undefined,
      created_by: currentUser.nama,
      updated_at: new Date().toISOString(),
      created_at:
        (editingId && records.find((r) => r.id === editingId)?.created_at) ||
        new Date().toISOString(),
    };
  };

  const handleSave = () => {
    if (!canEdit) return;
    if (!namaKru.trim()) {
      showToast('err', 'Nama kru wajib diisi sebelum menyimpan hasil Uji Lisan.');
      return;
    }
    if (!kodeOutlet) {
      showToast('err', 'Pilih outlet penempatan kru terlebih dahulu.');
      return;
    }
    if (selectedTopicNos.length !== 15) {
      showToast('err', `Jumlah topik aktif harus tepat 15 topik (saat ini ${selectedTopicNos.length}).`);
      return;
    }

    const payload = buildCurrentRecord();
    if (editingId) {
      db.updateRow<UjiLisanV2Record>('uji_lisan_v2', editingId, payload);
      showToast('ok', `Uji Lisan v2 untuk ${payload.nama_kru} diperbarui (${payload.total_skor}/75 · ${payload.keputusan}).`);
    } else {
      const inserted = db.insertRow<UjiLisanV2Record>('uji_lisan_v2', payload);
      setEditingId(inserted.id);
      showToast('ok', `Uji Lisan v2 untuk ${payload.nama_kru} tersimpan (${payload.total_skor}/75 · ${payload.keputusan}).`);
    }
    loadData();
    onDataChanged?.();
  };

  const handleDelete = (rec: UjiLisanV2Record) => {
    if (!canEdit) return;
    db.deleteRow('uji_lisan_v2', rec.id);
    if (editingId === rec.id) resetForm();
    showToast('ok', `Data Uji Lisan v2 milik ${rec.nama_kru} dihapus.`);
    loadData();
    onDataChanged?.();
  };

  const handleExportPdf = (rec?: UjiLisanV2Record) => {
    const target = rec || buildCurrentRecord();
    if (!target.nama_kru) {
      showToast('err', 'Isi atau pilih data kru terlebih dahulu untuk mencetak PDF resmi.');
      return;
    }
    exportUjiLisanV2Pdf(target);
  };

  const filteredHistory = useMemo(() => {
    const q = searchHistory.trim().toLowerCase();
    return records.filter((r) => {
      if (filterKeputusan !== 'ALL' && r.keputusan !== filterKeputusan) return false;
      if (!q) return true;
      return (
        r.nama_kru.toLowerCase().includes(q) ||
        r.kode_outlet.toLowerCase().includes(q) ||
        (r.nama_outlet || '').toLowerCase().includes(q) ||
        r.penguji.toLowerCase().includes(q)
      );
    });
  }, [records, searchHistory, filterKeputusan]);

  return (
    <div className="space-y-5">
      {/* Toast */}
      {toastMsg && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            toastMsg.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {toastMsg.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
            )}
            <span>{toastMsg.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-xs font-semibold opacity-70 hover:opacity-100"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Role Access Notice for Non-Trainer/Admin */}
      {!canEdit && (
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          <Lock className="h-4 w-4 text-slate-500 mt-0.5 shrink-0" />
          <div>
            <span className="font-semibold text-slate-900">Mode Lihat &amp; Cetak PDF Resmi</span>
            <span className="mx-1.5 text-slate-400">·</span>
            Pengisian skor Uji Lisan SOP v2 dilakukan oleh <strong className="text-slate-900">Trainer / Admin</strong>. Anda dapat meninjau riwayat uji kru dan mengunduh PDF resmi di bawah.
          </div>
        </div>
      )}

      {/* Sticky Live Score Header */}
      <div className="sticky top-0 z-20 rounded-xl border border-slate-200 bg-white/95 backdrop-blur px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Total Skor ({metrics.filledCount}/15 Topik)
              </div>
              <div className="font-mono text-xl font-bold tabular-nums text-slate-900">
                {metrics.totalSkor}
                <span className="text-sm font-medium text-slate-400"> / 75</span>
                <span className="ml-2 text-sm font-semibold text-[#96171B]">
                  {metrics.nilaiPersen.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="h-8 w-px bg-slate-200 hidden sm:block" />

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                5 Item Kritis [K] ≥ 3
              </div>
              <div
                className={`text-sm font-semibold tabular-nums ${
                  metrics.kritisLulusSemua
                    ? 'text-emerald-700'
                    : metrics.kritisScoredFailNos.length > 0
                    ? 'text-rose-700'
                    : 'text-amber-700'
                }`}
              >
                {metrics.kritisLulusSemua
                  ? '5/5 Terpenuhi'
                  : metrics.kritisScoredFailNos.length > 0
                  ? `Gagal Kill-Switch: No. ${metrics.kritisScoredFailNos.join(', ')}`
                  : `Belum lengkap: No. ${metrics.kritisGagalNos.join(', ')}`}
              </div>
            </div>

            <div className="h-8 w-px bg-slate-200 hidden sm:block" />

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Keputusan Evaluasi
              </div>
              <div
                className={`text-sm font-bold ${
                  metrics.filledCount === 0
                    ? 'text-slate-500'
                    : metrics.keputusan === 'LULUS'
                    ? 'text-emerald-700'
                    : 'text-rose-700'
                }`}
              >
                {metrics.filledCount === 0
                  ? 'Belum Dinilai · Isi Skor Topik'
                  : metrics.keputusan === 'LULUS'
                  ? 'LULUS · Memenuhi Standar SOP'
                  : 'REMEDIAL · Perlu Uji Ulang'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => resetForm()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Uji Baru
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#96171B] px-4 text-xs font-semibold text-white hover:bg-[#7d1317] whitespace-nowrap"
                >
                  <Save className="h-3.5 w-3.5" />
                  {editingId ? 'Simpan Perubahan' : 'Simpan Hasil Uji'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => handleExportPdf()}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
            >
              <FileDown className="h-3.5 w-3.5 text-[#96171B]" />
              Cetak PDF Resmi v2
            </button>
          </div>
        </div>
      </div>

      {/* Form Identitas & Paket Soal */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Lembar Uji Lisan Kru Training · Revisi v2
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Uji Sampling 15 / 38 Topik · 5 Wajib Kritis [K] + 10 Topik Paket (2 per Kategori A–E) · Ambang Lulus ≥ 57/75 (76%)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowRubrik((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <Info className="h-3.5 w-3.5" />
            Pedoman Skor 1–5
            {showRubrik ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        {showRubrik && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {UJI_LISAN_V2_RUBRIK_SKOR.map((r) => (
                <div key={r.skor} className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <div className="font-mono text-xs font-bold text-[#96171B]">
                    Skor {r.skor} · {r.label}
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-600 mt-1">{r.kriteria}</p>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              <strong className="text-slate-800">Aturan Pelaksanaan:</strong> {UJI_LISAN_V2_META.aturanPelaksanaan}
            </p>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Kru</label>
            <input
              list="uji-lisan-v2-crew-list"
              value={namaKru}
              disabled={!canEdit}
              onChange={(e) => handleCrewPick(e.target.value)}
              placeholder="Pilih atau ketik nama kru..."
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#96171B] focus:outline-none disabled:bg-slate-50"
            />
            <datalist id="uji-lisan-v2-crew-list">
              {crewList.map((c) => (
                <option key={c.id} value={c.nama_kru}>
                  {c.kode_outlet} · {c.divisi}
                </option>
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Outlet</label>
            <HaraSelect
              value={kodeOutlet}
              disabled={!canEdit || !!lockedOutletCode}
              onChange={setKodeOutlet}
              options={[
                { value: '', label: '-- Pilih Outlet --' },
                ...outlets.map((o) => ({
                  value: o.kode_outlet,
                  label: o.nama_outlet,
                  sublabel: o.kode_outlet,
                })),
              ]}
              placeholder="-- Pilih Outlet --"
              searchable
              searchPlaceholder="Cari outlet..."
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tipe Outlet</label>
            <div className="grid grid-cols-2 gap-1.5">
              {(['Regular', 'Extra'] as TipeOutletV2[]).map((tp) => (
                <button
                  key={tp}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => setTipeOutlet(tp)}
                  className={`h-10 rounded-lg border text-xs font-semibold transition-colors ${
                    tipeOutlet === tp
                      ? 'border-[#96171B] bg-[#96171B] text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  } disabled:opacity-60`}
                >
                  {tp}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Paket Soal (15 Topik Aktif)
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['A', 'B', 'C'] as UjiLisanPaket[]).map((pkt) => (
                <button
                  key={pkt}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => handlePaketChange(pkt)}
                  className={`h-10 rounded-lg border text-xs font-bold transition-colors ${
                    paketSoal === pkt
                      ? 'border-[#96171B] bg-[#96171B] text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  } disabled:opacity-60`}
                >
                  Paket {pkt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Status Kru</label>
            <HaraSelect
              value={statusKru}
              disabled={!canEdit}
              onChange={(val) => setStatusKru(val as StatusKruV2)}
              options={[
                { value: 'Kru Baru (Pra-Outlet)', label: 'Kru Baru (Pra-Outlet)' },
                { value: 'Sudah Kontrak (Eksisting)', label: 'Sudah Kontrak (Eksisting)' },
              ]}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Uji</label>
            <input
              type="date"
              value={tanggalUji}
              disabled={!canEdit}
              onChange={(e) => setTanggalUji(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-[#96171B] focus:outline-none disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Penguji (Tim Penilai)
            </label>
            <input
              value={penguji}
              disabled={!canEdit}
              onChange={(e) => setPenguji(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#96171B] focus:outline-none disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mengetahui (SPV Rekrutmen &amp; Training)
            </label>
            <input
              value={spvMengetahui}
              disabled={!canEdit}
              onChange={(e) => setSpvMengetahui(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#96171B] focus:outline-none disabled:bg-slate-50"
            />
          </div>
        </div>
      </div>

      {/* 15 Active Topics by Category A–E */}
      <div className="space-y-4">
        {metrics.categoryRecaps.map((cat) => {
          const allPaketCandidates = UJI_LISAN_V2_TOPICS.filter(
            (t) =>
              t.kategoriKode === cat.kode &&
              !t.isWajibKritis &&
              t.paketTags.includes(paketSoal)
          );
          const hasExtraCandidates = allPaketCandidates.length > cat.paketQuota;

          return (
            <div key={cat.kode} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3 border-b border-slate-200">
                <div>
                  <span className="text-sm font-bold text-slate-900">
                    {cat.kode}. {cat.label}
                  </span>
                  <span className="mx-2 text-slate-300">·</span>
                  <span className="text-xs text-slate-600">
                    {cat.rentangNo} · {cat.kuotaLabel}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {canEdit && hasExtraCandidates && (
                    <button
                      type="button"
                      onClick={() =>
                        setSwapCategory(swapCategory === cat.kode ? null : cat.kode)
                      }
                      className="text-xs font-semibold text-[#96171B] hover:underline"
                    >
                      {swapCategory === cat.kode
                        ? 'Tutup Pilihan Topik'
                        : `Pilih 2 dari ${allPaketCandidates.length} Topik Paket ${paketSoal}`}
                    </button>
                  )}
                  <span className="font-mono text-sm font-bold tabular-nums text-slate-900">
                    {cat.skor} / {cat.skorMaks}
                  </span>
                </div>
              </div>

              {/* Optional Swapper for Categories A & D */}
              {canEdit && swapCategory === cat.kode && (
                <div className="bg-amber-50/60 border-b border-amber-200 px-4 py-3">
                  <div className="text-xs font-semibold text-amber-900 mb-2">
                    Pilih tepat {cat.paketQuota} topik dari kandidat Paket {paketSoal} untuk Kategori {cat.kode}:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {allPaketCandidates.map((cand) => {
                      const isSelected = selectedTopicNos.includes(cand.no);
                      return (
                        <button
                          key={cand.no}
                          type="button"
                          onClick={() => handleTogglePaketTopic(cat.kode, cand.no)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                            isSelected
                              ? 'border-[#96171B] bg-[#96171B] text-white'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          No. {cand.no} · {cand.topik}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="divide-y divide-slate-100">
                {cat.activeTopics.map((topic) => {
                  const entry = items[topic.no];
                  const currentScore = entry?.skor || 0;
                  const isKillSwitchFail =
                    topic.isWajibKritis &&
                    currentScore > 0 &&
                    currentScore < UJI_LISAN_V2_META.minSkorKritis;

                  return (
                    <div
                      key={topic.no}
                      className={`p-4 transition-colors ${
                        isKillSwitchFail ? 'bg-rose-50/60' : 'bg-white'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono font-bold text-slate-500">
                              #{topic.no}
                            </span>
                            <span className="text-slate-300">·</span>
                            {topic.isWajibKritis ? (
                              <span className="font-bold text-[#96171B]">
                                WAJIB KRITIS [K] (Min. Skor 3)
                              </span>
                            ) : (
                              <span className="font-semibold text-slate-600">
                                Paket {paketSoal}
                              </span>
                            )}
                            {isKillSwitchFail && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span className="font-bold text-rose-700">
                                  KILL-SWITCH TERPICU (REMEDIAL)
                                </span>
                              </>
                            )}
                          </div>

                          <div className="text-sm font-bold text-slate-900">{topic.topik}</div>
                          <p className="text-xs leading-relaxed text-slate-700">
                            {topic.parameterKunci}
                          </p>
                          {topic.pertanyaanPendalaman && (
                            <p className="text-xs leading-relaxed text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                              <span className="font-semibold text-slate-800">Pendalaman (Skor 5): </span>
                              {topic.pertanyaanPendalaman}
                            </p>
                          )}
                        </div>

                        {/* Right: Score 1-5 + Note */}
                        <div className="w-full lg:w-72 shrink-0 space-y-2">
                          <div className="flex items-center justify-between gap-1.5">
                            {[1, 2, 3, 4, 5].map((val) => {
                              const active = currentScore === val;
                              const activeStyle =
                                val >= 4
                                  ? 'border-emerald-600 bg-emerald-600 text-white'
                                  : val === 3
                                  ? 'border-amber-500 bg-amber-500 text-white'
                                  : 'border-rose-600 bg-rose-600 text-white';
                              return (
                                <button
                                  key={val}
                                  type="button"
                                  disabled={!canEdit}
                                  onClick={() => handleSetScore(topic.no, val)}
                                  title={UJI_LISAN_V2_RUBRIK_SKOR[val - 1]?.kriteria}
                                  className={`h-10 flex-1 rounded-lg border font-mono text-sm font-bold tabular-nums transition-colors ${
                                    active
                                      ? activeStyle
                                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                  } disabled:opacity-60`}
                                >
                                  {val}
                                </button>
                              );
                            })}
                          </div>
                          <input
                            type="text"
                            value={entry?.catatan || ''}
                            disabled={!canEdit}
                            onChange={(e) => handleSetTopicNote(topic.no, e.target.value)}
                            placeholder="Catatan penguji (opsional)..."
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 focus:border-[#96171B] focus:bg-white focus:outline-none disabled:opacity-70"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* 03. Rekap Nilai & Catatan Remedial */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-slate-900">
            03. Rekap Nilai per Kategori &amp; Keputusan Evaluasi
          </h4>
          <span className="font-mono text-xs text-slate-500">
            Rumus: (Total Skor ÷ 75) × 100% · Lulus ≥ 57 (75%) &amp; 5 Item [K] ≥ 3
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-3 py-2.5 font-semibold">Kategori Materi</th>
                <th className="px-3 py-2.5 font-semibold">Kuota Uji</th>
                <th className="px-3 py-2.5 font-semibold text-right">Skor Maks</th>
                <th className="px-3 py-2.5 font-semibold text-right">Skor Kru</th>
                <th className="px-3 py-2.5 font-semibold text-center">Cek Item [K] ≥ 3</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {metrics.categoryRecaps.map((c) => (
                <tr key={c.kode}>
                  <td className="px-3 py-2.5 font-medium text-slate-900">
                    {c.kode}. {c.label} <span className="text-slate-400">({c.rentangNo})</span>
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">{c.kuotaLabel}</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600">
                    {c.skorMaks}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums text-slate-900">
                    {c.skor}
                  </td>
                  <td className="px-3 py-2.5 text-center font-semibold">
                    {c.kritisOk === null ? (
                      <span className="text-slate-400">—</span>
                    ) : c.kritisOk ? (
                      <span className="text-emerald-700">No. {c.kritisNos.join(', ')}: Ya</span>
                    ) : (
                      <span className="text-rose-700">No. {c.kritisNos.join(', ')}: Tidak</span>
                    )}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold">
                <td className="px-3 py-2.5 text-slate-900">TOTAL (5 WAJIB [K] + 10 PAKET)</td>
                <td className="px-3 py-2.5 text-slate-700">15 Topik</td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums">75</td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#96171B]">
                  {metrics.totalSkor} / 75
                </td>
                <td className="px-3 py-2.5 text-center font-mono tabular-nums">
                  {metrics.nilaiPersen.toFixed(1)}% ·{' '}
                  <span className={metrics.keputusan === 'LULUS' ? 'text-emerald-700' : 'text-rose-700'}>
                    {metrics.keputusan}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 pt-2">
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan Penguji &amp; Rencana Pendampingan
            </label>
            <textarea
              rows={2}
              value={catatanPenguji}
              disabled={!canEdit}
              onChange={(e) => setCatatanPenguji(e.target.value)}
              placeholder="Catat poin SOP yang perlu diperkuat atau apresiasi penguasaan kru..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#96171B] focus:outline-none disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jadwal Uji Ulang (Maks. H+14)
            </label>
            <input
              type="date"
              value={jadwalUjiUlang}
              disabled={!canEdit}
              onChange={(e) => setJadwalUjiUlang(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-[#96171B] focus:outline-none disabled:bg-slate-50"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Otomatis diisi H+14 ({addDaysIso(tanggalUji, 14)}) bila status Remedial.
            </p>
          </div>
        </div>
      </div>

      {/* Saved History */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              Riwayat Uji Lisan SOP v2 ({filteredHistory.length})
            </h4>
            <p className="text-xs text-slate-500">
              Klik baris untuk meninjau/mengubah nilai atau cetak PDF resmi format v2.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchHistory}
                onChange={(e) => setSearchHistory(e.target.value)}
                placeholder="Cari kru, outlet, penguji..."
                className="h-9 w-56 rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900 focus:border-[#96171B] focus:outline-none"
              />
            </div>
            <HaraSelect
              value={filterKeputusan}
              onChange={(val) => setFilterKeputusan(val as 'ALL' | 'LULUS' | 'REMEDIAL')}
              options={[
                { value: 'ALL', label: 'Semua Keputusan' },
                { value: 'LULUS', label: 'LULUS' },
                { value: 'REMEDIAL', label: 'REMEDIAL' },
              ]}
              compact
              className="w-[165px]"
            />
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
            Belum ada data Uji Lisan SOP v2 tersimpan.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-3 py-2.5 font-semibold">Tanggal</th>
                  <th className="px-3 py-2.5 font-semibold">Kru &amp; Outlet</th>
                  <th className="px-3 py-2.5 font-semibold">Paket</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Skor</th>
                  <th className="px-3 py-2.5 font-semibold">5 Item [K]</th>
                  <th className="px-3 py-2.5 font-semibold">Keputusan</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((rec) => (
                  <tr
                    key={rec.id}
                    className={`hover:bg-slate-50 ${editingId === rec.id ? 'bg-rose-50/40' : ''}`}
                  >
                    <td className="px-3 py-2.5 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {rec.tanggal_uji}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900">{rec.nama_kru}</div>
                      <div className="text-[11px] text-slate-500">
                        {rec.nama_outlet || rec.kode_outlet} · {rec.tipe_outlet} · Penguji: {rec.penguji}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-mono font-semibold text-slate-700">
                      Paket {rec.paket_soal}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums text-slate-900 whitespace-nowrap">
                      {rec.total_skor}/75 ({rec.nilai_persen.toFixed(1)}%)
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          rec.kritis_lulus_semua ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {rec.kritis_lulus_semua
                          ? '5/5 Lulus'
                          : `Gagal: ${(rec.kritis_gagal_nos || []).join(', ')}`}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`font-bold ${
                          rec.keputusan === 'LULUS' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {rec.keputusan}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => loadRecordIntoForm(rec)}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {canEdit ? 'Buka / Edit' : 'Lihat'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportPdf(rec)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#96171B] hover:bg-rose-50"
                        >
                          <FileDown className="h-3 w-3" />
                          PDF
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleDelete(rec)}
                            title="Hapus"
                            className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
