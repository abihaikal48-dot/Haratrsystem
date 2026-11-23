import React from 'react';
import {
  ClipboardCheck, Users, Save, Trash2, CheckCircle2, Calendar
} from 'lucide-react';
import {
  Kru,
  PenilaianSikapKebersihanKru,
  PenilaianTimStasiun,
  PenilaianPraktikOnboardingProduk,
} from '../../types';

interface TrainerNotesTabProps {
  candidateKrus: Kru[];
  kruList: Kru[];
  selectedSikapKruId: string;
  setSelectedSikapKruId: (id: string) => void;
  formSikapStation: string;
  setFormSikapStation: (st: string) => void;
  formCatatanSikap: string;
  setFormCatatanSikap: (note: string) => void;
  handleSaveSikapKru: () => void;
  handleOpenDeleteSikapModal: (item: PenilaianSikapKebersihanKru) => void;
  filteredSikapList: PenilaianSikapKebersihanKru[];
  selectedTimStation: 'Station 1' | 'Station 2' | 'Station Kerja 1' | 'Station Kerja 2';
  setSelectedTimStation: (st: 'Station 1' | 'Station 2' | 'Station Kerja 1' | 'Station Kerja 2') => void;
  selectedTimKruIds: string[];
  setSelectedTimKruIds: React.Dispatch<React.SetStateAction<string[]>>;
  timCatatan: string;
  setTimCatatan: (note: string) => void;
  handleSavePenilaianTim: () => void;
  handleDeletePenilaianTim: (id: string) => void;
  filteredTimList: PenilaianTimStasiun[];
  filteredHistoryList: PenilaianPraktikOnboardingProduk[];
}

export const TrainerNotesTab: React.FC<TrainerNotesTabProps> = ({
  candidateKrus,
  kruList,
  selectedSikapKruId,
  setSelectedSikapKruId,
  formSikapStation,
  setFormSikapStation,
  formCatatanSikap,
  setFormCatatanSikap,
  handleSaveSikapKru,
  handleOpenDeleteSikapModal,
  filteredSikapList,
  selectedTimStation,
  setSelectedTimStation,
  selectedTimKruIds,
  setSelectedTimKruIds,
  timCatatan,
  setTimCatatan,
  handleSavePenilaianTim,
  handleDeletePenilaianTim,
  filteredTimList,
  filteredHistoryList,
}) => {
  const availableKrus = candidateKrus.length > 0 ? candidateKrus : kruList;
  const normalizedSikapStation =
    formSikapStation.includes('2') ? 'Station 2' : 'Station 1';
  const normalizedTimStation: 'Station 1' | 'Station 2' =
    selectedTimStation.includes('2') ? 'Station 2' : 'Station 1';

  const inlinePracticeNotes = filteredHistoryList.filter(
    (h) => h.catatan_kebersihan?.trim() || h.catatan_kerjasama?.trim()
  );

  const totalCatatan =
    filteredSikapList.length + filteredTimList.length + inlinePracticeNotes.length;

  return (
    <div className="w-full space-y-5">
      {/* Header Ringkas */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-['Outfit'] text-lg font-black text-slate-900">
            Catatan Kebersihan &amp; Kerjasama Tim
          </h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed max-w-3xl">
            Khusus catatan pegangan trainer untuk evaluasi dan briefing di <strong className="text-slate-700">Station 1</strong> &amp; <strong className="text-slate-700">Station 2</strong>. Catatan ini tidak memengaruhi nilai akhir praktik (Prosedur 50%, Waktu 30%, Knowledge 20%).
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0 text-xs text-slate-600 tabular-nums">
          <div>
            <span className="font-bold text-slate-900">{filteredSikapList.length}</span> Kebersihan
          </div>
          <span className="text-slate-300">·</span>
          <div>
            <span className="font-bold text-slate-900">{filteredTimList.length}</span> Kerjasama
          </div>
        </div>
      </div>

      {/* Form 2 Kolom Seimbang */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Form 1: Catatan Kebersihan Peserta */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <div className="flex items-start gap-3 pb-3 border-b border-slate-100">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <ClipboardCheck size={17} />
            </div>
            <div>
              <h4 className="font-['Outfit'] font-bold text-sm text-slate-900">
                Catatan Kebersihan Peserta
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Catat kerapian meja, kebersihan alat masak, dan kelengkapan seragam atau celemek.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Peserta
              </label>
              <select
                value={selectedSikapKruId || (availableKrus[0]?.id || '')}
                onChange={(e) => setSelectedSikapKruId(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 bg-white font-medium text-slate-900 focus:outline-none focus:border-[#96171B]"
              >
                {availableKrus.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama_kru} ({k.kode_outlet})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Stasiun Kerja
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['Station 1', 'Station 2'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setFormSikapStation(st)}
                    className={`min-h-[42px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      normalizedSikapStation === st
                        ? 'bg-[#96171B] text-white border-[#96171B]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Isi Catatan Kebersihan
            </label>
            <textarea
              rows={4}
              value={formCatatanSikap}
              onChange={(e) => setFormCatatanSikap(e.target.value)}
              placeholder="Contoh: Meja kerja selalu dilap setelah dipakai, alat masak langsung dirapikan, seragam dan celemek lengkap..."
              className="w-full p-3 rounded-xl border border-slate-200 bg-white focus:border-[#96171B] text-xs text-slate-900 placeholder-slate-400 focus:outline-none resize-y leading-relaxed"
            />
          </div>

          <button
            type="button"
            onClick={handleSaveSikapKru}
            className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Save size={15} />
            <span>Simpan Catatan Kebersihan</span>
          </button>
        </div>

        {/* Form 2: Catatan Kerjasama Tim */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <div className="flex items-start gap-3 pb-3 border-b border-slate-100">
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Users size={17} />
            </div>
            <div>
              <h4 className="font-['Outfit'] font-bold text-sm text-slate-900">
                Catatan Kerjasama Tim
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Catat kekompakan peserta, cara saling bantu saat ramai, dan koordinasi antar rekan kerja.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Stasiun Kerja
            </label>
            <div className="grid grid-cols-2 gap-2">
              {([
                { id: 'Station 1', desc: 'Nasi, Minuman, Sambal & Penyajian' },
                { id: 'Station 2', desc: 'Tepung, Goreng, Geprek & Topping' },
              ] as const).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedTimStation(st.id)}
                  className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    normalizedTimStation === st.id
                      ? 'bg-[#96171B] text-white border-[#96171B]'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="font-bold text-xs block">{st.id}</span>
                  <span className={`text-[11px] block mt-0.5 ${normalizedTimStation === st.id ? 'text-red-100' : 'text-slate-500'}`}>
                    {st.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Pilih Peserta di {normalizedTimStation} ({selectedTimKruIds.length} dipilih)
              </label>
              {selectedTimKruIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTimKruIds([])}
                  className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
                >
                  Hapus Pilihan
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              {availableKrus.map((kru) => {
                const checked = selectedTimKruIds.includes(kru.id);
                return (
                  <button
                    key={kru.id}
                    type="button"
                    onClick={() =>
                      setSelectedTimKruIds((prev) =>
                        prev.includes(kru.id)
                          ? prev.filter((id) => id !== kru.id)
                          : [...prev, kru.id]
                      )
                    }
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer flex items-center gap-1 ${
                      checked
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {checked && <CheckCircle2 size={12} />}
                    <span>{kru.nama_kru}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Isi Catatan Kerjasama
            </label>
            <textarea
              rows={4}
              value={timCatatan}
              onChange={(e) => setTimCatatan(e.target.value)}
              placeholder="Contoh: Tim kompak saling bantu saat pesanan ramai, pembagian tugas jelas, dan komunikasi antar rekan lancar..."
              className="w-full p-3 rounded-xl border border-slate-200 bg-white focus:border-[#96171B] text-xs text-slate-900 placeholder-slate-400 focus:outline-none resize-y leading-relaxed"
            />
          </div>

          <button
            type="button"
            onClick={handleSavePenilaianTim}
            className="w-full min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Save size={15} />
            <span>Simpan Catatan Kerjasama</span>
          </button>
        </div>
      </div>

      {/* Daftar Catatan Tersimpan */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h4 className="font-['Outfit'] font-bold text-sm text-slate-900">
            Riwayat Catatan Trainer
          </h4>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {totalCatatan} catatan tersimpan
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Kolom Kebersihan */}
          <div className="space-y-2.5">
            <h5 className="text-xs font-bold text-slate-700">
              Catatan Kebersihan ({filteredSikapList.length})
            </h5>
            {filteredSikapList.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                Belum ada catatan kebersihan pada batch ini.
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {filteredSikapList.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900">{item.nama_kru}</span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600 font-medium">
                          {item.station.replace(/Station Kerja /i, 'Station ')}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-[11px] text-slate-500 flex items-center gap-1 tabular-nums">
                          <Calendar size={11} /> {item.tanggal}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{item.catatan}</p>
                      <span className="text-[11px] text-slate-500 block">
                        Trainer: {item.penilai_nama}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenDeleteSikapModal(item)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                      title="Hapus catatan"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Kolom Kerjasama */}
          <div className="space-y-2.5">
            <h5 className="text-xs font-bold text-slate-700">
              Catatan Kerjasama Tim ({filteredTimList.length})
            </h5>
            {filteredTimList.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                Belum ada catatan kerjasama tim pada batch ini.
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {filteredTimList.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#96171B]">
                          {String(item.stasiun).replace(/Station Kerja /i, 'Station ')}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-[11px] text-slate-500 flex items-center gap-1 tabular-nums">
                          <Calendar size={11} /> {item.tanggal}
                        </span>
                      </div>
                      <div className="text-[11px] font-medium text-slate-600">
                        Anggota: {item.anggota_kru_nama.join(', ')}
                      </div>
                      <p className="text-slate-700 leading-relaxed">{item.catatan_trainer}</p>
                      <span className="text-[11px] text-slate-500 block">
                        Trainer: {item.penilai_nama}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePenilaianTim(item.id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                      title="Hapus catatan tim"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Catatan dari Sesi Praktik Produk */}
        {inlinePracticeNotes.length > 0 && (
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <h5 className="text-xs font-bold text-slate-700">
              Catatan Kebersihan &amp; Kerjasama dari Sesi Praktik ({inlinePracticeNotes.length})
            </h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {inlinePracticeNotes.slice(0, 8).map((rec) => (
                <div
                  key={rec.id}
                  className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{rec.nama_kru}</span>
                    <span className="text-[11px] text-slate-500">{rec.produk_nama} · {rec.tanggal}</span>
                  </div>
                  {rec.catatan_kebersihan && (
                    <p className="text-slate-700">
                      <strong className="text-slate-900">Kebersihan:</strong> {rec.catatan_kebersihan}
                    </p>
                  )}
                  {rec.catatan_kerjasama && (
                    <p className="text-slate-700">
                      <strong className="text-slate-900">Kerjasama:</strong> {rec.catatan_kerjasama}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
