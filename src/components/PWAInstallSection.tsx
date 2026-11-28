import React, { useState, useEffect } from 'react';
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
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePWAInstall, PWAPlatform } from '../hooks/usePWAInstall';

const FIRST_VISIT_KEY = 'hara_tros_pwa_popup_seen_v1';

interface PWAInstallSectionProps {
  /** Automatically show install popup on first web visit (when not already installed) */
  autoOpenOnFirstVisit?: boolean;
  /** Controlled open trigger from a subtle link (e.g. footer) */
  forceOpen?: boolean;
  onClose?: () => void;
}

export const PWAInstallSection: React.FC<PWAInstallSectionProps> = ({
  autoOpenOnFirstVisit = false,
  forceOpen = false,
  onClose,
}) => {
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

  const [isOpen, setIsOpen] = useState(false);
  const [showManualSteps, setShowManualSteps] = useState(false);
  const [selectedGuideTab, setSelectedGuideTab] = useState<PWAPlatform>(platform);

  // First-open automatic popup (only when explicitly enabled)
  useEffect(() => {
    if (!autoOpenOnFirstVisit || isInstalled) return;
    try {
      const alreadySeen = localStorage.getItem(FIRST_VISIT_KEY);
      if (!alreadySeen) {
        const timer = setTimeout(() => {
          setSelectedGuideTab(platform);
          setShowManualSteps(!canInstallNative && isIOS);
          setIsOpen(true);
        }, 550);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignore storage access errors in private browsing
    }
  }, [autoOpenOnFirstVisit, isInstalled, platform, canInstallNative, isIOS]);

  // Support manual open from LoginPage / WelcomeLandingPage CTA
  useEffect(() => {
    if (forceOpen && !isInstalled) {
      setSelectedGuideTab(platform);
      setShowManualSteps(!canInstallNative);
      setIsOpen(true);
    }
  }, [forceOpen, isInstalled, platform, canInstallNative]);

  const handleClose = () => {
    setIsOpen(false);
    setShowManualSteps(false);
    try {
      localStorage.setItem(FIRST_VISIT_KEY, '1');
    } catch {
      // Ignore
    }
    onClose?.();
  };

  const handlePrimaryInstall = async () => {
    if (canInstallNative) {
      const outcome = await install();
      if (outcome === 'accepted') {
        try {
          localStorage.setItem(FIRST_VISIT_KEY, '1');
        } catch {
          // Ignore
        }
        return;
      }
      if (outcome === 'unavailable') {
        setSelectedGuideTab(platform);
        setShowManualSteps(true);
      }
      return;
    }

    setSelectedGuideTab(platform);
    setShowManualSteps(true);
  };

  // Already running as installed standalone app
  if (isInstalled && !justInstalled) {
    return null;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/45 backdrop-blur-xs"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl w-full sm:max-w-[400px] text-[#0F172A] shadow-2xl overflow-hidden max-h-[88dvh] flex flex-col"
          >
            {/* Mobile Drag Indicator */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1 rounded-full bg-slate-300" />
            </div>

            {justInstalled ? (
              <div className="p-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 size={24} />
                </div>
                <div className="space-y-1">
                  <h3 className="font-['Outfit'] font-bold text-base text-slate-900">
                    Hara TROS Berhasil Terpasang
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Anda kini dapat membuka <strong>Hara TROS</strong> langsung dari layar utama perangkat.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-2.5 rounded-xl bg-[#96171B] hover:bg-[#7A1216] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Lanjut Masuk
                </button>
              </div>
            ) : (
              <>
                {/* Header */}
                <div className="px-5 pt-4 sm:pt-5 pb-3.5 border-b border-slate-100 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src="/pwa-192x192.png"
                      alt="Ikon Hara TROS"
                      width={44}
                      height={44}
                      className="w-11 h-11 rounded-xl shrink-0 shadow-xs border border-slate-200 bg-white object-contain p-0.5"
                    />
                    <div className="min-w-0">
                      <h3 className="font-['Outfit'] font-bold text-base text-slate-900 leading-tight">
                        Pasang Aplikasi Hara TROS
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Akses lebih cepat langsung dari layar utama
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                    aria-label="Tutup popup install"
                  >
                    <X size={17} />
                  </button>
                </div>

                {/* Body */}
                <div className="px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4 overflow-y-auto">
                  {isInAppBrowser && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs leading-relaxed flex items-start gap-2">
                      <ExternalLink size={14} className="text-amber-700 shrink-0 mt-0.5" />
                      <span>
                        Buka tautan ini di <strong>{isIOS ? 'Safari' : 'Chrome'}</strong> (menu titik tiga → Buka di Browser) agar tombol install aktif.
                      </span>
                    </div>
                  )}

                  {!showManualSteps ? (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Install <strong>Hara TROS</strong> ke HP atau laptop Anda agar bisa dibuka layar penuh tanpa perlu mengetik alamat web berulang kali.
                      </p>

                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handlePrimaryInstall}
                          disabled={isPrompting}
                          className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#96171B] hover:bg-[#7A1216] disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
                        >
                          <Download size={14} />
                          <span>
                            {isPrompting
                              ? 'Memproses...'
                              : canInstallNative
                                ? 'Install Sekarang'
                                : 'Lihat Cara Install'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={handleClose}
                          className="sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Nanti Saja
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {/* Platform Tabs */}
                      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/70">
                        {(
                          [
                            { id: 'ios' as PWAPlatform, label: 'iPhone', icon: Smartphone },
                            { id: 'android' as PWAPlatform, label: 'Android', icon: Smartphone },
                            { id: 'desktop' as PWAPlatform, label: 'Laptop', icon: Laptop },
                          ]
                        ).map((tab) => {
                          const Icon = tab.icon;
                          const active = selectedGuideTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setSelectedGuideTab(tab.id)}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                                active
                                  ? 'bg-white text-[#96171B] shadow-2xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              <Icon size={12} />
                              <span>{tab.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {selectedGuideTab === 'ios' && (
                        <ol className="space-y-2 text-xs text-slate-700">
                          <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                            <span className="w-5 h-5 rounded-md bg-[#96171B] text-white font-bold text-[11px] flex items-center justify-center shrink-0">1</span>
                            <span>Buka web ini di <strong>Safari</strong>, lalu ketuk ikon <Share size={12} className="inline text-[#96171B]" /> <strong>Bagikan</strong>.</span>
                          </li>
                          <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                            <span className="w-5 h-5 rounded-md bg-[#96171B] text-white font-bold text-[11px] flex items-center justify-center shrink-0">2</span>
                            <span>Pilih <PlusSquare size={12} className="inline text-[#96171B]" /> <strong>Tambah ke Layar Utama</strong>, lalu ketuk <strong>Tambah</strong>.</span>
                          </li>
                        </ol>
                      )}

                      {selectedGuideTab === 'android' && (
                        <ol className="space-y-2 text-xs text-slate-700">
                          <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                            <span className="w-5 h-5 rounded-md bg-[#96171B] text-white font-bold text-[11px] flex items-center justify-center shrink-0">1</span>
                            <span>Buka di <strong>Chrome</strong>, lalu ketuk ikon <MoreVertical size={12} className="inline text-[#96171B]" /> di pojok kanan atas.</span>
                          </li>
                          <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                            <span className="w-5 h-5 rounded-md bg-[#96171B] text-white font-bold text-[11px] flex items-center justify-center shrink-0">2</span>
                            <span>Pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.</span>
                          </li>
                        </ol>
                      )}

                      {selectedGuideTab === 'desktop' && (
                        <ol className="space-y-2 text-xs text-slate-700">
                          <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                            <span className="w-5 h-5 rounded-md bg-[#96171B] text-white font-bold text-[11px] flex items-center justify-center shrink-0">1</span>
                            <span>Buka di <strong>Chrome / Edge</strong>, lalu klik ikon <Download size={12} className="inline text-[#96171B]" /> di kanan bilah alamat.</span>
                          </li>
                          <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                            <span className="w-5 h-5 rounded-md bg-[#96171B] text-white font-bold text-[11px] flex items-center justify-center shrink-0">2</span>
                            <span>Klik <strong>Instal</strong> agar ikon <strong>Hara TROS</strong> muncul di Desktop.</span>
                          </li>
                        </ol>
                      )}

                      <button
                        type="button"
                        onClick={handleClose}
                        className="w-full min-h-[42px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        Mengerti &amp; Lanjut Login
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
