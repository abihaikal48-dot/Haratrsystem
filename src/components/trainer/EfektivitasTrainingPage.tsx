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
        description="Pantau perkembangan banyak kru dalam berbagai sesi berkala — dari Praktik Onboarding (TC) hingga Uji Lisan dan Ceklis Praktik langsung di outlet."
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
        rightElement={
          onOpenRaporKru ? (
            <button
              type="button"
              onClick={() => onOpenRaporKru('')}
              className="btn-enterprise-secondary text-xs min-h-[40px]"
            >
              <FileCheck size={14} />
              <span>Unduh Rapor &amp; Sertifikat</span>
            </button>
          ) : undefined
        }
      />

      {/* Clean Operational Role Authority Info */}
      <div className="rounded-2xl bg-[#faf6f1] border border-black/8 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0 text-[#5c534c]">
          <ShieldCheck size={15} className="text-[#7a2426] shrink-0" />
          <span className="truncate">
            Akses <strong className="text-[#1f1a17]">{currentUser.role}</strong>: {rolePerm.jobdeskSummary}
          </span>
        </div>
        <div className="flex items-center gap-2.5 text-[11px] font-medium text-[#5c534c] shrink-0">
          <span>
            Uji Lisan:{' '}
            <strong className={rolePerm.canFillUjiLisanV2 ? 'text-[#1d4ed8]' : 'text-[#3d3d3d]'}>
              {rolePerm.canFillUjiLisanV2 ? 'Penilai' : 'Lihat Saja'}
            </strong>
          </span>
          <span className="text-black/20">·</span>
          <span>
            Praktik Outlet:{' '}
            <strong
              className={
                rolePerm.canFillPraktikOjtV2
                  ? 'text-[#047857]'
                  : rolePerm.canVerifyPraktikOjtV2
                  ? 'text-[#b45309]'
                  : 'text-[#3d3d3d]'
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
