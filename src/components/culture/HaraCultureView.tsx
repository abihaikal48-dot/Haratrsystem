import React, { useState } from 'react';
import {
  HARA_ABOUT,
  HARA_VISION,
  HARA_MISSION,
  HARA_OFFICIAL_JOBDESKS,
} from '../../data/haraCulture';
import { Division } from '../../types';
import { HARA_OBJECTIVE_PILLARS } from '../../data/haraObjectiveRubrics';
import {
  ChickenIcon,
  CashierIcon,
  ChiliIcon,
  BroomCleanIcon,
} from '../ui/Icons';
import { PageHeaderBanner } from '../PageHeaderBanner';
import {
  Target,
  Award,
  BookOpen,
  Heart,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';

export const HaraCultureView: React.FC = () => {
  const [activeJobdeskTab, setActiveJobdeskTab] = useState<Division>('Geprek');
  const [selectedPillarKey, setSelectedPillarKey] = useState<'H' | 'A1' | 'R' | 'A2'>('H');
  const activeJobdesk = HARA_OFFICIAL_JOBDESKS[activeJobdeskTab];
  const activePillar =
    HARA_OBJECTIVE_PILLARS.find((p) => p.key === selectedPillarKey) || HARA_OBJECTIVE_PILLARS[0];

  return (
    <div className="space-y-6 pb-8">
      <PageHeaderBanner
        category="Standar Kerja"
        title="Nilai & Budaya Kerja HARA Chicken"
        description={`${HARA_ABOUT.akronim} · ${HARA_ABOUT.tagline} — Pedoman visi, misi, rubrik perilaku kerja objektif, dan standar mutu 4 stasiun outlet.`}
        icon={<Heart size={20} />}
      />

      {/* 1. Filosofi, Visi & Misi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-5">
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#96171B]">
              <Target size={15} />
              <span>Visi Perusahaan</span>
            </div>
            <h2 className="font-['Outfit'] text-lg font-bold text-slate-900">
              Pelopor Ayam Geprek Modern Berkelas Nasional
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              &ldquo;{HARA_VISION}&rdquo;
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              {HARA_ABOUT.deskripsi} {HARA_ABOUT.taglineDesc}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-1">
            <div className="text-xs font-semibold text-slate-500">Slogan Budaya Kerja</div>
            <p className="text-xs font-semibold text-slate-800 italic">
              &ldquo;{HARA_ABOUT.sloganBudaya}&rdquo;
            </p>
          </div>
        </section>

        <section className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#96171B]">
              <ShieldCheck size={15} />
              <span>Misi &amp; Komitmen Operasional</span>
            </div>
            <h2 className="font-['Outfit'] text-lg font-bold text-slate-900 mt-1">
              4 Pilar Komitmen Bisnis Berkelanjutan
            </h2>

            <div className="mt-4 divide-y divide-slate-100">
              {HARA_MISSION.map((item) => (
                <div key={item.no} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                  <span className="w-6 h-6 rounded-md bg-red-50 text-[#96171B] flex items-center justify-center text-xs font-mono font-bold shrink-0 mt-0.5 tabular-nums">
                    {item.no}
                  </span>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* 2. Operasionalisasi Nilai H.A.R.A ke Rubrik Penilaian */}
      <section className="rounded-xl bg-white border border-slate-200 p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="text-xs font-semibold text-[#96171B]">Rubrik Perilaku Kerja (Bobot 25%)</div>
            <h2 className="font-['Outfit'] text-lg font-bold text-slate-900 mt-0.5">
              Penerapan Nilai H.A.R.A dalam Penilaian Harian Kru
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Setiap nilai H.A.R.A diterjemahkan menjadi parameter audit terukur yang mengacu pada kode SOP dan observasi fisik di outlet.
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start sm:self-auto">
            {HARA_OBJECTIVE_PILLARS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setSelectedPillarKey(p.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  selectedPillarKey === p.key
                    ? 'bg-[#96171B] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="font-mono font-bold">{p.key}</span>
                <span className="hidden md:inline font-medium">{p.title.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3.5 lg:pr-4 lg:border-r lg:border-slate-100">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-semibold text-[#96171B]">
                Pilar {activePillar.key} · Bobot 25%
              </span>
              <span className="text-slate-500 font-medium">{activePillar.tagline}</span>
            </div>

            <div>
              <h3 className="font-['Outfit'] text-base font-bold text-slate-900">
                {activePillar.title}
              </h3>
              <p className="text-xs font-semibold text-[#96171B] mt-0.5">
                {activePillar.subtitle}
              </p>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {activePillar.description}
            </p>

            <div className="pt-3 border-t border-slate-100 space-y-1">
              <div className="text-xs font-semibold text-slate-500">Keterkaitan Visi &amp; Misi</div>
              <p className="text-xs text-slate-800 font-medium leading-relaxed">
                {activePillar.visiMisiRef}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                <BookOpen size={14} className="text-[#96171B]" />
                <span>Indikator Verifikasi Lapangan</span>
              </span>
              <span className="text-slate-500 font-mono tabular-nums">
                {activePillar.items.length} parameter audit
              </span>
            </div>

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {activePillar.items.map((item, idx) => (
                <div key={idx} className="py-3 space-y-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 text-xs font-semibold text-slate-900">
                      <span className="font-mono text-slate-400 tabular-nums">{idx + 1}.</span>
                      <span>{item.kriteria}</span>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[#96171B] shrink-0">
                      {item.kode_sop}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 pl-5">
                    Verifikasi: <span className="text-slate-700">{item.metode_verifikasi}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Ringkasan 4 Jobdesk Stasiun Outlet */}
      <section className="rounded-xl bg-white border border-slate-200 p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="text-xs font-semibold text-[#96171B]">Pembagian Stasiun Kerja</div>
            <h2 className="font-['Outfit'] text-lg font-bold text-slate-900 mt-0.5">
              4 Jobdesk Resmi Operasional Outlet
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Standar fokus kerja, target KPI, keamanan pangan, dan 5 parameter mutu kritis per stasiun.
            </p>
          </div>

          <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100">
            {(['Kitchen', 'Kasir', 'Geprek', 'Helper'] as Division[]).map((st) => {
              const IconComp =
                st === 'Kitchen'
                  ? ChickenIcon
                  : st === 'Kasir'
                  ? CashierIcon
                  : st === 'Geprek'
                  ? ChiliIcon
                  : BroomCleanIcon;

              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setActiveJobdeskTab(st)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeJobdeskTab === st
                      ? 'bg-[#96171B] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <IconComp size={14} />
                  <span>{st}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-4">
            <div>
              <div className="text-xs font-mono font-semibold text-amber-700">{activeJobdesk.tagline}</div>
              <h3 className="font-['Outfit'] text-base font-bold text-slate-900 mt-0.5">
                {activeJobdesk.title}
              </h3>
              <p className="text-xs text-slate-500">{activeJobdesk.subtitle}</p>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">
              {activeJobdesk.focusArea}
            </p>

            <div className="divide-y divide-slate-100 border-t border-slate-100 text-xs">
              <div className="py-3 space-y-1">
                <div className="font-semibold text-slate-800">Target KPI Stasiun</div>
                <p className="text-emerald-700 font-medium leading-relaxed">{activeJobdesk.kpiTarget}</p>
              </div>
              <div className="py-3 space-y-1">
                <div className="font-semibold text-slate-800">Titik Kontrol Keamanan Pangan (HACCP)</div>
                <p className="text-slate-600 leading-relaxed">{activeJobdesk.safetyHaccp}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 lg:pl-6 lg:border-l lg:border-slate-100 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <h4 className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Award size={14} className="text-[#96171B]" />
                <span>5 Parameter Mutu Kritis Lapangan</span>
              </h4>
              <span className="text-slate-400 font-mono">Wajib 100% Sesuai</span>
            </div>

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {activeJobdesk.criticalParameters.map((param, idx) => (
                <div key={idx} className="py-2.5 flex items-start gap-2.5 text-xs text-slate-700">
                  <CheckCircle2 size={14} className="text-[#96171B] shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{param}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
