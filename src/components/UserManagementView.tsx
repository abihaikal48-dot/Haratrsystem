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
        category="Sistem & Hak Akses"
        title="Manajemen Akun & Hak Akses"
        description="Kelola akun pengguna dari 7 divisi, cakupan cabang, status aktif, dan pengaturan ulang kata sandi."
        icon={<Shield size={20} />}
      />

      {/* Matriks Otoritas 7 Peran */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowMatrix((v) => !v)}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 bg-white hover:bg-slate-50 transition-colors cursor-pointer text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-slate-50 text-[#96171B] border border-slate-200 flex items-center justify-center shrink-0">
              <Info size={16} />
            </div>
            <div className="min-w-0">
              <h3 className="font-['Outfit'] text-sm font-bold text-slate-900">
                Pembagian Hak Akses 7 Peran Operasional
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Rincian wewenang penilaian Praktik TC, Uji Lisan (38 Topik), Praktik OJT (97 Item), standar SOP, dan pengaturan sistem.
              </p>
            </div>
          </div>
          <span className="p-1.5 rounded-lg text-slate-500 bg-slate-50 border border-slate-200 shrink-0">
            {showMatrix ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </span>
        </button>

        {showMatrix && (
          <div className="overflow-x-auto border-t border-slate-200">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                  <th className="py-2.5 px-4 min-w-[180px]">Peran</th>
                  <th className="py-2.5 px-3 text-center">Praktik TC</th>
                  <th className="py-2.5 px-3 text-center">Uji Lisan (38)</th>
                  <th className="py-2.5 px-3 text-center">Praktik OJT (97)</th>
                  <th className="py-2.5 px-3 text-center">Verifikasi OJT</th>
                  <th className="py-2.5 px-3 text-center">Target SOP</th>
                  <th className="py-2.5 px-3 text-center">Cakupan Outlet</th>
                  <th className="py-2.5 px-3 text-center">Kelola Akun</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ORDERED_ROLES.map((roleKey) => {
                  const cfg = ROLE_PERMISSIONS[roleKey];
                  const CellCheck = ({ allowed }: { allowed: boolean }) => (
                    <td className="py-2.5 px-3 text-center">
                      {allowed ? (
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-emerald-50 text-emerald-700">
                          <Check size={13} strokeWidth={2.5} />
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-center w-6 h-6 text-slate-300">
                          <Minus size={12} />
                        </span>
                      )}
                    </td>
                  );

                  return (
                    <tr key={roleKey} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{roleKey}</div>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug max-w-xs">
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
                          className={`text-xs font-medium ${
                            cfg.canSwitchGlobalOutlet ? 'text-slate-700' : 'text-amber-700'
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
