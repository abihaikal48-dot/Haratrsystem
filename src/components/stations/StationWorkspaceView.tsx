import React, { useState } from 'react';
import { Division } from '../../types';
import { HARA_OFFICIAL_JOBDESKS } from '../../data/haraCulture';
import { db } from '../../lib/storage';
import { PageHeaderBanner } from '../PageHeaderBanner';
import {
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Search,
  AlertTriangle,
  Play,
  FileCheck,
  Eye,
  X,
  FileText,
  Scale,
  ChefHat,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { OFFICIAL_HARA_SOP_DATABASE } from '../../lib/sopData';

interface StationWorkspaceViewProps {
  onStartStationAudit?: (station: Division) => void;
  onOpenStationExam?: (station: Division) => void;
}

export const StationWorkspaceView: React.FC<StationWorkspaceViewProps> = ({
  onStartStationAudit,
  onOpenStationExam,
}) => {
  const [selectedStation, setSelectedStation] = useState<Division>('Kitchen');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewingSop, setViewingSop] = useState<any | null>(null);

  const [allSops, setAllSops] = useState<any[]>(() => {
    const fromDb = db.getTable<any>('bank_sop');
    return fromDb && fromDb.length > 0 ? fromDb : OFFICIAL_HARA_SOP_DATABASE;
  });

  React.useEffect(() => {
    const sync = () => {
      const fromDb = db.getTable<any>('bank_sop');
      setAllSops(fromDb && fromDb.length > 0 ? fromDb : OFFICIAL_HARA_SOP_DATABASE);
    };
    sync();
    const unsub = db.subscribe('*', sync);
    return () => unsub();
  }, []);

  const stationDetail = HARA_OFFICIAL_JOBDESKS[selectedStation];

  const stationSops = allSops.filter(
    (sop) =>
      (!sop.divisi || sop.divisi === selectedStation || sop.divisi === 'Semua') &&
      (!searchQuery ||
        (sop.judul_sop && sop.judul_sop.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (sop.kategori && sop.kategori.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (sop.kode_sop && sop.kode_sop.toLowerCase().includes(searchQuery.toLowerCase())))
  );

  return (
    <div className="space-y-6 pb-8">
      <PageHeaderBanner
        category="Standar Kerja"
        title="Panduan Stasiun Kerja Outlet"
        description="Referensi prosedur baku (SOP), standar takaran & alat, serta parameter mutu kritis untuk 4 stasiun operasional."
        icon={<ChefHat size={20} />}
        tabs={(['Kitchen', 'Kasir', 'Geprek', 'Helper'] as Division[]).map((div) => ({
          id: div,
          label: `Stasiun ${div}`,
          count: allSops.filter((s: any) => s.divisi === div).length,
        }))}
        activeTab={selectedStation}
        onSelectTab={(id) => setSelectedStation(id as Division)}
        rightActions={
          onStartStationAudit ? (
            <button
              type="button"
              onClick={() => onStartStationAudit(selectedStation)}
              className="btn-primary-enterprise text-xs"
            >
              <FileCheck size={14} />
              <span>Audit Stasiun {selectedStation}</span>
            </button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri: Profil Stasiun, Mutu Kritis & Standar Alat */}
        <div className="lg:col-span-4 space-y-5">
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div>
              <div className="text-xs font-mono font-semibold text-amber-700">{stationDetail.tagline}</div>
              <h2 className="font-['Outfit'] text-base font-bold text-slate-900 mt-0.5">
                {stationDetail.title}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">{stationDetail.subtitle}</p>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">{stationDetail.focusArea}</p>

            <div className="divide-y divide-slate-100 border-t border-slate-100 text-xs">
              <div className="py-3 space-y-1">
                <div className="font-semibold text-slate-800">Target KPI Stasiun</div>
                <p className="text-emerald-700 font-medium leading-relaxed">{stationDetail.kpiTarget}</p>
              </div>
              <div className="py-3 space-y-1">
                <div className="font-semibold text-slate-800">Titik Kontrol Pangan (HACCP)</div>
                <p className="text-slate-600 leading-relaxed">{stationDetail.safetyHaccp}</p>
              </div>
            </div>

            {onOpenStationExam && (
              <button
                type="button"
                onClick={() => onOpenStationExam(selectedStation)}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Play size={13} />
                <span>Uji Kuis Modul {selectedStation}</span>
              </button>
            )}
          </section>

          {/* 5 Parameter Mutu Kritis */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-['Outfit'] text-sm font-bold text-slate-900 flex items-center gap-2">
              <Award size={15} className="text-[#96171B]" />
              <span>5 Parameter Mutu Kritis</span>
            </h3>

            <div className="divide-y divide-slate-100">
              {stationDetail.criticalParameters.map((param, i) => (
                <div key={i} className="py-2.5 first:pt-1 last:pb-0 flex items-start gap-2.5 text-xs text-slate-700">
                  <span className="font-mono font-bold text-[#96171B] tabular-nums shrink-0">{i + 1}.</span>
                  <span className="leading-relaxed">{param}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Standar Takaran, Timbangan, LPG & Lap */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h3 className="font-['Outfit'] text-sm font-bold text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
              <Wrench size={15} className="text-[#96171B]" />
              <span>Standar Takaran, Alat &amp; Lap Resmi</span>
            </h3>

            <div className="space-y-1.5 text-xs">
              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Scale size={13} className="text-slate-500" />
                <span>5 Ukuran Sendok Ukur Baku</span>
              </div>
              <ul className="space-y-1 text-slate-600 pl-4 list-disc">
                <li><strong className="text-slate-900 font-mono">15 ml (1 sdm):</strong> Mix garam, mix sayur, gula pasir, bumbu ricebowl, bubuk lime</li>
                <li><strong className="text-slate-900 font-mono">7,5 ml (½ sdm):</strong> Takaran porsi bumbu menengah</li>
                <li><strong className="text-slate-900 font-mono">5 ml (1 sdt):</strong> Minyak wijen standar</li>
                <li><strong className="text-slate-900 font-mono">2,5 ml (½ sdt):</strong> Bumbu kentang, bayam krispi, biji wijen, jamur</li>
                <li><strong className="text-slate-900 font-mono">1 ml (¼ sdt):</strong> Bumbu geprek mix garam &amp; terasi, boncabe</li>
              </ul>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Scale size={13} className="text-slate-500" />
                <span>3 Timbangan Digital Outlet</span>
              </div>
              <ul className="space-y-1 text-slate-600 pl-4 list-disc">
                <li><strong className="text-slate-900 font-mono">5 kg:</strong> Bumbu, sambal 30g, garam, teh, gula</li>
                <li><strong className="text-slate-900 font-mono">40 kg:</strong> Timun, terong, cabai, tomat, tepung sisa, saus jerigen</li>
                <li><strong className="text-slate-900 font-mono">150 kg:</strong> Tabung gas LPG, karung beras</li>
              </ul>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Flame size={13} className="text-slate-500" />
                <span>Standar Berat Tabung Gas LPG</span>
              </div>
              <ul className="space-y-1 text-slate-600 pl-4 list-disc tabular-nums">
                <li><strong className="text-slate-900 font-mono">3 kg:</strong> Kosong 5 kg · Penuh 8 kg · Min. terima 7,8 kg</li>
                <li><strong className="text-slate-900 font-mono">5,5 kg:</strong> Kosong 7,1 kg · Penuh 12,6 kg · Min. terima 12,4 kg</li>
                <li><strong className="text-slate-900 font-mono">12 kg:</strong> Kosong 15 kg · Penuh 27 kg · Min. terima 26,8 kg</li>
              </ul>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Sparkles size={13} className="text-slate-500" />
                <span>4 Jenis Lap Resmi (HC-SOP-11-PKP)</span>
              </div>
              <div className="divide-y divide-slate-100 text-slate-600">
                <div className="py-1.5"><strong className="text-slate-900">Lap Piring (Kanebo):</strong> Khusus piring makan, mangkok, dan gelas bersih.</div>
                <div className="py-1.5"><strong className="text-slate-900">Lap Meja (Oranye):</strong> Lap kain kering + cairan kaca untuk meja makan, kaca &amp; kursi tamu.</div>
                <div className="py-1.5"><strong className="text-slate-900">Lap Basah (Kotak-kotak):</strong> Meja geprek, meja dapur, meja minuman, alat &amp; kuras deep fryer.</div>
                <div className="py-1.5"><strong className="text-slate-900">Lap Tangan (Kotak-kotak Kering):</strong> Khusus mengeringkan tangan saat proses penepungan ayam.</div>
              </div>
            </div>
          </section>
        </div>

        {/* Kolom Kanan: Katalog SOP Stasiun */}
        <section className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-['Outfit'] text-base font-bold text-slate-900">
                Katalog Prosedur Baku (SOP) Stasiun {selectedStation}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Menampilkan {stationSops.length} prosedur operasional standar
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode atau judul SOP..."
                className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/10"
              />
            </div>
          </div>

          {stationSops.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Tidak ditemukan SOP yang sesuai dengan pencarian.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {stationSops.map((sop, idx) => (
                <article key={sop.id || idx} className="py-4 first:pt-0 last:pb-0 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
                        <span className="font-mono font-semibold text-slate-500">
                          {sop.kode_sop || `SOP-${selectedStation.toUpperCase()}-0${idx + 1}`}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="font-semibold text-[#96171B]">{sop.kategori}</span>
                      </div>
                      <h4 className="font-['Outfit'] text-sm sm:text-base font-bold text-slate-900">
                        {sop.judul_sop}
                      </h4>
                    </div>

                    {sop.standar_waktu && (
                      <div className="flex items-center gap-1.5 text-xs font-mono font-medium text-slate-600 shrink-0 tabular-nums">
                        <Clock size={13} className="text-slate-400" />
                        <span>{sop.standar_waktu}</span>
                      </div>
                    )}
                  </div>

                  {sop.langkah && sop.langkah.length > 0 && (
                    <div className="space-y-1 text-xs text-slate-600">
                      {sop.langkah.slice(0, 4).map((step: string, sIdx: number) => (
                        <div key={sIdx} className="flex items-start gap-2">
                          <span className="font-mono text-slate-400 tabular-nums shrink-0">{sIdx + 1}.</span>
                          <span className="leading-relaxed">{step}</span>
                        </div>
                      ))}
                      {sop.langkah.length > 4 && (
                        <div className="text-xs text-slate-400 pl-5">
                          +{sop.langkah.length - 4} langkah kerja lanjutan
                        </div>
                      )}
                    </div>
                  )}

                  {sop.poin_kritis && (
                    <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200/70 text-xs text-amber-900 flex items-start gap-2">
                      <AlertTriangle size={14} className="text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <strong className="font-semibold">Titik Kritis Mutu: </strong>
                        <span>{sop.poin_kritis}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => setViewingSop(sop)}
                      className="text-xs font-semibold text-[#96171B] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye size={13} />
                      <span>Lihat Detail SOP Lengkap</span>
                    </button>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {sop.sumber || 'Dokumen Standar Operasional'}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Modal Detail SOP Lengkap */}
      {viewingSop && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-semibold text-[#96171B]">{viewingSop.kode_sop}</span>
                  <span className="text-slate-300">·</span>
                  <span className="font-medium text-slate-600">Stasiun {viewingSop.divisi}</span>
                  {viewingSop.standar_waktu && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-slate-500 inline-flex items-center gap-1">
                        <Clock size={12} />
                        {viewingSop.standar_waktu}
                      </span>
                    </>
                  )}
                </div>
                <h3 className="font-['Outfit'] text-base sm:text-lg font-bold text-slate-900">
                  {viewingSop.judul_sop}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingSop(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 text-xs text-slate-700 leading-relaxed">
              {viewingSop.tujuan && (
                <div className="space-y-1">
                  <h4 className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <FileText size={14} className="text-[#96171B]" />
                    <span>Tujuan Prosedur</span>
                  </h4>
                  <p className="text-slate-600">{viewingSop.tujuan}</p>
                </div>
              )}

              {viewingSop.alat_bahan && (
                <div className="pt-4 border-t border-slate-100 space-y-1">
                  <h4 className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <Award size={14} className="text-[#96171B]" />
                    <span>Peralatan &amp; Bahan Baku Standar</span>
                  </h4>
                  <p className="text-slate-600">{viewingSop.alat_bahan}</p>
                </div>
              )}

              {viewingSop.langkah && viewingSop.langkah.length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <h4 className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-emerald-600" />
                    <span>Tahapan Langkah Kerja ({viewingSop.langkah.length} Langkah)</span>
                  </h4>
                  <ol className="divide-y divide-slate-100">
                    {viewingSop.langkah.map((step: string, sIdx: number) => (
                      <li key={sIdx} className="py-2.5 flex items-start gap-2.5">
                        <span className="font-mono font-bold text-[#96171B] tabular-nums shrink-0">
                          {sIdx + 1}.
                        </span>
                        <span className="text-slate-700 leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {viewingSop.poin_kritis && (
                <div className="p-3.5 bg-amber-50/70 rounded-lg border border-amber-200/80 text-amber-900">
                  <h4 className="font-semibold mb-1 flex items-center gap-1.5">
                    <AlertTriangle size={14} className="text-amber-700" />
                    <span>Titik Kritis Mutu &amp; Keamanan Pangan (HACCP)</span>
                  </h4>
                  <p>{viewingSop.poin_kritis}</p>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-500">
                {viewingSop.sumber || 'Dokumen Resmi Departemen RnD & Operasional'}
              </span>
              <button
                type="button"
                onClick={() => setViewingSop(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer"
              >
                Tutup Dokumen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
