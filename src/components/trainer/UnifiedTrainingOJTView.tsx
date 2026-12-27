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
        category="Training & OJT"
        title="Monitoring OJT Cabang"
        description="Pantau progres harian kru baru di outlet (Hari 1–45), panduan kerja harian, dan catatan pendampingan lapangan."
        icon={<CalendarCheck size={20} />}
        tabs={[
          {
            id: 'monitoring',
            label: 'Progres OJT Kru',
            icon: Users,
          },
          {
            id: 'panduan',
            label: 'Panduan 30 Hari',
            icon: BookOpen,
          },
          {
            id: 'logbook',
            label: 'Catatan Pendampingan',
            icon: FileText,
          },
        ]}
        activeTab={activeTab}
        onSelectTab={(id) => setActiveTab(id as TrainingOJTSubTab)}
        rightElement={
          onOpenEfektivitas ? (
            <button
              type="button"
              onClick={onOpenEfektivitas}
              className="btn-enterprise-primary text-xs min-h-[40px]"
            >
              <BarChart3 size={14} />
              <span>Efektivitas Training</span>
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
