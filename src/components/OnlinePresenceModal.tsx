import React from 'react';
import { Smartphone, Monitor, Store, Radio } from 'lucide-react';
import { ActiveUserPresence } from '../types';

interface OnlinePresenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onlineUsers: ActiveUserPresence[];
}

export const OnlinePresenceModal: React.FC<OnlinePresenceModalProps> = ({
  isOpen,
  onClose,
  onlineUsers,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white max-w-lg w-full rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
              <Radio size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Live Presence
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-[11px] font-mono tabular-nums text-slate-500 font-bold">
                  {onlineUsers.length} Pengguna Aktif
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black font-['Outfit'] text-[#0F172A] tracking-tight">
                Pengguna yang Sedang Membuka Web
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 font-bold flex items-center justify-center cursor-pointer transition-colors text-xs"
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>

        {/* Live List */}
        <div className="space-y-2">
          {onlineUsers.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 font-medium">
              Tidak ada sesi aktif terdeteksi saat ini.
            </div>
          ) : (
            onlineUsers.map((user, idx) => {
              const isMobile = user.device.toLowerCase().includes('mobile');
              return (
                <div
                  key={user.id || idx}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white transition-colors flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-800 shrink-0 shadow-2xs">
                      {user.nama.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <strong className="text-slate-900 truncate font-bold text-xs">
                          {user.nama}
                        </strong>
                        <span className="text-[10px] font-bold text-[#96171B] bg-red-50 px-2 py-0.5 rounded-md border border-red-200 shrink-0">
                          {user.role}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                        <span className="flex items-center gap-1">
                          <Store size={11} className="text-slate-400" />
                          <span>{user.outlet}</span>
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="flex items-center gap-1 text-slate-500">
                          {isMobile ? <Smartphone size={11} /> : <Monitor size={11} />}
                          <span>{user.device}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Aktif
                    </span>
                    <span className="block text-[10px] text-slate-400 mt-0.5 font-mono tabular-nums">
                      {new Date(user.last_seen).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-500 leading-relaxed">
          <p>
            <b>Sinkronisasi Real-Time:</b> Status kehadiran diperbarui otomatis melalui <strong>Supabase Realtime Presence</strong> untuk memantau trainer, supervisor, dan staf yang aktif secara langsung.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer transition-colors"
        >
          Tutup Pemantau
        </button>
      </div>
    </div>
  );
};
