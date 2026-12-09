import {
  Kru,
  Outlet,
  Division,
  OnboardingBatch,
  OnboardingParticipant,
  OJTCrewMonitoringRecord,
  PenilaianPraktikOnboardingProduk,
  HasilUjianKruMingguan,
  ObservasiLapangan,
  AuditAttitudeHara,
  KartuKeluhan,
  TraineeRecord,
  UjiLisanV2Record,
  PraktikOJTV2Record,
} from '../types';
import { hitungHariKerja } from '../data/onboardingCurriculumData';
import { getReadableOutletName } from './outletAutoCode';

export type EffectivenessStatus =
  | 'Sangat Efektif'
  | 'Efektif'
  | 'Perlu Penguatan'
  | 'Remedial'
  | 'Belum Diukur';

export interface CrewEffectivenessProfile {
  id: string;
  kruId: string;
  namaKru: string;
  divisi: Division;
  kodeOutlet: string;
  namaOutlet: string;
  tanggalMasuk: string;
  hariKerja: number;
  isNewCrew: boolean;
  sumberKruBaru: string;

  // Pre-Test vs Post-Test Progression
  preScore: number | null;
  postScore: number | null;
  preLabel: string;
  postLabel: string;
  deltaScore: number | null;
  normalizedGainPct: number | null;

  // 4-Level Kirkpatrick Scores (0-100, null if no real data yet)
  l1Reaksi: number | null;
  l2Kompetensi: number | null;
  l3Perilaku: number | null;
  l4Dampak: number | null;

  // Overall Training Effectiveness Index (IET 0-100)
  ietScore: number | null;
  status: EffectivenessStatus;
  siapMandiri: boolean;

  // Evidence Counts & Operational Indicators
  practiceCount: number;
  avgPracticeScore: number | null;
  sosOnTimePct: number | null;
  criticalFailCount: number;
  examCount: number;
  avgExamScore: number | null;
  ojtProgressPct: number | null;
  ojtDay: number | null;
  ojtStatus: string | null;
  gateScores: {
    g1: number | null;
    g2: number | null;
    g3: number | null;
    g4: number | null;
  };
  observasiCount: number;
  observasiSesuaiPct: number | null;
  attitudeScore: number | null;
  complaintCount: number;
  batchName: string | null;
  attendancePct: number | null;

  // Latest manual/saved TraineeRecord for direct editing
  savedRecordId: string | null;
  catatanKekuatan: string;
  catatanKelemahan: string;
  catatanActionPlan: string;
  lastEvaluatedAt: string | null;

  // Revisi v2 Live Instruments
  ujiLisanV2: {
    skor: number;
    persen: number;
    keputusan: 'LULUS' | 'REMEDIAL';
    kritisLulus: boolean;
    paket: 'A' | 'B' | 'C';
    tanggal: string;
  } | null;
  praktikOjtV2: {
    terlaksana: number;
    berlaku: number;
    na: number;
    capaianPersen: number;
    keputusan: 'TUNTAS' | 'BELUM TUNTAS';
    verifikasiStatus: string;
    tanggal: string;
  } | null;

  // Automated Plain-Language Diagnostic
  ringkasanDiagnostik: string;
  rekomendasiTindakan: string;
}

export interface EffectivenessSummaryStats {
  totalCrew: number;
  measuredCrew: number;
  avgIET: number | null;
  avgL1: number | null;
  avgL2: number | null;
  avgL3: number | null;
  avgL4: number | null;
  avgPre: number | null;
  avgPost: number | null;
  avgDelta: number | null;
  improvedPct: number | null;
  readyCount: number;
  readyPct: number;
  needCoachingCount: number;
  remedialCount: number;
  unmeasuredCount: number;
  tcToOutletGap: number | null; // L3 - L2
}

export interface DivisionEffectivenessRow {
  divisi: Division;
  totalCrew: number;
  measuredCrew: number;
  avgPre: number;
  avgPost: number;
  avgIET: number;
  avgL2: number;
  avgL3: number;
  readyPct: number;
}

export interface GateTrendRow {
  stage: string;
  avgScore: number;
  evaluatedCount: number;
  target: number;
}

export interface EffectivenessEngineInput {
  kruList: Kru[];
  outlets: Outlet[];
  batches: OnboardingBatch[];
  practices: PenilaianPraktikOnboardingProduk[];
  ojtRecords: OJTCrewMonitoringRecord[];
  weeklyExams: HasilUjianKruMingguan[];
  observasiList: ObservasiLapangan[];
  attitudes: AuditAttitudeHara[];
  keluhanList: KartuKeluhan[];
  traineeRecords: TraineeRecord[];
  ujiLisanV2List?: UjiLisanV2Record[];
  praktikOjtV2List?: PraktikOJTV2Record[];
}

function normalizeName(name?: string | null): string {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function avg(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const total = nums.reduce((acc, v) => acc + v, 0);
  return Math.round((total / nums.length) * 10) / 10;
}

function clampScore(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val * 10) / 10));
}

function normalizeOutletCode(rawCode: string, outlets: Outlet[]): string {
  const clean = String(rawCode || '').trim();
  if (!clean) return 'HC-HQ';
  const exact = outlets.find(
    (o) =>
      o.kode_outlet.toLowerCase() === clean.toLowerCase() ||
      o.nama_outlet.toLowerCase() === clean.toLowerCase()
  );
  if (exact) return exact.kode_outlet;
  const partial = outlets.find(
    (o) =>
      o.nama_outlet.toLowerCase().includes(clean.toLowerCase()) ||
      clean.toLowerCase().includes(o.nama_outlet.replace(/^hara chicken\s+/i, '').toLowerCase())
  );
  return partial ? partial.kode_outlet : clean;
}

export function computeNewCrewEffectiveness(input: EffectivenessEngineInput): CrewEffectivenessProfile[] {
  const {
    kruList,
    outlets,
    batches,
    practices,
    ojtRecords,
    weeklyExams,
    observasiList,
    attitudes,
    keluhanList,
    traineeRecords,
    ujiLisanV2List = [],
    praktikOjtV2List = [],
  } = input;

  // Build unified crew roster keyed by normalized name so data across tables links accurately
  interface RosterSeed {
    kruId: string;
    namaKru: string;
    divisi: Division;
    kodeOutlet: string;
    tanggalMasuk: string;
    hariKerja: number;
    isNewCrew: boolean;
    sumberKruBaru: string;
    participant?: OnboardingParticipant;
    batchName?: string;
    ojt?: OJTCrewMonitoringRecord;
  }

  const rosterMap = new Map<string, RosterSeed>();

  // 1. Master Kru
  kruList.forEach((k) => {
    if (k.status_aktif === 'Nonaktif') return;
    const key = normalizeName(k.nama_kru);
    if (!key) return;
    const hariKerja = hitungHariKerja(k.tanggal_masuk);
    const isNew = hariKerja >= 1 && hariKerja <= 45;
    rosterMap.set(key, {
      kruId: k.id,
      namaKru: k.nama_kru.trim(),
      divisi: k.divisi || 'Kitchen',
      kodeOutlet: normalizeOutletCode(k.outlet_penempatan || k.kode_outlet, outlets),
      tanggalMasuk: k.tanggal_masuk || '',
      hariKerja,
      isNewCrew: isNew,
      sumberKruBaru: isNew ? `Masa kerja ${hariKerja} hari (1-45 hari)` : 'Kru Reguler / Retraining',
    });
  });

  // 2. Onboarding Batch Participants
  batches.forEach((batch) => {
    const pesertaList = Array.isArray(batch.peserta) ? batch.peserta : [];
    pesertaList.forEach((p) => {
      const key = normalizeName(p.nama_kru);
      if (!key) return;
      const isBatchNew = p.tipe === 'Karyawan Baru (1-45 Hari)' || (p.hari_kerja > 0 && p.hari_kerja <= 45);
      const existing = rosterMap.get(key);
      if (existing) {
        existing.participant = p;
        existing.batchName = batch.nama_batch || batch.nomor_batch;
        if (isBatchNew) {
          existing.isNewCrew = true;
          existing.sumberKruBaru = `Peserta Onboarding (${batch.nomor_batch})`;
        }
      } else {
        const hari = p.hari_kerja || hitungHariKerja(p.tanggal_masuk);
        rosterMap.set(key, {
          kruId: p.kru_id || `ob-${key}`,
          namaKru: p.nama_kru.trim(),
          divisi: p.divisi || 'Kitchen',
          kodeOutlet: normalizeOutletCode(p.kode_outlet, outlets),
          tanggalMasuk: p.tanggal_masuk || batch.tanggal_mulai || '',
          hariKerja: hari,
          isNewCrew: isBatchNew || hari <= 45,
          sumberKruBaru: isBatchNew ? `Peserta Onboarding (${batch.nomor_batch})` : 'Retraining Batch',
          participant: p,
          batchName: batch.nama_batch || batch.nomor_batch,
        });
      }
    });
  });

  // 3. Active OJT 30-Day Monitoring Cohort
  ojtRecords.forEach((ojt) => {
    const key = normalizeName(ojt.nama_kru);
    if (!key) return;
    const existing = rosterMap.get(key);
    if (existing) {
      existing.ojt = ojt;
      existing.isNewCrew = true;
      if (!existing.sumberKruBaru.includes('OJT')) {
        existing.sumberKruBaru = `Cohort OJT 30 Hari (Hari ke-${ojt.hari_berjalan})`;
      }
    } else {
      rosterMap.set(key, {
        kruId: ojt.kru_id || ojt.id,
        namaKru: ojt.nama_kru.trim(),
        divisi: ojt.divisi || 'Kitchen',
        kodeOutlet: normalizeOutletCode(ojt.kode_outlet, outlets),
        tanggalMasuk: ojt.tanggal_mulai || ojt.join_date || '',
        hariKerja: ojt.hari_berjalan || 1,
        isNewCrew: true,
        sumberKruBaru: `Cohort OJT 30 Hari (Hari ke-${ojt.hari_berjalan})`,
        ojt,
      });
    }
  });

  // 4. Trainee Outlet Records (especially Pendampingan OJT Kru Baru)
  traineeRecords.forEach((tr) => {
    const key = normalizeName(tr.nama_kru);
    if (!key) return;
    const isTrNew = tr.tipe_bimbingan === 'Pendampingan OJT Kru Baru';
    const existing = rosterMap.get(key);
    if (existing) {
      if (isTrNew) {
        existing.isNewCrew = true;
        if (existing.sumberKruBaru === 'Kru Reguler / Retraining') {
          existing.sumberKruBaru = 'Pendampingan OJT Kru Baru';
        }
      }
    } else {
      const hari = hitungHariKerja(tr.tanggal_mulai);
      rosterMap.set(key, {
        kruId: `tr-${tr.id}`,
        namaKru: tr.nama_kru.trim(),
        divisi: tr.divisi || 'Kitchen',
        kodeOutlet: normalizeOutletCode(tr.kode_outlet, outlets),
        tanggalMasuk: tr.tanggal_mulai || '',
        hariKerja: hari,
        isNewCrew: isTrNew || hari <= 45,
        sumberKruBaru: isTrNew ? 'Pendampingan OJT Kru Baru' : tr.tipe_bimbingan,
      });
    }
  });

  // 5. Revisi v2 Uji Lisan & Praktik OJT records (ensure any evaluated crew appears in Ringkasan)
  ujiLisanV2List.forEach((ul) => {
    const key = normalizeName(ul.nama_kru);
    if (!key) return;
    const isNew = ul.status_kru === 'Kru Baru (Pra-Outlet)';
    if (!rosterMap.has(key)) {
      rosterMap.set(key, {
        kruId: ul.kru_id || `ulv2-${ul.id}`,
        namaKru: ul.nama_kru.trim(),
        divisi: 'Kitchen',
        kodeOutlet: normalizeOutletCode(ul.kode_outlet, outlets),
        tanggalMasuk: ul.tanggal_uji || '',
        hariKerja: Math.max(1, hitungHariKerja(ul.tanggal_uji)),
        isNewCrew: isNew,
        sumberKruBaru: isNew ? 'Uji Lisan SOP v2 (Kru Baru)' : 'Uji Lisan SOP v2 (Eksisting)',
      });
    } else if (isNew) {
      const ex = rosterMap.get(key)!;
      ex.isNewCrew = true;
    }
  });

  praktikOjtV2List.forEach((pr) => {
    const key = normalizeName(pr.nama_kru);
    if (!key) return;
    const isNew = pr.status_kru === 'Kru Baru (Pra-Outlet)';
    if (!rosterMap.has(key)) {
      rosterMap.set(key, {
        kruId: pr.kru_id || `pojt2-${pr.id}`,
        namaKru: pr.nama_kru.trim(),
        divisi: 'Kitchen',
        kodeOutlet: normalizeOutletCode(pr.kode_outlet, outlets),
        tanggalMasuk: pr.mulai_ojt || '',
        hariKerja: Math.max(1, hitungHariKerja(pr.mulai_ojt)),
        isNewCrew: isNew,
        sumberKruBaru: isNew ? 'Formulir Praktik OJT v2 (Kru Baru)' : 'Formulir Praktik OJT v2 (Eksisting)',
      });
    } else if (isNew) {
      const ex = rosterMap.get(key)!;
      ex.isNewCrew = true;
    }
  });

  // Build profiles by joining real records across all tables
  const profiles: CrewEffectivenessProfile[] = [];
  const usedKruIds = new Set<string>();

  rosterMap.forEach((seed, key) => {
    const crewPractices = practices
      .filter((p) => normalizeName(p.nama_kru || p.kru_nama) === key)
      .sort((a, b) => new Date(a.tanggal || a.created_at).getTime() - new Date(b.tanggal || b.created_at).getTime());

    const crewExams = weeklyExams
      .filter((e) => normalizeName(e.nama_kru) === key)
      .sort((a, b) => (a.mingguNomor || 0) - (b.mingguNomor || 0));

    const crewObs = observasiList.filter((o) => normalizeName(o.nama_kru) === key);
    const crewAttitudes = attitudes.filter((a) => normalizeName(a.nama_kru) === key);
    const crewComplaints = keluhanList.filter((c) => normalizeName(c.nama_kru_terkait) === key);

    const crewTraineeRecords = traineeRecords
      .filter((t) => normalizeName(t.nama_kru) === key)
      .sort((a, b) => new Date(b.created_at || b.tanggal_mulai).getTime() - new Date(a.created_at || a.tanggal_mulai).getTime());

    const latestTrainee = crewTraineeRecords[0] || null;
    const ojt = seed.ojt;
    const participant = seed.participant;

    // Revisi v2 latest Uji Lisan & Praktik OJT records for this crew
    const latestUjiLisanV2 =
      ujiLisanV2List
        .filter((u) => normalizeName(u.nama_kru) === key)
        .sort((a, b) =>
          (b.tanggal_uji || b.created_at || '').localeCompare(a.tanggal_uji || a.created_at || '')
        )[0] || null;

    const latestPraktikV2 =
      praktikOjtV2List
        .filter((p) => normalizeName(p.nama_kru) === key)
        .sort((a, b) =>
          (b.updated_at || b.created_at || '').localeCompare(a.updated_at || a.created_at || '')
        )[0] || null;

    // Practice signals
    const practiceScores = crewPractices
      .map((p) => Number(p.skor_akhir ?? p.total_skor))
      .filter((n) => Number.isFinite(n) && n > 0);
    const avgPracticeScore = avg(practiceScores);

    const practicesWithTimer = crewPractices.filter(
      (p) => Number(p.target_detik || p.standar_durasi_detik) > 0 && Number(p.waktu_detik ?? p.durasi_detik) > 0
    );
    const onTimeCount = practicesWithTimer.filter((p) => {
      const actual = Number(p.waktu_detik ?? p.durasi_detik);
      const target = Number(p.target_detik || p.standar_durasi_detik);
      return actual <= target * 1.05; // 5% operational grace margin
    }).length;
    const sosOnTimePct =
      practicesWithTimer.length > 0 ? Math.round((onTimeCount / practicesWithTimer.length) * 100) : null;

    const criticalPracticeFails = crewPractices.filter((p) => Boolean(p.gagal_titik_kritis)).length;

    // Exam signals
    const examScores = crewExams
      .map((e) => Number(e.skor_akhir_komposit))
      .filter((n) => Number.isFinite(n));
    const avgExamScore = avg(examScores);

    // OJT Gate signals
    const g1 = ojt?.evaluasi_gates?.gate_1_day_7?.skor_akhir ?? null;
    const g2 = ojt?.evaluasi_gates?.gate_2_day_14?.skor_akhir ?? null;
    const g3 = ojt?.evaluasi_gates?.gate_3_day_21?.skor_akhir ?? null;
    const g4 = ojt?.evaluasi_gates?.gate_4_day_30?.skor_akhir ?? null;
    const gateNumList = [g1, g2, g3, g4].filter((v): v is number => v !== null && Number.isFinite(v));

    const gateCriticalFails = [
      ojt?.evaluasi_gates?.gate_1_day_7,
      ojt?.evaluasi_gates?.gate_2_day_14,
      ojt?.evaluasi_gates?.gate_3_day_21,
      ojt?.evaluasi_gates?.gate_4_day_30,
    ].reduce((acc, g) => acc + (g?.deviasi_kritis_ditemukan?.length || 0), 0);

    const v2KritisFailCount =
      latestUjiLisanV2 && !latestUjiLisanV2.kritis_lulus_semua
        ? Math.max(1, latestUjiLisanV2.kritis_gagal_nos?.length || 1)
        : 0;
    const criticalFailCount = criticalPracticeFails + gateCriticalFails + v2KritisFailCount;

    // Field observations
    const obsScores = crewObs.map((o) =>
      o.hasil === 'Sesuai Standar' ? 100 : o.hasil === 'Perlu Perbaikan' ? 65 : 30
    );
    const observasiSesuaiPct =
      crewObs.length > 0
        ? Math.round((crewObs.filter((o) => o.hasil === 'Sesuai Standar').length / crewObs.length) * 100)
        : null;

    // Attitude HARA
    const attitudeScore = avg(
      crewAttitudes.map((a) => Number(a.skor_rata_rata)).filter((n) => Number.isFinite(n) && n > 0)
    );

    // Onboarding Attendance
    let attendancePct: number | null = null;
    if (participant && participant.absensi) {
      const vals = Object.values(participant.absensi);
      if (vals.length > 0) {
        attendancePct = Math.round((vals.filter(Boolean).length / vals.length) * 100);
      }
    }

    // =========================================================
    // PRE-TEST vs POST-TEST PROGRESSION
    // =========================================================
    let preScore: number | null = null;
    let postScore: number | null = null;
    let preLabel = 'Belum ada';
    let postLabel = 'Belum ada';

    if (latestTrainee && typeof latestTrainee.skor_awal === 'number' && latestTrainee.skor_awal > 0) {
      preScore = clampScore(latestTrainee.skor_awal);
      preLabel = 'Pre-Test Trainer';
    } else if (g1 !== null) {
      preScore = clampScore(g1);
      preLabel = 'Gate 1 (H-7)';
    } else if (crewExams.length >= 2) {
      preScore = clampScore(crewExams[0].skor_akhir_komposit);
      preLabel = `Ujian M-${crewExams[0].mingguNomor}`;
    } else if (crewPractices.length >= 2) {
      preScore = clampScore(practiceScores[0]);
      preLabel = 'Praktik Awal';
    }

    if (latestTrainee && typeof latestTrainee.skor_akhir === 'number' && latestTrainee.skor_akhir > 0) {
      postScore = clampScore(latestTrainee.skor_akhir);
      postLabel = 'Post-Test Trainer';
    } else if (g4 !== null) {
      postScore = clampScore(g4);
      postLabel = 'Gate 4 (H-30)';
    } else if (g3 !== null) {
      postScore = clampScore(g3);
      postLabel = 'Gate 3 (H-21)';
    } else if (g2 !== null) {
      postScore = clampScore(g2);
      postLabel = 'Gate 2 (H-14)';
    } else if (crewExams.length >= 2) {
      const lastExam = crewExams[crewExams.length - 1];
      postScore = clampScore(lastExam.skor_akhir_komposit);
      postLabel = `Ujian M-${lastExam.mingguNomor}`;
    } else if (crewPractices.length >= 2) {
      postScore = clampScore(practiceScores[practiceScores.length - 1]);
      postLabel = 'Praktik Terkini';
    } else if (avgPracticeScore !== null) {
      postScore = clampScore(avgPracticeScore);
      postLabel = 'Rata-rata Praktik';
    } else if (ojt?.skor_komposit_ojt) {
      postScore = clampScore(ojt.skor_komposit_ojt);
      postLabel = 'Komposit OJT';
    }

    const deltaScore =
      preScore !== null && postScore !== null ? Math.round((postScore - preScore) * 10) / 10 : null;

    let normalizedGainPct: number | null = null;
    if (preScore !== null && postScore !== null) {
      if (preScore >= 100) {
        normalizedGainPct = postScore >= 100 ? 100 : Math.round(postScore - preScore);
      } else {
        normalizedGainPct = Math.round(((postScore - preScore) / (100 - preScore)) * 100);
      }
    }

    // =========================================================
    // 4-LEVEL KIRKPATRICK SCORING (REAL DATA ONLY)
    // =========================================================
    // L1: Reaction & Engagement (15%)
    let l1Reaksi: number | null = null;
    if (latestTrainee?.level_kirkpatrick?.l1_reaksi && latestTrainee.level_kirkpatrick.l1_reaksi > 0) {
      l1Reaksi = clampScore(latestTrainee.level_kirkpatrick.l1_reaksi);
    } else if (participant) {
      const parts: number[] = [];
      if (typeof participant.survey_kepuasan === 'number' && participant.survey_kepuasan > 0) {
        parts.push(participant.survey_kepuasan <= 5 ? participant.survey_kepuasan * 20 : participant.survey_kepuasan);
      }
      if (attendancePct !== null) {
        parts.push(attendancePct);
      }
      l1Reaksi = avg(parts);
    }

    // L2: Learning / Competency Mastery (35%)
    let l2Kompetensi: number | null = null;
    if (latestTrainee?.level_kirkpatrick?.l2_kognitif && latestTrainee.level_kirkpatrick.l2_kognitif > 0) {
      l2Kompetensi = clampScore(latestTrainee.level_kirkpatrick.l2_kognitif);
    } else {
      const l2Parts: number[] = [];
      if (latestUjiLisanV2) l2Parts.push(latestUjiLisanV2.nilai_persen);
      if (avgPracticeScore !== null) l2Parts.push(avgPracticeScore);
      if (avgExamScore !== null) l2Parts.push(avgExamScore);
      if (participant && participant.nilai_praktik_rnd > 0) l2Parts.push(participant.nilai_praktik_rnd);
      if (ojt?.breakdown_skor?.skor_teori) l2Parts.push(ojt.breakdown_skor.skor_teori);
      if (l2Parts.length === 0 && postScore !== null) l2Parts.push(postScore);
      l2Kompetensi = avg(l2Parts);
    }

    // L3: Behavior Transfer on Shift (30%)
    let l3Perilaku: number | null = null;
    if (latestTrainee?.level_kirkpatrick?.l3_perilaku && latestTrainee.level_kirkpatrick.l3_perilaku > 0) {
      l3Perilaku = clampScore(latestTrainee.level_kirkpatrick.l3_perilaku);
    } else {
      const l3Parts: number[] = [];
      if (latestPraktikV2 && latestPraktikV2.total_berlaku > 0) {
        l3Parts.push(latestPraktikV2.capaian_persen);
      }
      const gateAvg = avg(gateNumList);
      if (gateAvg !== null) l3Parts.push(gateAvg);
      const obsAvg = avg(obsScores);
      if (obsAvg !== null) l3Parts.push(obsAvg);
      if (attitudeScore !== null) l3Parts.push(attitudeScore);
      if (ojt?.breakdown_skor?.skor_sikap) l3Parts.push(ojt.breakdown_skor.skor_sikap);
      if (latestTrainee?.skor_behavior_change && latestTrainee.skor_behavior_change > 0) {
        l3Parts.push(latestTrainee.skor_behavior_change);
      }
      l3Perilaku = avg(l3Parts);
    }

    // L4: Operational Results & Solo-Shift Readiness (20%)
    let l4Dampak: number | null = null;
    if (latestTrainee?.level_kirkpatrick?.l4_dampak && latestTrainee.level_kirkpatrick.l4_dampak > 0) {
      l4Dampak = clampScore(latestTrainee.level_kirkpatrick.l4_dampak);
    } else {
      const l4Parts: number[] = [];
      if (sosOnTimePct !== null) l4Parts.push(sosOnTimePct);
      if (crewPractices.length > 0 || gateNumList.length > 0) {
        const safetyScore = Math.max(0, 100 - criticalFailCount * 25);
        l4Parts.push(safetyScore);
      }
      if (ojt) {
        const ojtReadiness =
          ojt.status_keseluruhan === 'Lulus Bersertifikat'
            ? 96
            : ojt.status_keseluruhan === 'On-Track'
            ? Math.max(80, ojt.skor_komposit_ojt || 82)
            : ojt.status_keseluruhan === 'Butuh Pendampingan'
            ? 68
            : 52;
        l4Parts.push(ojtReadiness);
      }
      if (participant && participant.status_kelulusan !== 'Sedang Berjalan') {
        l4Parts.push(participant.status_kelulusan === 'Lulus' ? 92 : 55);
      }
      const baseL4 = avg(l4Parts);
      if (baseL4 !== null) {
        l4Dampak = clampScore(baseL4 - crewComplaints.length * 15);
      }
    }

    // Dynamic Weighted IET Score (only across levels that have actual data)
    const weightedComponents: { score: number; weight: number }[] = [];
    if (l1Reaksi !== null) weightedComponents.push({ score: l1Reaksi, weight: 0.15 });
    if (l2Kompetensi !== null) weightedComponents.push({ score: l2Kompetensi, weight: 0.35 });
    if (l3Perilaku !== null) weightedComponents.push({ score: l3Perilaku, weight: 0.30 });
    if (l4Dampak !== null) weightedComponents.push({ score: l4Dampak, weight: 0.20 });

    let ietScore: number | null = null;
    if (weightedComponents.length > 0) {
      const totalWeight = weightedComponents.reduce((acc, c) => acc + c.weight, 0);
      const weightedSum = weightedComponents.reduce((acc, c) => acc + c.score * c.weight, 0);
      ietScore = Math.round((weightedSum / totalWeight) * 10) / 10;
    }

    // Status determination (critical SOP deviation never masked as green)
    const hasCriticalLock = criticalFailCount > 0 || ojt?.status_keseluruhan === 'Kritis / Remedial';
    let status: EffectivenessStatus = 'Belum Diukur';
    if (ietScore !== null) {
      if (hasCriticalLock && ietScore >= 75) {
        status = 'Perlu Penguatan';
      } else if (hasCriticalLock && ietScore < 75) {
        status = 'Remedial';
      } else if (ietScore >= 85) {
        status = 'Sangat Efektif';
      } else if (ietScore >= 75) {
        status = 'Efektif';
      } else if (ietScore >= 60) {
        status = 'Perlu Penguatan';
      } else {
        status = 'Remedial';
      }
    }

    const siapMandiri = status === 'Sangat Efektif' || status === 'Efektif';

    // Automated Plain-Language Diagnostic & Action Plan
    let ringkasanDiagnostik = 'Belum ada catatan hasil evaluasi atau praktik untuk kru ini.';
    let rekomendasiTindakan = 'Lakukan pengukuran awal (Pre-Test) & observasi praktik stasiun pertama.';

    if (ietScore !== null) {
      if (hasCriticalLock) {
        ringkasanDiagnostik = `Terdeteksi ${criticalFailCount || 1} deviasi titik kritis SOP/HACCP meski skor rata-rata ${ietScore}.`;
        rekomendasiTindakan = 'Wajib pendampingan langsung dan uji ulang titik kritis (suhu/gramatur/sanitasi) sebelum dilepas solo shift.';
      } else if (l2Kompetensi !== null && l3Perilaku !== null && l2Kompetensi - l3Perilaku >= 10) {
        ringkasanDiagnostik = `Penguasaan teori/TC baik (${l2Kompetensi}), namun penerapan di shift outlet turun ke ${l3Perilaku}.`;
        rekomendasiTindakan = 'Jadwalkan shadow coaching 1-on-1 saat jam sibuk (rush hour) bersama mentor outlet.';
      } else if (deltaScore !== null && deltaScore >= 15) {
        ringkasanDiagnostik = `Peningkatan kompetensi sangat terasa (+${deltaScore} poin dari ${preLabel} ke ${postLabel}).`;
        rekomendasiTindakan = siapMandiri
          ? 'Pertahankan konsistensi dengan pengecekan mingguan ringan dan siapkan untuk rotasi stasiun kedua.'
          : 'Lanjutkan latihan kecepatan SOS agar konsisten menembus target standar.';
      } else if (status === 'Sangat Efektif') {
        ringkasanDiagnostik = `Training menyerap sangat baik (IET ${ietScore}) dengan eksekusi SOP stabil dan zero deviasi kritis.`;
        rekomendasiTindakan = 'Layak dilepas kerja mandiri di stasiun utama dan bisa dilibatkan sebagai buddy junior berikutnya.';
      } else if (status === 'Efektif') {
        ringkasanDiagnostik = `Target efektivitas training tercapai (IET ${ietScore}). Kepatuhan standar kerja sudah memadai.`;
        rekomendasiTindakan = 'Pantau stabilitas kecepatan saji saat akhir pekan dan lengkapi evaluasi Gate berikutnya.';
      } else if (status === 'Perlu Penguatan') {
        ringkasanDiagnostik = `Skor efektivitas berada di ${ietScore} (di bawah standar siap mandiri 75).`;
        rekomendasiTindakan = 'Fokuskan micro-coaching 15 menit sebelum shift pada langkah SOP yang paling sering terlewat.';
      } else {
        ringkasanDiagnostik = `Training belum efektif (IET ${ietScore}). Diperlukan intervensi retraining terstruktur.`;
        rekomendasiTindakan = 'Tunda penugasan mandiri, jadwalkan retraining praktik intensif 3 hari bersama trainer.';
      }
    }

    const latestDates = [
      latestTrainee?.created_at,
      latestUjiLisanV2?.tanggal_uji,
      latestPraktikV2?.updated_at || latestPraktikV2?.mulai_ojt,
      crewPractices[crewPractices.length - 1]?.tanggal,
      crewExams[crewExams.length - 1]?.tanggal,
      ojt?.evaluasi_gates?.gate_4_day_30?.tanggal_evaluasi,
      ojt?.evaluasi_gates?.gate_3_day_21?.tanggal_evaluasi,
      ojt?.evaluasi_gates?.gate_2_day_14?.tanggal_evaluasi,
      ojt?.evaluasi_gates?.gate_1_day_7?.tanggal_evaluasi,
    ].filter(Boolean) as string[];

    const lastEvaluatedAt =
      latestDates.length > 0
        ? latestDates.sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0]
        : null;

    const baseKruId = String(seed.kruId || key).trim() || key;
    const keySlug = key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kru';
    let uniqueKruId = baseKruId;
    if (usedKruIds.has(uniqueKruId)) {
      uniqueKruId = `${baseKruId}-${keySlug}`;
      let suffix = 2;
      while (usedKruIds.has(uniqueKruId)) {
        uniqueKruId = `${baseKruId}-${keySlug}-${suffix++}`;
      }
    }
    usedKruIds.add(uniqueKruId);

    profiles.push({
      id: `eff-${uniqueKruId}`,
      kruId: uniqueKruId,
      namaKru: seed.namaKru,
      divisi: seed.divisi,
      kodeOutlet: seed.kodeOutlet,
      namaOutlet: getReadableOutletName(seed.kodeOutlet, outlets),
      tanggalMasuk: seed.tanggalMasuk,
      hariKerja: seed.hariKerja,
      isNewCrew: seed.isNewCrew,
      sumberKruBaru: seed.sumberKruBaru,

      preScore,
      postScore,
      preLabel,
      postLabel,
      deltaScore,
      normalizedGainPct,

      l1Reaksi,
      l2Kompetensi,
      l3Perilaku,
      l4Dampak,

      ietScore,
      status,
      siapMandiri,

      practiceCount: crewPractices.length,
      avgPracticeScore,
      sosOnTimePct,
      criticalFailCount,
      examCount: crewExams.length,
      avgExamScore,
      ojtProgressPct: ojt ? ojt.progres_persen : null,
      ojtDay: ojt ? ojt.hari_berjalan : null,
      ojtStatus: ojt ? ojt.status_keseluruhan : null,
      gateScores: { g1, g2, g3, g4 },
      observasiCount: crewObs.length,
      observasiSesuaiPct,
      attitudeScore,
      complaintCount: crewComplaints.length,
      batchName: seed.batchName || null,
      attendancePct,

      savedRecordId: latestTrainee?.id || null,
      catatanKekuatan: latestTrainee?.catatan_kekuatan || '',
      catatanKelemahan: latestTrainee?.catatan_kelemahan || '',
      catatanActionPlan: latestTrainee?.catatan_action_plan || '',
      lastEvaluatedAt,

      ujiLisanV2: latestUjiLisanV2
        ? {
            skor: latestUjiLisanV2.total_skor,
            persen: latestUjiLisanV2.nilai_persen,
            keputusan: latestUjiLisanV2.keputusan,
            kritisLulus: latestUjiLisanV2.kritis_lulus_semua,
            paket: latestUjiLisanV2.paket_soal,
            tanggal: latestUjiLisanV2.tanggal_uji,
          }
        : null,
      praktikOjtV2: latestPraktikV2
        ? {
            terlaksana: latestPraktikV2.total_terlaksana,
            berlaku: latestPraktikV2.total_berlaku,
            na: latestPraktikV2.total_na,
            capaianPersen: latestPraktikV2.capaian_persen,
            keputusan: latestPraktikV2.keputusan,
            verifikasiStatus: latestPraktikV2.verifikasi_status || 'Belum Diverifikasi',
            tanggal: latestPraktikV2.updated_at || latestPraktikV2.mulai_ojt,
          }
        : null,

      ringkasanDiagnostik,
      rekomendasiTindakan,
    });
  });

  // Sort: measured crews first, prioritizing lowest-IET remedial attention or highest clarity
  return profiles.sort((a, b) => {
    if (a.ietScore === null && b.ietScore !== null) return 1;
    if (a.ietScore !== null && b.ietScore === null) return -1;
    if (a.ietScore !== null && b.ietScore !== null) return b.ietScore - a.ietScore;
    return a.namaKru.localeCompare(b.namaKru);
  });
}

export function summarizeEffectiveness(profiles: CrewEffectivenessProfile[]): EffectivenessSummaryStats {
  const totalCrew = profiles.length;
  const measured = profiles.filter((p) => p.ietScore !== null);
  const measuredCrew = measured.length;

  const avgIET = avg(measured.map((p) => p.ietScore as number));
  const avgL1 = avg(profiles.map((p) => p.l1Reaksi).filter((v): v is number => v !== null));
  const avgL2 = avg(profiles.map((p) => p.l2Kompetensi).filter((v): v is number => v !== null));
  const avgL3 = avg(profiles.map((p) => p.l3Perilaku).filter((v): v is number => v !== null));
  const avgL4 = avg(profiles.map((p) => p.l4Dampak).filter((v): v is number => v !== null));

  const withPrePost = profiles.filter((p) => p.deltaScore !== null);
  const avgPre = avg(withPrePost.map((p) => p.preScore as number));
  const avgPost = avg(withPrePost.map((p) => p.postScore as number));
  const avgDelta = avg(withPrePost.map((p) => p.deltaScore as number));
  const improvedCount = withPrePost.filter((p) => (p.deltaScore ?? 0) > 0).length;
  const improvedPct = withPrePost.length > 0 ? Math.round((improvedCount / withPrePost.length) * 100) : null;

  const readyCount = profiles.filter((p) => p.siapMandiri).length;
  const readyPct = measuredCrew > 0 ? Math.round((readyCount / measuredCrew) * 100) : 0;
  const needCoachingCount = profiles.filter((p) => p.status === 'Perlu Penguatan').length;
  const remedialCount = profiles.filter((p) => p.status === 'Remedial').length;
  const unmeasuredCount = profiles.filter((p) => p.status === 'Belum Diukur').length;

  const tcToOutletGap =
    avgL2 !== null && avgL3 !== null ? Math.round((avgL3 - avgL2) * 10) / 10 : null;

  return {
    totalCrew,
    measuredCrew,
    avgIET,
    avgL1,
    avgL2,
    avgL3,
    avgL4,
    avgPre,
    avgPost,
    avgDelta,
    improvedPct,
    readyCount,
    readyPct,
    needCoachingCount,
    remedialCount,
    unmeasuredCount,
    tcToOutletGap,
  };
}

export function buildDivisionBreakdown(profiles: CrewEffectivenessProfile[]): DivisionEffectivenessRow[] {
  const divisions: Division[] = ['Kitchen', 'Geprek', 'Kasir', 'Helper'];
  return divisions.map((divisi) => {
    const list = profiles.filter((p) => p.divisi === divisi);
    const measured = list.filter((p) => p.ietScore !== null);
    const ready = list.filter((p) => p.siapMandiri).length;
    return {
      divisi,
      totalCrew: list.length,
      measuredCrew: measured.length,
      avgPre: avg(list.map((p) => p.preScore).filter((v): v is number => v !== null)) ?? 0,
      avgPost: avg(list.map((p) => p.postScore).filter((v): v is number => v !== null)) ?? 0,
      avgIET: avg(measured.map((p) => p.ietScore as number)) ?? 0,
      avgL2: avg(list.map((p) => p.l2Kompetensi).filter((v): v is number => v !== null)) ?? 0,
      avgL3: avg(list.map((p) => p.l3Perilaku).filter((v): v is number => v !== null)) ?? 0,
      readyPct: measured.length > 0 ? Math.round((ready / measured.length) * 100) : 0,
    };
  });
}

export function buildGateProgression(profiles: CrewEffectivenessProfile[]): GateTrendRow[] {
  const g1 = profiles.map((p) => p.gateScores.g1).filter((v): v is number => v !== null);
  const g2 = profiles.map((p) => p.gateScores.g2).filter((v): v is number => v !== null);
  const g3 = profiles.map((p) => p.gateScores.g3).filter((v): v is number => v !== null);
  const g4 = profiles.map((p) => p.gateScores.g4).filter((v): v is number => v !== null);

  return [
    { stage: 'Gate 1 (H-7)', avgScore: avg(g1) ?? 0, evaluatedCount: g1.length, target: 75 },
    { stage: 'Gate 2 (H-14)', avgScore: avg(g2) ?? 0, evaluatedCount: g2.length, target: 78 },
    { stage: 'Gate 3 (H-21)', avgScore: avg(g3) ?? 0, evaluatedCount: g3.length, target: 82 },
    { stage: 'Gate 4 (H-30)', avgScore: avg(g4) ?? 0, evaluatedCount: g4.length, target: 85 },
  ];
}
