import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Menu, Search, Bell, Building2,
  ChevronDown, Check, LogOut,
  CheckCheck, Users, RefreshCw, X
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppUser, Outlet, TNA, KartuKeluhan, HasilUjianKruMingguan, LogAktivitas } from '../types';
import { getSupabaseStatus, subscribeSupabaseStatus, SupabaseStatus, testSupabaseConnection } from '../lib/supabase';
import { checkServerStatus, forceSyncAllNow } from '../lib/serverSync';
import { db } from '../lib/storage';
import { NavTab, TAB_DISPLAY_TITLES } from './Sidebar';

interface HeaderProps {
  currentTab?: NavTab;
  onOpenMobileSidebar: () => void;
  currentUser: AppUser;
  onOpenAICoach?: () => void;
  onOpenCommandPalette: () => void;
  selectedOutletCode: string;
  onSelectOutletCode: (code: string) => void;
  outlets: Outlet[];
  onOpenPublicExam?: () => void;
  onLogout?: () => void;
  onOpenGoogleWorkspace?: () => void;
  onlineCount?: number;
  onOpenPresenceModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab = 'dashboard',
  onOpenMobileSidebar,
  currentUser,
  onOpenCommandPalette,
  selectedOutletCode,
  onSelectOutletCode,
  outlets,
  onLogout,
  onlineCount = 0,
  onOpenPresenceModal,
}) => {
  const [openMenu, setOpenMenu] = useState<'none' | 'outlet' | 'notif' | 'user'>('none');
  const [outletSearch, setOutletSearch] = useState('');
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseStatus>(() => getSupabaseStatus());
  const [serverProxyOnline, setServerProxyOnline] = useState<boolean>(false);
  const [isManualSyncing, setIsManualSyncing] = useState<boolean>(false);
  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(new Set());
  const [notifTick, setNotifTick] = useState(0);
  const headerRef = useRef<HTMLElement>(null);

  // Close dropdowns on outside click or Escape
  useEffect(() => {
    if (openMenu === 'none') return;
    const handlePointerDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu('none');
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu('none');
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [openMenu]);

  useEffect(() => {
    const unsub = subscribeSupabaseStatus(setSupabaseStatus);
    const unsubDb = db.subscribe('*', () => setNotifTick((t) => t + 1));

    let isMounted = true;
    const checkPing = async () => {
      try {
        const [directRes, srvStatus] = await Promise.all([
          testSupabaseConnection().catch(() => ({ success: false })),
          checkServerStatus().catch(() => ({ online: false, supabaseConfigured: false })),
        ]);
        if (isMounted) {
          setServerProxyOnline(Boolean(srvStatus.online && srvStatus.supabaseConfigured));
          if (directRes.success || (srvStatus.online && srvStatus.supabaseConfigured)) {
            setSupabaseStatus('connected');
          }
        }
      } catch {
        // Status updated via subscribeSupabaseStatus
      }
    };

    checkPing();
    const interval = setInterval(checkPing, 30000);

    return () => {
      isMounted = false;
      unsub();
      unsubDb();
      clearInterval(interval);
    };
  }, []);

  const handleManualSync = async () => {
    if (isManualSyncing) return;
    setIsManualSyncing(true);
    try {
      const res = await forceSyncAllNow();
      if (res.connected) {
        setSupabaseStatus('connected');
        setServerProxyOnline(true);
      }
    } finally {
      setTimeout(() => setIsManualSyncing(false), 450);
    }
  };

  const isCloudOnline = supabaseStatus === 'connected' || serverProxyOnline;

  const [notifFilter, setNotifFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const notifications = useMemo(() => {
    void notifTick;
    const items: Array<{ id: string; title: string; desc: string; time: string; unread: boolean }> = [];

    const tnaList = db.getTable<TNA>('tna');
    tnaList
      .filter((t) => t.status !== 'Selesai')
      .slice(0, 2)
      .forEach((t) => {
        const id = `tna-${t.id}`;
        items.push({
          id,
          title: `Temuan TNA (${t.prioritas || 'Aktif'})`,
          desc: `${t.kode_outlet} ${t.divisi}: ${t.deskripsi_gap}`,
          time: t.tanggal || 'Aktif',
          unread: !readNotifIds.has(id),
        });
      });

    const keluhanList = db.getTable<KartuKeluhan>('kartu_keluhan');
    keluhanList
      .filter((k) => k.status !== 'Selesai')
      .slice(0, 2)
      .forEach((k) => {
        const id = `kel-${k.id}`;
        items.push({
          id,
          title: 'Keluhan Pelanggan Aktif',
          desc: `${k.kode_outlet}: ${k.deskripsi_keluhan}`,
          time: k.status || 'Proses',
          unread: !readNotifIds.has(id),
        });
      });

    const examList = db.getTable<HasilUjianKruMingguan>('hasil_ujian_mingguan');
    examList.slice(0, 2).forEach((ex) => {
      const id = `ex-${ex.id}`;
      items.push({
        id,
        title: `Ujian Kru: ${ex.nama_kru}`,
        desc: `${ex.kode_outlet} (${ex.divisi}) · Skor ${ex.skor_akhir_komposit ?? 0}/100 (${ex.status_kelulusan})`,
        time: ex.tanggal ? new Date(ex.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : 'Baru',
        unread: !readNotifIds.has(id),
      });
    });

    const logs = db.getLogs();
    if (items.length < 4) {
      logs.slice(0, 4 - items.length).forEach((l: LogAktivitas) => {
        const id = `log-${l.id}`;
        items.push({
          id,
          title: `${l.aksi} · ${l.tabel}`,
          desc: l.detail,
          time: l.created_at
            ? new Date(l.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
            : 'Terkini',
          unread: !readNotifIds.has(id),
        });
      });
    }

    return items;
  }, [notifTick, readNotifIds]);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const filteredNotifs = notifFilter === 'ALL' ? notifications : notifications.filter((n) => n.unread);

  const selectedOutletName =
    selectedOutletCode === 'ALL'
      ? `Semua Outlet (${outlets.length})`
      : outlets.find((o) => o.kode_outlet === selectedOutletCode)?.nama_outlet || selectedOutletCode;

  const filteredOutlets = useMemo(() => {
    const q = outletSearch.trim().toLowerCase();
    if (!q) return outlets;
    return outlets.filter(
      (o) =>
        (o.nama_outlet || '').toLowerCase().includes(q) ||
        (o.kode_outlet || '').toLowerCase().includes(q) ||
        (o.kepala_outlet || '').toLowerCase().includes(q)
    );
  }, [outlets, outletSearch]);

  const activePageMeta = TAB_DISPLAY_TITLES[currentTab] || {
    title: 'Hara TROS',
    group: 'Operasional',
  };

  const toggleMenu = (target: 'outlet' | 'notif' | 'user') => {
    setOpenMenu((prev) => {
      const next = prev === target ? 'none' : target;
      if (next === 'outlet') setOutletSearch('');
      return next;
    });
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 md:top-3 z-30 max-w-7xl w-full md:w-[calc(100%-2rem)] mx-auto md:my-3 px-3 sm:px-4 h-14 md:h-auto md:py-2 bg-white/95 backdrop-blur-md md:rounded-2xl border-b md:border border-slate-200/90 shadow-[0_4px_20px_-12px_rgba(15,23,42,0.10)] flex items-center justify-between gap-2 select-none"
    >
      {/* Left: Mobile Trigger + Active Page Context + Searchable Outlet Selector */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer transition-colors shrink-0"
          onClick={onOpenMobileSidebar}
          aria-label="Buka Menu Navigasi"
        >
          <Menu size={19} />
        </button>

        {/* Contextual Page Title (Desktop) */}
        <div className="hidden lg:flex flex-col min-w-0 pr-3 border-r border-slate-200/80">
          <span className="text-[10px] font-bold text-[#96171B] uppercase tracking-wider leading-none">
            {activePageMeta.group}
          </span>
          <span className="text-xs font-bold font-['Outfit'] text-slate-900 truncate max-w-[200px] mt-0.5">
            {activePageMeta.title}
          </span>
        </div>

        {/* Searchable Outlet Scope Selector */}
        <div className="relative min-w-0">
          <button
            type="button"
            onClick={() => toggleMenu('outlet')}
            className={`min-h-[38px] md:min-h-[36px] flex items-center gap-1.5 sm:gap-2 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap border ${
              openMenu === 'outlet'
                ? 'bg-red-50/70 border-red-200 text-[#96171B]'
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
            }`}
            title="Pilih Cakupan Outlet"
          >
            <Building2 size={14} className="text-[#96171B] shrink-0" />
            <span className="max-w-[125px] sm:max-w-[200px] truncate">{selectedOutletName}</span>
            <ChevronDown
              size={13}
              className={`text-slate-400 shrink-0 transition-transform duration-200 ${
                openMenu === 'outlet' ? 'rotate-180 text-[#96171B]' : ''
              }`}
            />
          </button>

          <AnimatePresence>
            {openMenu === 'outlet' && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.14 }}
                className="absolute left-0 mt-2 w-72 sm:w-80 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-2 space-y-1.5"
              >
                <div className="flex items-center justify-between px-2 pt-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Cakupan Outlet ({outlets.length} Cabang)
                  </span>
                  {outletSearch && (
                    <button
                      type="button"
                      onClick={() => setOutletSearch('')}
                      className="text-[10px] font-semibold text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {/* Live Search for 100+ Outlets */}
                <div className="relative px-1">
                  <Search size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={outletSearch}
                    onChange={(e) => setOutletSearch(e.target.value)}
                    placeholder="Cari nama atau kode outlet..."
                    autoFocus
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-[#96171B] outline-none"
                  />
                  {outletSearch && (
                    <button
                      type="button"
                      onClick={() => setOutletSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectOutletCode('ALL');
                    setOpenMenu('none');
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                    selectedOutletCode === 'ALL'
                      ? 'bg-red-50 text-[#96171B] font-bold border border-red-200/70'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>Semua Outlet (Nasional · {outlets.length})</span>
                  {selectedOutletCode === 'ALL' && <Check size={14} className="text-[#96171B]" />}
                </button>

                <div className="h-px bg-slate-100" />

                <div className="max-h-64 overflow-y-auto space-y-0.5 pr-1">
                  {filteredOutlets.length === 0 ? (
                    <div className="py-5 text-center text-xs text-slate-400">
                      Outlet tidak ditemukan.
                    </div>
                  ) : (
                    filteredOutlets.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          onSelectOutletCode(o.kode_outlet);
                          setOpenMenu('none');
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-left cursor-pointer transition-colors ${
                          selectedOutletCode === o.kode_outlet
                            ? 'bg-red-50 text-[#96171B] font-bold border border-red-200/70'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="truncate pr-2">
                          <div className="font-semibold text-xs text-slate-900 truncate">{o.nama_outlet}</div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {o.kepala_outlet ? `${o.kode_outlet} · ${o.kepala_outlet}` : o.kode_outlet}
                          </div>
                        </div>
                        {selectedOutletCode === o.kode_outlet && (
                          <Check size={14} className="text-[#96171B] shrink-0" />
                        )}
                      </button>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Right: Quick Search, Presence, Cloud Sync, Notifications, User Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Quick Search Trigger (Ctrl+K) */}
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="min-h-[38px] min-w-[38px] md:min-h-[36px] md:min-w-0 flex items-center justify-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs text-slate-600 font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="Pencarian Cepat (Ctrl+K)"
        >
          <Search size={14} className="text-slate-400 shrink-0" />
          <span className="hidden md:inline text-xs">Cari...</span>
          <kbd className="hidden lg:inline bg-white px-1.5 py-0.5 rounded-md text-[10px] font-semibold border border-slate-200 text-slate-400 font-mono">
            ⌘K
          </kbd>
        </button>

        {/* Realtime Online Presence */}
        {onOpenPresenceModal && (
          <button
            type="button"
            onClick={onOpenPresenceModal}
            className="hidden sm:inline-flex min-h-[36px] items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Pengguna aktif saat ini"
          >
            <Users size={13} className="text-slate-600" />
            <span className="tabular-nums">{onlineCount}</span>
          </button>
        )}

        {/* Cloud Sync Trigger */}
        <button
          type="button"
          onClick={handleManualSync}
          disabled={isManualSyncing}
          aria-live="polite"
          className="min-h-[38px] min-w-[38px] md:min-h-[36px] md:min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title={
            isCloudOnline
              ? 'Terhubung ke Cloud · Klik untuk sinkronkan data terbaru'
              : 'Menyambungkan ke server · Klik untuk coba ulang'
          }
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isCloudOnline
                ? 'bg-emerald-500'
                : supabaseStatus === 'connecting'
                ? 'bg-amber-500'
                : 'bg-rose-500'
            }`}
          />
          <span className="hidden sm:inline font-semibold text-slate-700">
            {isManualSyncing ? 'Sinkron...' : isCloudOnline ? 'Sinkron' : 'Offline'}
          </span>
          <RefreshCw
            size={13}
            className={`text-slate-400 shrink-0 ${isManualSyncing ? 'animate-spin text-[#96171B]' : ''}`}
          />
        </button>

        {/* Notification Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleMenu('notif')}
            className={`min-h-[38px] min-w-[38px] md:min-h-[36px] md:min-w-[36px] flex items-center justify-center rounded-xl relative transition-colors cursor-pointer border ${
              openMenu === 'notif'
                ? 'bg-red-50 border-red-200 text-[#96171B]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-transparent hover:border-slate-200'
            }`}
            title="Notifikasi Sistem"
            aria-label="Notifikasi Sistem"
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#96171B] rounded-full ring-2 ring-white" />
            )}
          </button>

          <AnimatePresence>
            {openMenu === 'notif' && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.14 }}
                className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] bg-white border border-slate-200 rounded-2xl shadow-xl p-3.5 z-50"
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">Notifikasi</span>
                    {unreadCount > 0 && (
                      <span className="text-[10px] text-[#96171B] font-bold bg-red-50 px-2 py-0.5 rounded-lg border border-red-200/70 tabular-nums">
                        {unreadCount} baru
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setReadNotifIds(new Set(notifications.map((n) => n.id)))}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCheck size={12} />
                      <span>Tandai dibaca</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 pt-2.5 pb-1.5 text-[11px] font-medium">
                  <button
                    type="button"
                    onClick={() => setNotifFilter('ALL')}
                    className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      notifFilter === 'ALL'
                        ? 'bg-slate-900 text-white font-semibold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Semua ({notifications.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifFilter('UNREAD')}
                    className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      notifFilter === 'UNREAD'
                        ? 'bg-[#96171B] text-white font-semibold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Belum Dibaca ({unreadCount})
                  </button>
                </div>

                <div className="space-y-1.5 max-h-72 overflow-y-auto mt-1 pr-1">
                  {filteredNotifs.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">
                      Tidak ada notifikasi saat ini.
                    </div>
                  ) : (
                    filteredNotifs.map((n) => (
                      <div
                        key={n.id}
                        className={`p-2.5 rounded-xl border text-left transition-colors ${
                          n.unread
                            ? 'bg-red-50/50 border-red-100'
                            : 'bg-white border-slate-100 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-xs text-slate-900 leading-tight">
                            {n.title}
                          </span>
                          <span className="text-[10px] text-slate-400 shrink-0 font-mono tabular-nums">{n.time}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-snug line-clamp-2">
                          {n.desc}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User Account Dropdown (No Session Lock) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleMenu('user')}
            className={`min-h-[38px] min-w-[38px] md:min-h-[36px] flex items-center justify-center gap-2 px-1.5 sm:pl-1.5 sm:pr-2.5 rounded-xl border transition-colors cursor-pointer ${
              openMenu === 'user'
                ? 'bg-red-50/60 border-red-200'
                : 'hover:bg-slate-100 border-slate-200 bg-slate-50'
            }`}
            aria-label="Menu Akun Pengguna"
          >
            <div className="w-7 h-7 rounded-lg bg-[#0F172A] text-white flex items-center justify-center font-bold text-xs shrink-0">
              {currentUser.nama.charAt(0).toUpperCase()}
            </div>
            <div className="hidden sm:block text-left leading-none">
              <div className="text-xs font-semibold text-slate-900 truncate max-w-[110px]">
                {currentUser.nama}
              </div>
              <div className="text-[10.5px] text-slate-500 font-medium mt-0.5">
                {currentUser.role}
              </div>
            </div>
            <ChevronDown
              size={12}
              className={`text-slate-400 hidden sm:block transition-transform duration-200 ${
                openMenu === 'user' ? 'rotate-180 text-[#96171B]' : ''
              }`}
            />
          </button>

          <AnimatePresence>
            {openMenu === 'user' && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.14 }}
                className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl p-1.5 z-50"
              >
                <div className="px-3.5 py-2.5 border-b border-slate-100">
                  <div className="text-xs font-bold text-slate-900 truncate font-['Outfit']">{currentUser.nama}</div>
                  <div className="text-[11px] text-slate-500 truncate">{currentUser.email}</div>
                  <div className="mt-1.5 inline-flex items-center text-[10px] font-semibold text-[#96171B] bg-red-50 px-2 py-0.5 rounded-md border border-red-200/60">
                    Peran: {currentUser.role}
                  </div>
                </div>

                <div className="py-1.5">
                  {onLogout && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <LogOut size={13} />
                      <span>Keluar dari Akun</span>
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};
