import React, { useState } from 'react';
import {
  CalendarCheck, Users, BookOpen, FileText, BarChart3, ArrowRight
} from 'lucide-react';
import { CrewTrainingMonitoringView } from './CrewTrainingMonitoringView';
import { ProgramOJT30HariView } from './ProgramOJT30HariView';
import { OnboardingActivityLogView } from './OnboardingActivityLogView';
import { PageHeaderBanner } from '../PageHeaderBanner';

export type TrainingOJTSubTab =
  | 'monitoring'
  | 'panduan'
  | 'logbook';

interface UnifiedTrainingOJTViewProps {
  selectedOutletCode?: string;
  onOpenRaporKru?: (kruName: string) => void;
  onOpenEfektivitas?: () => void;
  initialSubTab?: TrainingOJTSubTab;
}

export const UnifiedTrainingOJTView: React.FC<UnifiedTrainingOJTViewProps> = ({
  selectedOutletCode = 'ALL',
  onOpenRaporKru,
  onOpenEfektivitas,
  initialSubTab = 'monitoring',
}) => {
  const [activeTab, setActiveTab] = useState<TrainingOJTSubTab>(initialSubTab);

  return (
    <div className="space-y-6">
      <PageHeaderBanner
        category="MONITORING OJT CABANG"
        title="Pusat Monitoring OJT 30 Hari Kru Outlet"
        description="Pemantauan progres harian kru baru di cabang (H1–H45), panduan kepatuhan SOP stasiun kerja, dan logbook observasi lapangan."
        icon={<CalendarCheck size={22} />}
        tabs={[
          {
            id: 'monitoring',
            label: 'Matriks Monitoring OJT (H1–H45)',
            icon: Users,
          },
          {
            id: 'panduan',
            label: 'Panduan OJT Harian',
            icon: BookOpen,
          },
          {
            id: 'logbook',
            label: 'Logbook Audit Lapangan',
            icon: FileText,
          },
        ]}
        activeTab={activeTab}
        onSelectTab={(id) => setActiveTab(id as TrainingOJTSubTab)}
        actions={
          onOpenEfektivitas ? (
            <button
              type="button"
              onClick={onOpenEfektivitas}
              className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#96171B] hover:bg-[#7A1216] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <BarChart3 size={14} />
              <span>Buka Efektivitas Training v2</span>
              <ArrowRight size={13} />
            </button>
          ) : undefined
        }
      />

      {activeTab === 'monitoring' && (
        <CrewTrainingMonitoringView
          selectedOutletCode={selectedOutletCode}
          onOpenRaporKru={onOpenRaporKru}
        />
      )}

      {activeTab === 'panduan' && (
        <ProgramOJT30HariView
          selectedOutletCode={selectedOutletCode}
        />
      )}

      {activeTab === 'logbook' && (
        <OnboardingActivityLogView
          selectedOutletCode={selectedOutletCode}
        />
      )}
    </div>
  );
};
