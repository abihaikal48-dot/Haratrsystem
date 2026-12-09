import React, { useState } from 'react';
import { Shield, CheckCircle2, Check, Minus, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { AppUser } from '../types';
import { ROLE_PERMISSIONS } from '../lib/rbac';
import { PageHeaderBanner } from './PageHeaderBanner';
import { AccountManagementSection } from './AccountManagementSection';

const ORDERED_ROLES = [
  'Admin',
  'Trainer',
  'Onboarding',
  'RnD',
  'Kepala Outlet',
  'Area Supervisor',
  'SPV Rekrutmen',
] as const;

export const UserManagementView: React.FC<{
  currentUser: AppUser;
  onUserChanged: () => void;
}> = ({ currentUser, onUserChanged }) => {
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showMatrix, setShowMatrix] = useState(true);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <PageHeaderBanner
        category="SISTEM & HAK AKSES"
        title="Manajemen Akun & Otoritas Pengguna"
        description="Pusat pengelolaan akun tunggal Hara TROS — atur peran 7 divisi sesuai jobdesk, cakupan outlet, status aktif, serta reset sandi live ke Supabase."
        icon={<Shield size={22} />}
      />

      {/* Matriks Otoritas 7 Peran (Jobdesk RBAC) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <button
          type="button"
          onClick={() => setShowMatrix((v) => !v)}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 bg-slate-50/70 hover:bg-slate-50 transition-colors cursor-pointer text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#96171B]/10 text-[#96171B] border border-[#96171B]/20 flex items-center justify-center shrink-0">
              <Info size={17} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900">
                Matriks Otoritas 7 Peran (Jobdesk RBAC HARA Chicken)
              </h3>
              <p className="text-xs text-slate-500">
                Pembagian hak isi Praktik TC, Uji Lisan v2 (38 Topik), Praktik OJT v2 (97 Item), Target SOP, dan Pengaturan Sistem.
              </p>
            </div>
          </div>
          <span className="p-1.5 rounded-lg text-slate-500 bg-white border border-slate-200 shrink-0">
            {showMatrix ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </span>
        </button>

        {showMatrix && (
          <div className="overflow-x-auto border-t border-slate-200/80">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase tracking-wider border-b border-slate-200">
                  <th className="py-3 px-4 min-w-[170px]">Peran / Role</th>
                  <th className="py-3 px-3 text-center">Praktik TC</th>
                  <th className="py-3 px-3 text-center">Uji Lisan v2 (38)</th>
                  <th className="py-3 px-3 text-center">Praktik OJT (97)</th>
                  <th className="py-3 px-3 text-center">Verifikasi OJT</th>
                  <th className="py-3 px-3 text-center">Target SOP</th>
                  <th className="py-3 px-3 text-center">Cakupan Outlet</th>
                  <th className="py-3 px-3 text-center">Kelola Akun</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ORDERED_ROLES.map((roleKey) => {
                  const cfg = ROLE_PERMISSIONS[roleKey];
                  const CellCheck = ({ allowed }: { allowed: boolean }) => (
                    <td className="py-2.5 px-3 text-center">
                      {allowed ? (
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Check size={13} strokeWidth={2.5} />
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-50 text-slate-300">
                          <Minus size={12} />
                        </span>
                      )}
                    </td>
                  );

                  return (
                    <tr key={roleKey} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border ${cfg.badgeColor}`}>
                            {roleKey}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1 leading-snug max-w-xs">
                          {cfg.jobdeskSummary}
                        </p>
                      </td>
                      <CellCheck allowed={cfg.canFillPracticeTC} />
                      <CellCheck allowed={cfg.canFillUjiLisanV2} />
                      <CellCheck allowed={cfg.canFillPraktikOjtV2} />
                      <CellCheck allowed={cfg.canVerifyPraktikOjtV2} />
                      <CellCheck allowed={cfg.canEditSopTargets} />
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                            cfg.canSwitchGlobalOutlet
                              ? 'bg-slate-100 text-slate-700 border-slate-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {cfg.canSwitchGlobalOutlet ? 'Semua Outlet' : 'Cabang Sendiri'}
                        </span>
                      </td>
                      <CellCheck allowed={cfg.canManageUsers} />
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
