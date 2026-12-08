import React, { useState, useEffect } from 'react';
import {
  Lock,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  HelpCircle,
  AlertCircle,
  X,
  AlertTriangle,
  CheckCircle2,
  Key,
  Headphones,
  Download,
} from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { AppUser, Division } from '../types';
import { db } from '../lib/storage';
import {
  signInWithSupabaseAuth,
  changePasswordWithSupabaseAuth,
} from '../lib/supabase';
import { HaraLogo } from './HaraLogo';
import { GeometricBackdrop } from './ui/GeometricBackdrop';
import { PWAInstallSection } from './PWAInstallSection';
import { SpideyExamAnchor } from './ui/SpideyExamAnchor';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface LoginPageProps {
  onLoginSuccess: (user: AppUser) => void;
  onOpenPublicExam?: () => void;
  onStartDirectKruExam?: (params: {
    outletCode: string;
    namaKru: string;
    divisi: 'Semua' | Division;
  }) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  onOpenPublicExam,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const {
    canInstallNative,
    isInstalled,
    justInstalled,
    isPrompting,
    install,
  } = usePWAInstall();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isCapsLockOn, setIsCapsLockOn] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [offlineMode, setOfflineMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [leftMascotFailed, setLeftMascotFailed] = useState(false);
  const [rightMascotFailed, setRightMascotFailed] = useState(false);
  const [mobileBgFailed, setMobileBgFailed] = useState(false);

  // Modals
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [changePassForm, setChangePassForm] = useState({
    identifier: '',
    oldPass: '',
    newPass: '',
    confirmPass: '',
  });
  const [changePassStatus, setChangePassStatus] = useState<{
    type: 'idle' | 'success' | 'error';
    message: string;
  }>({
    type: 'idle',
    message: '',
  });

  useEffect(() => {
    localStorage.removeItem('hara_auth_failed_attempts');
    localStorage.removeItem('hara_auth_lockout_until');
    const saved = localStorage.getItem('hara_saved_login_email');
    if (saved) {
      setEmail(saved);
      setRememberMe(true);
    }
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setIsCapsLockOn(Boolean(e.getModifierState && e.getModifierState('CapsLock')));
  };

  const handleInstallAction = async () => {
    if (canInstallNative) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        setShowInstallModal(true);
      }
      return;
    }
    setShowInstallModal(true);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const inputEmail = email.trim().toLowerCase();
    const inputPass = password.trim();

    if (!inputEmail || !inputPass) {
      setErrorMsg('Mohon masukkan email atau username serta kata sandi Anda.');
      return;
    }

    setIsSubmitting(true);

    if (rememberMe) {
      localStorage.setItem('hara_saved_login_email', inputEmail);
    } else {
      localStorage.removeItem('hara_saved_login_email');
    }

    try {
      const result = await signInWithSupabaseAuth(inputEmail, inputPass, {
        forceOffline: offlineMode,
      });
      if (result.success && result.user) {
        const loggedInUser: AppUser = {
          id: result.user.id,
          nama: result.user.nama,
          email: result.user.email,
          role: result.user.role as any,
          kode_outlet: result.user.kode_outlet || 'Kantor Lempongsari',
          status_aktif: result.user.status_aktif || 'Aktif',
          created_at: result.user.created_at,
        };

        localStorage.removeItem(`hara_user_pass_${loggedInUser.id}`);
        const existingUsers = db.getTable<AppUser>('app_users');
        if (
          !existingUsers.some(
            (u) =>
              u.id === loggedInUser.id ||
              u.email.toLowerCase() === loggedInUser.email.toLowerCase()
          )
        ) {
          db.setDirectLocalOnly('app_users', [...existingUsers, loggedInUser]);
        }

        db.setCurrentUser(loggedInUser);
        db.addLog(
          'UBAH',
          'Autentikasi',
          `Pengguna ${loggedInUser.nama} (${loggedInUser.role}) masuk via ${result.authProvider || 'Supabase'}.`
        );
        onLoginSuccess(loggedInUser);
        setIsSubmitting(false);
        return;
      }

      setErrorMsg(
        result.message ||
          'Email/username atau kata sandi tidak sesuai. Silakan periksa kembali.'
      );
    } catch {
      setErrorMsg(
        'Gagal menghubungi server autentikasi. Periksa koneksi internet Anda lalu coba lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full relative flex flex-col justify-between bg-[#F8F9FB] text-[#0F172A] selection:bg-[#96171B] selection:text-white overflow-x-clip">
      <GeometricBackdrop variant="login" />

      {/* Clean Level Top Bar — Logo & Portal Ujian Kru 100% Sejajar */}
      <header className="relative z-30 w-full border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-[max(0.85rem,env(safe-area-inset-top))] pb-3.5 flex items-center justify-between gap-4">
          <HaraLogo size="sm" variant="full" showSubtitle={false} />
          {onOpenPublicExam && <SpideyExamAnchor onClick={onOpenPublicExam} />}
        </div>
      </header>

      {/* Main Stage: Centered Login Card with Solo Boy (Left) & Solo Girl (Right) Leaning Flush Against Its Sides */}
      <main className="relative z-20 flex-1 w-full max-w-6xl mx-auto flex flex-col items-center justify-center px-4 sm:px-6 pt-16 sm:pt-20 md:pt-14 pb-10">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
          className="w-full flex items-end justify-center will-change-transform"
        >
          {/* Left Solo Mascot — Boy Leaning Against Left Side of Login Card (sm+) */}
          {!leftMascotFailed && (
            <motion.div
              aria-hidden="true"
              initial={prefersReducedMotion ? false : { opacity: 0, x: -16, scale: 0.96 }}
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, x: 0, scale: 1, rotate: [0, 1.1, 0] }
              }
              transition={
                prefersReducedMotion
                  ? undefined
                  : {
                      opacity: { duration: 0.45, delay: 0.14 },
                      x: { duration: 0.5, delay: 0.14, ease: [0.22, 1, 0.36, 1] },
                      scale: { duration: 0.5, delay: 0.14, ease: [0.22, 1, 0.36, 1] },
                      rotate: {
                        duration: 5.4,
                        delay: 0.65,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      },
                    }
              }
              style={{ transformOrigin: 'bottom right' }}
              className="hidden sm:flex flex-col items-center justify-end shrink-0 relative z-30 -mr-[5px] md:-mr-[6px] lg:-mr-[7px] pb-1 pointer-events-none select-none"
            >
              <img
                src="/assets/mascot/hara_boy_lean_left_clean.png"
                alt="Maskot cowok HARA Chicken bersandar santai di sisi kiri kotak login"
                referrerPolicy="no-referrer"
                onError={() => setLeftMascotFailed(true)}
                className="h-[224px] md:h-[276px] lg:h-[328px] xl:h-[364px] w-auto object-contain drop-shadow-[0_14px_20px_rgba(15,23,42,0.12)]"
                draggable={false}
              />
              <div className="w-20 md:w-24 lg:w-28 h-2.5 -mt-1.5 rounded-full bg-slate-900/10 blur-[4px]" />
            </motion.div>
          )}

          {/* Centered Standalone Login Card */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.48, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 w-full max-w-[390px] sm:w-[348px] md:w-[372px] lg:w-[392px] xl:w-[404px] shrink-0 bg-white rounded-2xl border border-slate-200/90 shadow-[0_22px_56px_-24px_rgba(15,23,42,0.14)] overflow-hidden will-change-transform"
          >
            <div className="h-1 w-full bg-gradient-to-r from-[#96171B] via-[#B91C1C] to-[#D48B1E]" />

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="p-6 sm:p-7 md:p-8 space-y-5"
            >
              {/* Heading */}
              <div className="text-center space-y-1">
                <h1 className="font-['Outfit'] font-black text-xl sm:text-2xl text-[#0F172A] tracking-tight">
                  Masuk ke Hara TROS
                </h1>
                <p className="text-xs text-slate-500">
                  Gunakan akun resmi Trainer, Supervisor, atau HQ HARA Chicken.
                </p>
              </div>

              {/* Credentials Form */}
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5"
                  >
                    <Mail size={13} className="text-slate-400" />
                    <span>Email atau Username</span>
                  </label>
                  <input
                    id="login-email"
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Email / username (mis. haikal / onboard)"
                    disabled={isSubmitting}
                    className="w-full bg-slate-50/90 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/15 focus:bg-white transition-all font-medium disabled:opacity-50"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                    >
                      <Lock size={13} className="text-slate-400" />
                      <span>Kata Sandi</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowChangePasswordModal(true)}
                      className="text-[11px] text-slate-500 hover:text-[#96171B] font-semibold transition-colors cursor-pointer"
                    >
                      Ubah kata sandi?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Masukkan kata sandi"
                      disabled={isSubmitting}
                      className="w-full bg-slate-50/90 border border-slate-200 rounded-xl px-3.5 py-2.5 pr-11 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/15 focus:bg-white transition-all font-medium disabled:opacity-50"
                      autoComplete="current-password"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer p-1"
                      aria-label={
                        showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'
                      }
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  {isCapsLockOn && (
                    <div className="text-[11px] text-amber-600 mt-1.5 flex items-center gap-1 font-medium">
                      <AlertTriangle size={12} />
                      <span>Caps Lock sedang aktif</span>
                    </div>
                  )}
                </div>

                {/* Remember Me, Offline Mode & Help */}
                <div className="space-y-2 pt-0.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-600 select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-slate-300 text-[#96171B] focus:ring-[#96171B]"
                      />
                      <span>Ingat akun ini</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => setShowHelpModal(true)}
                      className="text-slate-500 hover:text-[#96171B] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <HelpCircle size={13} className="text-[#96171B]" />
                      <span>Bantuan</span>
                    </button>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 select-none">
                    <input
                      type="checkbox"
                      checked={offlineMode}
                      onChange={(e) => setOfflineMode(e.target.checked)}
                      className="rounded border-slate-300 text-[#96171B] focus:ring-[#96171B]"
                    />
                    <span>Mode Offline (verifikasi lokal di perangkat)</span>
                  </label>
                </div>

                {errorMsg && (
                  <motion.div
                    initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2"
                  >
                    <AlertCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{errorMsg}</span>
                  </motion.div>
                )}

                <motion.button
                  type="submit"
                  disabled={isSubmitting}
                  whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                  className="group w-full min-h-[46px] py-2.5 rounded-xl bg-[#96171B] hover:bg-[#7A1216] disabled:opacity-60 text-white font-bold text-sm tracking-wide shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Memverifikasi...</span>
                    </>
                  ) : (
                    <>
                      <span>Masuk</span>
                      <ArrowRight
                        size={15}
                        className="transition-transform duration-200 group-hover:translate-x-1"
                      />
                    </>
                  )}
                </motion.button>
              </form>

              {/* Consolidated PWA Install CTA */}
              {(!isInstalled || justInstalled) && (
                <div className="pt-4 border-t border-slate-100">
                  {justInstalled ? (
                    <div className="flex items-center justify-center gap-2 py-2 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 size={15} />
                      <span>Hara TROS berhasil dipasang di perangkat ini</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleInstallAction}
                      disabled={isPrompting}
                      className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-slate-50 hover:bg-red-50/60 text-slate-700 hover:text-[#96171B] border border-slate-200/85 hover:border-red-200/80 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Download size={14} className="text-[#96171B]" />
                      <span>
                        {isPrompting
                          ? 'Menyiapkan instalasi...'
                          : canInstallNative
                            ? 'Install Aplikasi Hara TROS'
                            : 'Pasang Aplikasi ke Perangkat'}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>

          {/* Right Solo Mascot — Girl Leaning Against Right Side of Login Card (sm+) */}
          {!rightMascotFailed && (
            <motion.div
              aria-hidden="true"
              initial={prefersReducedMotion ? false : { opacity: 0, x: 16, scale: 0.96 }}
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, x: 0, scale: 1, rotate: [0, -1.1, 0] }
              }
              transition={
                prefersReducedMotion
                  ? undefined
                  : {
                      opacity: { duration: 0.45, delay: 0.18 },
                      x: { duration: 0.5, delay: 0.18, ease: [0.22, 1, 0.36, 1] },
                      scale: { duration: 0.5, delay: 0.18, ease: [0.22, 1, 0.36, 1] },
                      rotate: {
                        duration: 5.4,
                        delay: 0.7,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      },
                    }
              }
              style={{ transformOrigin: 'bottom left' }}
              className="hidden sm:flex flex-col items-center justify-end shrink-0 relative z-30 -ml-[5px] md:-ml-[6px] lg:-ml-[7px] pb-1 pointer-events-none select-none"
            >
              <img
                src="/assets/mascot/hara_girl_lean_right_clean.png"
                alt="Maskot cewek HARA Chicken bersandar santai di sisi kanan kotak login"
                referrerPolicy="no-referrer"
                onError={() => setRightMascotFailed(true)}
                className="h-[224px] md:h-[276px] lg:h-[328px] xl:h-[364px] w-auto object-contain drop-shadow-[0_14px_20px_rgba(15,23,42,0.12)]"
                draggable={false}
              />
              <div className="w-20 md:w-24 lg:w-28 h-2.5 -mt-1.5 rounded-full bg-slate-900/10 blur-[4px]" />
            </motion.div>
          )}
        </motion.div>

        {/* Narrow Mobile (< sm): Both Solo Boy (Left) & Solo Girl (Right) Crisp & Symmetrical Below Card */}
        {!mobileBgFailed && (
          <motion.div
            aria-hidden="true"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="sm:hidden w-full max-w-[390px] flex items-end justify-center gap-8 pt-4 pointer-events-none select-none"
          >
            <div className="flex flex-col items-center">
              <img
                src="/assets/mascot/hara_boy_lean_left_clean.png"
                alt="Maskot cowok HARA Chicken"
                referrerPolicy="no-referrer"
                onError={() => setMobileBgFailed(true)}
                className="h-32 w-auto object-contain drop-shadow-[0_10px_16px_rgba(15,23,42,0.11)]"
                draggable={false}
              />
              <div className="w-16 h-2 -mt-1 rounded-full bg-slate-900/10 blur-[3px]" />
            </div>
            <div className="flex flex-col items-center">
              <img
                src="/assets/mascot/hara_girl_lean_right_clean.png"
                alt="Maskot cewek HARA Chicken"
                referrerPolicy="no-referrer"
                onError={() => setMobileBgFailed(true)}
                className="h-32 w-auto object-contain drop-shadow-[0_10px_16px_rgba(15,23,42,0.11)]"
                draggable={false}
              />
              <div className="w-16 h-2 -mt-1 rounded-full bg-slate-900/10 blur-[3px]" />
            </div>
          </motion.div>
        )}
      </main>

      {/* Quiet Safe-Area Aware Footer */}
      <footer className="relative z-20 w-full border-t border-slate-200/60 bg-white/70 backdrop-blur-xs">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-400">
          <span>© 2026 HARA Chicken Indonesia · Hara TROS</span>
          <span>Kantor Lempongsari · Yogyakarta</span>
        </div>
      </footer>

      {/* On-Demand PWA Install Guide Modal */}
      <PWAInstallSection
        autoOpenOnFirstVisit={false}
        forceOpen={showInstallModal}
        onClose={() => setShowInstallModal(false)}
      />

      {/* Help Modal */}
      <AnimatePresence>
        {showHelpModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setShowHelpModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full text-[#0F172A] space-y-4 shadow-2xl max-h-[85dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Headphones size={17} className="text-[#96171B]" />
                  <h3 className="font-['Outfit'] font-bold text-base text-[#0F172A]">
                    Bantuan Akses Hara TROS
                  </h3>
                </div>
                <button
                  onClick={() => setShowHelpModal(false)}
                  className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label="Tutup modal"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
                <p>
                  Gunakan akun resmi{' '}
                  <strong>Trainer, Area Supervisor, Kepala Outlet, RnD, atau Admin HQ</strong>{' '}
                  HARA Chicken.
                </p>

                <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl space-y-1.5">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-[#96171B]" />
                    <span>Informasi Penting</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600">
                    <li>
                      Semua data tersinkronisasi otomatis antar perangkat (HP, Tablet,
                      Laptop).
                    </li>
                    <li>
                      Peserta ujian kru dapat langsung mengakses tes melalui{' '}
                      <strong>Portal Ujian Kru</strong> di kanan atas tanpa login.
                    </li>
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-red-50/70 border border-red-200 space-y-1">
                  <div className="font-bold text-[#96171B]">
                    Lupa Sandi atau Butuh Akun Baru?
                  </div>
                  <p className="text-slate-700 text-[11px] leading-relaxed">
                    Hubungi <strong>Admin HQ / Tim Training Kantor Lempongsari</strong>{' '}
                    untuk reset kata sandi atau pendaftaran akun baru.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowHelpModal(false)}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
              >
                Mengerti &amp; Tutup
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Change Password Modal */}
      <AnimatePresence>
        {showChangePasswordModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => {
              setShowChangePasswordModal(false);
              setChangePassStatus({ type: 'idle', message: '' });
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full text-[#0F172A] space-y-4 shadow-2xl max-h-[85dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Key size={17} className="text-[#96171B]" />
                  <h3 className="font-['Outfit'] font-bold text-base text-[#0F172A]">
                    Ubah Kata Sandi Akun
                  </h3>
                </div>
                <button
                  onClick={() => {
                    setShowChangePasswordModal(false);
                    setChangePassStatus({ type: 'idle', message: '' });
                  }}
                  className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label="Tutup modal"
                >
                  <X size={16} />
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const { identifier, oldPass, newPass, confirmPass } = changePassForm;
                  const targetIdClean = identifier.trim().toLowerCase();

                  if (!targetIdClean || !oldPass || !newPass) {
                    setChangePassStatus({
                      type: 'error',
                      message: 'Harap lengkapi semua isian formulir.',
                    });
                    return;
                  }
                  if (newPass !== confirmPass) {
                    setChangePassStatus({
                      type: 'error',
                      message: 'Konfirmasi kata sandi baru tidak cocok.',
                    });
                    return;
                  }
                  if (newPass.length < 6) {
                    setChangePassStatus({
                      type: 'error',
                      message: 'Kata sandi baru minimal 6 karakter.',
                    });
                    return;
                  }

                  const res = await changePasswordWithSupabaseAuth(
                    targetIdClean,
                    oldPass,
                    newPass,
                    { forceOffline: offlineMode }
                  );
                  if (res.success) {
                    db.addLog(
                      'UBAH',
                      'Keamanan',
                      `Pengguna ${targetIdClean} memperbarui kata sandi melalui Supabase.`
                    );
                    setChangePassStatus({ type: 'success', message: res.message });
                    setTimeout(() => {
                      setShowChangePasswordModal(false);
                      setPassword(newPass);
                      setChangePassForm({
                        identifier: '',
                        oldPass: '',
                        newPass: '',
                        confirmPass: '',
                      });
                      setChangePassStatus({ type: 'idle', message: '' });
                    }, 1300);
                  } else {
                    setChangePassStatus({ type: 'error', message: res.message });
                  }
                }}
                className="space-y-3.5"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email atau Username Terdaftar
                  </label>
                  <input
                    type="text"
                    value={changePassForm.identifier}
                    onChange={(e) =>
                      setChangePassForm({ ...changePassForm, identifier: e.target.value })
                    }
                    placeholder="Contoh: haikal@harachicken.com"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-[#96171B] focus:ring-1 focus:ring-[#96171B]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kata Sandi Saat Ini
                  </label>
                  <input
                    type="password"
                    value={changePassForm.oldPass}
                    onChange={(e) =>
                      setChangePassForm({ ...changePassForm, oldPass: e.target.value })
                    }
                    placeholder="Masukkan sandi saat ini"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-[#96171B] focus:ring-1 focus:ring-[#96171B]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kata Sandi Baru
                  </label>
                  <input
                    type="password"
                    value={changePassForm.newPass}
                    onChange={(e) =>
                      setChangePassForm({ ...changePassForm, newPass: e.target.value })
                    }
                    placeholder="Minimal 6 karakter"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-[#96171B] focus:ring-1 focus:ring-[#96171B]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <input
                    type="password"
                    value={changePassForm.confirmPass}
                    onChange={(e) =>
                      setChangePassForm({
                        ...changePassForm,
                        confirmPass: e.target.value,
                      })
                    }
                    placeholder="Ketik ulang sandi baru"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-[#96171B] focus:ring-1 focus:ring-[#96171B]"
                    required
                  />
                </div>

                {changePassStatus.message && (
                  <div
                    className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                      changePassStatus.type === 'success'
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border border-rose-200 text-rose-800'
                    }`}
                  >
                    {changePassStatus.type === 'success' ? (
                      <CheckCircle2 size={15} />
                    ) : (
                      <AlertCircle size={15} />
                    )}
                    <span>{changePassStatus.message}</span>
                  </div>
                )}

                <div className="pt-2 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowChangePasswordModal(false);
                      setChangePassStatus({ type: 'idle', message: '' });
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#96171B] hover:bg-[#7A1216] text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    Simpan Sandi Baru
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
