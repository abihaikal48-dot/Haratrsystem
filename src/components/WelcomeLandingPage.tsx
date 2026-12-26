import React, { useState } from 'react';
import { ArrowRight, Download, CheckCircle2 } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { HaraLogo } from './HaraLogo';
import { GeometricBackdrop } from './ui/GeometricBackdrop';
import { PWAInstallSection } from './PWAInstallSection';
import { SpideyExamAnchor } from './ui/SpideyExamAnchor';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface WelcomeLandingPageProps {
  onProceedToLogin: () => void;
  onOpenPublicExam?: () => void;
}

const CAPABILITIES = [
  {
    index: '01.',
    title: 'Onboarding & Silabus',
    description: 'Penilaian praktik batch kru terstruktur hingga memenuhi standar KKM 70.',
  },
  {
    index: '02.',
    title: 'Evaluasi & OJT 30 Hari',
    description: 'Ujian kompetensi mandiri, pencatatan TNA, dan pemantauan kesiapan kerja.',
  },
  {
    index: '03.',
    title: 'Analitik Seluruh Outlet',
    description: 'Ringkasan performa operasional dan kepatuhan SOP seluruh cabang dalam satu layar.',
  },
];

export const WelcomeLandingPage: React.FC<WelcomeLandingPageProps> = ({
  onProceedToLogin,
  onOpenPublicExam,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const { canInstallNative, isInstalled, justInstalled, isPrompting, install } = usePWAInstall();
  const [mascotFailed, setMascotFailed] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const handleInstallCTA = async () => {
    if (canInstallNative) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        setShowInstallModal(true);
      }
      return;
    }
    setShowInstallModal(true);
  };

  return (
    <div className="min-h-[100dvh] w-full relative flex flex-col justify-between bg-[#F8F9FB] text-[#0F172A] selection:bg-[#96171B] selection:text-white overflow-x-clip">
      <GeometricBackdrop variant="login" />

      {/* Clean Level Top Bar */}
      <header className="relative z-30 w-full border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-[max(0.85rem,env(safe-area-inset-top))] pb-3.5 flex items-center justify-between gap-4">
          <HaraLogo size="sm" variant="full" showSubtitle={false} />
          {onOpenPublicExam && <SpideyExamAnchor onClick={onOpenPublicExam} />}
        </div>
      </header>

      {/* Main Clean Hero Stage */}
      <main className="relative z-20 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-16 sm:pt-20 md:pt-14 pb-10 flex items-center">
        <div className="w-full grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Value Proposition & Action */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="md:col-span-7 space-y-6 text-left"
          >
            <div className="space-y-3.5">
              <p className="text-xs sm:text-sm font-medium text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-[#96171B] font-bold">Hara TROS</span>
                <span aria-hidden="true">·</span>
                <span>Trainer, Onboarding &amp; Operations System</span>
              </p>

              <h1 className="font-['Outfit'] font-black text-[clamp(1.95rem,4.2vw,3.35rem)] leading-[1.09] tracking-tight text-[#0F172A] text-balance max-w-xl">
                Kendali Training &amp; Standar Outlet dalam{' '}
                <span className="text-[#96171B]">Satu Ruang Kerja</span>
              </h1>

              <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-xl">
                Kelola jadwal pelatihan, penilaian praktik batch onboarding kru, hingga laporan kepatuhan SOP seluruh outlet HARA Chicken secara terstruktur dan tersinkronisasi lintas perangkat.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <motion.button
                type="button"
                onClick={onProceedToLogin}
                whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                className="group min-h-[48px] px-7 py-3 rounded-xl bg-[#96171B] hover:bg-[#7A1216] text-white font-bold text-sm tracking-wide shadow-sm inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96171B]"
              >
                <span>Mulai Masuk</span>
                <ArrowRight
                  size={16}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </motion.button>

              {!isInstalled && (
                <button
                  type="button"
                  onClick={handleInstallCTA}
                  disabled={isPrompting}
                  className="min-h-[48px] px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 hover:text-[#96171B] border border-slate-200/90 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Download size={15} className="text-[#96171B]" />
                  <span>{isPrompting ? 'Memproses...' : 'Pasang Aplikasi'}</span>
                </button>
              )}

              {justInstalled && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 size={14} />
                  <span>Aplikasi terpasang</span>
                </span>
              )}
            </div>

            {/* Clean Hairline Capability Row */}
            <div className="pt-6 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 gap-5">
              {CAPABILITIES.map((item, idx) => (
                <motion.div
                  key={item.index}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.32,
                    delay: 0.1 + idx * 0.06,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="space-y-1"
                >
                  <div className="text-xs font-bold text-[#96171B] tabular-nums">
                    {item.index}
                  </div>
                  <h2 className="font-['Outfit'] font-bold text-sm text-[#0F172A]">
                    {item.title}
                  </h2>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {item.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Right Column: Open Unboxed Brand Mascot Floating Freely on Soft Halo */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="md:col-span-5 flex justify-center md:justify-end"
          >
            <div className="relative w-full max-w-[340px] sm:max-w-[400px] flex items-center justify-center py-4">
              <div
                aria-hidden="true"
                className="absolute inset-4 rounded-full blur-3xl opacity-75 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle, rgba(150,23,27,0.12) 0%, rgba(212,139,30,0.12) 48%, rgba(248,249,251,0) 75%)',
                }}
              />
              {!mascotFailed ? (
                <motion.img
                  src="/assets/mascot/hara_pose_highfive_clean.webp"
                  alt="Maskot HARA Chicken berseragam logo resmi melakukan tos semangat"
                  referrerPolicy="no-referrer"
                  onError={() => setMascotFailed(true)}
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { y: [0, -8, 0] }
                  }
                  transition={
                    prefersReducedMotion
                      ? undefined
                      : { duration: 4.4, repeat: Infinity, ease: 'easeInOut' }
                  }
                  className="relative z-10 w-[88%] max-w-[330px] h-auto object-contain drop-shadow-[0_18px_28px_rgba(15,23,42,0.14)] select-none"
                  draggable={false}
                />
              ) : (
                <div className="py-12 flex flex-col items-center text-center gap-3">
                  <HaraLogo size="lg" variant="icon" showSubtitle={false} />
                  <p className="font-['Outfit'] font-bold text-base text-slate-800">
                    Hara TROS
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </main>

      {/* Quiet Safe-Area Aware Footer */}
      <footer className="relative z-10 w-full border-t border-slate-200/60 bg-white/50">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>© 2026 HARA Chicken Indonesia · Hara TROS</span>
          <span>Kantor Lempongsari · Yogyakarta</span>
        </div>
      </footer>

      <PWAInstallSection
        autoOpenOnFirstVisit={false}
        forceOpen={showInstallModal}
        onClose={() => setShowInstallModal(false)}
      />
    </div>
  );
};
