import React, { useMemo } from 'react';
import {
  FileText, CheckCircle2, AlertTriangle, Clock, Thermometer,
  Scale, ShieldCheck, Printer, Download, X, User, Store,
  Award, Sparkles, BookOpen, UtensilsCrossed
} from 'lucide-react';
import { motion } from 'framer-motion';
import { PenilaianPraktikOnboardingProduk } from '../../types';
import { HaraLogo } from '../HaraLogo';
import { db } from '../../lib/storage';

interface CrewOnboardingReportModalProps {
  kruNama: string;
  kodeOutlet?: string;
  batchName?: string;
  assessments?: PenilaianPraktikOnboardingProduk[];
  onClose: () => void;
  onOpenCertificate?: () => void;
}

export const CrewOnboardingReportModal: React.FC<CrewOnboardingReportModalProps> = ({
  kruNama,
  kodeOutlet = 'Kantor Lempongsari',
  batchName = 'Batch Onboarding Terpadu',
  assessments,
  onClose,
  onOpenCertificate,
}) => {
  // Filter assessments specific to this crew
  const crewRecords = useMemo(() => {
    const list = Array.isArray(assessments) && assessments.length > 0
      ? assessments
      : (db.getPenilaianPraktikProduk() || []);
    return list.filter(
      (a) => a && a.nama_kru && a.nama_kru.toLowerCase().trim() === kruNama.toLowerCase().trim()
    );
  }, [assessments, kruNama]);

  // Day 1 vs Day 2 split
  const day1Records = useMemo(() => {
    return crewRecords.filter((a) => (a.day === 'Day 1') || (a.station?.includes('Batch') && !a.day));
  }, [crewRecords]);

  const day2Records = useMemo(() => {
    return crewRecords.filter((a) => a.day === 'Day 2');
  }, [crewRecords]);

  // Overall calculations
  const totalSesi = crewRecords.length;
  const avgSkor = totalSesi > 0
    ? Number((crewRecords.reduce((sum, r) => sum + r.skor_akhir, 0) / totalSesi).toFixed(1))
    : 0;

  const avgProsedur = totalSesi > 0
    ? Number((crewRecords.reduce((sum, r) => sum + (r.skor_prosedur ?? r.skor_langkah_sop ?? r.skor_akhir), 0) / totalSesi).toFixed(1))
    : 0;

  const avgWaktu = totalSesi > 0
    ? Number((crewRecords.reduce((sum, r) => sum + (r.skor_waktu ?? r.skor_kecepatan ?? 0), 0) / totalSesi).toFixed(1))
    : 0;

  const avgKnowledge = totalSesi > 0
    ? Number((crewRecords.reduce((sum, r) => sum + (r.skor_knowledge ?? 0), 0) / totalSesi).toFixed(1))
    : 0;

  const catatanKebersihanList = useMemo(
    () => crewRecords.filter((r) => r.catatan_kebersihan?.trim()).map((r) => ({ produk: r.produk_nama, note: r.catatan_kebersihan!.trim() })),
    [crewRecords]
  );
  const catatanKerjasamaList = useMemo(
    () => crewRecords.filter((r) => r.catatan_kerjasama?.trim()).map((r) => ({ produk: r.produk_nama, note: r.catatan_kerjasama!.trim() })),
    [crewRecords]
  );
  const catatanUmumList = useMemo(
    () => crewRecords.filter((r) => r.catatan_trainer?.trim() || r.catatan?.trim()).map((r) => ({ produk: r.produk_nama, note: (r.catatan_trainer || r.catatan || '').trim() })),
    [crewRecords]
  );

  const hasCriticalFail = crewRecords.some((r) => r.gagal_titik_kritis === true);
  const statusLulus = avgSkor >= 85 && !hasCriticalFail
    ? 'KOMPETEN MANDIRI'
    : avgSkor >= 70 && !hasCriticalFail
    ? 'LULUS KOMPETEN'
    : 'REMEDIAL KRITIS';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 15 }}
        transition={{ duration: 0.2 }}
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col text-slate-900"
      >
        {/* Header Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-[#96171B] flex items-center justify-center font-bold border border-red-100 shrink-0">
              <FileText size={20} />
            </div>
            <div>
              <h3 className="font-bold text-base font-['Outfit'] text-slate-900">Laporan Praktik Onboarding Kru</h3>
              <p className="text-xs text-slate-500">Standar Bobot 50/30/20 (Prosedur Kerja, Waktu SOS, Knowledge SOP)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Report Content */}
        <div id="printable-crew-report" className="p-4 sm:p-6 space-y-6 overflow-y-auto flex-1 text-xs">
          {/* Executive Header Box */}
          <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Identitas Peserta</span>
              <h2 className="text-lg font-extrabold font-['Outfit'] text-[#96171B]">{kruNama}</h2>
              <div className="text-[11px] text-slate-600 flex items-center gap-2 flex-wrap">
                <Store size={13} />
                <span>{kodeOutlet}</span>
                <span>·</span>
                <span>{batchName}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                <span className="block text-[10px] text-slate-500 uppercase font-bold">Total Sesi Uji</span>
                <span className="text-base font-black font-mono tabular-nums text-slate-900">{totalSesi} Produk</span>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                <span className="block text-[10px] text-slate-500 uppercase font-bold">Rata-Rata Skor</span>
                <span className="text-base font-black font-mono tabular-nums text-slate-900">{avgSkor.toFixed(1)}</span>
              </div>
            </div>

            <div className="sm:text-right sm:border-l sm:border-slate-200 sm:pl-4">
              <span className="block text-[10px] text-slate-500 uppercase font-bold">Status Kelulusan</span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold mt-1 ${
                  statusLulus === 'KOMPETEN MANDIRI'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : statusLulus === 'LULUS KOMPETEN'
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                <CheckCircle2 size={14} />
                {statusLulus}
              </span>
              {hasCriticalFail && (
                <p className="text-[10px] text-rose-600 font-semibold mt-1">
                  Terdapat kegagalan pada titik kritis SOP
                </p>
              )}
            </div>
          </div>

          {/* 3 Pilar Inti 50/30/20 */}
          <div>
            <h4 className="font-bold text-xs text-slate-900 mb-2 uppercase tracking-wider">
              Profil Capaian Penilaian Praktik (Bobot 50 / 30 / 20)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <span className="text-[10px] text-slate-500 block">Prosedur Keterampilan Kerja (50%)</span>
                <span className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5 block">{avgProsedur}</span>
                <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                  <div className="bg-[#96171B] h-full" style={{ width: `${Math.min(100, avgProsedur)}%` }} />
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <span className="text-[10px] text-slate-500 block">Kecepatan Waktu SOS (30%)</span>
                <span className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5 block">{avgWaktu}</span>
                <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                  <div className="bg-amber-600 h-full" style={{ width: `${Math.min(100, avgWaktu)}%` }} />
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <span className="text-[10px] text-slate-500 block">Knowledge SOP (20%)</span>
                <span className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5 block">{avgKnowledge}</span>
                <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                  <div className="bg-purple-600 h-full" style={{ width: `${Math.min(100, avgKnowledge)}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Section: Sesi Praktik Hari ke-1 (Day 1) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-1.5 border-b border-[#E6E1DA]">
              <div className="flex items-center gap-2">
                <UtensilsCrossed size={15} className="text-[#96171B]" />
                <h4 className="font-bold text-xs text-[#181411]">
                  Praktik Hari Ke-1 (Day 1) — Batch 1 & Batch 2
                </h4>
              </div>
              <span className="text-[11px] text-[#645D55] font-mono">
                {day1Records.length} Sesi Teruji
              </span>
            </div>

            {day1Records.length === 0 ? (
              <p className="text-xs text-[#645D55] italic p-3 rounded-lg bg-[#FAF8F5] border border-[#E6E1DA]">
                Belum ada rekaman sesi uji produk Day 1 untuk peserta ini.
              </p>
            ) : (
              <div className="overflow-x-auto border border-[#E6E1DA] rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#FAF8F5] border-b border-[#E6E1DA] text-[#645D55] text-[10px] uppercase font-bold">
                    <tr>
                      <th className="py-2.5 px-3">Produk</th>
                      <th className="py-2.5 px-3">Station</th>
                      <th className="py-2.5 px-3">Durasi</th>
                      <th className="py-2.5 px-3">Gramatur / Tipe</th>
                      <th className="py-2.5 px-3">Titik Kritis</th>
                      <th className="py-2.5 px-3 text-right">Skor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E1DA]">
                    {day1Records.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2.5 px-3 font-semibold text-[#181411]">
                          {r.produk_nama}
                          {r.tipe_produk === 'gabungan' && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[9.5px] font-bold">Gabungan</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-[#645D55]">{(r.station_label || r.station || '-').replace(/Station\s*3/gi, 'Station 2')}</td>
                        <td className="py-2.5 px-3 font-mono">
                          {r.waktu_detik || r.durasi_detik || 0}s{' '}
                          <span className="text-[#645D55] text-[10px]">/ {r.target_detik || r.standar_durasi_detik || 0}s</span>
                        </td>
                        <td className="py-2.5 px-3">
                          {r.gramatur_aktual ? `${r.gramatur_aktual}g` : r.tipe_produk === 'gabungan' ? 'Produk Gabungan' : 'Satuan'}
                        </td>
                        <td className="py-2.5 px-3">
                          {r.gagal_titik_kritis ? (
                            <span className="text-rose-700 font-bold flex items-center gap-1 text-[11px]">
                              <AlertTriangle size={12} /> Gagal
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-semibold flex items-center gap-1 text-[11px]">
                              <CheckCircle2 size={12} /> Sesuai
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-[#181411]">
                          {r.skor_akhir}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section: Sesi Praktik Hari ke-2 (Day 2) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-1.5 border-b border-[#E6E1DA]">
              <div className="flex items-center gap-2">
                <UtensilsCrossed size={15} className="text-[#96171B]" />
                <h4 className="font-bold text-xs text-[#181411]">
                  Praktik Hari Ke-2 (Day 2) — Station 1 &amp; Station 2
                </h4>
              </div>
              <span className="text-[11px] text-[#645D55] font-mono">
                {day2Records.length} Sesi Teruji
              </span>
            </div>

            {day2Records.length === 0 ? (
              <p className="text-xs text-[#645D55] italic p-3 rounded-lg bg-[#FAF8F5] border border-[#E6E1DA]">
                Belum ada rekaman sesi uji produk Day 2 untuk peserta ini.
              </p>
            ) : (
              <div className="overflow-x-auto border border-[#E6E1DA] rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#FAF8F5] border-b border-[#E6E1DA] text-[#645D55] text-[10px] uppercase font-bold">
                    <tr>
                      <th className="py-2.5 px-3">Produk</th>
                      <th className="py-2.5 px-3">Station</th>
                      <th className="py-2.5 px-3">Durasi</th>
                      <th className="py-2.5 px-3">Gramatur / Tipe</th>
                      <th className="py-2.5 px-3">Titik Kritis</th>
                      <th className="py-2.5 px-3 text-right">Skor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E1DA]">
                    {day2Records.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2.5 px-3 font-semibold text-[#181411]">
                          {r.produk_nama}
                          {r.tipe_produk === 'gabungan' && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[9.5px] font-bold">Gabungan</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-[#645D55]">{(r.station_label || r.station || '-').replace(/Station\s*3/gi, 'Station 2')}</td>
                        <td className="py-2.5 px-3 font-mono">
                          {r.waktu_detik || r.durasi_detik || 0}s{' '}
                          <span className="text-[#645D55] text-[10px]">/ {r.target_detik || r.standar_durasi_detik || 0}s</span>
                        </td>
                        <td className="py-2.5 px-3">
                          {r.gramatur_aktual ? `${r.gramatur_aktual}g` : r.tipe_produk === 'gabungan' ? 'Produk Gabungan' : 'Satuan'}
                        </td>
                        <td className="py-2.5 px-3">
                          {r.gagal_titik_kritis ? (
                            <span className="text-rose-700 font-bold flex items-center gap-1 text-[11px]">
                              <AlertTriangle size={12} /> Gagal
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-semibold flex items-center gap-1 text-[11px]">
                              <CheckCircle2 size={12} /> Sesuai
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-[#181411]">
                          {r.skor_akhir}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Catatan Trainer: Kebersihan & Kerjasama (Non-Skor) */}
          <div className="p-4 rounded-xl border border-[#E6E1DA] bg-[#FAF8F5] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-bold text-xs text-[#181411]">Catatan Trainer: Kebersihan &amp; Kerjasama Tim</h4>
              <span className="text-[10px] font-semibold text-slate-500">Catatan Observasi (Non-Bobot)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1">
                <span className="text-[10.5px] font-bold text-emerald-800 uppercase block">Catatan Kebersihan</span>
                {catatanKebersihanList.length > 0 ? (
                  <ul className="space-y-1 text-xs text-slate-700">
                    {catatanKebersihanList.map((item, i) => (
                      <li key={i}>
                        <span className="font-semibold text-slate-900">{item.produk}:</span> {item.note}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500 italic">Belum ada catatan kebersihan khusus dari trainer.</p>
                )}
              </div>

              <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1">
                <span className="text-[10.5px] font-bold text-blue-800 uppercase block">Catatan Kerjasama Tim</span>
                {catatanKerjasamaList.length > 0 ? (
                  <ul className="space-y-1 text-xs text-slate-700">
                    {catatanKerjasamaList.map((item, i) => (
                      <li key={i}>
                        <span className="font-semibold text-slate-900">{item.produk}:</span> {item.note}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500 italic">Belum ada catatan kerjasama khusus dari trainer.</p>
                )}
              </div>
            </div>

            <p className="text-xs text-[#645D55] leading-relaxed">
              {catatanUmumList.length > 0
                ? catatanUmumList.map((c) => `${c.produk}: ${c.note}`).slice(0, 3).join(' · ')
                : hasCriticalFail
                ? 'Peserta perlu pendampingan dan pengulangan pada langkah titik kritis SOP sebelum penugasan mandiri.'
                : 'Peserta siap ditugaskan di Station 1 / Station 2 sesuai standar operasional HARA.'}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-[#E6E1DA] flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-2">
            {onOpenCertificate && avgSkor >= 80 && (
              <button
                type="button"
                onClick={onOpenCertificate}
                className="px-3.5 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Award size={14} className="text-emerald-600" />
                <span>Lihat Sertifikat Kru</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-lg border border-[#E6E1DA] hover:bg-slate-50 text-xs font-semibold text-[#181411] inline-flex items-center gap-1.5 transition-colors"
            >
              <Printer size={14} />
              <span>Cetak Laporan</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#96171B] hover:bg-[#7A1216] text-white text-xs font-semibold shadow-xs transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
