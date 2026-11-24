import React, { useState } from 'react';
import { Shield, CheckCircle2 } from 'lucide-react';
import { AppUser } from '../types';
import { PageHeaderBanner } from './PageHeaderBanner';
import { AccountManagementSection } from './AccountManagementSection';

export const UserManagementView: React.FC<{
  currentUser: AppUser;
  onUserChanged: () => void;
}> = ({ currentUser, onUserChanged }) => {
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <PageHeaderBanner
        category="SISTEM & HAK AKSES"
        title="Manajemen Akun & Otoritas Pengguna"
        description="Kelola akun pengguna, peran otorisasi tim, status aktif, reset kata sandi live ke Supabase, serta pergantian sesi aktif."
        icon={<Shield size={22} />}
      />

      <AccountManagementSection
        currentUser={currentUser}
        onUserChanged={onUserChanged}
        onNotify={showToast}
        allowSwitchSession={true}
      />

      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-in slide-in-from-bottom-3 duration-200 border border-slate-700">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
