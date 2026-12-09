import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FileDown,
  Lock,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  PRAKTIK_OJT_V2_ITEMS,
  PRAKTIK_OJT_V2_META,
  PRAKTIK_OJT_V2_SECTIONS,
  type PraktikBagianKode,
} from '../../data/trainingEffectivenessV2Data';
import { db } from '../../lib/storage';
import { getRolePermission } from '../../lib/rbac';
import { exportPraktikOJTV2Pdf } from '../../lib/trainingEffectivenessV2Pdf';
import { HaraSelect } from '../ui/HaraSelect';
import type {
  AppUser,
  Kru,
  Outlet,
  PraktikItemStatusV2,
  PraktikOJTV2ItemEntry,
  PraktikOJTV2Record,
  StatusKruV2,
  TipeOutletV2,
} from '../../types';

interface PraktikOJTV2TabProps {
  currentUser: AppUser;
  preselectedCrewName?: string;
  preselectedOutletCode?: string;
  onDataChanged?: () => void;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

const deriveInitials = (name: string) => {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KO';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const PraktikOJTV2Tab: React.FC<PraktikOJTV2TabProps> = ({
  currentUser,
  preselectedCrewName,
  preselectedOutletCode,
  onDataChanged,
}) => {
  const rolePerm = getRolePermission(currentUser.role);
  const canEdit = rolePerm.canFillPraktikOjtV2;
  const canVerify = rolePerm.canVerifyPraktikOjtV2;
  const isKepalaOutlet = currentUser.role === 'Kepala Outlet';
  const lockedOutletCode = isKepalaOutlet && currentUser.kode_outlet ? currentUser.kode_outlet : '';

  const [records, setRecords] = useState<PraktikOJTV2Record[]>([]);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [crewList, setCrewList] = useState<Kru[]>([]);

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [namaKru, setNamaKru] = useState('');
  const [kruId, setKruId] = useState('');
  const [kodeOutlet, setKodeOutlet] = useState(lockedOutletCode || '');
  const [tipeOutlet, setTipeOutlet] = useState<TipeOutletV2>('Regular');
  const [statusKru, setStatusKru] = useState<StatusKruV2>('Kru Baru (Pra-Outlet)');
  const [mulaiOjt, setMulaiOjt] = useState(todayIso());
  const [batasEvaluasi, setBatasEvaluasi] = useState<'H+30' | 'H+14'>('H+30');
  const [penilaiNama, setPenilaiNama] = useState(currentUser.nama);
  const [defaultParaf, setDefaultParaf] = useState(deriveInitials(currentUser.nama));
  const [verifikatorNama, setVerifikatorNama] = useState(PRAKTIK_OJT_V2_META.verifikatorDefault);
  const [verifikasiStatus, setVerifikasiStatus] = useState<'Belum Diverifikasi' | 'Terverifikasi'>(
    'Belum Diverifikasi'
  );
  const [verifikasiTanggal, setVerifikasiTanggal] = useState('');
  const [verifikasiCatatan, setVerifikasiCatatan] = useState('');
  const [catatanEvaluasi, setCatatanEvaluasi] = useState('');
  const [items, setItems] = useState<Record<number, PraktikOJTV2ItemEntry>>({});

  // Filters
  const [activeSection, setActiveSection] = useState<'ALL' | PraktikBagianKode>('01');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PraktikItemStatusV2>('ALL');
  const [searchItem, setSearchItem] = useState('');
  const [searchHistory, setSearchHistory] = useState('');
  const [toastMsg, setToastMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadData = () => {
    const allRecs = db.getTable<PraktikOJTV2Record>('praktik_ojt_v2');
    const scoped = lockedOutletCode
      ? allRecs.filter((r) => r.kode_outlet === lockedOutletCode)
      : allRecs;
    setRecords(
      [...scoped].sort((a, b) =>
        (b.updated_at || b.created_at || '').localeCompare(a.updated_at || a.created_at || '')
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
    const unsub = db.subscribe('praktik_ojt_v2', loadData);
    return () => unsub();
  }, [lockedOutletCode]);

  useEffect(() => {
    if (!preselectedCrewName) return;
    const allRecs = db.getTable<PraktikOJTV2Record>('praktik_ojt_v2');
    const existing = allRecs
      .filter((r) => r.nama_kru.toLowerCase() === preselectedCrewName.toLowerCase())
      .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''))[0];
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
    const matched = crewList.find((c) => c.nama_kru.toLowerCase() === prefillName.toLowerCase());
    setKruId(matched?.id || '');
    setKodeOutlet(prefillOutlet || matched?.kode_outlet || lockedOutletCode || '');
    setTipeOutlet('Regular');
    setStatusKru('Kru Baru (Pra-Outlet)');
    setMulaiOjt(todayIso());
    setBatasEvaluasi('H+30');
    setPenilaiNama(currentUser.nama);
    setDefaultParaf(deriveInitials(currentUser.nama));
    setVerifikatorNama(PRAKTIK_OJT_V2_META.verifikatorDefault);
    setVerifikasiStatus('Belum Diverifikasi');
    setVerifikasiTanggal('');
    setVerifikasiCatatan('');
    setCatatanEvaluasi('');
    setItems({});
  };

  const loadRecordIntoForm = (rec: PraktikOJTV2Record) => {
    setEditingId(rec.id);
    setNamaKru(rec.nama_kru);
    setKruId(rec.kru_id || '');
    setKodeOutlet(rec.kode_outlet);
    setTipeOutlet(rec.tipe_outlet || 'Regular');
    setStatusKru(rec.status_kru || 'Kru Baru (Pra-Outlet)');
    setMulaiOjt(rec.mulai_ojt || todayIso());
    setBatasEvaluasi(rec.batas_evaluasi || 'H+30');
    setPenilaiNama(rec.penilai_nama || currentUser.nama);
    setDefaultParaf(deriveInitials(rec.penilai_nama || currentUser.nama));
    setVerifikatorNama(rec.verifikator_nama || PRAKTIK_OJT_V2_META.verifikatorDefault);
    setVerifikasiStatus(rec.verifikasi_status || 'Belum Diverifikasi');
    setVerifikasiTanggal(rec.verifikasi_tanggal || '');
    setVerifikasiCatatan(rec.verifikasi_catatan || '');
    setCatatanEvaluasi(rec.catatan_evaluasi || '');
    setItems(rec.items || {});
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

  const setItemStatus = (no: number, nextStatus: PraktikItemStatusV2) => {
    if (!canEdit) return;
    setItems((prev) => {
      const existing = prev[no];
      return {
        ...prev,
        [no]: {
          no,
          status: nextStatus,
          tanggal:
            nextStatus === 'terlaksana'
              ? existing?.tanggal || todayIso()
              : nextStatus === 'na'
              ? existing?.tanggal || todayIso()
              : '',
          paraf:
            nextStatus === 'terlaksana'
              ? existing?.paraf || defaultParaf
              : nextStatus === 'na'
              ? existing?.paraf || defaultParaf
              : '',
          keterangan:
            nextStatus === 'na' && !existing?.keterangan
              ? 'Tidak tersedia di outlet penempatan'
              : existing?.keterangan || '',
        },
      };
    });
  };

  const updateItemField = (
    no: number,
    field: 'tanggal' | 'paraf' | 'keterangan',
    value: string
  ) => {
    if (!canEdit) return;
    setItems((prev) => ({
      ...prev,
      [no]: {
        no,
        status: prev[no]?.status || 'belum',
        tanggal: prev[no]?.tanggal || '',
        paraf: prev[no]?.paraf || '',
        keterangan: prev[no]?.keterangan || '',
        [field]: value,
      },
    }));
  };

  const markExtraItemsAsNA = () => {
    if (!canEdit) return;
    const extraItems = PRAKTIK_OJT_V2_ITEMS.filter((i) => i.isKhususExtra);
    setItems((prev) => {
      const next = { ...prev };
      for (const it of extraItems) {
        next[it.no] = {
          no: it.no,
          status: 'na',
          tanggal: todayIso(),
          paraf: defaultParaf,
          keterangan: 'Outlet tipe Regular (item khusus Extra)',
        };
      }
      return next;
    });
    showToast('ok', `${extraItems.length} item khusus Outlet Extra (#38 & #59) ditandai N/A.`);
  };

  const markCurrentSectionDone = () => {
    if (!canEdit || activeSection === 'ALL') return;
    const secItems = PRAKTIK_OJT_V2_ITEMS.filter((i) => i.bagianKode === activeSection);
    setItems((prev) => {
      const next = { ...prev };
      for (const it of secItems) {
        if (next[it.no]?.status === 'na') continue;
        next[it.no] = {
          no: it.no,
          status: 'terlaksana',
          tanggal: next[it.no]?.tanggal || todayIso(),
          paraf: next[it.no]?.paraf || defaultParaf,
          keterangan: next[it.no]?.keterangan || '',
        };
      }
      return next;
    });
  };

  // Live metrics across 97 items & 7 sections
  const metrics = useMemo(() => {
    let terlaksana = 0;
    let na = 0;
    let belum = 0;

    for (const item of PRAKTIK_OJT_V2_ITEMS) {
      const st = items[item.no]?.status || 'belum';
      if (st === 'terlaksana') terlaksana++;
      else if (st === 'na') na++;
      else belum++;
    }

    const totalBerlaku = Math.max(0, PRAKTIK_OJT_V2_META.totalItem - na);
    const capaianPersen =
      totalBerlaku > 0 ? Number(((terlaksana / totalBerlaku) * 100).toFixed(1)) : 0;
    const keputusan: 'TUNTAS' | 'BELUM TUNTAS' =
      totalBerlaku > 0 && capaianPersen >= PRAKTIK_OJT_V2_META.passingPersen
        ? 'TUNTAS'
        : 'BELUM TUNTAS';

    const sectionRecaps = PRAKTIK_OJT_V2_SECTIONS.map((sec) => {
      const secItems = PRAKTIK_OJT_V2_ITEMS.filter((i) => i.bagianKode === sec.kode);
      let sDone = 0;
      let sNa = 0;
      for (const it of secItems) {
        const st = items[it.no]?.status || 'belum';
        if (st === 'terlaksana') sDone++;
        else if (st === 'na') sNa++;
      }
      const sBerlaku = Math.max(0, sec.targetItem - sNa);
      const sPct = sBerlaku > 0 ? Number(((sDone / sBerlaku) * 100).toFixed(1)) : 100;
      return {
        ...sec,
        terlaksana: sDone,
        na: sNa,
        belum: sec.targetItem - sDone - sNa,
        berlaku: sBerlaku,
        capaianPersen: sPct,
      };
    });

    return {
      terlaksana,
      na,
      belum,
      totalBerlaku,
      capaianPersen,
      keputusan,
      sectionRecaps,
    };
  }, [items]);

  const visibleItems = useMemo(() => {
    const q = searchItem.trim().toLowerCase();
    return PRAKTIK_OJT_V2_ITEMS.filter((item) => {
      if (activeSection !== 'ALL' && item.bagianKode !== activeSection) return false;
      const st = items[item.no]?.status || 'belum';
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        String(item.no) === q ||
        item.judul.toLowerCase().includes(q) ||
        item.deskripsi.toLowerCase().includes(q) ||
        item.bagianLabel.toLowerCase().includes(q)
      );
    });
  }, [activeSection, statusFilter, searchItem, items]);

  const buildCurrentRecord = (): PraktikOJTV2Record => {
    const matchedOutlet = outlets.find((o) => o.kode_outlet === kodeOutlet);
    return {
      id: editingId || `pojt2_${Date.now()}`,
      kru_id: kruId || undefined,
      nama_kru: namaKru.trim(),
      kode_outlet: kodeOutlet || lockedOutletCode || '-',
      nama_outlet: matchedOutlet?.nama_outlet || kodeOutlet || '-',
      tipe_outlet: tipeOutlet,
      status_kru: statusKru,
      mulai_ojt: mulaiOjt || todayIso(),
      batas_evaluasi: batasEvaluasi,
      penilai_nama: penilaiNama.trim() || currentUser.nama,
      penilai_role: currentUser.role,
      verifikator_nama: verifikatorNama.trim() || PRAKTIK_OJT_V2_META.verifikatorDefault,
      verifikasi_status: verifikasiStatus,
      verifikasi_tanggal:
        verifikasiStatus === 'Terverifikasi' ? verifikasiTanggal || todayIso() : undefined,
      verifikasi_catatan: verifikasiCatatan.trim() || undefined,
      items,
      total_terlaksana: metrics.terlaksana,
      total_na: metrics.na,
      total_belum: metrics.belum,
      total_berlaku: metrics.totalBerlaku,
      capaian_persen: metrics.capaianPersen,
      keputusan: metrics.keputusan,
      catatan_evaluasi: catatanEvaluasi.trim() || undefined,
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
      showToast('err', 'Nama kru wajib diisi sebelum menyimpan Formulir Praktik OJT.');
      return;
    }
    if (!kodeOutlet) {
      showToast('err', 'Pilih outlet penempatan kru terlebih dahulu.');
      return;
    }

    const payload = buildCurrentRecord();
    if (editingId) {
      db.updateRow<PraktikOJTV2Record>('praktik_ojt_v2', editingId, payload);
      showToast(
        'ok',
        `Progres Praktik OJT v2 ${payload.nama_kru} diperbarui (${payload.capaian_persen.toFixed(1)}% · ${payload.keputusan}).`
      );
    } else {
      const inserted = db.insertRow<PraktikOJTV2Record>('praktik_ojt_v2', payload);
      setEditingId(inserted.id);
      showToast(
        'ok',
        `Formulir Praktik OJT v2 ${payload.nama_kru} tersimpan (${payload.capaian_persen.toFixed(1)}% · ${payload.keputusan}).`
      );
    }
    loadData();
    onDataChanged?.();
  };

  const handleDelete = (rec: PraktikOJTV2Record) => {
    if (!canVerify) return;
    db.deleteRow('praktik_ojt_v2', rec.id);
    if (editingId === rec.id) resetForm();
    showToast('ok', `Formulir Praktik OJT v2 milik ${rec.nama_kru} dihapus.`);
    loadData();
    onDataChanged?.();
  };

  const handleExportPdf = (rec?: PraktikOJTV2Record) => {
    const target = rec || buildCurrentRecord();
    if (!target.nama_kru) {
      showToast('err', 'Isi atau pilih data kru terlebih dahulu untuk mencetak PDF resmi.');
      return;
    }
    exportPraktikOJTV2Pdf(target);
  };

  const filteredHistory = useMemo(() => {
    const q = searchHistory.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.nama_kru.toLowerCase().includes(q) ||
        r.kode_outlet.toLowerCase().includes(q) ||
        (r.nama_outlet || '').toLowerCase().includes(q) ||
        r.penilai_nama.toLowerCase().includes(q)
    );
  }, [records, searchHistory]);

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

      {/* Role notice if read-only */}
      {!canEdit && (
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          <Lock className="h-4 w-4 text-slate-500 mt-0.5 shrink-0" />
          <div>
            <span className="font-semibold text-slate-900">Mode Lihat &amp; Cetak PDF</span>
            <span className="mx-1.5 text-slate-400">·</span>
            Ceklis Praktik OJT 97 item diisi oleh Kepala Outlet, Area Supervisor, Trainer, atau Admin.
          </div>
        </div>
      )}

      {/* Sticky Live Progress Header */}
      <div className="sticky top-0 z-20 rounded-xl border border-slate-200 bg-white/95 backdrop-blur px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Capaian Praktik (Lulus ≥ 75%)
              </div>
              <div className="font-mono text-xl font-bold tabular-nums text-slate-900">
                {metrics.capaianPersen.toFixed(1)}%
                <span className="ml-2 text-xs font-medium text-slate-500">
                  {metrics.terlaksana} / {metrics.totalBerlaku} berlaku
                </span>
              </div>
            </div>

            <div className="h-8 w-px bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
              <div>
                <div className="text-[10px] font-sans uppercase text-slate-500">Terlaksana</div>
                <div className="font-bold text-emerald-700">{metrics.terlaksana}</div>
              </div>
              <div>
                <div className="text-[10px] font-sans uppercase text-slate-500">Belum</div>
                <div className="font-bold text-slate-700">{metrics.belum}</div>
              </div>
              <div>
                <div className="text-[10px] font-sans uppercase text-slate-500">N/A</div>
                <div className="font-bold text-amber-700">{metrics.na}</div>
              </div>
            </div>

            <div className="h-8 w-px bg-slate-200 hidden sm:block" />

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Keputusan Praktik
              </div>
              <div
                className={`text-sm font-bold ${
                  metrics.keputusan === 'TUNTAS' ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {metrics.keputusan === 'TUNTAS'
                  ? 'TUNTAS · Lulus Praktik OJT'
                  : 'BELUM TUNTAS · Pendampingan Berjalan'}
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
                  Form Baru
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#96171B] px-4 text-xs font-semibold text-white hover:bg-[#7d1317] whitespace-nowrap"
                >
                  <Save className="h-3.5 w-3.5" />
                  {editingId ? 'Simpan Progres' : 'Simpan Formulir'}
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

      {/* Identitas Kru & Setting Penilai */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Formulir Praktik Kru Training (OJT) · 97 Item Revisi v2
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Diisi bertahap oleh Kepala Outlet / SPV selama masa OJT · Verifikasi akhir oleh Tim Penilai (Trainer) · Lulus ≥ 75% item berlaku.
            </p>
          </div>
          {canEdit && tipeOutlet === 'Regular' && (
            <button
              type="button"
              onClick={markExtraItemsAsNA}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Tandai Item Khusus Extra (#38, #59) = N/A
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Kru</label>
            <input
              list="praktik-ojt-v2-crew-list"
              value={namaKru}
              disabled={!canEdit}
              onChange={(e) => handleCrewPick(e.target.value)}
              placeholder="Pilih atau ketik nama kru..."
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#96171B] focus:outline-none disabled:bg-slate-50"
            />
            <datalist id="praktik-ojt-v2-crew-list">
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
              Batas Evaluasi
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(['H+30', 'H+14'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => setBatasEvaluasi(b)}
                  className={`h-10 rounded-lg border font-mono text-xs font-bold transition-colors ${
                    batasEvaluasi === b
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  } disabled:opacity-60`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mulai OJT</label>
            <input
              type="date"
              value={mulaiOjt}
              disabled={!canEdit}
              onChange={(e) => setMulaiOjt(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-[#96171B] focus:outline-none disabled:bg-slate-50"
            />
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Penilai (Kepala Outlet / SPV)
            </label>
            <input
              value={penilaiNama}
              disabled={!canEdit}
              onChange={(e) => setPenilaiNama(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#96171B] focus:outline-none disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Inisial Paraf Otomatis
            </label>
            <input
              value={defaultParaf}
              disabled={!canEdit}
              maxLength={6}
              onChange={(e) => setDefaultParaf(e.target.value.toUpperCase())}
              placeholder="Mis. KO / AS"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm uppercase text-slate-900 focus:border-[#96171B] focus:outline-none disabled:bg-slate-50"
            />
          </div>
        </div>
      </div>

      {/* 7 Section Filter Strip */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Navigasi 7 Bagian Ceklis (97 Item)
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchItem}
                onChange={(e) => setSearchItem(e.target.value)}
                placeholder="Cari item / nomor..."
                className="h-9 w-48 rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900 focus:border-[#96171B] focus:outline-none"
              />
            </div>
            <HaraSelect
              value={statusFilter}
              onChange={(val) => setStatusFilter(val as 'ALL' | PraktikItemStatusV2)}
              options={[
                { value: 'ALL', label: 'Semua Status' },
                { value: 'belum', label: 'Belum' },
                { value: 'terlaksana', label: 'Terlaksana (✓)' },
                { value: 'na', label: 'N/A' },
              ]}
              compact
              className="w-[155px]"
            />
            {canEdit && activeSection !== 'ALL' && (
              <button
                type="button"
                onClick={markCurrentSectionDone}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
              >
                <Check className="h-3.5 w-3.5" />
                Tandai Bagian {activeSection} Selesai
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveSection('ALL')}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeSection === 'ALL'
                ? 'border-[#96171B] bg-[#96171B] text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            Semua (97)
          </button>
          {metrics.sectionRecaps.map((sec) => {
            const isSelected = activeSection === sec.kode;
            return (
              <button
                key={sec.kode}
                type="button"
                onClick={() => setActiveSection(sec.kode)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'border-[#96171B] bg-[#96171B] text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>
                  {sec.kode}. {sec.label}
                </span>
                <span
                  className={`ml-1.5 font-mono tabular-nums ${
                    isSelected ? 'text-white/90' : 'text-slate-500'
                  }`}
                >
                  {sec.terlaksana}/{sec.berlaku}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Checklist Items Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {visibleItems.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Tidak ada item yang cocok dengan filter saat ini.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {visibleItems.map((item, idx) => {
              const prevItem = idx > 0 ? visibleItems[idx - 1] : null;
              const showSectionBanner = !prevItem || prevItem.bagianKode !== item.bagianKode;
              const showSubBanner =
                item.subBagian && (!prevItem || prevItem.subBagian !== item.subBagian);
              const entry = items[item.no];
              const st: PraktikItemStatusV2 = entry?.status || 'belum';

              return (
                <React.Fragment key={item.no}>
                  {showSectionBanner && (
                    <div className="bg-slate-100/80 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-[#96171B] border-y border-slate-200 first:border-t-0">
                      {item.bagianKode}. {item.bagianLabel}
                    </div>
                  )}
                  {showSubBanner && (
                    <div className="bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 border-b border-slate-100">
                      {item.subBagian}
                    </div>
                  )}
                  <div
                    className={`p-4 transition-colors ${
                      st === 'terlaksana'
                        ? 'bg-emerald-50/30'
                        : st === 'na'
                        ? 'bg-amber-50/30'
                        : 'bg-white'
                    }`}
                  >
                    <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-slate-500">#{item.no}</span>
                          <span className="font-bold text-slate-900">{item.judul}</span>
                          {item.isKhususExtra && (
                            <span className="text-[11px] font-semibold text-amber-700">
                              · Khusus Extra
                            </span>
                          )}
                          {item.isOpsionalAlat && (
                            <span className="text-[11px] font-semibold text-slate-500">
                              · Opsional (Bila Ada)
                            </span>
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-600 mt-1">
                          {item.deskripsi}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 xl:w-[440px] shrink-0 justify-end">
                        {/* 3-State Toggle */}
                        <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden bg-white">
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => setItemStatus(item.no, 'terlaksana')}
                            className={`h-9 px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                              st === 'terlaksana'
                                ? 'bg-emerald-600 text-white'
                                : 'text-slate-700 hover:bg-slate-50'
                            } disabled:opacity-60`}
                          >
                            ✓ Terlaksana
                          </button>
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => setItemStatus(item.no, 'belum')}
                            className={`h-9 px-2.5 text-xs font-semibold border-x border-slate-200 transition-colors whitespace-nowrap ${
                              st === 'belum'
                                ? 'bg-slate-800 text-white'
                                : 'text-slate-600 hover:bg-slate-50'
                            } disabled:opacity-60`}
                          >
                            Belum
                          </button>
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => setItemStatus(item.no, 'na')}
                            className={`h-9 px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                              st === 'na'
                                ? 'bg-amber-500 text-white'
                                : 'text-slate-600 hover:bg-slate-50'
                            } disabled:opacity-60`}
                          >
                            N/A
                          </button>
                        </div>

                        <input
                          type="date"
                          value={entry?.tanggal || ''}
                          disabled={!canEdit}
                          onChange={(e) => updateItemField(item.no, 'tanggal', e.target.value)}
                          className="h-9 w-32 rounded-lg border border-slate-200 bg-white px-2 font-mono text-[11px] text-slate-700 focus:border-[#96171B] focus:outline-none disabled:bg-slate-50"
                        />
                        <input
                          type="text"
                          value={entry?.paraf || ''}
                          disabled={!canEdit}
                          maxLength={6}
                          onChange={(e) =>
                            updateItemField(item.no, 'paraf', e.target.value.toUpperCase())
                          }
                          placeholder="Paraf"
                          className="h-9 w-16 rounded-lg border border-slate-200 bg-white px-2 text-center font-mono text-[11px] uppercase text-slate-700 focus:border-[#96171B] focus:outline-none disabled:bg-slate-50"
                        />
                        <input
                          type="text"
                          value={entry?.keterangan || ''}
                          disabled={!canEdit}
                          onChange={(e) => updateItemField(item.no, 'keterangan', e.target.value)}
                          placeholder="Ket. / Alasan N/A..."
                          className="h-9 w-full xl:w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-700 focus:border-[#96171B] focus:bg-white focus:outline-none disabled:opacity-70"
                        />
                      </div>
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>

      {/* 08. Rekap 7 Bagian & Verifikasi Tim Penilai */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-slate-900">
            08. Rekap Penilaian 7 Bagian &amp; Pengesahan
          </h4>
          <span className="font-mono text-xs text-slate-500">
            Capaian (%) = [ Terlaksana ÷ (97 − N/A) ] × 100% · Lulus ≥ 75%
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-3 py-2.5 font-semibold">Bagian / Stasiun Evaluasi Praktik</th>
                <th className="px-3 py-2.5 font-semibold text-right">Target Item</th>
                <th className="px-3 py-2.5 font-semibold text-right">Terlaksana (✓)</th>
                <th className="px-3 py-2.5 font-semibold text-right">Item N/A</th>
                <th className="px-3 py-2.5 font-semibold text-right">Capaian (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {metrics.sectionRecaps.map((sec) => (
                <tr key={sec.kode}>
                  <td className="px-3 py-2 font-medium text-slate-900">
                    {sec.kode}. {sec.label}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-600">
                    {sec.targetItem}
                  </td>
                  <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-emerald-700">
                    {sec.terlaksana}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-amber-700">
                    {sec.na}
                  </td>
                  <td className="px-3 py-2 text-right font-mono font-bold tabular-nums text-slate-900">
                    {sec.capaianPersen.toFixed(1)}%
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold">
                <td className="px-3 py-2.5 text-slate-900">TOTAL (97 ITEM)</td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums">97</td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-700">
                  {metrics.terlaksana}
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-amber-700">
                  {metrics.na}
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#96171B]">
                  {metrics.capaianPersen.toFixed(1)}% · {metrics.keputusan}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan Evaluasi Kepala Outlet / SPV
            </label>
            <textarea
              rows={3}
              value={catatanEvaluasi}
              disabled={!canEdit}
              onChange={(e) => setCatatanEvaluasi(e.target.value)}
              placeholder="Catat perkembangan praktik kru di outlet, kendala stasiun, atau rekomendasi..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#96171B] focus:outline-none disabled:bg-slate-50"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-[#96171B]" />
                Verifikasi Tim Penilai (Trainer / Admin)
              </div>
              <span
                className={`text-xs font-bold ${
                  verifikasiStatus === 'Terverifikasi' ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                {verifikasiStatus}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tim Verifikator
                </label>
                <input
                  value={verifikatorNama}
                  disabled={!canVerify}
                  onChange={(e) => setVerifikatorNama(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Status Verifikasi
                </label>
                <HaraSelect
                  value={verifikasiStatus}
                  disabled={!canVerify}
                  onChange={(val) => {
                    const next = val as 'Belum Diverifikasi' | 'Terverifikasi';
                    setVerifikasiStatus(next);
                    if (next === 'Terverifikasi' && !verifikasiTanggal) {
                      setVerifikasiTanggal(todayIso());
                    }
                  }}
                  options={[
                    { value: 'Belum Diverifikasi', label: 'Belum Diverifikasi' },
                    { value: 'Terverifikasi', label: 'Terverifikasi' },
                  ]}
                  compact
                />
              </div>
            </div>
            <input
              type="text"
              value={verifikasiCatatan}
              disabled={!canVerify}
              onChange={(e) => setVerifikasiCatatan(e.target.value)}
              placeholder="Catatan verifikasi Tim Penilai (khusus Trainer/Admin)..."
              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 disabled:bg-slate-100"
            />
          </div>
        </div>
      </div>

      {/* Saved History */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              Daftar Formulir Praktik OJT v2 ({filteredHistory.length})
            </h4>
            <p className="text-xs text-slate-500">
              Pilih kru untuk melanjutkan pengisian progres 97 item atau cetak PDF resmi v2.
            </p>
          </div>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchHistory}
              onChange={(e) => setSearchHistory(e.target.value)}
              placeholder="Cari kru, outlet, penilai..."
              className="h-9 w-56 rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900 focus:border-[#96171B] focus:outline-none"
            />
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
            Belum ada Formulir Praktik OJT v2 tersimpan.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-3 py-2.5 font-semibold">Kru &amp; Outlet</th>
                  <th className="px-3 py-2.5 font-semibold">Mulai / Batas</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Progres Item</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Capaian</th>
                  <th className="px-3 py-2.5 font-semibold">Keputusan &amp; Verifikasi</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((rec) => (
                  <tr
                    key={rec.id}
                    className={`hover:bg-slate-50 ${editingId === rec.id ? 'bg-rose-50/40' : ''}`}
                  >
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900">{rec.nama_kru}</div>
                      <div className="text-[11px] text-slate-500">
                        {rec.nama_outlet || rec.kode_outlet} · {rec.tipe_outlet} · Penilai: {rec.penilai_nama}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-600 whitespace-nowrap">
                      {rec.mulai_ojt} · {rec.batas_evaluasi}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {rec.total_terlaksana}/{rec.total_berlaku} (N/A {rec.total_na})
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums text-slate-900 whitespace-nowrap">
                      {rec.capaian_persen.toFixed(1)}%
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`font-bold ${
                          rec.keputusan === 'TUNTAS' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {rec.keputusan}
                      </span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span
                        className={
                          rec.verifikasi_status === 'Terverifikasi'
                            ? 'text-emerald-700 font-semibold'
                            : 'text-slate-500'
                        }
                      >
                        {rec.verifikasi_status || 'Belum Diverifikasi'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => loadRecordIntoForm(rec)}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {canEdit ? 'Lanjutkan' : 'Lihat'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportPdf(rec)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#96171B] hover:bg-rose-50"
                        >
                          <FileDown className="h-3 w-3" />
                          PDF
                        </button>
                        {canVerify && (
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
