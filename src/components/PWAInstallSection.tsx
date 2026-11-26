import React, { useState } from 'react';
import {
  Download,
  Smartphone,
  Laptop,
  Share,
  PlusSquare,
  MoreVertical,
  CheckCircle2,
  X,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePWAInstall, PWAPlatform } from '../hooks/usePWAInstall';

export const PWAInstallSection: React.FC = () => {
  const {
    canInstallNative,
    isInstalled,
    justInstalled,
    isPrompting,
    install,
    platform,
    isIOS,
    isInAppBrowser,
  } = usePWAInstall();

  const [showGuideModal, setShowGuideModal] = useState(false);
  const [selectedGuideTab, setSelectedGuideTab] = useState<PWAPlatform>(platform);

  // Already running inside installed standalone app — stay completely invisible
  if (isInstalled && !justInstalled) {
    return null;
  }

  // Brief confirmation right after completing a 1-click install from browser
  if (justInstalled) {
    return (
      <div className="pt-4 border-t border-slate-100">
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-900">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold leading-snug">
              Aplikasi Hara TROS berhasil terpasang
            </div>
            <p className="text-[11px] text-emerald-800/90 mt-0.5 leading-snug">
              Buka langsung dari ikon <strong>Hara TROS</strong> di layar utama perangkat Anda.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handlePrimaryClick = async () => {
    if (canInstallNative) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        setSelectedGuideTab(platform);
        setShowGuideModal(true);
      }
      return;
    }

    setSelectedGuideTab(platform);
    setShowGuideModal(true);
  };

  const subtitleText = canInstallNative
    ? 'Pasang 1-klik ke layar utama HP atau Laptop'
    : isIOS
      ? 'Tambahkan ke layar utama iPhone / iPad (Safari)'
      : 'Buka langsung seperti aplikasi tanpa browser';

  const actionLabel = canInstallNative ? 'Install' : 'Panduan';

  return (
    <>
      <div className="pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={handlePrimaryClick}
          disabled={isPrompting}
          className="w-full min-h-[52px] px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-red-50/70 active:scale-[0.99] border border-slate-200 hover:border-[#96171B]/35 transition-all flex items-center justify-between gap-3 text-left cursor-pointer group disabled:opacity-60"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="Ikon Aplikasi Hara TROS"
              width={40}
              height={40}
              className="w-10 h-10 rounded-xl shrink-0 shadow-xs border border-[#96171B]/20 object-cover"
            />
            <div className="min-w-0">
              <div className="text-xs sm:text-[13px] font-bold text-slate-900 group-hover:text-[#96171B] transition-colors truncate">
                Install Aplikasi Hara TROS
              </div>
              <div className="text-[11px] text-slate-500 leading-tight truncate mt-0.5">
                {subtitleText}
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 group-hover:border-[#96171B]/40 group-hover:text-[#96171B] text-slate-700 text-xs font-bold shrink-0 shadow-2xs transition-colors">
            {canInstallNative ? (
              <Download size={14} className="text-[#96171B]" />
            ) : (
              <Smartphone size={14} className="text-[#96171B]" />
            )}
            <span>{isPrompting ? 'Memproses...' : actionLabel}</span>
            <ChevronRight size={13} className="text-slate-400 group-hover:text-[#96171B] transition-colors" />
          </div>
        </button>
      </div>

      {/* Guided Install Modal (Bottom Sheet on Mobile, Centered Dialog on Desktop) */}
      <AnimatePresence>
        {showGuideModal && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setShowGuideModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl w-full sm:max-w-md text-[#0F172A] shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
            >
              {/* Mobile Drag Handle */}
              <div className="sm:hidden pt-3 pb-1 flex justify-center">
                <div className="w-10 h-1.5 rounded-full bg-slate-300" />
              </div>

              {/* Header */}
              <div className="px-5 pt-3 sm:pt-5 pb-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src="/pwa-192x192.png"
                    alt="Ikon Aplikasi Hara TROS"
                    width={40}
                    height={40}
                    className="w-10 h-10 rounded-xl shrink-0 shadow-xs border border-[#96171B]/20 object-cover"
                  />
                  <div className="min-w-0">
                    <h3 className="font-['Outfit'] font-bold text-base text-[#0F172A] leading-tight">
                      Install Hara TROS ke Perangkat
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Buka sistem langsung dari ikon di layar utama
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label="Tutup panduan install"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Body */}
              <div className="p-5 space-y-4 overflow-y-auto">
                {/* In-app browser warning */}
                {isInAppBrowser && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs leading-relaxed flex items-start gap-2.5">
                    <ExternalLink size={15} className="text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <strong>Buka di Browser Utama dulu:</strong> Anda sedang membuka tautan di dalam aplikasi (WhatsApp/Instagram). Ketuk menu titik tiga lalu pilih{' '}
                      <strong>Buka di {isIOS ? 'Safari' : 'Chrome'}</strong> agar bisa di-install.
                    </div>
                  </div>
                )}

                {/* Platform Switcher Tabs */}
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200/70">
                  {(
                    [
                      { id: 'ios' as PWAPlatform, label: 'iPhone / iPad', icon: Smartphone },
                      { id: 'android' as PWAPlatform, label: 'Android', icon: Smartphone },
                      { id: 'desktop' as PWAPlatform, label: 'Laptop / PC', icon: Laptop },
                    ]
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = selectedGuideTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSelectedGuideTab(tab.id)}
                        className={`min-h-[40px] px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          active
                            ? 'bg-white text-[#96171B] shadow-xs border border-slate-200/80'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Icon size={13} />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Step-by-step Instructions */}
                {selectedGuideTab === 'ios' && (
                  <ol className="space-y-3 text-xs text-slate-700">
                    <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="w-6 h-6 rounded-lg bg-[#96171B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        1
                      </span>
                      <div className="leading-relaxed">
                        Pastikan halaman login ini dibuka melalui browser <strong>Safari</strong> di iPhone atau iPad Anda.
                      </div>
                    </li>
                    <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="w-6 h-6 rounded-lg bg-[#96171B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        2
                      </span>
                      <div className="leading-relaxed">
                        Ketuk tombol{' '}
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-slate-200 font-bold text-slate-900 align-middle">
                          <Share size={12} className="text-[#96171B]" />
                          Bagikan
                        </span>{' '}
                        di bagian bawah (atau pojok kanan atas di iPad).
                      </div>
                    </li>
                    <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="w-6 h-6 rounded-lg bg-[#96171B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        3
                      </span>
                      <div className="leading-relaxed">
                        Geser daftar menu lalu ketuk{' '}
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-slate-200 font-bold text-slate-900 align-middle">
                          <PlusSquare size={12} className="text-[#96171B]" />
                          Tambah ke Layar Utama
                        </span>
                        .
                      </div>
                    </li>
                    <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="w-6 h-6 rounded-lg bg-[#96171B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        4
                      </span>
                      <div className="leading-relaxed">
                        Pastikan nama aplikasi <strong>Hara TROS</strong>, lalu ketuk <strong>Tambah</strong> di pojok kanan atas.
                      </div>
                    </li>
                  </ol>
                )}

                {selectedGuideTab === 'android' && (
                  <ol className="space-y-3 text-xs text-slate-700">
                    <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="w-6 h-6 rounded-lg bg-[#96171B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        1
                      </span>
                      <div className="leading-relaxed">
                        Pastikan halaman ini dibuka menggunakan <strong>Google Chrome</strong> atau <strong>Microsoft Edge</strong>.
                      </div>
                    </li>
                    <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="w-6 h-6 rounded-lg bg-[#96171B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        2
                      </span>
                      <div className="leading-relaxed">
                        Ketuk ikon{' '}
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white border border-slate-200 font-bold text-slate-900 align-middle">
                          <MoreVertical size={12} className="text-[#96171B]" />
                          Menu
                        </span>{' '}
                        di pojok kanan atas browser.
                      </div>
                    </li>
                    <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="w-6 h-6 rounded-lg bg-[#96171B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        3
                      </span>
                      <div className="leading-relaxed">
                        Pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>, lalu konfirmasi <strong>Instal</strong>.
                      </div>
                    </li>
                  </ol>
                )}

                {selectedGuideTab === 'desktop' && (
                  <ol className="space-y-3 text-xs text-slate-700">
                    <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="w-6 h-6 rounded-lg bg-[#96171B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        1
                      </span>
                      <div className="leading-relaxed">
                        Buka halaman login ini menggunakan <strong>Google Chrome</strong> atau <strong>Microsoft Edge</strong>.
                      </div>
                    </li>
                    <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="w-6 h-6 rounded-lg bg-[#96171B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        2
                      </span>
                      <div className="leading-relaxed">
                        Klik ikon{' '}
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-slate-200 font-bold text-slate-900 align-middle">
                          <Download size={12} className="text-[#96171B]" />
                          Instal
                        </span>{' '}
                        di sisi kanan bilah alamat, atau buka menu <strong>⋮ → Simpan dan bagikan → Instal halaman sebagai aplikasi</strong>.
                      </div>
                    </li>
                    <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="w-6 h-6 rounded-lg bg-[#96171B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        3
                      </span>
                      <div className="leading-relaxed">
                        Klik <strong>Instal</strong>. Ikon <strong>Hara TROS</strong> akan langsung tersedia di Desktop / Start Menu / Launchpad Anda.
                      </div>
                    </li>
                  </ol>
                )}
              </div>

              {/* Footer Action */}
              <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/70">
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="w-full min-h-[48px] rounded-xl bg-[#96171B] hover:bg-[#7A1216] text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  Mengerti & Tutup
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
