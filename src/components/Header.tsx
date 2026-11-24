import React, { useState, useEffect, useMemo } from 'react';
import {
  Menu, Search, Bell, Building2,
  ChevronDown, Check, LogOut,
  CheckCheck, Lock, Users, RefreshCw
} from 'lucide-react';
import { AppUser, Outlet, TNA, KartuKeluhan, HasilUjianKruMingguan, LogAktivitas } from '../types';
import { getSupabaseStatus, subscribeSupabaseStatus, SupabaseStatus, testSupabaseConnection } from '../lib/supabase';
import { checkServerStatus, forceSyncAllNow } from '../lib/serverSync';
import { db } from '../lib/storage';
import { HaraLogo } from './HaraLogo';

interface HeaderProps {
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
  onLockSession?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMobileSidebar,
  currentUser,
  onOpenCommandPalette,
  selectedOutletCode,
  onSelectOutletCode,
  outlets,
  onLogout,
  onlineCount = 0,
  onOpenPresenceModal,
  onLockSession,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showOutletDropdown, setShowOutletDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseStatus>(() => getSupabaseStatus());
  const [serverProxyOnline, setServerProxyOnline] = useState<boolean>(false);
  const [isManualSyncing, setIsManualSyncing] = useState<boolean>(false);
  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(new Set());
  const [notifTick, setNotifTick] = useState(0);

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

  // Notifications State derived dynamically from DB records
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

  const handleMarkAllRead = () => {
    setReadNotifIds(new Set(notifications.map((n) => n.id)));
  };

  const filteredNotifs =
    notifFilter === 'ALL'
      ? notifications
      : notifications.filter((n) => n.unread);

  const selectedOutletName =
    selectedOutletCode === 'ALL'
      ? 'Semua Outlet (Nasional)'
      : outlets.find((o) => o.kode_outlet === selectedOutletCode)?.nama_outlet || selectedOutletCode;

  return (
    <header className="sticky top-0 md:top-3 z-30 max-w-7xl w-full md:w-[calc(100%-2rem)] mx-auto md:my-3 px-3 sm:px-5 h-14 md:h-auto md:py-2 bg-white/95 backdrop-blur-md md:rounded-2xl border-b md:border border-slate-200 flex items-center justify-between gap-2 select-none transition-all">
      {/* Zone 1 (Kiri): Menu trigger mobile + Brand badge + Outlet Selector */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer transition-colors shrink-0"
          onClick={onOpenMobileSidebar}
          aria-label="Buka Menu Navigasi"
        >
          <Menu size={19} />
        </button>

        {/* Brand Mini Capsule for Desktop */}
        <div className="hidden lg:flex items-center gap-2 pr-3 border-r border-slate-200 shrink-0">
          <HaraLogo size="sm" variant="icon" />
          <span className="font-['Outfit'] font-black text-sm text-[#0F172A] tracking-wider whitespace-nowrap">
            HARA<span className="text-[#96171B]">.OPS</span>
          </span>
        </div>

        {/* Outlet Scope Selector */}
        <div className="relative min-w-0">
          <button
            type="button"
            onClick={() => setShowOutletDropdown(!showOutletDropdown)}
            className="min-h-[40px] md:min-h-[34px] flex items-center gap-1.5 sm:gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            title="Ubah Filter Cakupan Outlet"
          >
            <Building2 size={13} className="text-[#96171B] shrink-0" />
            <span className="max-w-[120px] sm:max-w-[190px] truncate">
              {selectedOutletName}
            </span>
            <ChevronDown size={12} className="text-slate-400 shrink-0" />
          </button>

          {showOutletDropdown && (
            <div
              className="absolute left-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-1.5 space-y-0.5"
              onClick={() => setShowOutletDropdown(false)}
            >
              <div className="px-3.5 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Cakupan Data Outlet
              </div>
              <button
                type="button"
                onClick={() => onSelectOutletCode('ALL')}
                className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                  selectedOutletCode === 'ALL'
                    ? 'bg-red-50 text-[#96171B] font-bold border border-red-200/70'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>Semua Cabang (Nasional)</span>
                {selectedOutletCode === 'ALL' && <Check size={14} className="text-[#96171B]" />}
              </button>
              <div className="h-px bg-slate-100 my-1" />
              <div className="max-h-60 overflow-y-auto space-y-0.5 pr-1">
                {outlets.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => onSelectOutletCode(o.kode_outlet)}
                    className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs text-left cursor-pointer transition-colors ${
                      selectedOutletCode === o.kode_outlet
                        ? 'bg-red-50 text-[#96171B] font-bold border border-red-200/70'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="truncate pr-2">
                      <div className="font-semibold text-xs text-slate-900">{o.nama_outlet}</div>
                      <div className="text-[10px] text-slate-400">
                        {o.kepala_outlet ? `${o.kode_outlet} · ${o.kepala_outlet}` : o.kode_outlet}
                      </div>
                    </div>
                    {selectedOutletCode === o.kode_outlet && <Check size={14} className="text-[#96171B] shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Zone 2 (Kanan): Quick Search, Presence, Supabase Badge, Notifications, User */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Quick Search Trigger (Ctrl+K) */}
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="min-h-[44px] min-w-[44px] md:min-h-[34px] md:min-w-0 flex items-center justify-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs text-slate-600 font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="Buka Pencarian Cepat (Ctrl+K)"
        >
          <Search size={14} className="text-slate-400 shrink-0" />
          <span className="hidden sm:inline text-xs">Cari modul...</span>
          <kbd className="hidden md:inline bg-white px-1.5 py-0.5 rounded-md text-[10px] font-semibold border border-slate-200 text-slate-400 font-mono">
            ⌘K
          </kbd>
        </button>

        {/* Realtime Online Presence Button */}
        {onOpenPresenceModal && (
          <button
            type="button"
            onClick={onOpenPresenceModal}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Pengguna yang sedang online via Supabase Realtime"
          >
            <Users size={13} className="text-slate-600" />
            <span className="tabular-nums">{onlineCount}</span>
          </button>
        )}

        {/* Live Cloud Sync Indicator & Manual Refresh Trigger */}
        <button
          type="button"
          onClick={handleManualSync}
          disabled={isManualSyncing}
          aria-live="polite"
          className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title={
            isCloudOnline
              ? 'Terhubung ke Supabase Cloud · Klik untuk sinkronkan data terbaru'
              : 'Menyambungkan ke database cloud · Klik untuk coba ulang'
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
            {isManualSyncing ? 'Menyinkron...' : isCloudOnline ? 'Terhubung' : 'Offline'}
          </span>
          <RefreshCw
            size={12}
            className={`text-slate-400 shrink-0 ${isManualSyncing ? 'animate-spin text-[#96171B]' : ''}`}
          />
        </button>

        {/* Notification Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl relative transition-colors cursor-pointer border border-transparent hover:border-slate-200"
            title="Notifikasi Sistem"
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#96171B] rounded-full ring-2 ring-white" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl p-3.5 z-50">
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
                    onClick={handleMarkAllRead}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCheck size={12} />
                    <span>Tandai dibaca</span>
                  </button>
                )}
              </div>

              {/* Filter Tabs */}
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

              {/* List */}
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
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-xl hover:bg-slate-100 border border-slate-200 bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="w-7 h-7 rounded-lg bg-[#0F172A] text-white flex items-center justify-center font-bold text-xs shrink-0">
              {currentUser.nama.charAt(0)}
            </div>
            <div className="hidden sm:block text-left leading-none">
              <div className="text-xs font-semibold text-slate-900 truncate max-w-[110px]">
                {currentUser.nama}
              </div>
              <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                {currentUser.role}
              </div>
            </div>
            <ChevronDown size={12} className="text-slate-400 hidden sm:block" />
          </button>

          {showUserDropdown && (
            <div
              className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl p-1.5 z-50"
              onClick={() => setShowUserDropdown(false)}
            >
              <div className="px-3.5 py-2.5 border-b border-slate-100">
                <div className="text-xs font-bold text-slate-900 truncate font-['Outfit']">{currentUser.nama}</div>
                <div className="text-[11px] text-slate-500 truncate">{currentUser.email}</div>
                <div className="mt-1.5 inline-flex items-center text-[10px] font-semibold text-[#96171B] bg-red-50 px-2 py-0.5 rounded-md border border-red-200/60">
                  Peran: {currentUser.role}
                </div>
              </div>

              <div className="py-1.5 space-y-0.5">
                {onLockSession && (
                  <button
                    type="button"
                    onClick={onLockSession}
                    className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <Lock size={13} className="text-slate-500" />
                    <span>Kunci Layar Sesi</span>
                  </button>
                )}

                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <LogOut size={13} />
                    <span>Keluar dari Akun</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
