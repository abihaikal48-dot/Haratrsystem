import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Menu,
  Search,
  Bell,
  Building2,
  ChevronDown,
  Check,
  LogOut,
  CheckCheck,
  RefreshCw,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppUser, Outlet, TNA, KartuKeluhan, HasilUjianKruMingguan, LogAktivitas } from '../types';
import { forceSyncAllNow } from '../lib/serverSync';
import { db } from '../lib/storage';
import { getRolePermission } from '../lib/rbac';
import { getActiveOperationalOutlets } from '../lib/canonicalMaster';
import { NavTab, TAB_DISPLAY_TITLES } from './Sidebar';

interface HeaderProps {
  currentTab?: NavTab;
  onOpenMobileSidebar: () => void;
  currentUser: AppUser;
  onOpenCommandPalette: () => void;
  selectedOutletCode: string;
  onSelectOutletCode: (code: string) => void;
  outlets: Outlet[];
  onOpenPublicExam?: () => void;
  onLogout?: () => void;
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
}) => {
  const [openMenu, setOpenMenu] = useState<'none' | 'outlet' | 'notif' | 'user'>('none');
  const [outletSearch, setOutletSearch] = useState('');
  const [isManualSyncing, setIsManualSyncing] = useState<boolean>(false);
  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(new Set());
  const [notifTick, setNotifTick] = useState(0);
  const [notifFilter, setNotifFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const headerRef = useRef<HTMLElement>(null);

  const canSwitchOutlet = getRolePermission(currentUser?.role).canSwitchGlobalOutlet;
  const activeOutlets = useMemo(() => getActiveOperationalOutlets(outlets), [outlets]);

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
    const unsubDb = db.subscribe('*', () => setNotifTick((t) => t + 1));
    return () => {
      unsubDb();
    };
  }, []);

  const handleManualSync = async () => {
    if (isManualSyncing) return;
    setIsManualSyncing(true);
    try {
      await forceSyncAllNow();
    } finally {
      setTimeout(() => setIsManualSyncing(false), 450);
    }
  };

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
        time: ex.tanggal
          ? new Date(ex.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
          : 'Baru',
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
      ? `Semua Outlet (${activeOutlets.length})`
      : outlets.find((o) => o.kode_outlet === selectedOutletCode)?.nama_outlet || selectedOutletCode;

  const filteredOutlets = useMemo(() => {
    const q = outletSearch.trim().toLowerCase();
    const list = activeOutlets.length > 0 ? activeOutlets : outlets;
    if (!q) return list;
    return list.filter(
      (o) =>
        (o.nama_outlet || '').toLowerCase().includes(q) ||
        (o.kode_outlet || '').toLowerCase().includes(q) ||
        (o.kepala_outlet || '').toLowerCase().includes(q)
    );
  }, [activeOutlets, outlets, outletSearch]);

  const activePageMeta = TAB_DISPLAY_TITLES[currentTab] || {
    title: 'Command Center',
    group: 'Hara TROS',
    subtitle: 'Trainer & Operations System',
  };

  const userInitials = (currentUser.nama || 'HA')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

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
      className="sticky top-[2px] z-30 w-full bg-[#faf6f1]/94 backdrop-blur-md border-b border-black/8 select-none"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: Mobile Trigger + Maroon Title & Subtitle */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            className="md:hidden p-2 rounded-xl bg-white border border-black/8 text-[#5c534c] hover:text-[#7a2426] cursor-pointer transition-colors shrink-0"
            onClick={onOpenMobileSidebar}
            aria-label="Buka Menu Navigasi"
          >
            <Menu size={19} />
          </button>

          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-[#1f1a17] truncate leading-tight">
              {activePageMeta.title}
            </h1>
            <p className="hidden sm:block text-xs text-[#837971] truncate leading-tight mt-0.5">
              {activePageMeta.subtitle || activePageMeta.group} ·{' '}
              {selectedOutletCode === 'ALL'
                ? `${activeOutlets.length || outlets.length} Outlet Aktif`
                : selectedOutletName}
            </p>
          </div>
        </div>

        {/* Right: Global Outlet Picker, Quick Search, Sync, Notifications, User Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Global Outlet Picker */}
          <div className="relative hidden sm:block">
            {canSwitchOutlet ? (
              <button
                type="button"
                onClick={() => toggleMenu('outlet')}
                className={`min-h-[40px] flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                  openMenu === 'outlet'
                    ? 'bg-white border-[#7a2426]/45 text-[#7a2426]'
                    : 'bg-white hover:bg-[#faf6f1] border-black/10 text-[#1f1a17]'
                }`}
                title="Pilih Cakupan Outlet"
              >
                <Building2 size={14} className="text-[#7a2426] shrink-0" />
                <span className="max-w-[165px] truncate">{selectedOutletName}</span>
                <ChevronDown
                  size={13}
                  className={`text-[#837971] shrink-0 transition-transform duration-150 ${
                    openMenu === 'outlet' ? 'rotate-180 text-[#7a2426]' : ''
                  }`}
                />
              </button>
            ) : (
              <div className="min-h-[40px] flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium whitespace-nowrap border bg-white border-black/10 text-[#1f1a17]">
                <Building2 size={14} className="text-[#7a2426] shrink-0" />
                <span className="max-w-[180px] truncate">{selectedOutletName}</span>
              </div>
            )}

            <AnimatePresence>
              {canSwitchOutlet && openMenu === 'outlet' && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 2 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 mt-1.5 w-80 bg-white border border-black/10 rounded-2xl shadow-lg z-50 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between px-1.5 pt-0.5">
                    <span className="text-[11px] font-semibold text-[#5c534c]">
                      Pilih Outlet ({activeOutlets.length || outlets.length} cabang)
                    </span>
                    {outletSearch && (
                      <button
                        type="button"
                        onClick={() => setOutletSearch('')}
                        className="text-[11px] font-medium text-[#837971] hover:text-[#7a2426] cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#837971]" />
                    <input
                      type="text"
                      value={outletSearch}
                      onChange={(e) => setOutletSearch(e.target.value)}
                      placeholder="Cari nama, HC-xxx, atau PIC..."
                      className="w-full pl-8 pr-7 py-2 rounded-xl bg-[#faf6f1] border border-black/10 text-xs text-[#1f1a17] placeholder-[#837971] focus:bg-white focus:border-[#7a2426]/60 outline-none"
                    />
                    {outletSearch && (
                      <button
                        type="button"
                        onClick={() => setOutletSearch('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#837971] hover:text-[#1f1a17] cursor-pointer"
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
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer transition-colors ${
                      selectedOutletCode === 'ALL'
                        ? 'bg-[#7a2426]/7 text-[#7a2426] font-semibold'
                        : 'text-[#1f1a17] hover:bg-[#faf6f1] font-medium'
                    }`}
                  >
                    <span>Semua Outlet ({activeOutlets.length || outlets.length})</span>
                    {selectedOutletCode === 'ALL' && <Check size={14} className="text-[#7a2426]" />}
                  </button>

                  <div className="h-px bg-black/8" />

                  <div className="max-h-64 overflow-y-auto space-y-0.5 pr-1">
                    {filteredOutlets.length === 0 ? (
                      <div className="py-5 text-center text-xs text-[#837971]">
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
                              ? 'bg-[#7a2426]/7 text-[#7a2426] font-semibold'
                              : 'text-[#1f1a17] hover:bg-[#faf6f1]'
                          }`}
                        >
                          <div className="truncate pr-2">
                            <div className="font-medium text-xs text-[#1f1a17] truncate">
                              {o.nama_outlet}
                            </div>
                            <div className="text-[11px] text-[#837971] truncate">
                              <span className="font-mono-num text-[#7a2426]/80">{o.kode_outlet}</span>
                              {o.kepala_outlet ? ` · ${o.kepala_outlet}` : ''}
                            </div>
                          </div>
                          {selectedOutletCode === o.kode_outlet && (
                            <Check size={14} className="text-[#7a2426] shrink-0" />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Command Palette Search */}
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center gap-1.5 bg-white hover:bg-[#faf6f1] border border-black/10 rounded-xl px-2.5 sm:px-3 py-2 text-xs text-[#1f1a17] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Pencarian Cepat (Ctrl+K)"
            aria-label="Pencarian Cepat"
          >
            <Search size={14} className="text-[#837971] shrink-0" />
            <span className="hidden lg:inline text-[#5c534c]">Cari</span>
            <kbd className="hidden xl:inline bg-[#f4eee6] px-1.5 py-0.5 rounded text-[11px] font-semibold border border-black/8 text-[#837971] font-mono-num">
              ⌘K
            </kbd>
          </button>

          {/* Sync Button */}
          <button
            type="button"
            onClick={handleManualSync}
            disabled={isManualSyncing}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-white hover:bg-[#faf6f1] border border-black/10 text-xs font-medium text-[#5c534c] hover:text-[#1f1a17] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            title="Sinkronkan data terbaru"
            aria-label="Sinkronkan data terbaru"
          >
            <RefreshCw
              size={14}
              className={`shrink-0 ${isManualSyncing ? 'animate-spin text-[#7a2426]' : 'text-[#2b5b84]'}`}
            />
            <span className="hidden md:inline">{isManualSyncing ? 'Sinkron...' : 'Sinkron'}</span>
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu('notif')}
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl relative transition-colors cursor-pointer border ${
                openMenu === 'notif'
                  ? 'bg-white border-[#7a2426]/45 text-[#7a2426]'
                  : 'bg-white hover:bg-[#faf6f1] border-black/10 text-[#5c534c]'
              }`}
              title="Notifikasi"
              aria-label="Notifikasi"
            >
              <Bell size={15} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#a63232] rounded-full ring-2 ring-white" />
              )}
            </button>

            <AnimatePresence>
              {openMenu === 'notif' && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 2 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 mt-1.5 w-80 max-w-[calc(100vw-1.5rem)] bg-white border border-black/10 rounded-2xl shadow-lg p-3.5 z-50"
                >
                  <div className="flex items-center justify-between pb-2.5 border-b border-black/8">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-[#1f1a17]">Notifikasi</span>
                      {unreadCount > 0 && (
                        <span className="text-[11px] text-[#7a2426] font-mono-num font-semibold">
                          · {unreadCount} baru
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setReadNotifIds(new Set(notifications.map((n) => n.id)))}
                        className="text-[11px] font-medium text-[#837971] hover:text-[#7a2426] flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck size={12} />
                        <span>Tandai dibaca</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-[#f4eee6] border border-black/6 rounded-xl mt-2.5 text-[11px] font-medium">
                    <button
                      type="button"
                      onClick={() => setNotifFilter('ALL')}
                      className={`flex-1 py-1 rounded-lg transition-colors cursor-pointer ${
                        notifFilter === 'ALL'
                          ? 'bg-white text-[#7a2426] font-semibold shadow-2xs border border-black/6'
                          : 'text-[#5c534c] hover:text-[#1f1a17]'
                      }`}
                    >
                      Semua ({notifications.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotifFilter('UNREAD')}
                      className={`flex-1 py-1 rounded-lg transition-colors cursor-pointer ${
                        notifFilter === 'UNREAD'
                          ? 'bg-white text-[#7a2426] font-semibold shadow-2xs border border-black/6'
                          : 'text-[#5c534c] hover:text-[#1f1a17]'
                      }`}
                    >
                      Baru ({unreadCount})
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-72 overflow-y-auto mt-2.5 pr-1">
                    {filteredNotifs.length === 0 ? (
                      <div className="py-6 text-center text-xs text-[#837971]">
                        Tidak ada notifikasi saat ini.
                      </div>
                    ) : (
                      filteredNotifs.map((n) => (
                        <div
                          key={n.id}
                          className={`p-2.5 rounded-xl border text-left transition-colors ${
                            n.unread
                              ? 'bg-[#faf6f1] border-[#7a2426]/18'
                              : 'bg-white border-black/8'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-xs text-[#1f1a17] leading-tight">
                              {n.title}
                            </span>
                            <span className="text-[11px] text-[#837971] shrink-0 font-mono-num">
                              {n.time}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#5c534c] mt-0.5 leading-snug line-clamp-2">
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

          {/* User Account Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu('user')}
              className="inline-flex items-center gap-2 pl-1.5 pr-2.5 sm:pr-3 py-1 rounded-full bg-white border border-black/10 hover:border-[#7a2426]/30 transition-colors cursor-pointer"
              aria-label="Menu Akun Pengguna"
            >
              <div className="w-7 h-7 rounded-full bg-[#7a2426]/12 text-[#7a2426] text-xs font-bold flex items-center justify-center shrink-0">
                {userInitials}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <div className="text-xs font-semibold text-[#1f1a17] truncate max-w-[110px]">
                  {currentUser.nama}
                </div>
                <div className="text-[11px] font-medium text-[#1e6b52] truncate max-w-[110px]">
                  {currentUser.role}
                </div>
              </div>
            </button>

            <AnimatePresence>
              {openMenu === 'user' && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 2 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 mt-1.5 w-60 bg-white border border-black/10 rounded-2xl shadow-lg p-1.5 z-50"
                >
                  <div className="px-3 py-2.5 border-b border-black/8 space-y-0.5">
                    <div className="text-xs font-semibold text-[#1f1a17] truncate">
                      {currentUser.nama}
                    </div>
                    <div className="text-[11px] text-[#837971] truncate">{currentUser.email}</div>
                    <div className="text-[11px] font-medium text-[#1e6b52] pt-0.5">
                      {currentUser.role}
                    </div>
                  </div>

                  {onLogout && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu('none');
                          onLogout();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#a63232] hover:bg-[#faeeee] transition-colors cursor-pointer"
                      >
                        <LogOut size={13} />
                        <span>Keluar dari Akun</span>
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
};
