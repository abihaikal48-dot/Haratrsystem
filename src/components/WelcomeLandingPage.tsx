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
    <div className="min-h-[100dvh] w-full relative flex flex-col justify-between bg-[#faf6f1] text-[#1f1a17] selection:bg-[#7a2426]/15 selection:text-[#1f1a17] overflow-x-clip">
      <GeometricBackdrop variant="login" />

      {/* Clean Level Top Bar */}
      <header className="relative z-30 w-full border-b border-black/8 bg-white/85 backdrop-blur-md">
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
              <p className="text-xs sm:text-sm font-medium text-[#5c534c] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-[#7a2426] font-semibold">Hara TROS</span>
                <span aria-hidden="true">·</span>
                <span>Trainer, Onboarding &amp; Operations System</span>
              </p>

              <h1 className="font-bold text-[clamp(1.95rem,4.2vw,3.25rem)] leading-[1.1] tracking-tight text-[#1f1a17] text-balance max-w-xl">
                Kendali Training &amp; Standar Outlet dalam{' '}
                <span className="text-[#7a2426]">Satu Ruang Kerja</span>
              </h1>

              <p className="text-sm sm:text-[15px] text-[#5c534c] leading-relaxed max-w-xl">
                Kelola jadwal pelatihan, penilaian praktik batch onboarding kru, hingga laporan kepatuhan SOP seluruh outlet HARA Chicken secara terstruktur dan tersinkronisasi lintas perangkat.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <motion.button
                type="button"
                onClick={onProceedToLogin}
                whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                className="group min-h-[48px] px-7 py-3 rounded-xl bg-[#7a2426] hover:bg-[#631c1e] text-white font-semibold text-sm inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7a2426]"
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
                  className="min-h-[48px] px-5 py-3 rounded-xl bg-white hover:bg-[#f4eee6] text-[#1f1a17] hover:text-[#7a2426] border border-black/10 font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Download size={15} className="text-[#7a2426]" />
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
            <div className="pt-6 border-t border-black/8 grid grid-cols-1 sm:grid-cols-3 gap-5">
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
                  <div className="text-xs font-semibold text-[#7a2426] tabular-nums">
                    {item.index}
                  </div>
                  <h2 className="font-semibold text-sm text-[#1f1a17]">
                    {item.title}
                  </h2>
                  <p className="text-xs text-[#5c534c] leading-relaxed">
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
                className="absolute inset-4 rounded-full blur-3xl opacity-70 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle, rgba(122,36,38,0.10) 0%, rgba(184,134,45,0.09) 48%, rgba(250,246,241,0) 75%)',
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
                  <p className="font-bold text-base text-[#1f1f1f]">
                    Hara TROS
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </main>

      {/* Quiet Safe-Area Aware Footer */}
      <footer className="relative z-10 w-full border-t border-black/8 bg-white/55">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-wrap items-center justify-between gap-2 text-xs text-[#837971]">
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
