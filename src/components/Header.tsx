import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Menu, Search, Bell, Building2,
  ChevronDown, Check, LogOut,
  CheckCheck, RefreshCw, X
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppUser, Outlet, TNA, KartuKeluhan, HasilUjianKruMingguan, LogAktivitas } from '../types';
import { forceSyncAllNow } from '../lib/serverSync';
import { db } from '../lib/storage';
import { getRolePermission } from '../lib/rbac';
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
  const headerRef = useRef<HTMLElement>(null);

  const canSwitchOutlet = getRolePermission(currentUser?.role).canSwitchGlobalOutlet;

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
      className="sticky top-0 z-30 w-full h-14 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200 flex items-center justify-between gap-4 select-none"
    >
      {/* Left: Mobile Trigger + Breadcrumb + Outlet Scope Selector */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors shrink-0"
          onClick={onOpenMobileSidebar}
          aria-label="Buka Menu Navigasi"
        >
          <Menu size={19} />
        </button>

        {/* Contextual Breadcrumb (Desktop) */}
        <div className="hidden lg:flex items-center gap-2 text-xs min-w-0 pr-3 border-r border-slate-200">
          <span className="text-slate-400 font-medium whitespace-nowrap">
            {activePageMeta.group}
          </span>
          <span className="text-slate-300" aria-hidden="true">/</span>
          <span className="font-semibold text-slate-900 truncate max-w-[200px]">
            {activePageMeta.title}
          </span>
        </div>

        {/* Outlet Scope Picker */}
        <div className="relative min-w-0">
          {canSwitchOutlet ? (
            <button
              type="button"
              onClick={() => toggleMenu('outlet')}
              className={`min-h-[36px] flex items-center gap-2 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
                openMenu === 'outlet'
                  ? 'bg-red-50 border-red-200 text-[#96171B]'
                  : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
              }`}
              title="Pilih Cakupan Outlet"
            >
              <Building2 size={14} className="text-[#96171B] shrink-0" />
              <span className="max-w-[140px] sm:max-w-[210px] truncate">{selectedOutletName}</span>
              <ChevronDown
                size={13}
                className={`text-slate-400 shrink-0 transition-transform duration-150 ${
                  openMenu === 'outlet' ? 'rotate-180 text-[#96171B]' : ''
                }`}
              />
            </button>
          ) : (
            <div
              className="min-h-[36px] flex items-center gap-2 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold whitespace-nowrap border bg-slate-50 border-slate-200 text-slate-800"
              title="Cakupan Outlet Sesuai Akun"
            >
              <Building2 size={14} className="text-[#96171B] shrink-0" />
              <span className="max-w-[140px] sm:max-w-[220px] truncate">{selectedOutletName}</span>
            </div>
          )}

          <AnimatePresence>
            {canSwitchOutlet && openMenu === 'outlet' && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 2 }}
                transition={{ duration: 0.14 }}
                className="absolute left-0 mt-1.5 w-72 sm:w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-50 p-2 space-y-1.5"
              >
                <div className="flex items-center justify-between px-2 pt-1">
                  <span className="text-[11px] font-semibold text-slate-500">
                    Pilih Outlet ({outlets.length} cabang)
                  </span>
                  {outletSearch && (
                    <button
                      type="button"
                      onClick={() => setOutletSearch('')}
                      className="text-[11px] font-medium text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div className="relative px-1">
                  <Search size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={outletSearch}
                    onChange={(e) => setOutletSearch(e.target.value)}
                    placeholder="Cari nama atau kode outlet..."
                    className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-[#96171B] outline-none"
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
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                    selectedOutletCode === 'ALL'
                      ? 'bg-red-50 text-[#96171B] font-semibold'
                      : 'text-slate-700 hover:bg-slate-50 font-medium'
                  }`}
                >
                  <span>Semua Outlet ({outlets.length})</span>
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
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-left cursor-pointer transition-colors ${
                          selectedOutletCode === o.kode_outlet
                            ? 'bg-red-50 text-[#96171B] font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="truncate pr-2">
                          <div className="font-semibold text-xs text-slate-900 truncate">{o.nama_outlet}</div>
                          <div className="text-[11px] text-slate-400 truncate">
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

      {/* Right: Quick Search, Sync, Notifications, Account */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="min-h-[36px] min-w-[36px] flex items-center justify-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-slate-600 font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="Pencarian Cepat (Ctrl+K)"
        >
          <Search size={14} className="text-slate-400 shrink-0" />
          <span className="hidden md:inline text-xs">Cari menu...</span>
          <kbd className="hidden lg:inline bg-white px-1.5 py-0.5 rounded text-[10px] font-semibold border border-slate-200 text-slate-400 font-mono">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={handleManualSync}
          disabled={isManualSyncing}
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
          title="Sinkronkan data terbaru"
        >
          <RefreshCw
            size={13}
            className={`text-slate-500 shrink-0 ${isManualSyncing ? 'animate-spin text-[#96171B]' : ''}`}
          />
          <span className="hidden sm:inline font-medium text-slate-700">
            {isManualSyncing ? 'Menyinkronkan...' : 'Sinkron'}
          </span>
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleMenu('notif')}
            className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg relative transition-colors cursor-pointer border ${
              openMenu === 'notif'
                ? 'bg-red-50 border-red-200 text-[#96171B]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-transparent hover:border-slate-200'
            }`}
            title="Notifikasi"
            aria-label="Notifikasi"
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#96171B] rounded-full ring-2 ring-white" />
            )}
          </button>

          <AnimatePresence>
            {openMenu === 'notif' && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 2 }}
                transition={{ duration: 0.14 }}
                className="absolute right-0 mt-1.5 w-80 max-w-[calc(100vw-1.5rem)] bg-white border border-slate-200 rounded-xl shadow-lg p-3.5 z-50"
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900">Notifikasi</span>
                    {unreadCount > 0 && (
                      <span className="text-[11px] text-[#96171B] font-mono font-semibold tabular-nums">
                        · {unreadCount} baru
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setReadNotifIds(new Set(notifications.map((n) => n.id)))}
                      className="text-[11px] font-medium text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCheck size={12} />
                      <span>Tandai dibaca</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mt-2.5 text-[11px] font-medium">
                  <button
                    type="button"
                    onClick={() => setNotifFilter('ALL')}
                    className={`flex-1 py-1 rounded-md transition-colors cursor-pointer ${
                      notifFilter === 'ALL'
                        ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Semua ({notifications.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifFilter('UNREAD')}
                    className={`flex-1 py-1 rounded-md transition-colors cursor-pointer ${
                      notifFilter === 'UNREAD'
                        ? 'bg-white text-[#96171B] font-semibold shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Belum Dibaca ({unreadCount})
                  </button>
                </div>

                <div className="space-y-1.5 max-h-72 overflow-y-auto mt-2.5 pr-1">
                  {filteredNotifs.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">
                      Tidak ada notifikasi saat ini.
                    </div>
                  ) : (
                    filteredNotifs.map((n) => (
                      <div
                        key={n.id}
                        className={`p-2.5 rounded-lg border text-left transition-colors ${
                          n.unread
                            ? 'bg-red-50/40 border-red-100'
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

        {/* User Account Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleMenu('user')}
            className={`min-h-[36px] flex items-center justify-center gap-2 px-1.5 sm:pl-1.5 sm:pr-2.5 rounded-lg border transition-colors cursor-pointer ${
              openMenu === 'user'
                ? 'bg-red-50 border-red-200'
                : 'hover:bg-slate-100 border-slate-200 bg-white'
            }`}
            aria-label="Menu Akun Pengguna"
          >
            <div className="w-6 h-6 rounded-md bg-slate-900 text-white flex items-center justify-center font-semibold text-[11px] shrink-0">
              {currentUser.nama.charAt(0).toUpperCase()}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <div className="text-xs font-semibold text-slate-900 truncate max-w-[110px]">
                {currentUser.nama}
              </div>
            </div>
            <ChevronDown
              size={12}
              className={`text-slate-400 hidden sm:block transition-transform duration-150 ${
                openMenu === 'user' ? 'rotate-180 text-[#96171B]' : ''
              }`}
            />
          </button>

          <AnimatePresence>
            {openMenu === 'user' && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 2 }}
                transition={{ duration: 0.14 }}
                className="absolute right-0 mt-1.5 w-56 bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 z-50"
              >
                <div className="px-3 py-2.5 border-b border-slate-100 space-y-0.5">
                  <div className="text-xs font-semibold text-slate-900 truncate">{currentUser.nama}</div>
                  <div className="text-[11px] text-slate-500 truncate">{currentUser.email}</div>
                  <div className="text-[11px] font-medium text-[#96171B] pt-0.5">
                    {currentUser.role}
                  </div>
                </div>

                <div className="py-1">
                  {onLogout && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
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
