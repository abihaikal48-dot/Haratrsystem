import React, { useState } from 'react';
import {
  BarChart3,
  ClipboardCheck,
  Mic,
  TrendingUp,
  ShieldCheck,
  GitCompareArrows,
} from 'lucide-react';
import type { AppUser } from '../../types';
import { getRolePermission } from '../../lib/rbac';
import { PageHeaderBanner } from '../PageHeaderBanner';
import { OnboardingVsOjtComparisonTab } from './OnboardingVsOjtComparisonTab';
import { UjiLisanV2Tab } from './UjiLisanV2Tab';
import { PraktikOJTV2Tab } from './PraktikOJTV2Tab';
import { NewCrewTrainingEffectivenessView } from './NewCrewTrainingEffectivenessView';

export type EfektivitasSubTab = 'komparasi' | 'uji_lisan_v2' | 'praktik_ojt_v2' | 'matriks_l1_l4';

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
        category="EFEKTIVITAS TRAINING & INSTRUMEN V2"
        title="Efektivitas Training & Komparasi Onboarding vs OJT"
        description="Bandingkan hasil praktik Training Center (Onboarding) dengan capaian aktual di outlet melalui Lembar Uji Lisan SOP v2 (38 Topik) dan Formulir Praktik OJT v2 (97 Item)."
        icon={<BarChart3 size={22} />}
        tabs={[
          {
            id: 'komparasi',
            label: 'Komparasi TC vs OJT',
            icon: GitCompareArrows,
          },
          {
            id: 'uji_lisan_v2',
            label: 'Uji Lisan SOP v2 (38 Topik)',
            icon: Mic,
          },
          {
            id: 'praktik_ojt_v2',
            label: 'Formulir Praktik OJT v2 (97 Item)',
            icon: ClipboardCheck,
          },
          {
            id: 'matriks_l1_l4',
            label: 'Matriks Efektivitas L1–L4',
            icon: TrendingUp,
          },
        ]}
        activeTab={activeTab}
        onSelectTab={(id) => setActiveTab(id as EfektivitasSubTab)}
      />

      {/* Crisp Role Authority Strip */}
      <div className="rounded-2xl bg-white border border-slate-200/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <ShieldCheck size={16} className="text-[#96171B] shrink-0" />
          <div className="min-w-0">
            <span className="font-bold text-slate-900">Otoritas Peran Anda ({currentUser.role}):</span>{' '}
            <span className="text-slate-600">{rolePerm.jobdeskSummary}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
          <span
            className={`px-2.5 py-1 rounded-lg border ${
              rolePerm.canFillUjiLisanV2
                ? 'bg-blue-50 text-blue-800 border-blue-200'
                : 'bg-slate-50 text-slate-500 border-slate-200'
            }`}
          >
            Uji Lisan v2: {rolePerm.canFillUjiLisanV2 ? 'Dapat Mengisi' : 'Lihat Saja'}
          </span>
          <span
            className={`px-2.5 py-1 rounded-lg border ${
              rolePerm.canFillPraktikOjtV2
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : rolePerm.canVerifyPraktikOjtV2
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-slate-50 text-slate-500 border-slate-200'
            }`}
          >
            Praktik 97 Item:{' '}
            {rolePerm.canFillPraktikOjtV2
              ? 'Penilai (KO/SPV)'
              : rolePerm.canVerifyPraktikOjtV2
              ? 'Verifikator (Trainer)'
              : 'Lihat Saja'}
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

      {activeTab === 'matriks_l1_l4' && (
        <NewCrewTrainingEffectivenessView
          selectedOutletCode={selectedOutletCode}
          onOpenRaporKru={onOpenRaporKru}
          hideV2Tabs
        />
      )}
    </div>
  );
};
