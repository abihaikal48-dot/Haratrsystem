import React, { useState } from 'react';
import {
  BarChart3,
  ClipboardCheck,
  Mic,
  ShieldCheck,
  GitCompareArrows,
  FileCheck,
} from 'lucide-react';
import type { AppUser } from '../../types';
import { getRolePermission } from '../../lib/rbac';
import { PageHeaderBanner } from '../PageHeaderBanner';
import { OnboardingVsOjtComparisonTab } from './OnboardingVsOjtComparisonTab';
import { UjiLisanV2Tab } from './UjiLisanV2Tab';
import { PraktikOJTV2Tab } from './PraktikOJTV2Tab';

export type EfektivitasSubTab = 'komparasi' | 'uji_lisan_v2' | 'praktik_ojt_v2';

interface EfektivitasTrainingPageProps {
  selectedOutletCode?: string;
  currentUser: AppUser;
  initialSubTab?: EfektivitasSubTab;
  onOpenRaporKru?: (kruName: string) => void;
}

export const EfektivitasTrainingPage: React.FC<EfektivitasTrainingPageProps> = ({
  selectedOutletCode = 'ALL',
  currentUser,
  initialSubTab,
  onOpenRaporKru,
}) => {
  const rolePerm = getRolePermission(currentUser?.role);
  const defaultTab: EfektivitasSubTab =
    initialSubTab ||
    (currentUser?.role === 'Kepala Outlet' ? 'praktik_ojt_v2' : 'komparasi');

  const [activeTab, setActiveTab] = useState<EfektivitasSubTab>(defaultTab);
  const [preselectedCrew, setPreselectedCrew] = useState<{ name: string; outlet: string } | null>(null);

  const handleJumpToUjiLisan = (crewName: string, outletCode: string) => {
    setPreselectedCrew({ name: crewName, outlet: outletCode });
    setActiveTab('uji_lisan_v2');
  };

  const handleJumpToPraktikOjt = (crewName: string, outletCode: string) => {
    setPreselectedCrew({ name: crewName, outlet: outletCode });
    setActiveTab('praktik_ojt_v2');
  };

  return (
    <div className="space-y-5">
      <PageHeaderBanner
        category="Evaluasi OJT Cabang"
        title="Efektivitas Training & Evaluasi OJT"
        description="Bandingkan hasil Praktik Onboarding (TC) dengan Uji Lisan SOP dan Penilaian Praktik langsung di outlet."
        icon={<BarChart3 size={20} />}
        tabs={[
          {
            id: 'komparasi',
            label: 'Perbandingan Hasil',
            icon: GitCompareArrows,
          },
          {
            id: 'uji_lisan_v2',
            label: 'Uji Lisan (Trainer)',
            icon: Mic,
          },
          {
            id: 'praktik_ojt_v2',
            label: 'Praktik Outlet (KO / SPV)',
            icon: ClipboardCheck,
          },
        ]}
        activeTab={activeTab}
        onSelectTab={(id) => setActiveTab(id as EfektivitasSubTab)}
        actions={
          onOpenRaporKru ? (
            <button
              type="button"
              onClick={() => onOpenRaporKru('')}
              className="btn-secondary-enterprise text-xs"
            >
              <FileCheck size={14} className="text-[#96171B]" />
              <span>Unduh Rapor &amp; Sertifikat</span>
            </button>
          ) : undefined
        }
      />

      {/* Clean Operational Role Authority Info */}
      <div className="rounded-xl bg-white border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0 text-slate-600">
          <ShieldCheck size={15} className="text-[#96171B] shrink-0" />
          <span className="truncate">
            Akses <strong className="text-slate-900">{currentUser.role}</strong>: {rolePerm.jobdeskSummary}
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500 shrink-0">
          <span>
            Uji Lisan:{' '}
            <strong className={rolePerm.canFillUjiLisanV2 ? 'text-blue-700' : 'text-slate-700'}>
              {rolePerm.canFillUjiLisanV2 ? 'Penilai' : 'Lihat Saja'}
            </strong>
          </span>
          <span className="text-slate-300">·</span>
          <span>
            Praktik Outlet:{' '}
            <strong
              className={
                rolePerm.canFillPraktikOjtV2
                  ? 'text-emerald-700'
                  : rolePerm.canVerifyPraktikOjtV2
                  ? 'text-amber-700'
                  : 'text-slate-700'
              }
            >
              {rolePerm.canFillPraktikOjtV2
                ? 'Penilai (KO/SPV)'
                : rolePerm.canVerifyPraktikOjtV2
                ? 'Verifikator (Trainer)'
                : 'Lihat Saja'}
            </strong>
          </span>
        </div>
      </div>

      {activeTab === 'komparasi' && (
        <OnboardingVsOjtComparisonTab
          selectedOutletCode={selectedOutletCode}
          currentUser={currentUser}
          onJumpToUjiLisan={handleJumpToUjiLisan}
          onJumpToPraktikOjt={handleJumpToPraktikOjt}
        />
      )}

      {activeTab === 'uji_lisan_v2' && (
        <UjiLisanV2Tab
          currentUser={currentUser}
          preselectedCrewName={preselectedCrew?.name}
          preselectedOutletCode={preselectedCrew?.outlet}
        />
      )}

      {activeTab === 'praktik_ojt_v2' && (
        <PraktikOJTV2Tab
          currentUser={currentUser}
          preselectedCrewName={preselectedCrew?.name}
          preselectedOutletCode={preselectedCrew?.outlet}
        />
      )}
    </div>
  );
};
