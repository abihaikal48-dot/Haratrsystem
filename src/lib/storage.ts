import {
  Outlet, Kru, TNA, RencanaTraining, ObservasiLapangan, Division,
  CoachingLog, GapAnalysis, KartuKeluhan, TalentTracker,
  BankSOP, BankSoal, PenilaianTeori, PenilaianPraktik,
  PenilaianLisan, AppUser, LogAktivitas, SystemSettings,
  CrewCompetencySummary, CompetencyBadge, PenugasanTrainer,
  TraineeRecord, LaporanTrainerOutlet, CrewOnboardingProgress,
  OfficialAuditReport, OfficialRaporKru, LaporanTrainerKeuanganAtasan,
  OJTCrewMonitoringRecord, GateEvaluationRecord, UserRole,
  AuditAttitudeHara, HasilUjianKruMingguan, TrainerExamConfig,
  OnboardingBatch, PenilaianPraktikOnboardingProduk, PenilaianJobdeskStasiun,
  PenilaianSikapKebersihanKru, PenilaianTimStasiun
} from '../types';
import { OFFICIAL_HARA_SOP_DATABASE } from './sopData';
import { OFFICIAL_HARA_BANK_SOAL } from './soalData';
import { INITIAL_ONBOARDING_PROGRESS } from './curriculumData';
import { INITIAL_ONBOARDING_BATCHES } from '../data/onboardingCurriculumData';
import {
  OFFICIAL_HARA_AUDIT_BANTUL,
  OFFICIAL_HARA_CREW_REPORTS,
  OFFICIAL_HARA_TRAINER_FINANCIAL_REPORTS
} from './officialAuditData';
import { INITIAL_PENILAIAN_ONBOARDING_TC } from '../data/onboardingAssessmentData';
import { DAFTAR_PESERTA_ONBOARDING_TC } from '../data/trainingCenterData';
import { isPlaceholderKepalaOutlet } from './outletAutoCode';
import { idbGetAllTables, idbSetTable, idbClearAll } from './offlineIdb';
import { clearAuthToken } from './authSession';
import { areAllOjtGatesPassed } from './canonicalMaster';
import { EVALUATION_STANDARDS } from './evaluationStandards';

const STORAGE_KEYS = {
  OUTLETS: 'hara_pd_outlets_v2',
  KRU: 'hara_pd_kru_v2',
  TNA: 'hara_pd_tna_v2',
  RENCANA_TRAINING: 'hara_pd_rencana_training_v2',
  HASIL_UJIAN_MINGGUAN: 'hara_pd_hasil_ujian_mingguan_v1',
  EXAM_CONFIG: 'hara_pd_exam_config_v1',
  OBSERVASI: 'hara_pd_observasi_v2',
  COACHING: 'hara_pd_coaching_v2',
  GAP_ANALYSIS: 'hara_pd_gap_analysis_v2',
  KARTU_KELUHAN: 'hara_pd_kartu_keluhan_v2',
  TALENT: 'hara_pd_talent_v2',
  BANK_SOP: 'hara_pd_bank_sop_v6',
  BANK_SOAL: 'hara_pd_bank_soal_v3',
  PENILAIAN_TEORI: 'hara_pd_penilaian_teori_v2',
  PENILAIAN_PRAKTIK: 'hara_pd_penilaian_praktik_v2',
  PENILAIAN_LISAN: 'hara_pd_penilaian_lisan_v2',
  PENILAIAN_ONBOARDING_TC: 'hara_pd_penilaian_onboarding_tc_v1',
  PENILAIAN_PRAKTIK_ONBOARDING_PRODUK: 'hara_pd_penilaian_praktik_onboarding_produk_v1',
  PENILAIAN_ONBOARDING_RND: 'hara_pd_penilaian_onboarding_rnd_v1',
  PENILAIAN_JOBDESK_STASIUN: 'hara_pd_penilaian_jobdesk_stasiun_v1',
  PENILAIAN_SIKAP_KEBERSIHAN_KRU: 'hara_pd_penilaian_sikap_kebersihan_kru_v1',
  PENILAIAN_TIM_STASIUN: 'hara_pd_penilaian_tim_stasiun_v1',
  RETRAINING_RECORDS: 'hara_pd_retraining_records_v1',
  JADWAL_KUNJUNGAN: 'hara_pd_jadwal_kunjungan_v1',
  RAPID_AUDITS: 'hara_pd_rapid_audits_v1',
  PENUGASAN_TRAINER: 'hara_pd_penugasan_trainer_v2',
  TRAINEE_OUTLET: 'hara_pd_trainee_outlet_v2',
  UJI_LISAN_V2: 'hara_pd_uji_lisan_v2',
  PRAKTIK_OJT_V2: 'hara_pd_praktik_ojt_v2',
  LAPORAN_TRAINER: 'hara_pd_laporan_trainer_v2',
  ONBOARDING_PROGRESS: 'hara_trainer_onboarding_progress_v1',
  ONBOARDING_BATCHES: 'hara_pd_onboarding_batches_v1',
  OFFICIAL_AUDITS: 'hara_pd_official_audits_v1',
  OFFICIAL_RAPOR_KRU: 'hara_pd_official_rapor_kru_v1',
  TRAINER_FINANCIAL_REPORTS: 'hara_pd_trainer_financial_reports_v1',
  OJT_MONITORING: 'hara_pd_ojt_monitoring_v2',
  ATTITUDE_HARA: 'hara_pd_attitude_hara_v2',
  APP_USERS: 'hara_pd_users_v2',
  LOG_AKTIVITAS: 'hara_pd_logs_v2',
  SETTINGS: 'hara_pd_settings_v2',
  CURRENT_USER: 'hara_pd_current_user_v2',
  AUTH_STATE: 'hara_pd_auth_state_v2',
};

/**
 * Recursively removes any keys with `undefined` values from an object or array.
 * Firestore strictly rejects undefined values with:
 * "FirebaseError: Function setDoc() called with invalid data. Unsupported field value: undefined"
 */
export function sanitizeForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return null as any;
  }
  if (typeof data !== 'object') {
    return data;
  }
  if (Array.isArray(data)) {
    return data
      .filter((v) => v !== undefined)
      .map((v) => sanitizeForFirestore(v)) as any;
  }
  const result: Record<string, any> = {};
  for (const [key, val] of Object.entries(data as Record<string, any>)) {
    if (val !== undefined) {
      result[key] = sanitizeForFirestore(val);
    }
  }
  return result as any;
}

// Seed Data
const INITIAL_OUTLETS: Outlet[] = [
  {
    id: 'out-prs01',
    nama_outlet: 'Hara Chicken Jl Paris',
    kode_outlet: 'HC-PRS01',
    alamat: 'Jl. Parangtritis No. 88, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-rsi01',
    nama_outlet: 'Hara Chicken RSI',
    kode_outlet: 'HC-RSI01',
    alamat: 'Jl. Mas Suharto No. 12, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-nsi01',
    nama_outlet: 'Hara Chicken Nusa Indah',
    kode_outlet: 'HC-NSI01',
    alamat: 'Jl. Nusa Indah No. 45, Sleman',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-kmd01',
    nama_outlet: 'Hara Chicken Kamdanen',
    kode_outlet: 'HC-KMD01',
    alamat: 'Jl. Palagan Tentara Pelajar Km 8.5, Sleman',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-dma01',
    nama_outlet: 'Hara Chicken Jl Damai',
    kode_outlet: 'HC-DMA01',
    alamat: 'Jl. Damai No. 33, Ngaglik, Sleman',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-mdl01',
    nama_outlet: 'Hara Chicken Mudal',
    kode_outlet: 'HC-MDL01',
    alamat: 'Jl. Palagan Mudal, Sariharjo, Sleman',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-wtj01',
    nama_outlet: 'Hara Chicken Wates Sutijab',
    kode_outlet: 'HC-WTJ01',
    alamat: 'Jl. Sugiman No. 10, Wates, Kulon Progo',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-pdg01',
    nama_outlet: 'Hara Chicken Pandega',
    kode_outlet: 'HC-PDG01',
    alamat: 'Jl. Pandega Marta No. 22, Sleman',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-prk01',
    nama_outlet: 'Hara Chicken Parakan',
    kode_outlet: 'HC-PRK01',
    alamat: 'Jl. Parakan - Temanggung No. 89, Temanggung',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-ktk01',
    nama_outlet: 'Hara Chicken Kertek',
    kode_outlet: 'HC-KTK01',
    alamat: 'Jl. Raya Parakan - Kertek, Wonosobo',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-pdn01',
    nama_outlet: 'Hara Chicken Pandean',
    kode_outlet: 'HC-PDN01',
    alamat: 'Jl. Glagahsari No. 102, Pandean, Umbulharjo, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-imb01',
    nama_outlet: 'Hara Chicken Imogiri Barat',
    kode_outlet: 'HC-IMB01',
    alamat: 'Jl. Imogiri Barat Km 7, Bantul, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-pwr01',
    nama_outlet: 'Hara Chicken Purworejo',
    kode_outlet: 'HC-PWR01',
    alamat: 'Jl. Urip Sumoharjo No. 44, Purworejo',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-wtb01',
    nama_outlet: 'Hara Chicken Wates Bendungan',
    kode_outlet: 'HC-WTB01',
    alamat: 'Jl. Bendungan, Wates, Kulon Progo',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-sdy01',
    nama_outlet: 'Hara Chicken Sedayu',
    kode_outlet: 'HC-SDY01',
    alamat: 'Jl. Wates Km 12, Sedayu, Bantul',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-jkg01',
    nama_outlet: 'Hara Chicken Jangkang',
    kode_outlet: 'HC-JKG01',
    alamat: 'Jl. Kaliurang Km 14, Jangkang, Sleman',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-gtg01',
    nama_outlet: 'Hara Chicken Gito-gati',
    kode_outlet: 'HC-GTG01',
    alamat: 'Jl. Gito Gati No. 18, Sleman, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-wtk01',
    nama_outlet: 'Hara Chicken Wates Kemiri',
    kode_outlet: 'HC-WTK01',
    alamat: 'Jl. Kemiri No. 5, Wates, Kulon Progo',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-gdm01',
    nama_outlet: 'Hara Chicken Godean Munggur',
    kode_outlet: 'HC-GDM01',
    alamat: 'Jl. Godean Km 7.5, Munggur, Sleman',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-klk01',
    nama_outlet: 'Hara Chicken Kalakijo',
    kode_outlet: 'HC-KLK01',
    alamat: 'Jl. Bantul Km 9, Kalakijo, Guwosari, Pajangan, Bantul',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-mtj01',
    nama_outlet: 'Hara Chicken Mantrijeron',
    kode_outlet: 'HC-MTJ01',
    alamat: 'Jl. DI Panjaitan No. 62, Mantrijeron, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-glg01',
    nama_outlet: 'Hara Chicken Glagahsari',
    kode_outlet: 'HC-GLG01',
    alamat: 'Jl. Glagahsari No. 65, Umbulharjo, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-brd01',
    nama_outlet: 'Hara Chicken Borobudur',
    kode_outlet: 'HC-BRD01',
    alamat: 'Jl. Balaputradewa No. 12, Borobudur, Magelang',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-pdw01',
    nama_outlet: 'Hara Chicken Pandowoharjo',
    kode_outlet: 'HC-PDW01',
    alamat: 'Jl. Pandowoharjo Km 2, Sleman',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-jmb01',
    nama_outlet: 'Hara Chicken Jambon',
    kode_outlet: 'HC-JMB01',
    alamat: 'Jl. Jambon No. 40, Kricak, Tegalrejo, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-srg01',
    nama_outlet: 'Hara Chicken Sorogenen',
    kode_outlet: 'HC-SRG01',
    alamat: 'Jl. Sorogenen No. 19, Sorosutan, Umbulharjo, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-mjl01',
    nama_outlet: 'Hara Chicken Monjali',
    kode_outlet: 'HC-MJL01',
    alamat: 'Jl. Monjali No. 78, Sinduadi, Mlati, Sleman',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-mgl01',
    nama_outlet: 'Hara Chicken Magelang Tidar',
    kode_outlet: 'HC-MGL01',
    alamat: 'Jl. Tidar, Magelang Selatan, Kota Magelang',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'out-ptp01',
    nama_outlet: 'Hara Chicken Patangpuluhan',
    kode_outlet: 'HC-PTP01',
    alamat: 'Jl. Patangpuluhan, Wirobrajan, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'out-kds01',
    nama_outlet: 'Hara Chicken Kadisoka',
    kode_outlet: 'HC-KDS01',
    alamat: 'Jl. Kadisoka, Purwomartani, Kalasan, Sleman',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'out-myg01',
    nama_outlet: 'Hara Chicken Mayungan',
    kode_outlet: 'HC-MYG01',
    alamat: 'Area Mayungan, Ngawen, Klaten',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'out-krp01',
    nama_outlet: 'Hara Chicken Krapyak',
    kode_outlet: 'HC-KRP01',
    alamat: 'Jl. Krapyak, Panggungharjo, Sewon, Bantul',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'out-btnt01',
    nama_outlet: 'Hara Chicken Bantul Niten',
    kode_outlet: 'HC-BTNT01',
    alamat: 'Jl. Bantul Km 5.5, Niten, Tirtonirmolo, Bantul',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'out-bki01',
    nama_outlet: 'Hara Chicken Baki',
    kode_outlet: 'HC-BKI01',
    alamat: 'Jl. Raya Baki, Sukoharjo',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'out-cdc01',
    nama_outlet: 'Hara Chicken Condongcatur',
    kode_outlet: 'HC-CDC01',
    alamat: 'Condongcatur, Depok, Sleman, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'out-prb01',
    nama_outlet: 'Hara Chicken Prambanan',
    kode_outlet: 'HC-PRB01',
    alamat: 'Prambanan, Sleman / Klaten',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'out-brb01',
    nama_outlet: 'Hara Chicken Berbah',
    kode_outlet: 'HC-BRB01',
    alamat: 'Berbah, Sleman, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'out-ply01',
    nama_outlet: 'Hara Chicken Playen',
    kode_outlet: 'HC-PLY01',
    alamat: 'Playen, Gunungkidul, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'out-krg01',
    nama_outlet: 'Hara Chicken Kronggahan',
    kode_outlet: 'HC-KRG01',
    alamat: 'Kronggahan, Trihanggo, Gamping, Sleman',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'out-plr01',
    nama_outlet: 'Hara Chicken Pleret',
    kode_outlet: 'HC-PLR01',
    alamat: 'Jl. Pleret, Bantul, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'out-jkl13',
    nama_outlet: 'Hara Chicken Jakal 13',
    kode_outlet: 'HC-JKL13',
    alamat: 'Jl. Kaliurang Km 13, Sleman, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'out-cbg01',
    nama_outlet: 'Hara Chicken Cebongan',
    kode_outlet: 'HC-CBG01',
    alamat: 'Cebongan, Mlati, Sleman, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'out-nlg01',
    nama_outlet: 'Hara Chicken Nologaten',
    kode_outlet: 'HC-NLG01',
    alamat: 'Nologaten, Caturtunggal, Depok, Sleman, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'out-pool01',
    nama_outlet: 'Crew Support Mobile Outlet (Tim Pooling)',
    kode_outlet: 'HC-POOL01',
    alamat: 'Unit Cadangan Operasional Pooling Lintas Outlet, HQ Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'out-plg01',
    nama_outlet: 'Hara Chicken Palagan',
    kode_outlet: 'HC-PLG01',
    alamat: 'Jl. Palagan Tentara Pelajar, Sleman',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'out-mobile',
    nama_outlet: 'Support Mobile Outlet',
    kode_outlet: 'HC-MOBILE',
    alamat: 'Unit Operasional Bergerak & Event, HQ Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'out-spv01',
    nama_outlet: 'SPV Area',
    kode_outlet: 'HQ-SPV01',
    alamat: 'Unit Supervisi Operasional Area, HQ Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'out-ngl01',
    nama_outlet: 'Hara Chicken Nanggulan',
    kode_outlet: 'HC-NGL01',
    alamat: 'Nanggulan, Kulon Progo, D.I. Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-12-07T08:00:00.000Z',
  },
  {
    id: 'out-wns07',
    nama_outlet: 'Hara Chicken Jl Wonosari KM 7',
    kode_outlet: 'HC-WNS07',
    alamat: 'Jl. Wonosari Km 7, Banguntapan, Bantul, Yogyakarta',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-12-07T08:00:00.000Z',
  },
  {
    id: 'out-tc-lmp',
    nama_outlet: 'Kantor Lempongsari (Training Center HQ)',
    kode_outlet: 'TC-LMP01',
    alamat: 'Jl. Lempongsari Raya No. 10, Sariharjo, Ngaglik, Sleman',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: '2026-10-01T08:00:00.000Z',
  },
];

const INITIAL_KRU: Kru[] = [
  {
    id: 'kru-ob-1208-01',
    nama_kru: 'Wahyu Andrea Vany',
    jabatan: 'Crew',
    divisi: 'Kitchen',
    kode_outlet: 'HC-PTP01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Patangpuluhan',
    tanggal_masuk: '2026-12-08',
    status_aktif: 'Aktif',
    catatan: 'Batch Onboarding TC 8-9 Des 2026 - Penempatan: Patangpuluhan',
    created_at: '2026-12-07T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1208-02',
    nama_kru: 'Akhmad Rusdi Prasetya',
    jabatan: 'Kepala Outlet',
    divisi: 'Kitchen',
    kode_outlet: 'HC-GDM01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Godean Munggur',
    tanggal_masuk: '2026-12-08',
    status_aktif: 'Aktif',
    catatan: 'Batch Onboarding TC 8-9 Des 2026 - Kepala Outlet - Penempatan: Godean Munggur',
    created_at: '2026-12-07T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1208-03',
    nama_kru: 'Muhammad Zaki Nurrohman',
    jabatan: 'Crew',
    divisi: 'Kitchen',
    kode_outlet: 'HC-IMB01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Imogiri Barat',
    tanggal_masuk: '2026-12-08',
    status_aktif: 'Aktif',
    catatan: 'Batch Onboarding TC 8-9 Des 2026 - Penempatan: Imogiri Barat',
    created_at: '2026-12-07T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1208-04',
    nama_kru: 'Nova Listiana',
    jabatan: 'Crew',
    divisi: 'Kitchen',
    kode_outlet: 'HC-WTK01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Wates Kemiri',
    tanggal_masuk: '2026-12-08',
    status_aktif: 'Aktif',
    catatan: 'Batch Onboarding TC 8-9 Des 2026 - Penempatan: Wates Kemiri',
    created_at: '2026-12-07T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1208-05',
    nama_kru: 'Muhammad Nizar Al Lutfi',
    jabatan: 'Crew',
    divisi: 'Kitchen',
    kode_outlet: 'HC-JKL13',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Jakal 13',
    tanggal_masuk: '2026-12-08',
    status_aktif: 'Aktif',
    catatan: 'Batch Onboarding TC 8-9 Des 2026 - Penempatan: Jakal 13',
    created_at: '2026-12-07T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1208-06',
    nama_kru: 'Davit Yuli Santosa',
    jabatan: 'Crew',
    divisi: 'Kitchen',
    kode_outlet: 'HC-NGL01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Nanggulan',
    tanggal_masuk: '2026-12-08',
    status_aktif: 'Aktif',
    catatan: 'Batch Onboarding TC 8-9 Des 2026 - Penempatan: Nanggulan',
    created_at: '2026-12-07T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1208-07',
    nama_kru: 'Wisnu Hasan Aji',
    jabatan: 'Crew',
    divisi: 'Kitchen',
    kode_outlet: 'HC-PDW01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Pandowoharjo',
    tanggal_masuk: '2026-12-08',
    status_aktif: 'Aktif',
    catatan: 'Batch Onboarding TC 8-9 Des 2026 - Penempatan: Pandowoharjo',
    created_at: '2026-12-07T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1208-08',
    nama_kru: 'Noni Ardita Berlianti',
    jabatan: 'Crew',
    divisi: 'Kitchen',
    kode_outlet: 'HC-KRP01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Krapyak',
    tanggal_masuk: '2026-12-08',
    status_aktif: 'Aktif',
    catatan: 'Batch Onboarding TC 8-9 Des 2026 - Penempatan: Krapyak',
    created_at: '2026-12-07T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1208-09',
    nama_kru: 'Budiman Maray Wijaya',
    jabatan: 'Crew',
    divisi: 'Kitchen',
    kode_outlet: 'HC-JMB01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Jambon',
    tanggal_masuk: '2026-12-08',
    status_aktif: 'Aktif',
    catatan: 'Batch Onboarding TC 8-9 Des 2026 - Penempatan: Jambon',
    created_at: '2026-12-07T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1208-10',
    nama_kru: 'Agil Jastin Putra Pramuda',
    jabatan: 'Crew',
    divisi: 'Kitchen',
    kode_outlet: 'HC-WNS07',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Jl Wonosari KM 7',
    tanggal_masuk: '2026-12-08',
    status_aktif: 'Aktif',
    catatan: 'Batch Onboarding TC 8-9 Des 2026 - Penempatan: Jl Wonosari KM 7',
    created_at: '2026-12-07T08:00:00.000Z',
  },
  {
    id: 'kru-ob-2301',
    nama_kru: 'Iqbal Muzzaki',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-IMB01',
    tanggal_masuk: '2026-10-23',
    status_aktif: 'Aktif',
    catatan: 'Peserta No. 1 - Outlet Imogiri Barat - Station 1 (Nasi, Teh, Sup, Geprek Ori, Krisbar, Moza)',
    created_at: '2026-10-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-2302',
    nama_kru: 'Dhimas Eka Ramadhani',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-PWR01',
    tanggal_masuk: '2026-10-23',
    status_aktif: 'Aktif',
    catatan: 'Peserta No. 2 - Outlet Purworejo - Station 2 (Goreng Ayam, Scrembel, Spinach, Indomie, Nashville, Mentai, Ayoli)',
    created_at: '2026-10-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-2303',
    nama_kru: 'Wanu Azlina',
    jabatan: 'Kru Geprek (Onboarding TC)',
    divisi: 'Geprek',
    kode_outlet: 'HC-WTB01',
    tanggal_masuk: '2026-10-23',
    status_aktif: 'Aktif',
    catatan: 'Peserta No. 3 - Outlet Wates Bendungan - Station 3 (Goreng Terong, Sambal, AU & Kulit, Nasgor, Keju Parut, Ayoli)',
    created_at: '2026-10-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-2304',
    nama_kru: 'Tri Muhammad Atmojo',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-SDY01',
    tanggal_masuk: '2026-10-23',
    status_aktif: 'Aktif',
    catatan: 'Peserta No. 4 - Outlet Sedayu - Station 1 (Nasi 4 Cup, Teh 10L, Sup Sayur, Geprek Ori, Krisbar, Moza)',
    created_at: '2026-10-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-2305',
    nama_kru: 'Muhammad Gohan Putra Nusa',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-JKG01',
    tanggal_masuk: '2026-10-23',
    status_aktif: 'Aktif',
    catatan: 'Peserta No. 5 - Outlet Jangkang - Station 2 (Goreng Ayam, Scrembel, Spinach, Indomie, Nashville, Mentai, Ayoli)',
    created_at: '2026-10-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-2306',
    nama_kru: 'Rully Aditya',
    jabatan: 'Kru Geprek (Onboarding TC)',
    divisi: 'Geprek',
    kode_outlet: 'HC-GTG01',
    tanggal_masuk: '2026-10-23',
    status_aktif: 'Aktif',
    catatan: 'Peserta No. 6 - Outlet Gito-gati - Station 3 (Goreng Terong, Sambal, AU & Kulit, Nasgor, Keju Parut, Ayoli)',
    created_at: '2026-10-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-2307',
    nama_kru: 'Aulia Eka Sari',
    jabatan: 'Kru Kasir (Onboarding TC)',
    divisi: 'Kasir',
    kode_outlet: 'HC-WTK01',
    tanggal_masuk: '2026-10-23',
    status_aktif: 'Aktif',
    catatan: 'Peserta No. 7 - Outlet Wates Kemiri - Station 1 (Nasi 4 Cup, Goreng Kulit, Milkshake All Variant, Teh 8L)',
    created_at: '2026-10-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-2308',
    nama_kru: 'Karima Syakinata Fiddini',
    jabatan: 'Kru Kasir (Onboarding TC)',
    divisi: 'Kasir',
    kode_outlet: 'HC-PRK01',
    tanggal_masuk: '2026-10-23',
    status_aktif: 'Aktif',
    catatan: 'Peserta No. 8 - Outlet Parakan - Station 2 (Sambal Matah, Sambal Daun Jeruk, Susu Coklat)',
    created_at: '2026-10-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-2309',
    nama_kru: 'Shabrina Eka',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-PDN01',
    tanggal_masuk: '2026-10-23',
    status_aktif: 'Aktif',
    catatan: 'Peserta No. 9 - Outlet Pandean - Station 3 (Menggoreng Ayam, Milkshake All Variant, Goreng Jamur, Kentang, Orange)',
    created_at: '2026-10-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-2310',
    nama_kru: 'Ryan Candra Kusuma (New)',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-GDM01',
    tanggal_masuk: '2026-10-23',
    status_aktif: 'Aktif',
    catatan: 'Peserta No. 10 - Outlet Godean Munggur - Station 1 (Nasi 4 Cup, Teh 10L, Sup Sayur, Geprek Ori, Krisbar)',
    created_at: '2026-10-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-2311',
    nama_kru: 'Chicha Suparwati (New)',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-KLK01',
    tanggal_masuk: '2026-10-23',
    status_aktif: 'Aktif',
    catatan: 'Peserta No. 11 - Outlet Kalakijo - Station 2 (Goreng Ayam, Scrembel, Spinach, Indomie, Mentai)',
    created_at: '2026-10-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-3001',
    nama_kru: 'Haudy Rizky',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-GTG01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Gito Gati',
    tanggal_masuk: '2026-10-30',
    status_aktif: 'Aktif',
    catatan: 'Peserta 1 - TC Lempongsari -> Penempatan: Gito Gati',
    created_at: '2026-10-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-3002',
    nama_kru: 'Vino Adrian Saputra',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-GLG01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Glagahsari',
    tanggal_masuk: '2026-10-30',
    status_aktif: 'Aktif',
    catatan: 'Peserta 2 - TC Lempongsari -> Penempatan: Glagahsari',
    created_at: '2026-10-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-3003',
    nama_kru: 'Salwa Salsabila',
    jabatan: 'Kru Kasir (Onboarding TC)',
    divisi: 'Kasir',
    kode_outlet: 'HC-BRD01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Borobudur',
    tanggal_masuk: '2026-10-30',
    status_aktif: 'Aktif',
    catatan: 'Peserta 3 - TC Lempongsari -> Penempatan: Borobudur',
    created_at: '2026-10-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-3004',
    nama_kru: 'Evanda Nur Meilita',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-PDG01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Pandega',
    tanggal_masuk: '2026-10-30',
    status_aktif: 'Aktif',
    catatan: 'Peserta 4 - TC Lempongsari -> Penempatan: Pandega',
    created_at: '2026-10-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-3005',
    nama_kru: 'Mahfud Attoriq',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-PDW01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Pandowoharjo',
    tanggal_masuk: '2026-10-30',
    status_aktif: 'Aktif',
    catatan: 'Peserta 5 - TC Lempongsari -> Penempatan: Pandowoharjo',
    created_at: '2026-10-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-3006',
    nama_kru: 'Davi Dwi Eriyanto',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-JMB01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Jambon',
    tanggal_masuk: '2026-10-30',
    status_aktif: 'Aktif',
    catatan: 'Peserta 6 - TC Lempongsari -> Penempatan: Jambon',
    created_at: '2026-10-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-3007',
    nama_kru: 'Dimas Mahardika',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-PWR01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Purworejo',
    tanggal_masuk: '2026-10-30',
    status_aktif: 'Aktif',
    catatan: 'Peserta 7 - TC Lempongsari -> Penempatan: Purworejo',
    created_at: '2026-10-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-3008',
    nama_kru: 'Muhammad Nadziiful Affan',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-SRG01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Sorogenen',
    tanggal_masuk: '2026-10-30',
    status_aktif: 'Aktif',
    catatan: 'Peserta 8 - TC Lempongsari -> Penempatan: Sorogenen',
    created_at: '2026-10-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-3009',
    nama_kru: 'Kevin Irawan',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-MJL01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Monjali',
    tanggal_masuk: '2026-10-30',
    status_aktif: 'Aktif',
    catatan: 'Peserta 9 - TC Lempongsari -> Penempatan: Monjali',
    created_at: '2026-10-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-3010',
    nama_kru: 'Dhiya Aida Yumna',
    jabatan: 'Kru Kasir (Onboarding TC)',
    divisi: 'Kasir',
    kode_outlet: 'HC-MOBILE',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Support Mobile Outlet',
    tanggal_masuk: '2026-10-30',
    status_aktif: 'Aktif',
    catatan: 'Peserta 10 - TC Lempongsari -> Penempatan: Support Mobile Outlet',
    created_at: '2026-10-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-3011',
    nama_kru: 'Edvin Perdana Yulianto',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-GDM01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Area Godean',
    tanggal_masuk: '2026-10-30',
    status_aktif: 'Aktif',
    catatan: 'Peserta 11 - TC Lempongsari -> Penempatan: Area Godean',
    created_at: '2026-10-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-3012',
    nama_kru: 'Sigit Nur Prasetyo',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-KMD01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Kamdanen',
    tanggal_masuk: '2026-10-30',
    status_aktif: 'Aktif',
    catatan: 'Peserta 12 - TC Lempongsari -> Penempatan: Kamdanen',
    created_at: '2026-10-30T08:00:00.000Z',
  },
  // BATCH ONBOARDING TC 3 - 4 NOVEMBER 2026 (14 PESERTA)
  {
    id: 'kru-ob-1101',
    nama_kru: 'Achmad Luthfi Khakim',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Kertek',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Kertek',
    tanggal_masuk: '2026-11-03',
    status_aktif: 'Aktif',
    catatan: 'Peserta 1 - Batch 3-4 Nov 2026 - Penempatan: Kertek',
    created_at: '2026-11-02T16:00:00.000Z',
  },
  {
    id: 'kru-ob-1102',
    nama_kru: 'Maulida Mega',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Borobudur',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Borobudur',
    tanggal_masuk: '2026-11-03',
    status_aktif: 'Aktif',
    catatan: 'Peserta 2 - Batch 3-4 Nov 2026 - Penempatan: Borobudur',
    created_at: '2026-11-02T16:00:00.000Z',
  },
  {
    id: 'kru-ob-1103',
    nama_kru: 'Lulu Hidayati',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'RSI',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'RSI',
    tanggal_masuk: '2026-11-03',
    status_aktif: 'Aktif',
    catatan: 'Peserta 3 - Batch 3-4 Nov 2026 - Penempatan: RSI',
    created_at: '2026-11-02T16:00:00.000Z',
  },
  {
    id: 'kru-ob-1104',
    nama_kru: 'Muhammad Kelvin Febrianto',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'RSI',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'RSI',
    tanggal_masuk: '2026-11-03',
    status_aktif: 'Aktif',
    catatan: 'Peserta 4 - Batch 3-4 Nov 2026 - Penempatan: RSI',
    created_at: '2026-11-02T16:00:00.000Z',
  },
  {
    id: 'kru-ob-1105',
    nama_kru: 'Anisyatul Azizah',
    jabatan: 'Kru Kasir (Onboarding TC)',
    divisi: 'Kasir',
    kode_outlet: 'Magelang Tidar',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Magelang Tidar',
    tanggal_masuk: '2026-11-03',
    status_aktif: 'Aktif',
    catatan: 'Peserta 5 - Batch 3-4 Nov 2026 - Penempatan: Magelang Tidar',
    created_at: '2026-11-02T16:00:00.000Z',
  },
  {
    id: 'kru-ob-1106',
    nama_kru: 'Elva Rahmawati',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Jakal 13',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Jakal 13',
    tanggal_masuk: '2026-11-03',
    status_aktif: 'Aktif',
    catatan: 'Peserta 6 - Batch 3-4 Nov 2026 - Penempatan: Jakal 13',
    created_at: '2026-11-02T16:00:00.000Z',
  },
  {
    id: 'kru-ob-1107',
    nama_kru: 'Difa Safitri',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Mobile Outlet',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Mobile Outlet',
    tanggal_masuk: '2026-11-03',
    status_aktif: 'Aktif',
    catatan: 'Peserta 7 - Batch 3-4 Nov 2026 - Penempatan: Mobile Outlet',
    created_at: '2026-11-02T16:00:00.000Z',
  },
  {
    id: 'kru-ob-1108',
    nama_kru: 'Hilda Nur Mafitiyas',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Jl Wonosari',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Jl Wonosari',
    tanggal_masuk: '2026-11-03',
    status_aktif: 'Aktif',
    catatan: 'Peserta 8 - Batch 3-4 Nov 2026 - Penempatan: Jl Wonosari',
    created_at: '2026-11-02T16:00:00.000Z',
  },
  {
    id: 'kru-ob-1109',
    nama_kru: 'Arifatul Kurniasih New',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Jl Parangtritis',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Jl Parangtritis',
    tanggal_masuk: '2026-11-03',
    status_aktif: 'Aktif',
    catatan: 'Peserta 9 - Batch 3-4 Nov 2026 - Penempatan: Jl Parangtritis',
    created_at: '2026-11-02T16:00:00.000Z',
  },
  {
    id: 'kru-ob-1110',
    nama_kru: 'Reval Arfinza Putra New',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Jl Parangtritis',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Jl Parangtritis',
    tanggal_masuk: '2026-11-03',
    status_aktif: 'Aktif',
    catatan: 'Peserta 10 - Batch 3-4 Nov 2026 - Penempatan: Jl Parangtritis',
    created_at: '2026-11-02T16:00:00.000Z',
  },
  {
    id: 'kru-ob-1111',
    nama_kru: 'Iqfantri Mae Dinar',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Event : Jl Parangtritis',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Event : Jl Parangtritis',
    tanggal_masuk: '2026-11-03',
    status_aktif: 'Aktif',
    catatan: 'Peserta 11 - Batch 3-4 Nov 2026 - Penempatan: Event : Jl Parangtritis',
    created_at: '2026-11-02T16:00:00.000Z',
  },
  {
    id: 'kru-ob-1112',
    nama_kru: 'Farelyno Mahesa Nugroho New',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Mobile Outlet',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Mobile Outlet',
    tanggal_masuk: '2026-11-03',
    status_aktif: 'Aktif',
    catatan: 'Peserta 12 - Batch 3-4 Nov 2026 - Penempatan: Mobile Outlet',
    created_at: '2026-11-02T16:00:00.000Z',
  },
  {
    id: 'kru-ob-1113',
    nama_kru: 'Imron Irsyadi New',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Ronggolawe',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Ronggolawe',
    tanggal_masuk: '2026-11-03',
    status_aktif: 'Aktif',
    catatan: 'Peserta 13 - Batch 3-4 Nov 2026 - Penempatan: Ronggolawe',
    created_at: '2026-11-02T16:00:00.000Z',
  },
  {
    id: 'kru-ob-1114',
    nama_kru: 'Teadora Mayca Syilvina Sebastian New',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Mobile Outlet',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Mobile Outlet',
    tanggal_masuk: '2026-11-03',
    status_aktif: 'Aktif',
    catatan: 'Peserta 14 - Batch 3-4 Nov 2026 - Penempatan: Mobile Outlet',
    created_at: '2026-11-02T16:00:00.000Z',
  },
  // BATCH ONBOARDING TC 10 - 11 NOVEMBER 2026 (12 PESERTA)
  {
    id: 'kru-ob-1110-01',
    nama_kru: 'Dhimas Panji Saputro',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Blok O',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Blok O',
    tanggal_masuk: '2026-11-10',
    status_aktif: 'Aktif',
    catatan: 'Peserta 1 - Batch 10-11 Nov 2026 - Penempatan: Blok O',
    created_at: '2026-11-09T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1110-02',
    nama_kru: 'Septian Dwi Nugroho',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Condongcatur',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Condongcatur',
    tanggal_masuk: '2026-11-10',
    status_aktif: 'Aktif',
    catatan: 'Peserta 2 - Batch 10-11 Nov 2026 - Penempatan: Condongcatur',
    created_at: '2026-11-09T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1110-03',
    nama_kru: 'Galih Muhammad',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Sedayu',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Sedayu',
    tanggal_masuk: '2026-11-10',
    status_aktif: 'Aktif',
    catatan: 'Peserta 3 - Batch 10-11 Nov 2026 - Penempatan: Sedayu',
    created_at: '2026-11-09T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1110-04',
    nama_kru: 'Shereen Putri',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Cebongan',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Cebongan',
    tanggal_masuk: '2026-11-10',
    status_aktif: 'Aktif',
    catatan: 'Peserta 4 - Batch 10-11 Nov 2026 - Penempatan: Cebongan',
    created_at: '2026-11-09T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1110-05',
    nama_kru: 'Muhammad Iman Nugroho',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Bantul Niten',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Bantul Niten',
    tanggal_masuk: '2026-11-10',
    status_aktif: 'Aktif',
    catatan: 'Peserta 5 - Batch 10-11 Nov 2026 - Penempatan: Bantul Niten',
    created_at: '2026-11-09T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1110-06',
    nama_kru: 'Alifia Putriana Dewi Az-zahra',
    jabatan: 'Kru Kasir (Onboarding TC)',
    divisi: 'Kasir',
    kode_outlet: 'Pleret',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Pleret',
    tanggal_masuk: '2026-11-10',
    status_aktif: 'Aktif',
    catatan: 'Peserta 6 - Batch 10-11 Nov 2026 - Penempatan: Pleret',
    created_at: '2026-11-09T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1110-07',
    nama_kru: 'Yasykur Kurnia',
    jabatan: 'Kru Support (Onboarding TC)',
    divisi: 'Helper',
    kode_outlet: 'Office',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Office',
    tanggal_masuk: '2026-11-10',
    status_aktif: 'Aktif',
    catatan: 'Peserta 7 - Batch 10-11 Nov 2026 - Penempatan: Office',
    created_at: '2026-11-09T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1110-08',
    nama_kru: 'Muhammad Alif Alfarizki',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Damai',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Damai',
    tanggal_masuk: '2026-11-10',
    status_aktif: 'Aktif',
    catatan: 'Peserta 8 - Batch 10-11 Nov 2026 - Penempatan: Damai',
    created_at: '2026-11-09T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1110-09',
    nama_kru: 'Rahmad Puji Yanto',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Kalakijo',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Kalakijo',
    tanggal_masuk: '2026-11-10',
    status_aktif: 'Aktif',
    catatan: 'Peserta 9 - Batch 10-11 Nov 2026 - Penempatan: Kalakijo',
    created_at: '2026-11-09T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1110-10',
    nama_kru: 'Banar Hibatullah Mukti',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Playen',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Playen',
    tanggal_masuk: '2026-11-10',
    status_aktif: 'Aktif',
    catatan: 'Peserta 10 - Batch 10-11 Nov 2026 - Penempatan: Playen',
    created_at: '2026-11-09T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1110-11',
    nama_kru: 'Noval Adittya',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Monjali',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Monjali',
    tanggal_masuk: '2026-11-10',
    status_aktif: 'Aktif',
    catatan: 'Peserta 11 - Batch 10-11 Nov 2026 - Penempatan: Monjali',
    created_at: '2026-11-09T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1110-12',
    nama_kru: 'Muhammad Faisal',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Support Mobile Outlet',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Support Mobile Outlet',
    tanggal_masuk: '2026-11-10',
    status_aktif: 'Aktif',
    catatan: 'Peserta 12 - Batch 10-11 Nov 2026 - Penempatan: Support Mobile Outlet',
    created_at: '2026-11-09T08:00:00.000Z',
  },
  // BATCH ONBOARDING TC 13 - 14 NOVEMBER 2026 (7 PESERTA)
  {
    id: 'kru-ob-1113-01',
    nama_kru: 'Lina Verda Widuri',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Bantul Niten',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Bantul Niten',
    tanggal_masuk: '2026-11-13',
    status_aktif: 'Aktif',
    catatan: 'Peserta 1 - Batch 13-14 Nov 2026 - Penempatan: Bantul Niten',
    created_at: '2026-11-12T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1113-02',
    nama_kru: 'Talita Iftinah Salsabila',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Pleret',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Pleret',
    tanggal_masuk: '2026-11-13',
    status_aktif: 'Aktif',
    catatan: 'Peserta 2 - Batch 13-14 Nov 2026 - Penempatan: Pleret',
    created_at: '2026-11-12T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1113-03',
    nama_kru: 'Oktavia Dewi Rosita',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Patangpuluhan',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Patangpuluhan',
    tanggal_masuk: '2026-11-13',
    status_aktif: 'Aktif',
    catatan: 'Peserta 3 - Batch 13-14 Nov 2026 - Penempatan: Patangpuluhan',
    created_at: '2026-11-12T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1113-04',
    nama_kru: 'Oktalivia Nurandriyani',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Mantrijeron',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Mantrijeron',
    tanggal_masuk: '2026-11-13',
    status_aktif: 'Aktif',
    catatan: 'Peserta 4 - Batch 13-14 Nov 2026 - Penempatan: Mantrijeron',
    created_at: '2026-11-12T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1113-05',
    nama_kru: 'Ghina Houdotul Jannah',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Kertek',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Kertek',
    tanggal_masuk: '2026-11-13',
    status_aktif: 'Aktif',
    catatan: 'Peserta 5 - Batch 13-14 Nov 2026 - Penempatan: Kertek',
    created_at: '2026-11-12T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1113-06',
    nama_kru: "Saiful Mu'id",
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Palagan',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Palagan',
    tanggal_masuk: '2026-11-13',
    status_aktif: 'Aktif',
    catatan: 'Peserta 6 - Batch 13-14 Nov 2026 - Penempatan: Palagan',
    created_at: '2026-11-12T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1113-07',
    nama_kru: 'Muhammad Akhtarrayza',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Palagan',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Palagan',
    tanggal_masuk: '2026-11-13',
    status_aktif: 'Aktif',
    catatan: 'Peserta 7 - Batch 13-14 Nov 2026 - Penempatan: Palagan',
    created_at: '2026-11-12T08:00:00.000Z',
  },
  // BATCH ONBOARDING TC 17 - 18 NOVEMBER 2026 (12 PESERTA)
  {
    id: 'kru-ob-1117-01',
    nama_kru: 'Galih Oktavian',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Magelang Tidar',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Magelang Tidar',
    tanggal_masuk: '2026-11-17',
    status_aktif: 'Aktif',
    catatan: 'Peserta 1 - Batch 17-18 Nov 2026 - Penempatan: Magelang Tidar',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1117-02',
    nama_kru: 'Dinda Nur Amelia',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Patangpuluhan',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Patangpuluhan',
    tanggal_masuk: '2026-11-17',
    status_aktif: 'Aktif',
    catatan: 'Peserta 2 - Batch 17-18 Nov 2026 - Penempatan: Patangpuluhan',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1117-03',
    nama_kru: 'Hasna Pramudita',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Kadisoka',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Kadisoka',
    tanggal_masuk: '2026-11-17',
    status_aktif: 'Aktif',
    catatan: 'Peserta 3 - Batch 17-18 Nov 2026 - Penempatan: Kadisoka',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1117-04',
    nama_kru: 'Dimas Raka',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Mayungan',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Mayungan',
    tanggal_masuk: '2026-11-17',
    status_aktif: 'Aktif',
    catatan: 'Peserta 4 - Batch 17-18 Nov 2026 - Penempatan: Mayungan',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1117-05',
    nama_kru: 'Marfuah Purnamawati',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Mayungan',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Mayungan',
    tanggal_masuk: '2026-11-17',
    status_aktif: 'Aktif',
    catatan: 'Peserta 5 - Batch 17-18 Nov 2026 - Penempatan: Mayungan',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1117-06',
    nama_kru: 'Nisa Nurhayati',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Krapyak',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Krapyak',
    tanggal_masuk: '2026-11-17',
    status_aktif: 'Aktif',
    catatan: 'Peserta 6 - Batch 17-18 Nov 2026 - Penempatan: Krapyak',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1117-07',
    nama_kru: 'Febbya Kusuma Devi',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Krapyak',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Krapyak',
    tanggal_masuk: '2026-11-17',
    status_aktif: 'Aktif',
    catatan: 'Peserta 7 - Batch 17-18 Nov 2026 - Penempatan: Krapyak',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1117-08',
    nama_kru: 'Adhelia Nurul Azizah',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Bantul Niten',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Bantul Niten',
    tanggal_masuk: '2026-11-17',
    status_aktif: 'Aktif',
    catatan: 'Peserta 8 - Batch 17-18 Nov 2026 - Penempatan: Bantul Niten',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1117-09',
    nama_kru: 'Adry Naf’an Syakur',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Baki',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Baki',
    tanggal_masuk: '2026-11-17',
    status_aktif: 'Aktif',
    catatan: 'Peserta 9 - Batch 17-18 Nov 2026 - Penempatan: Baki',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1117-10',
    nama_kru: 'Samudra Adi Wijaya',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Baki',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Baki',
    tanggal_masuk: '2026-11-17',
    status_aktif: 'Aktif',
    catatan: 'Peserta 10 - Batch 17-18 Nov 2026 - Penempatan: Baki',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1117-11',
    nama_kru: 'Deva Bagus Saputra',
    jabatan: 'Kru Pooling (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'Pooling',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Pooling',
    tanggal_masuk: '2026-11-17',
    status_aktif: 'Aktif',
    catatan: 'Peserta 11 - Batch 17-18 Nov 2026 - Penempatan: Pooling',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1117-12',
    nama_kru: 'Andhika Raynaldi',
    jabatan: 'Kepala Outlet Palagan',
    divisi: 'Kitchen',
    kode_outlet: 'Palagan',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Palagan',
    tanggal_masuk: '2026-11-17',
    status_aktif: 'Aktif',
    catatan: 'Peserta 12 - Batch 17-18 Nov 2026 - Kepala Outlet Palagan',
    created_at: '2026-11-16T08:00:00.000Z',
  },
  // BATCH ONBOARDING TC 24 - 25 NOVEMBER 2026 (13 PESERTA)
  {
    id: 'kru-ob-1124-01',
    nama_kru: 'Latifah Nur Baeti',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-RSI01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'RSI',
    tanggal_masuk: '2026-11-24',
    status_aktif: 'Aktif',
    catatan: 'Peserta 1 - Batch 24-25 Nov 2026 - Penempatan: RSI',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1124-02',
    nama_kru: 'Aulia Salsabila',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-RSI01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'RSI',
    tanggal_masuk: '2026-11-24',
    status_aktif: 'Aktif',
    catatan: 'Peserta 2 - Batch 24-25 Nov 2026 - Penempatan: RSI',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1124-03',
    nama_kru: 'Rahmad Nur Fitriyanto',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-MYG01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Mayungan',
    tanggal_masuk: '2026-11-24',
    status_aktif: 'Aktif',
    catatan: 'Peserta 3 - Batch 24-25 Nov 2026 - Penempatan: Mayungan',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1124-04',
    nama_kru: 'Aditya Dwi',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-CDC01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Condongcatur',
    tanggal_masuk: '2026-11-24',
    status_aktif: 'Aktif',
    catatan: 'Peserta 4 - Batch 24-25 Nov 2026 - Penempatan: Condongcatur',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1124-05',
    nama_kru: 'Topan Gagas Prasetya',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-KRP01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Krapyak',
    tanggal_masuk: '2026-11-24',
    status_aktif: 'Aktif',
    catatan: 'Peserta 5 - Batch 24-25 Nov 2026 - Penempatan: Krapyak',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1124-06',
    nama_kru: 'Febriansah Eko Saputro',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-PRB01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Prambanan',
    tanggal_masuk: '2026-11-24',
    status_aktif: 'Aktif',
    catatan: 'Peserta 6 - Batch 24-25 Nov 2026 - Penempatan: Prambanan',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1124-07',
    nama_kru: 'Rangga Prayoga',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-BRB01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Berbah',
    tanggal_masuk: '2026-11-24',
    status_aktif: 'Aktif',
    catatan: 'Peserta 7 - Batch 24-25 Nov 2026 - Penempatan: Berbah',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1124-08',
    nama_kru: 'Ridwan Satria Pradana',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-DMA01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Jl Damai',
    tanggal_masuk: '2026-11-24',
    status_aktif: 'Aktif',
    catatan: 'Peserta 8 - Batch 24-25 Nov 2026 - Penempatan: Jl Damai',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1124-09',
    nama_kru: 'Shely Qurota Ayuningtyas',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-BRD01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Borobudur',
    tanggal_masuk: '2026-11-24',
    status_aktif: 'Aktif',
    catatan: 'Peserta 9 - Batch 24-25 Nov 2026 - Penempatan: Borobudur',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1124-10',
    nama_kru: 'Dwi Nur Kholifah',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-PLY01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Playen',
    tanggal_masuk: '2026-11-24',
    status_aktif: 'Aktif',
    catatan: 'Peserta 10 - Batch 24-25 Nov 2026 - Penempatan: Playen',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1124-11',
    nama_kru: 'Mohamad Mansyur',
    jabatan: 'Crew Support Mobile Outlet (Tim Pooling)',
    divisi: 'Helper',
    kode_outlet: 'HC-POOL01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Crew Support Mobile Outlet (Tim Pooling)',
    tanggal_masuk: '2026-11-24',
    status_aktif: 'Aktif',
    catatan: 'Peserta 11 - Batch 24-25 Nov 2026 - Crew Support Mobile Outlet (Tim Pooling)',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1124-12',
    nama_kru: 'Hilal Dafa Adinata',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-KRG01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Kronggahan',
    tanggal_masuk: '2026-11-24',
    status_aktif: 'Aktif',
    catatan: 'Peserta 12 - Batch 24-25 Nov 2026 - Penempatan: Kronggahan',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1124-13',
    nama_kru: 'Muhammad Diva Putra Maulana',
    jabatan: 'SPV Area',
    divisi: 'Kitchen',
    kode_outlet: 'HQ-SPV01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'SPV Area',
    tanggal_masuk: '2026-11-24',
    status_aktif: 'Aktif',
    catatan: 'Peserta 13 - Batch 24-25 Nov 2026 - SPV Area',
    created_at: '2026-11-23T08:00:00.000Z',
  },
  // BATCH ONBOARDING TC 1 - 2 DESEMBER 2026 (12 PESERTA)
  {
    id: 'kru-ob-1201-01',
    nama_kru: 'Fajar Rizki Andika',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-PLR01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Pleret',
    tanggal_masuk: '2026-12-01',
    status_aktif: 'Aktif',
    catatan: 'Peserta 1 - Batch 1-2 Des 2026 - Penempatan: Pleret',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1201-02',
    nama_kru: 'Azzahra Alya Putri Roccillia',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-PTP01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Patangpuluhan',
    tanggal_masuk: '2026-12-01',
    status_aktif: 'Aktif',
    catatan: 'Peserta 2 - Batch 1-2 Des 2026 - Penempatan: Patangpuluhan',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1201-03',
    nama_kru: 'Rizal Egi Prayogo',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-MGL01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Magelang Tidar',
    tanggal_masuk: '2026-12-01',
    status_aktif: 'Aktif',
    catatan: 'Peserta 3 - Batch 1-2 Des 2026 - Penempatan: Magelang Tidar',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1201-04',
    nama_kru: 'Lista Rodhatul Janah',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-PLG01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Palagan',
    tanggal_masuk: '2026-12-01',
    status_aktif: 'Aktif',
    catatan: 'Peserta 4 - Batch 1-2 Des 2026 - Penempatan: Palagan',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1201-05',
    nama_kru: 'Ari Suci Wulandari',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-JKL13',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Jakal 13',
    tanggal_masuk: '2026-12-01',
    status_aktif: 'Aktif',
    catatan: 'Peserta 5 - Batch 1-2 Des 2026 - Penempatan: Jakal 13',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1201-06',
    nama_kru: 'Irsyad Aditya',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-CBG01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Cebongan',
    tanggal_masuk: '2026-12-01',
    status_aktif: 'Aktif',
    catatan: 'Peserta 6 - Batch 1-2 Des 2026 - Penempatan: Cebongan',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1201-07',
    nama_kru: 'Yuliana Rizka Andini',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-GLG01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Glagahsari',
    tanggal_masuk: '2026-12-01',
    status_aktif: 'Aktif',
    catatan: 'Peserta 7 - Batch 1-2 Des 2026 - Penempatan: Glagahsari',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1201-08',
    nama_kru: 'Bima Aditia',
    jabatan: 'Crew Support Mobile Outlet (Tim Pooling)',
    divisi: 'Helper',
    kode_outlet: 'HC-POOL01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Crew Support Mobile Outlet (Tim Pooling)',
    tanggal_masuk: '2026-12-01',
    status_aktif: 'Aktif',
    catatan: 'Peserta 8 - Batch 1-2 Des 2026 - Crew Support Mobile Outlet (Tim Pooling)',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1201-09',
    nama_kru: 'Siti Astuti',
    jabatan: 'Crew Support Mobile Outlet (Tim Pooling)',
    divisi: 'Helper',
    kode_outlet: 'HC-POOL01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Crew Support Mobile Outlet (Tim Pooling)',
    tanggal_masuk: '2026-12-01',
    status_aktif: 'Aktif',
    catatan: 'Peserta 9 - Batch 1-2 Des 2026 - Crew Support Mobile Outlet (Tim Pooling)',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1201-10',
    nama_kru: 'Mustaqim Sirohul Aziz',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-WTJ01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Wates Sutijab',
    tanggal_masuk: '2026-12-01',
    status_aktif: 'Aktif',
    catatan: 'Peserta 10 - Batch 1-2 Des 2026 - Penempatan: Wates Sutijab',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1201-11',
    nama_kru: 'Fahdli Apriyanto',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-NLG01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Nologaten',
    tanggal_masuk: '2026-12-01',
    status_aktif: 'Aktif',
    catatan: 'Peserta 11 - Batch 1-2 Des 2026 - Penempatan: Nologaten',
    created_at: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'kru-ob-1201-12',
    nama_kru: 'Aditya Anggara Putra',
    jabatan: 'Kru Kitchen (Onboarding TC)',
    divisi: 'Kitchen',
    kode_outlet: 'HC-PRB01',
    lokasi_tc: 'Kantor Lempongsari',
    outlet_penempatan: 'Prambanan',
    tanggal_masuk: '2026-12-01',
    status_aktif: 'Aktif',
    catatan: 'Peserta 12 - Batch 1-2 Des 2026 - Penempatan: Prambanan',
    created_at: '2026-11-30T08:00:00.000Z',
  },
];

const INITIAL_PENILAIAN_SIKAP_KEBERSIHAN: PenilaianSikapKebersihanKru[] = [
  {
    id: 'psk-ob-3001',
    tanggal: '2026-10-30',
    kru_id: 'kru-ob-3001',
    nama_kru: 'Haudy Rizky',
    batch_id: 'batch-ob-2026-10-30',
    batch_name: 'Batch Onboarding TC Lempongsari 30-31 Okt',
    kode_outlet: 'HC-GTG01',
    station: 'Station 2',
    skor_grooming: 19,
    skor_sanitasi: 24,
    skor_keaktifan: 24,
    skor_k3_disiplin: 14,
    skor_kerapian_alat: 14,
    skor_total: 95,
    predikat: 'Sangat Baik',
    status: 'Lulus',
    catatan: 'Grooming rapi, apron bersih, inisiatif sanitasi clean-as-you-go terpantau sangat aktif.',
    penilai_nama: 'Onboarding Team',
    created_at: '2026-10-30T09:00:00.000Z',
  },
  {
    id: 'psk-ob-3002',
    tanggal: '2026-10-30',
    kru_id: 'kru-ob-3002',
    nama_kru: 'Vino Adrian Saputra',
    batch_id: 'batch-ob-2026-10-30',
    batch_name: 'Batch Onboarding TC Lempongsari 30-31 Okt',
    kode_outlet: 'HC-GLG01',
    station: 'Station 1',
    skor_grooming: 18,
    skor_sanitasi: 23,
    skor_keaktifan: 23,
    skor_k3_disiplin: 14,
    skor_kerapian_alat: 14,
    skor_total: 92,
    predikat: 'Sangat Baik',
    status: 'Lulus',
    catatan: 'Sanitasi meja stainless dan penataan alat serok tong terorganisir rapi.',
    penilai_nama: 'Onboarding Team',
    created_at: '2026-10-30T09:15:00.000Z',
  },
  {
    id: 'psk-ob-3003',
    tanggal: '2026-10-30',
    kru_id: 'kru-ob-3003',
    nama_kru: 'Salwa Salsabila',
    batch_id: 'batch-ob-2026-10-30',
    batch_name: 'Batch Onboarding TC Lempongsari 30-31 Okt',
    kode_outlet: 'HC-BRD01',
    station: 'Station 4',
    skor_grooming: 20,
    skor_sanitasi: 25,
    skor_keaktifan: 24,
    skor_k3_disiplin: 15,
    skor_kerapian_alat: 15,
    skor_total: 99,
    predikat: 'Sangat Baik',
    status: 'Lulus',
    catatan: 'Penampilan sempurna, greeting 5S hangat dan ramah, kuku bersih tanpa perhiasan.',
    penilai_nama: 'Onboarding Team',
    created_at: '2026-10-30T09:30:00.000Z',
  },
  {
    id: 'psk-ob-3004',
    tanggal: '2026-10-30',
    kru_id: 'kru-ob-3004',
    nama_kru: 'Evanda Nur Meilita',
    batch_id: 'batch-ob-2026-10-30',
    batch_name: 'Batch Onboarding TC Lempongsari 30-31 Okt',
    kode_outlet: 'HC-PDG01',
    station: 'Station 1',
    skor_grooming: 19,
    skor_sanitasi: 23,
    skor_keaktifan: 22,
    skor_k3_disiplin: 14,
    skor_kerapian_alat: 14,
    skor_total: 92,
    predikat: 'Sangat Baik',
    status: 'Lulus',
    catatan: 'Kepatuhan K3 dan kerapian sarung tangan / apron sangat terjaga.',
    penilai_nama: 'Onboarding Team',
    created_at: '2026-10-30T09:45:00.000Z',
  },
  {
    id: 'psk-ob-3005',
    tanggal: '2026-10-30',
    kru_id: 'kru-ob-3005',
    nama_kru: 'Mahfud Attoriq (Outlet : New)',
    batch_id: 'batch-ob-2026-10-30',
    batch_name: 'Batch Onboarding TC Lempongsari 30-31 Okt',
    kode_outlet: 'HC-PDW01',
    station: 'Station 2',
    skor_grooming: 18,
    skor_sanitasi: 22,
    skor_keaktifan: 23,
    skor_k3_disiplin: 13,
    skor_kerapian_alat: 14,
    skor_total: 90,
    predikat: 'Sangat Baik',
    status: 'Lulus',
    catatan: 'Disiplin area kerja deep-fryer dan kebersihan lantai dapur terpelihara.',
    penilai_nama: 'Onboarding Team',
    created_at: '2026-10-30T10:00:00.000Z',
  },
  {
    id: 'psk-ob-3006',
    tanggal: '2026-10-30',
    kru_id: 'kru-ob-3006',
    nama_kru: 'Davi Dwi Eriyanto (Outlet : New)',
    batch_id: 'batch-ob-2026-10-30',
    batch_name: 'Batch Onboarding TC Lempongsari 30-31 Okt',
    kode_outlet: 'HC-JMB01',
    station: 'Station 2',
    skor_grooming: 18,
    skor_sanitasi: 23,
    skor_keaktifan: 23,
    skor_k3_disiplin: 14,
    skor_kerapian_alat: 13,
    skor_total: 91,
    predikat: 'Sangat Baik',
    status: 'Lulus',
    catatan: 'Tanggap dan proaktif membantu tim saat penepungan batch besar.',
    penilai_nama: 'Onboarding Team',
    created_at: '2026-10-30T10:15:00.000Z',
  },
  {
    id: 'psk-ob-3007',
    tanggal: '2026-10-30',
    kru_id: 'kru-ob-3007',
    nama_kru: 'Dimas Mahardika (Outlet : New)',
    batch_id: 'batch-ob-2026-10-30',
    batch_name: 'Batch Onboarding TC Lempongsari 30-31 Okt',
    kode_outlet: 'HC-PWR01',
    station: 'Station 3',
    skor_grooming: 19,
    skor_sanitasi: 24,
    skor_keaktifan: 24,
    skor_k3_disiplin: 14,
    skor_kerapian_alat: 14,
    skor_total: 95,
    predikat: 'Sangat Baik',
    status: 'Lulus',
    catatan: 'Stasiun ulekan sambal cobek bersih, kerapian botol saus dan wadah timun teratur.',
    penilai_nama: 'Onboarding Team',
    created_at: '2026-10-30T10:30:00.000Z',
  },
  {
    id: 'psk-ob-3008',
    tanggal: '2026-10-30',
    kru_id: 'kru-ob-3008',
    nama_kru: 'Muhammad Nadziiful Affan (Outlet : New)',
    batch_id: 'batch-ob-2026-10-30',
    batch_name: 'Batch Onboarding TC Lempongsari 30-31 Okt',
    kode_outlet: 'HC-SRG01',
    station: 'Station 1',
    skor_grooming: 18,
    skor_sanitasi: 22,
    skor_keaktifan: 23,
    skor_k3_disiplin: 13,
    skor_kerapian_alat: 13,
    skor_total: 89,
    predikat: 'Sangat Baik',
    status: 'Lulus',
    catatan: 'Ketelitian kebersihan rice cooker gas dan pengolesan kuas serbaguna rapi.',
    penilai_nama: 'Onboarding Team',
    created_at: '2026-10-30T10:45:00.000Z',
  },
  {
    id: 'psk-ob-3009',
    tanggal: '2026-10-30',
    kru_id: 'kru-ob-3009',
    nama_kru: 'Kevin Irawan (Outlet : New)',
    batch_id: 'batch-ob-2026-10-30',
    batch_name: 'Batch Onboarding TC Lempongsari 30-31 Okt',
    kode_outlet: 'HC-MJL01',
    station: 'Station 2',
    skor_grooming: 19,
    skor_sanitasi: 23,
    skor_keaktifan: 24,
    skor_k3_disiplin: 14,
    skor_kerapian_alat: 14,
    skor_total: 94,
    predikat: 'Sangat Baik',
    status: 'Lulus',
    catatan: 'Amanah, cekatan, serta disiplin tinggi pada titik kritis minyak goreng 160°C.',
    penilai_nama: 'Onboarding Team',
    created_at: '2026-10-30T11:00:00.000Z',
  },
  {
    id: 'psk-ob-3010',
    tanggal: '2026-10-30',
    kru_id: 'kru-ob-3010',
    nama_kru: 'Dhiya Aida Yumna (New)',
    batch_id: 'batch-ob-2026-10-30',
    batch_name: 'Batch Onboarding TC Lempongsari 30-31 Okt',
    kode_outlet: 'HC-MOBILE',
    station: 'Station 4',
    skor_grooming: 20,
    skor_sanitasi: 24,
    skor_keaktifan: 25,
    skor_k3_disiplin: 15,
    skor_kerapian_alat: 14,
    skor_total: 98,
    predikat: 'Sangat Baik',
    status: 'Lulus',
    catatan: 'Keaktifan dan kerapian transaksi kasir POS mobile sangat mengesankan.',
    penilai_nama: 'Onboarding Team',
    created_at: '2026-10-30T11:15:00.000Z',
  },
  {
    id: 'psk-ob-3011',
    tanggal: '2026-10-30',
    kru_id: 'kru-ob-3011',
    nama_kru: 'Edvin Perdana Yulianto',
    batch_id: 'batch-ob-2026-10-30',
    batch_name: 'Batch Onboarding TC Lempongsari 30-31 Okt',
    kode_outlet: 'HC-GOD01',
    station: 'Station 2',
    skor_grooming: 19,
    skor_sanitasi: 23,
    skor_keaktifan: 24,
    skor_k3_disiplin: 14,
    skor_kerapian_alat: 14,
    skor_total: 94,
    predikat: 'Sangat Baik',
    status: 'Lulus',
    catatan: 'Sangat responsif dan mendukung persiapan stasiun kerja Godean secara sigap.',
    penilai_nama: 'Onboarding Team',
    created_at: '2026-10-30T11:30:00.000Z',
  },
  {
    id: 'psk-ob-3012',
    tanggal: '2026-10-30',
    kru_id: 'kru-ob-3012',
    nama_kru: 'Sigit Nur Prasetyo (Outlet : New)',
    batch_id: 'batch-ob-2026-10-30',
    batch_name: 'Batch Onboarding TC Lempongsari 30-31 Okt',
    kode_outlet: 'HC-KMD01',
    station: 'Station 3',
    skor_grooming: 18,
    skor_sanitasi: 23,
    skor_keaktifan: 23,
    skor_k3_disiplin: 14,
    skor_kerapian_alat: 14,
    skor_total: 92,
    predikat: 'Sangat Baik',
    status: 'Lulus',
    catatan: 'Disiplin K3 tinggi dan kebersihan penirisan chicken crispy terawat dengan baik.',
    penilai_nama: 'Onboarding Team',
    created_at: '2026-10-30T11:45:00.000Z',
  },
];

const INITIAL_BANK_SOP: BankSOP[] = OFFICIAL_HARA_SOP_DATABASE;
const INITIAL_BANK_SOAL: BankSoal[] = OFFICIAL_HARA_BANK_SOAL;

const INITIAL_TNA: TNA[] = [
  {
    id: 'tna-1',
    tanggal: '2026-08-01',
    kode_outlet: 'HC-JTS01',
    divisi: 'Kitchen',
    sumber_temuan: 'Audit Trainer & Keluhan Pelanggan',
    deskripsi_gap: 'Ayam krispi bagian paha sering belum matang sempurna di dekat tulang saat jam sibuk malam.',
    jenis_gap: 'Keterampilan',
    prioritas: 'Tinggi',
    rencana_tindak_lanjut: 'Sesi retraining kalibrasi temperatur fryer dan timing penggorengan per cut piece.',
    status: 'Proses',
    created_at: '2026-08-01T09:00:00.000Z',
  },
  {
    id: 'tna-2',
    tanggal: '2026-08-03',
    kode_outlet: 'HC-BTL01',
    divisi: 'Kasir',
    sumber_temuan: 'Observasi Supervisor',
    deskripsi_gap: 'Kasir sering lupa menawarkan upsell paket minuman jumbo dan es krim cone.',
    jenis_gap: 'Sikap/Konsistensi',
    prioritas: 'Sedang',
    rencana_tindak_lanjut: 'Roleplay skenario upselling 5 detik pada briefing shift pagi.',
    status: 'Proses',
    created_at: '2026-08-03T10:00:00.000Z',
  },
  {
    id: 'tna-3',
    tanggal: '2026-08-05',
    kode_outlet: 'HC-MLG01',
    divisi: 'Geprek',
    sumber_temuan: 'Mystery Shopper',
    deskripsi_gap: 'Takaran tingkat kepedasan sambal level 3 tidak konsisten antara shift pagi dan malam.',
    jenis_gap: 'Keterampilan',
    prioritas: 'Tinggi',
    rencana_tindak_lanjut: 'Penggunaan sendok ukur gramasi baku dan coaching tim geprek.',
    status: 'Belum',
    created_at: '2026-08-05T11:00:00.000Z',
  },
  {
    id: 'tna-4',
    tanggal: '2026-08-08',
    kode_outlet: 'HC-JTS01',
    divisi: 'Kitchen',
    sumber_temuan: 'Cek Harian Kepala Outlet',
    deskripsi_gap: 'Minyak goreng terlambat disaring sehingga warna tepung menjadi cepat gelap.',
    jenis_gap: 'Pengetahuan',
    prioritas: 'Tinggi',
    rencana_tindak_lanjut: 'Pasang checklist filtering minyak setiap 4 batch penggorengan.',
    status: 'Proses',
    created_at: '2026-08-08T09:30:00.000Z',
  },
];

const INITIAL_RENCANA_TRAINING: RencanaTraining[] = [
  {
    id: 'rt-1',
    kode_outlet: 'HC-JTS01',
    topik: 'Mastering Crispy Frying & Heat Management',
    tujuan_pembelajaran: 'Kru dapur mampu menggoreng ayam dengan kematangan dalam 100% dan renyah bertahan 45 menit.',
    peserta: 'Budi Santoso, Dimas Setiawan',
    metode: 'Demonstrasi Praktik Langsung & Uji Internal Meat Thermometer',
    durasi: '120 Menit',
    alat_bantu: 'Meat probe thermometer, timer digital, holding tray',
    fasilitator: 'Haikal (Lead Trainer PD)',
    tanggal_pelaksanaan: '2026-08-18',
    status: 'Direncanakan',
    created_at: '2026-08-02T10:00:00.000Z',
  },
  {
    id: 'rt-2',
    kode_outlet: 'HC-BTL01',
    topik: 'Hospitality & Upselling Mastery for Cashiers',
    tujuan_pembelajaran: 'Meningkatkan konversi upsell minuman sebesar 25% dan kepuasan pelanggan.',
    peserta: 'Siti Rahmawati, Rina Amelia',
    metode: 'Roleplay & Simulasi POS',
    durasi: '90 Menit',
    alat_bantu: 'POS Demo Tablet, Dummy Transaksi',
    fasilitator: 'Haikal Abi',
    tanggal_pelaksanaan: '2026-08-20',
    status: 'Direncanakan',
    created_at: '2026-08-04T10:00:00.000Z',
  },
];

const INITIAL_OBSERVASI: ObservasiLapangan[] = [
  {
    id: 'obs-1',
    tanggal_shift: '12/08/2026 - Siang (Peak Hour)',
    kode_outlet: 'HC-JTS01',
    nama_kru: 'Budi Santoso',
    divisi: 'Kitchen',
    standar_sop_diamati: 'Prosedur penepungan 2x dan pengecekan suhu minyak 160°C.',
    hasil: 'Sesuai Standar',
    catatan_detail: 'Ketebalan tepung krispi sangat baik dan waktu goreng konsisten 13 menit.',
    rencana_follow_up: 'Pertahankan dan jadikan mentor untuk kru junior.',
    created_at: '2026-08-12T13:00:00.000Z',
  },
  {
    id: 'obs-2',
    tanggal_shift: '13/08/2026 - Pagi',
    kode_outlet: 'HC-BTL01',
    nama_kru: 'Agus Pratama',
    divisi: 'Geprek',
    standar_sop_diamati: 'Penimbangan cabai dan penyiraman minyak panas sambal bawang.',
    hasil: 'Perlu Perbaikan',
    catatan_detail: 'Masih mengira-ngira takaran cabai tanpa menggunakan sendok takar baku.',
    rencana_follow_up: 'Coaching 1-on-1 mengenai akurasi resep sambal.',
    created_at: '2026-08-13T10:30:00.000Z',
  },
];

const INITIAL_COACHING: CoachingLog[] = [
  {
    id: 'cl-1',
    tanggal: '2026-08-10',
    kode_outlet: 'HC-BTL01',
    nama_kru: 'Agus Pratama',
    goal: 'Mencapai konsistensi rasa sambal bawang level 1-5 tanpa komplain rasa dari pelanggan.',
    reality: 'Kadang saat pesanan menumpuk cepat panik dan tidak menggunakan sendok takar.',
    options: 'Menata prep station sendok takar tepat di depan cobek dan membuat takaran batch kecil.',
    will: 'Berkomitmen selalu menggunakan sendok takar mulai shift berikutnya dan mencatat berat sambal harian.',
    hasil_follow_up: 'Dalam 3 hari terakhir tidak ada keluhan sambal asin/kurang pedas.',
    created_at: '2026-08-10T14:00:00.000Z',
  },
];

const INITIAL_GAP_ANALYSIS: GapAnalysis[] = [
  {
    id: 'gap-1',
    nama_kru: 'Budi Santoso',
    divisi: 'Kitchen',
    kode_outlet: 'HC-JTS01',
    kompetensi_dinilai: 'Deep Frying Control & Holding Time',
    skor_standar: 3,
    skor_aktual: 3,
    gap_score: 0,
    rekomendasi: 'Memenuhi standar kompetensi Mahir. Siap untuk sertifikasi trainer.',
    created_at: '2026-08-01T08:00:00.000Z',
  },
  {
    id: 'gap-2',
    nama_kru: 'Dimas Setiawan',
    divisi: 'Kitchen',
    kode_outlet: 'HC-MLG01',
    kompetensi_dinilai: 'Deep Frying Control & Heat Measurement',
    skor_standar: 3,
    skor_aktual: 1.5,
    gap_score: 1.5,
    rekomendasi: 'Ikuti sesi mentoring praktikum penggorengan bersama Senior Cook.',
    created_at: '2026-08-05T08:00:00.000Z',
  },
  {
    id: 'gap-3',
    nama_kru: 'Siti Rahmawati',
    divisi: 'Kasir',
    kode_outlet: 'HC-JTS01',
    kompetensi_dinilai: 'Upselling & Greeting 5S',
    skor_standar: 3,
    skor_aktual: 2.8,
    gap_score: 0.2,
    rekomendasi: 'Sangat baik, tinggal konsistensi saat jam sibuk.',
    created_at: '2026-08-06T08:00:00.000Z',
  },
];

const INITIAL_KARTU_KELUHAN: KartuKeluhan[] = [
  {
    id: 'kel-1',
    tanggal_shift: '09/08/2026 - Malam',
    kode_outlet: 'HC-JTS01',
    tipe: 'Produk/Rasa',
    deskripsi_keluhan: 'Pelanggan komplain ayam bagian dada kurang krispi dan agak dingin.',
    nama_kru_terkait: 'Dimas Setiawan',
    tindakan_diambil: 'Diganti menu baru yang baru matang dan diberikan voucher diskon.',
    status: 'Dalam kajian',
    tindak_lanjut_training: 'Cek lampu pemanas holding cabinet dan timer serving.',
    created_at: '2026-08-09T20:00:00.000Z',
  },
  {
    id: 'kel-2',
    tanggal_shift: '11/08/2026 - Siang',
    kode_outlet: 'HC-BTL01',
    tipe: 'Pelayanan/Kasir',
    deskripsi_keluhan: 'Struk kasir salah input varian sambal (minta Sambal Bawang terinput Sambal Matah).',
    nama_kru_terkait: 'Siti Rahmawati',
    tindakan_diambil: 'Kasir segera mengganti menu tanpa biaya tambahan dalam 3 menit.',
    status: 'Selesai',
    tindak_lanjut_training: 'Wajib melakukan repeat order (baca ulang pesanan) sebelum menekan tombol bayar.',
    created_at: '2026-08-11T13:30:00.000Z',
  },
];

const INITIAL_TALENT: TalentTracker[] = [
  {
    id: 'tal-1',
    nama_kandidat: 'Budi Santoso',
    divisi: 'Kitchen',
    kode_outlet: 'HC-JTS01',
    target_posisi: 'Head Cook / Outlet Assistant Trainer',
    tanggung_jawab_uji_coba: 'Memimpin briefing standar kitchen shift pagi dan mengawasi prep paha ayam.',
    progres_terkini: '85% - Sangat cakap dalam komunikasi tim dan disiplin higienitas.',
    target_waktu_siap: 'September 2026',
    created_at: '2026-08-01T08:00:00.000Z',
  },
  {
    id: 'tal-2',
    nama_kandidat: 'Rina Amelia',
    divisi: 'Kasir',
    kode_outlet: 'HC-MLG01',
    target_posisi: 'Head Cashier',
    tanggung_jawab_uji_coba: 'Mengelola rekonsiliasi kas harian dan training kasir baru cabang Malang.',
    progres_terkini: '90% - Akurasi kas 100% selama 60 hari berturut-turut.',
    target_waktu_siap: 'Agustus 2026',
    created_at: '2026-08-02T08:00:00.000Z',
  },
];

const INITIAL_PENILAIAN_TEORI: PenilaianTeori[] = [
  {
    id: 'pt-1',
    tanggal: '2026-08-05T09:00:00.000Z',
    nama_kru: 'Budi Santoso',
    topik: 'Kitchen & Frying',
    jumlah_benar: 5,
    total_soal: 5,
    skor: 100,
    catatan: 'Menguasai seluruh teori HACCP dan SOP penggorengan sempurna.',
    created_at: '2026-08-05T09:00:00.000Z',
  },
  {
    id: 'pt-2',
    tanggal: '2026-08-06T10:00:00.000Z',
    nama_kru: 'Siti Rahmawati',
    topik: 'Kasir & Front House',
    jumlah_benar: 4,
    total_soal: 5,
    skor: 90,
    catatan: 'Pemahaman alur kasir dan greeting sangat baik.',
    created_at: '2026-08-06T10:00:00.000Z',
  },
  {
    id: 'pt-3',
    tanggal: '2026-08-07T11:00:00.000Z',
    nama_kru: 'Agus Pratama',
    topik: 'Geprek & Sambal',
    jumlah_benar: 4,
    total_soal: 5,
    skor: 80,
    catatan: 'Memahami resep sambal, sedikit keliru pada rasio minyak.',
    created_at: '2026-08-07T11:00:00.000Z',
  },
  {
    id: 'pt-4',
    tanggal: '2026-08-08T13:00:00.000Z',
    nama_kru: 'Dimas Setiawan',
    topik: 'Kitchen & Frying',
    jumlah_benar: 3,
    total_soal: 5,
    skor: 65,
    catatan: 'Perlu review kembali materi waktu holding.',
    created_at: '2026-08-08T13:00:00.000Z',
  },
  {
    id: 'pt-5',
    tanggal: '2026-08-09T14:00:00.000Z',
    nama_kru: 'Rina Amelia',
    topik: 'Kasir & Front House',
    jumlah_benar: 5,
    total_soal: 5,
    skor: 95,
    catatan: 'Sangat menguasai standar POS dan customer greeting.',
    created_at: '2026-08-09T14:00:00.000Z',
  },
];

const INITIAL_PENILAIAN_PRAKTIK: PenilaianPraktik[] = [
  {
    id: 'pp-1',
    tanggal: '2026-08-06T10:00:00.000Z',
    nama_kru: 'Budi Santoso',
    sop_terkait: 'SOP Penggorengan Ayam Krispi Crispy Gold',
    detail_skor_langkah: [3, 3, 3, 3, 3, 3, 3],
    skor_akhir: 100,
    catatan: 'Teknik penepungan keriting sempurna, ayam renyah dan matang merata.',
    created_at: '2026-08-06T10:00:00.000Z',
  },
  {
    id: 'pp-2',
    tanggal: '2026-08-07T11:00:00.000Z',
    nama_kru: 'Siti Rahmawati',
    sop_terkait: 'SOP 5S Greeting dan Transaksi Kasir',
    detail_skor_langkah: [3, 3, 3, 2, 3, 3],
    skor_akhir: 94,
    catatan: 'Greeting hangat, perhitungan uang akurat.',
    created_at: '2026-08-07T11:00:00.000Z',
  },
  {
    id: 'pp-3',
    tanggal: '2026-08-08T14:00:00.000Z',
    nama_kru: 'Agus Pratama',
    sop_terkait: 'SOP Pembuatan Sambal Bawang Korek',
    detail_skor_langkah: [3, 2, 3, 2, 3, 2],
    skor_akhir: 83,
    catatan: 'Rasa sambal pas, holding container perlu ditutup lebih rapat.',
    created_at: '2026-08-08T14:00:00.000Z',
  },
  {
    id: 'pp-4',
    tanggal: '2026-08-09T15:00:00.000Z',
    nama_kru: 'Dimas Setiawan',
    sop_terkait: 'SOP Penggorengan Ayam Krispi Crispy Gold',
    detail_skor_langkah: [2, 3, 2, 2, 2, 2, 2],
    skor_akhir: 71,
    catatan: 'Penepungan tahap kedua terlalu padat, perlu latihan teknik cubit ringan.',
    created_at: '2026-08-09T15:00:00.000Z',
  },
  {
    id: 'pp-ob-1',
    tanggal: '2026-04-12T10:00:00.000Z',
    nama_kru: 'Dimas Kurniawan',
    kru_id: 'kru-13',
    kode_outlet: 'HC-SBY01',
    sop_terkait: 'Nasi Putih Pulen (Miyako) & Goreng Ayam RnD',
    detail_skor_langkah: [3, 3, 3, 3, 3, 2],
    waktu_detik: 720,
    target_detik: 720,
    suhu_minyak: 160,
    skor_akhir: 93,
    catatan: 'Uji Praktik Onboarding: Rasio cup Miyako 1:1.33 ditaati, tanak 15 mnt, porsi centong standar pulen rapi. Deep fryer kompor 175°C, minyak 160°C, timer 12 mnt konsisten.',
    created_at: '2026-04-12T10:00:00.000Z',
  },
  {
    id: 'pp-ob-2',
    tanggal: '2026-04-12T11:00:00.000Z',
    nama_kru: 'Nurul Hidayah',
    kru_id: 'kru-14',
    kode_outlet: 'HC-SBY01',
    sop_terkait: 'SOP Kasir POS ESB & Handling Complaint LAST',
    detail_skor_langkah: [3, 3, 3, 3, 2, 3],
    waktu_detik: 48,
    target_detik: 60,
    skor_akhir: 91,
    catatan: 'Uji Praktik Onboarding: Station Non-Termal (Bebas Probe Suhu). Transaksi POS ESB 48s cepat & akurat, greeting 3S ramah, rekonsiliasi kas shift zero minus.',
    created_at: '2026-04-12T11:00:00.000Z',
  },
  {
    id: 'pp-ob-3',
    tanggal: '2026-04-12T13:30:00.000Z',
    nama_kru: 'Fajar Maulana',
    kru_id: 'kru-15',
    kode_outlet: 'HC-SBY01',
    sop_terkait: 'SOP Sambal Bawang Otentik 30g & Plating Geprek',
    detail_skor_langkah: [3, 3, 3, 3, 3, 3],
    waktu_detik: 42,
    target_detik: 45,
    gramatur: 30,
    skor_akhir: 94,
    catatan: 'Uji Praktik Onboarding: Takaran sambal bawang cobek 30g presisi, siraman minyak panas bawang wangi merata, plating 2 slice timun miring 45 derajat rapi.',
    created_at: '2026-04-12T13:30:00.000Z',
  },
  {
    id: 'pp-ob-4',
    tanggal: '2026-04-12T14:15:00.000Z',
    nama_kru: 'Tri Wibowo',
    kru_id: 'kru-16',
    kode_outlet: 'HC-MLG01',
    sop_terkait: 'SOP Kebersihan Sanitasi 4 Warna Lap & K3 Outlet',
    detail_skor_langkah: [3, 3, 2, 3, 3, 3],
    waktu_detik: 110,
    target_detik: 120,
    skor_akhir: 90,
    catatan: 'Uji Praktik Onboarding: Station Non-Termal & Non-Timbangan. Kepatuhan mutlak segregasi 4 warna lap steril (Kanebo, Oranye, Microfiber, Serbet) & kebersihan grease trap optimal.',
    created_at: '2026-04-12T14:15:00.000Z',
  },
];

const INITIAL_PENILAIAN_LISAN: PenilaianLisan[] = [
  {
    id: 'pl-1',
    tanggal: '2026-08-07T11:00:00.000Z',
    nama_kru: 'Budi Santoso',
    sop_terkait: 'SOP Penggorengan Ayam Krispi Crispy Gold',
    butir_benar: 7,
    total_butir: 7,
    skor: 100,
    catatan: 'Mampu menjelaskan step by step dan alasan suhu 160°C dengan lancar.',
    created_at: '2026-08-07T11:00:00.000Z',
  },
  {
    id: 'pl-2',
    tanggal: '2026-08-08T13:00:00.000Z',
    nama_kru: 'Siti Rahmawati',
    sop_terkait: 'SOP 5S Greeting dan Transaksi Kasir',
    butir_benar: 6,
    total_butir: 6,
    skor: 100,
    catatan: 'Lisan dan artikulasi greeting sangat mantap.',
    created_at: '2026-08-08T13:00:00.000Z',
  },
  {
    id: 'pl-3',
    tanggal: '2026-08-09T14:00:00.000Z',
    nama_kru: 'Agus Pratama',
    sop_terkait: 'SOP Pembuatan Sambal Bawang Korek',
    butir_benar: 5,
    total_butir: 6,
    skor: 83,
    catatan: 'Paham gramasi dan minyak panas.',
    created_at: '2026-08-09T14:00:00.000Z',
  },
];

const INITIAL_ATTITUDE_HARA: AuditAttitudeHara[] = [
  {
    id: 'att-1',
    tanggal: '2026-08-10T10:00:00.000Z',
    nama_kru: 'Budi Santoso',
    kode_outlet: 'HC-JTS01',
    evaluator_nama: 'Haikal Abi',
    skor_h_higienis: 85,
    skor_a_antusias: 88,
    skor_r_resik: 84,
    skor_a_amanah: 90,
    skor_rata_rata: 86.8,
    catatan_perilaku: 'Grooming bersih, APD lengkap, sangat antusias saat rush hour, jujur dan tepat waktu.',
    created_at: '2026-08-10T10:00:00.000Z',
  },
  {
    id: 'att-2',
    tanggal: '2026-08-12T11:00:00.000Z',
    nama_kru: 'Siti Rahmawati',
    kode_outlet: 'HC-JTS01',
    evaluator_nama: 'Haikal Abi',
    skor_h_higienis: 94,
    skor_a_antusias: 92,
    skor_r_resik: 95,
    skor_a_amanah: 96,
    skor_rata_rata: 94.3,
    catatan_perilaku: 'Pelayanan kasir 5S luar biasa, senyum salam sapa konsisten, uang kas register seimbang tanpa selisih.',
    created_at: '2026-08-12T11:00:00.000Z',
  },
  {
    id: 'att-3',
    tanggal: '2026-08-14T14:00:00.000Z',
    nama_kru: 'Dewi Anggraini',
    kode_outlet: 'HC-BTL01',
    evaluator_nama: 'Dewi Lestari',
    skor_h_higienis: 92,
    skor_a_antusias: 90,
    skor_r_resik: 94,
    skor_a_amanah: 95,
    skor_rata_rata: 92.8,
    catatan_perilaku: 'Kerjasama tim stasiun kasir sangat solid dan disiplin menjalankan SOP kebersihan meja santap.',
    created_at: '2026-08-14T14:00:00.000Z',
  },
  {
    id: 'att-4',
    tanggal: '2026-08-15T15:00:00.000Z',
    nama_kru: 'Agus Pratama',
    kode_outlet: 'HC-BTL01',
    evaluator_nama: 'Haikal Abi',
    skor_h_higienis: 78,
    skor_a_antusias: 80,
    skor_r_resik: 75,
    skor_a_amanah: 82,
    skor_rata_rata: 78.8,
    catatan_perilaku: 'Perlu peningkatan kebersihan cobek di sela rush hour dan kerapian celemek apron.',
    created_at: '2026-08-15T15:00:00.000Z',
  },
  {
    id: 'att-5',
    tanggal: '2026-08-16T16:00:00.000Z',
    nama_kru: 'Fajar Nugroho',
    kode_outlet: 'HC-MLG01',
    evaluator_nama: 'Fajar Nugroho',
    skor_h_higienis: 75,
    skor_a_antusias: 76,
    skor_r_resik: 72,
    skor_a_amanah: 80,
    skor_rata_rata: 75.8,
    catatan_perilaku: 'Perlu disiplin mencuci tangan sebelum memegang makanan matang. Diberi arahan lisan.',
    created_at: '2026-08-16T16:00:00.000Z',
  },
  {
    id: 'att-6',
    tanggal: '2026-08-17T17:00:00.000Z',
    nama_kru: 'Rina Wulandari',
    kode_outlet: 'HC-SBY01',
    evaluator_nama: 'Siti Sarah',
    skor_h_higienis: 96,
    skor_a_antusias: 94,
    skor_r_resik: 95,
    skor_a_amanah: 98,
    skor_rata_rata: 95.8,
    catatan_perilaku: 'Role model etika HARA di cabang Surabaya. Direkomendasikan asisten trainer.',
    created_at: '2026-08-17T17:00:00.000Z',
  },
];

const INITIAL_USERS: AppUser[] = [
  {
    id: 'usr-admin',
    nama: 'Administrator HQ',
    email: 'admin@harachicken.com',
    role: 'Admin',
    status_aktif: 'Aktif',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'usr-haikal',
    nama: 'Haikal Abi',
    email: 'haikal@harachicken.com',
    role: 'Trainer',
    status_aktif: 'Aktif',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'usr-jihan',
    nama: 'Jihan',
    email: 'jihan@harachicken.com',
    role: 'RnD',
    status_aktif: 'Aktif',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'usr-feri',
    nama: 'Feri',
    email: 'feri@harachicken.com',
    role: 'RnD',
    status_aktif: 'Aktif',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'usr-ari',
    nama: 'Ari',
    email: 'ari@harachicken.com',
    role: 'Trainer',
    status_aktif: 'Aktif',
    created_at: '2026-01-01T00:00:00.000Z',
  },
];

const INITIAL_LOGS: LogAktivitas[] = [
  {
    id: 'log-1',
    user_nama: 'Haikal Abi',
    aksi: 'TAMBAH',
    tabel: 'TNA',
    detail: 'Menambahkan temuan TNA HC-JTS01 divisi Kitchen (Prioritas Tinggi)',
    created_at: '2026-08-01T09:05:00.000Z',
  },
  {
    id: 'log-2',
    user_nama: 'Haikal Abi',
    aksi: 'TAMBAH',
    tabel: 'Penilaian Teori',
    detail: 'Menyelesaikan penilaian teori untuk kru Budi Santoso (Skor 100)',
    created_at: '2026-08-05T09:10:00.000Z',
  },
  {
    id: 'log-3',
    user_nama: 'Siti Sarah',
    aksi: 'TAMBAH',
    tabel: 'Observasi Lapangan',
    detail: 'Mencatat observasi Budi Santoso - Sesuai Standar',
    created_at: '2026-08-12T13:05:00.000Z',
  },
];

const INITIAL_PENUGASAN_TRAINER: PenugasanTrainer[] = [
  {
    id: 'tugas-1',
    nomor_surat_tugas: 'ST/HARA-TRN/2026/08/001',
    trainer_nama: 'Haikal Abi',
    trainer_kontak: '0812-8899-2341',
    kode_outlet: 'HC-JTS01',
    tipe_penugasan: 'Pendampingan & OJT',
    fokus_divisi: 'Kitchen',
    shift_kerja: 'Shift Pagi',
    tanggal_mulai: '2026-08-10',
    tanggal_selesai: '2026-08-20',
    tujuan_tugas: 'Pendampingan intensif OJT kru kitchen baru (Budi Santoso) untuk standarisasi suhu penggorengan deep-fryer 170°C dan rasio marinasi batch 5kg.',
    daftar_kru_didampingi: 'Budi Santoso (Kitchen), Siti Rahmawati (Kasir)',
    target_output: 'Kru kitchen mampu mengoperasikan 2 deep-fryer secara mandiri dengan tingkat kematangan crispy 100% tanpa overcook.',
    status: 'Berjalan',
    laporan_kegiatan: 'Hari ke-5: Kru Budi Santoso sudah memahami teknik double dipping tepung kriuk. Kalibrasi termometer fryer 170°C stabil.',
    rekomendasi_outlet: 'Pertahankan checklist kalibrasi minyak setiap awal shift sebelum jam 10.00 WIB.',
    skor_evaluasi_outlet: 92,
    catatan_kepala_outlet: 'Kinerja trainer sangat membantu menekan angka komplain produk di shift pagi.',
    created_at: '2026-08-10T08:00:00.000Z',
  },
  {
    id: 'tugas-2',
    nomor_surat_tugas: 'ST/HARA-TRN/2026/08/002',
    trainer_nama: 'Siti Sarah',
    trainer_kontak: '0813-7766-5544',
    kode_outlet: 'HC-BTL01',
    tipe_penugasan: 'Perbantuan Operasional',
    fokus_divisi: 'Kasir',
    shift_kerja: 'Shift Siang/Malam',
    tanggal_mulai: '2026-08-14',
    tanggal_selesai: '2026-08-18',
    tujuan_tugas: 'Perbantuan operasional stasiun kasir POS dan packing selama weekend promo di Bantul untuk mencegah antrean panjang.',
    daftar_kru_didampingi: 'Agus Pratama (Geprek), Eko Wahyudi (Helper)',
    target_output: 'Kecepatan transaksi kasir tercapai di bawah 45 detik per pelanggan pada jam rush hour.',
    status: 'Berjalan',
    laporan_kegiatan: 'Hari ke-2: Rata-rata speed of service (SOS) kasir tercatat 38 detik. Zero complaint ketidaksesuaian struk.',
    rekomendasi_outlet: 'Tambahkan 1 tablet POS cadangan saat event promo weekend berikutnya.',
    skor_evaluasi_outlet: 95,
    catatan_kepala_outlet: 'Antrean terkelola rapi berkat back-up trainer di jam padat 18.00-21.00.',
    created_at: '2026-08-14T08:00:00.000Z',
  },
  {
    id: 'tugas-3',
    nomor_surat_tugas: 'ST/HARA-TRN/2026/07/045',
    trainer_nama: 'Ari',
    trainer_kontak: '0811-3344-9988',
    kode_outlet: 'HC-MLG01',
    tipe_penugasan: 'Standarisasi & Audit SOP',
    fokus_divisi: 'Semua Divisi',
    shift_kerja: 'Full Day / Double Shift',
    tanggal_mulai: '2026-07-20',
    tanggal_selesai: '2026-07-25',
    tujuan_tugas: 'Audit berkala standarisasi HACCP, sanitasi area geprek, dan evaluasi kepuasan pelanggan outlet Malang.',
    daftar_kru_didampingi: 'Rina Amelia (Kasir), Dimas Setiawan (Kitchen)',
    target_output: 'Skor audit HACCP outlet mencapai minimal 90% dan penyelesaian 100% temuan gap TNA.',
    status: 'Selesai',
    laporan_kegiatan: 'Selesai: Audit menyeluruh 4 stasiun kerja berhasil. Seluruh kru lolos uji lisan SOP sanitasi dan 5S.',
    rekomendasi_outlet: 'Jadwalkan penggantian kain lap microfiber berkala per warna stasiun.',
    skor_evaluasi_outlet: 90,
    catatan_kepala_outlet: 'SOP berjalan disiplin setelah sesi workshop singkat pasca shift.',
    created_at: '2026-07-20T08:00:00.000Z',
  },
  {
    id: 'tugas-4',
    nomor_surat_tugas: 'ST/HARA-TRN/2026/08/009',
    trainer_nama: 'Haikal Abi',
    trainer_kontak: '0812-8899-2341',
    kode_outlet: 'HC-DPK01',
    tipe_penugasan: 'Opening Outlet Baru',
    fokus_divisi: 'Semua Divisi',
    shift_kerja: 'Full Day / Double Shift',
    tanggal_mulai: '2026-08-25',
    tanggal_selesai: '2026-08-31',
    tujuan_tugas: 'Pengawalan grand opening cabang baru Margonda Depok, supervisi flow pesanan, dan pendampingan 8 kru baru.',
    daftar_kru_didampingi: 'Seluruh Tim Kru Margonda Depok',
    target_output: 'Kelancaran grand opening, 0 insiden fatal food safety, kepuasan customer 95%+',
    status: 'Direncanakan',
    laporan_kegiatan: '',
    rekomendasi_outlet: '',
    catatan_kepala_outlet: '',
    created_at: '2026-08-15T08:00:00.000Z',
  },
];

const INITIAL_TRAINEE_OUTLET: TraineeRecord[] = [
  {
    id: 'trainee-1',
    penugasan_id: 'tugas-1',
    kode_outlet: 'HC-JTS01',
    trainer_nama: 'Haikal Abi',
    nama_kru: 'Budi Santoso',
    jabatan: 'Senior Cook & Fryer Specialist',
    divisi: 'Kitchen',
    tipe_bimbingan: 'Pendampingan OJT Kru Baru',
    sop_fokus: 'Standar Penggorengan Ayam Crispy & Suhu Minyak (170°C)',
    tanggal_mulai: '2026-08-10',
    tanggal_selesai: '2026-08-20',
    skor_awal: 65,
    skor_akhir: 92,
    status_ojt: 'Lulus / Mandiri',
    catatan_trainer: 'Sangat cepat beradaptasi. Mampu mengoperasikan deep fryer 170°C mandiri dan teknik double dipping renyah.',
    created_at: '2026-08-10T08:30:00.000Z',
  },
  {
    id: 'trainee-2',
    penugasan_id: 'tugas-1',
    kode_outlet: 'HC-JTS01',
    trainer_nama: 'Haikal Abi',
    nama_kru: 'Siti Rahmawati',
    jabatan: 'Senior Cashier & Front Liner',
    divisi: 'Kasir',
    tipe_bimbingan: 'Peningkatan Level',
    sop_fokus: 'SOP 5S Greeting, Transaksi POS & Upselling',
    tanggal_mulai: '2026-08-11',
    tanggal_selesai: '2026-08-18',
    skor_awal: 75,
    skor_akhir: 95,
    status_ojt: 'Lulus / Mandiri',
    catatan_trainer: 'Artikulasi greeting sangat ramah, speed of service rata-rata 36 detik per pelanggan.',
    created_at: '2026-08-11T09:00:00.000Z',
  },
  {
    id: 'trainee-3',
    penugasan_id: 'tugas-2',
    kode_outlet: 'HC-BTL01',
    trainer_nama: 'Siti Sarah',
    nama_kru: 'Agus Pratama',
    jabatan: 'Crew Sambal & Geprek Lead',
    divisi: 'Geprek',
    tipe_bimbingan: 'Perbantuan Operasional',
    sop_fokus: 'SOP Pembuatan Sambal Bawang Korek & Gramasi Minyak Panas',
    tanggal_mulai: '2026-08-14',
    tanggal_selesai: '2026-08-18',
    skor_awal: 70,
    skor_akhir: 88,
    status_ojt: 'Sedang Berjalan',
    catatan_trainer: 'Perbantuan stasiun geprek selama promo berjalan lancar. Gramasi cabai level 1-5 presisi.',
    created_at: '2026-08-14T10:00:00.000Z',
  },
  {
    id: 'trainee-4',
    penugasan_id: 'tugas-2',
    kode_outlet: 'HC-BTL01',
    trainer_nama: 'Siti Sarah',
    nama_kru: 'Eko Wahyudi',
    jabatan: 'Kitchen Helper & Sanitasi',
    divisi: 'Helper',
    tipe_bimbingan: 'Pendampingan OJT Kru Baru',
    sop_fokus: 'SOP 5S Area Dapur & Sanitasi Grease Trap',
    tanggal_mulai: '2026-08-14',
    tanggal_selesai: '2026-08-18',
    skor_awal: 60,
    skor_akhir: 85,
    status_ojt: 'Lulus / Mandiri',
    catatan_trainer: 'Area cuci dan grease trap selalu bersih sebelum closing shift.',
    created_at: '2026-08-14T11:00:00.000Z',
  },
  {
    id: 'trainee-5',
    penugasan_id: 'tugas-3',
    kode_outlet: 'HC-MLG01',
    trainer_nama: 'Ari',
    nama_kru: 'Dimas Setiawan',
    jabatan: 'Junior Cook (OJT)',
    divisi: 'Kitchen',
    tipe_bimbingan: 'Retraining Gap SOP',
    sop_fokus: 'SOP Marinasi Daging Ayam Segar Batch 5kg',
    tanggal_mulai: '2026-07-20',
    tanggal_selesai: '2026-07-25',
    skor_awal: 55,
    skor_akhir: 78,
    status_ojt: 'Perlu Pendampingan Lanjut',
    catatan_trainer: 'Masih perlu pengawasan waktu perendaman bumbu 60 menit agar bumbu meresap ke tulang.',
    created_at: '2026-07-20T09:00:00.000Z',
  },
];

const INITIAL_LAPORAN_TRAINER: LaporanTrainerOutlet[] = [
  {
    id: 'lap-1',
    nomor_laporan: 'LP-TRN/2026/08/001',
    kode_outlet: 'HC-JTS01',
    trainer_nama: 'Haikal Abi',
    periode_awal: '2026-08-10',
    periode_akhir: '2026-08-20',
    jenis_kegiatan: 'Pendampingan & OJT Standarisasi Kru Baru',
    total_trainee: 2,
    ringkasan_perbantuan: 'Pendampingan 2 kru baru (Budi Santoso & Siti Rahmawati) selesai dengan hasil memuaskan. Keduanya lulus dan siap bertugas mandiri.',
    daftar_trainee: [
      {
        nama_kru: 'Budi Santoso',
        jabatan: 'Senior Cook & Fryer Specialist',
        divisi: 'Kitchen',
        sop_fokus: 'Standar Penggorengan Ayam Crispy & Suhu Minyak (170°C)',
        skor_akhir: 92,
        status_ojt: 'Lulus / Mandiri',
        catatan: 'Menguasai penggorengan suhu 170°C secara mandiri.',
      },
      {
        nama_kru: 'Siti Rahmawati',
        jabatan: 'Senior Cashier & Front Liner',
        divisi: 'Kasir',
        sop_fokus: 'SOP 5S Greeting, Transaksi POS & Upselling',
        skor_akhir: 95,
        status_ojt: 'Lulus / Mandiri',
        catatan: 'Speed of service cepat dan ramah.',
      },
    ],
    kendala_outlet: 'Filter minyak fryer cadangan sempat terlambat datang pada hari ke-3.',
    rekomendasi_kepala_outlet: 'Pertahankan briefing pagi kalibrasi termometer minyak pukul 09.30 WIB.',
    skor_rata_rata: 93.5,
    status: 'Final',
    created_at: '2026-08-20T17:00:00.000Z',
  },
];

const INITIAL_OJT_MONITORING: OJTCrewMonitoringRecord[] = [
  {
    id: 'ojt-1',
    kru_id: 'kru-budi',
    nama_kru: 'Budi Santoso',
    kode_outlet: 'HC-JTS01',
    nama_outlet: 'Hara Chicken Jatiasih',
    divisi: 'Kitchen',
    tanggal_mulai: '2026-08-01',
    target_kelulusan: '2026-08-31',
    hari_berjalan: 28,
    minggu_aktif: 4,
    status_keseluruhan: 'Kritis / Remedial',
    progres_persen: 75,
    mentor_nama: 'Haikal Abi (Lead Trainer)',
    skor_komposit_ojt: 76.8,
    breakdown_skor: {
      skor_harian: 80,
      skor_gates: 77.1,
      skor_teori: 75,
      skor_sikap: 82,
      rumus_kalkulasi: '(80 × 0.25) + (77.1 × 0.40) + (75 × 0.20) + (82 × 0.15) = 76.8'
    },
    catatan_remedial_aktif: 'Terkunci Remedial Terbimbing: Deviasi Kritis Suhu Fryer <165°C dan Core Temp <74°C pada Gate 3.',
    evaluasi_gates: {
      gate_1_day_7: {
        id: 'gate-budi-1',
        kru_id: 'kru-budi',
        nama_kru: 'Budi Santoso',
        kode_outlet: 'HC-JTS01',
        gate_stage: 'GATE_1_DAY_7',
        hari_ke: 7,
        tanggal_evaluasi: '2026-08-07',
        evaluator_nama: 'Haikal Abi',
        evaluator_role: 'Trainer',
        skor_teori: 85,
        skor_praktik: 80,
        skor_kepatuhan_sop: 82,
        skor_budaya_hara: 88,
        skor_akhir: 83.5,
        status: 'LULUS_BERSYARAT',
        deviasi_kritis_ditemukan: [],
        catatan_evaluasi: 'Memahami visi misi dan budaya HARA. Penampilan rapi, cuci tangan 6 langkah sesuai standar.',
      },
      gate_2_day_14: {
        id: 'gate-budi-2',
        kru_id: 'kru-budi',
        nama_kru: 'Budi Santoso',
        kode_outlet: 'HC-JTS01',
        gate_stage: 'GATE_2_DAY_14',
        hari_ke: 14,
        tanggal_evaluasi: '2026-08-14',
        evaluator_nama: 'Haikal Abi',
        evaluator_role: 'Trainer',
        skor_teori: 80,
        skor_praktik: 76,
        skor_kepatuhan_sop: 78,
        skor_budaya_hara: 85,
        skor_akhir: 79.2,
        status: 'LULUS_BERSYARAT',
        deviasi_kritis_ditemukan: ['Thawing ayam sempat kurang 15 menit'],
        catatan_evaluasi: 'Rotasi FIFO cukup baik, namun perlu pengawasan thawing agar tidak terburu-buru.',
      },
      gate_3_day_21: {
        id: 'gate-budi-3',
        kru_id: 'kru-budi',
        nama_kru: 'Budi Santoso',
        kode_outlet: 'HC-JTS01',
        gate_stage: 'GATE_3_DAY_21',
        hari_ke: 21,
        tanggal_evaluasi: '2026-08-21',
        evaluator_nama: 'Haikal Abi',
        evaluator_role: 'Trainer',
        skor_teori: 70,
        skor_praktik: 62,
        skor_kepatuhan_sop: 65,
        skor_budaya_hara: 80,
        skor_akhir: 68.5,
        status: 'REMEDIAL_TERBIMBING',
        deviasi_kritis_ditemukan: [
          'Suhu fryer anjlok ke 160°C saat dropping 8 potong sekaligus',
          'Penepungan terlalu ditekan sehingga lapisan tepung keras',
          'Core temperature ayam matang 71°C (< 74°C standar Food Safety)'
        ],
        catatan_evaluasi: 'Gagal Gate 3 Stasiun Kitchen. DILARANG solo shift atau diajukan promosi! Wajib remedial 7 hari di stasiun fryer.',
        tindakan_remedial: 'Pelatihan intensif kalibrasi thermostat fryer 170°C, teknik penepungan 10x cubit lembut tanpa gumpalan, dan verifikasi probe thermometer sebelum saji.',
      },
    },
    tasks_harian: [
      {
        hari_ke: 1,
        minggu_ke: 1,
        modul_nama: 'Orientasi & Budaya HARA',
        fokus_stasiun: 'Helper',
        poin_checklist: [
          { id: 't-1-1', deskripsi: 'Hafal Visi, Misi & 4 Nilai H.A.R.A (Halal, Amanah, Responsif, Adaptif)', referensi_sop: 'SOP-CORP-01', is_kritis: true, selesai: true, diverifikasi_oleh: 'Haikal Abi' },
          { id: 't-1-2', deskripsi: 'Praktek 6 langkah cuci tangan dengan sabun antibakteri 20 detik', referensi_sop: 'SOP-HYG-01', is_kritis: true, selesai: true, diverifikasi_oleh: 'Haikal Abi' },
          { id: 't-1-3', deskripsi: 'Standar Grooming & Seragam Bersih (Apron, Hairnet, Sepatu Karet)', referensi_sop: 'SOP-HYG-02', is_kritis: false, selesai: true, diverifikasi_oleh: 'Haikal Abi' }
        ],
        status: 'Selesai Diverifikasi'
      },
      {
        hari_ke: 21,
        minggu_ke: 3,
        modul_nama: 'Stasiun Fryer & Suhu Presisi 170°C',
        fokus_stasiun: 'Kitchen',
        poin_checklist: [
          { id: 't-21-1', deskripsi: 'Cek suhu digital fryer stabil di 165°C - 170°C sebelum memasukkan ayam', referensi_sop: 'SOP-KT-02', is_kritis: true, selesai: false },
          { id: 't-21-2', deskripsi: 'Teknik penepungan 10x putar cubit lembut tanpa menekan adonan', referensi_sop: 'SOP-KT-01', is_kritis: true, selesai: false },
          { id: 't-21-3', deskripsi: 'Ukur core temperature ayam matang minimal 74°C dengan probe bersih', referensi_sop: 'SOP-FS-01', is_kritis: true, selesai: false }
        ],
        status: 'Sedang Berjalan'
      }
    ]
  },
  {
    id: 'ojt-2',
    kru_id: 'kru-ahmad',
    nama_kru: 'Ahmad Fauzi',
    kode_outlet: 'HC-JTS01',
    nama_outlet: 'Hara Chicken Jatiasih',
    divisi: 'Kitchen',
    tanggal_mulai: '2026-08-05',
    target_kelulusan: '2026-09-04',
    hari_berjalan: 24,
    minggu_aktif: 4,
    status_keseluruhan: 'On-Track',
    progres_persen: 88,
    mentor_nama: 'Haikal Abi (Lead Trainer)',
    skor_komposit_ojt: 91.5,
    breakdown_skor: {
      skor_harian: 92,
      skor_gates: 91.0,
      skor_teori: 90,
      skor_sikap: 93,
      rumus_kalkulasi: '(92 × 0.25) + (91.0 × 0.40) + (90 × 0.20) + (93 × 0.15) = 91.5'
    },
    evaluasi_gates: {
      gate_1_day_7: {
        id: 'gate-af-1',
        kru_id: 'kru-ahmad',
        nama_kru: 'Ahmad Fauzi',
        kode_outlet: 'HC-JTS01',
        gate_stage: 'GATE_1_DAY_7',
        hari_ke: 7,
        tanggal_evaluasi: '2026-08-12',
        evaluator_nama: 'Haikal Abi',
        evaluator_role: 'Trainer',
        skor_teori: 95,
        skor_praktik: 90,
        skor_kepatuhan_sop: 92,
        skor_budaya_hara: 94,
        skor_akhir: 92.5,
        status: 'LULUS_MANDIRI',
        deviasi_kritis_ditemukan: [],
        catatan_evaluasi: 'Disiplin tinggi, teknik penggorengan sangat rapi dan higienis.',
      },
      gate_2_day_14: {
        id: 'gate-af-2',
        kru_id: 'kru-ahmad',
        nama_kru: 'Ahmad Fauzi',
        kode_outlet: 'HC-JTS01',
        gate_stage: 'GATE_2_DAY_14',
        hari_ke: 14,
        tanggal_evaluasi: '2026-08-19',
        evaluator_nama: 'Haikal Abi',
        evaluator_role: 'Trainer',
        skor_teori: 92,
        skor_praktik: 89,
        skor_kepatuhan_sop: 90,
        skor_budaya_hara: 91,
        skor_akhir: 90.3,
        status: 'LULUS_MANDIRI',
        deviasi_kritis_ditemukan: [],
        catatan_evaluasi: 'Rotasi FIFO dan sanitasi area helper sangat bersih.',
      },
      gate_3_day_21: {
        id: 'gate-af-3',
        kru_id: 'kru-ahmad',
        nama_kru: 'Ahmad Fauzi',
        kode_outlet: 'HC-JTS01',
        gate_stage: 'GATE_3_DAY_21',
        hari_ke: 21,
        tanggal_evaluasi: '2026-08-26',
        evaluator_nama: 'Haikal Abi',
        evaluator_role: 'Trainer',
        skor_teori: 88,
        skor_praktik: 91,
        skor_kepatuhan_sop: 89,
        skor_budaya_hara: 93,
        skor_akhir: 90.2,
        status: 'LULUS_MANDIRI',
        deviasi_kritis_ditemukan: [],
        catatan_evaluasi: 'Teknik penggorengan matang sempurna, krispi renyah, suhu 170°C terjaga.',
      },
    },
    tasks_harian: []
  },
  {
    id: 'ojt-3',
    kru_id: 'kru-siti',
    nama_kru: 'Siti Rahmawati',
    kode_outlet: 'HC-BTL01',
    nama_outlet: 'Hara Chicken Bantul',
    divisi: 'Kasir',
    tanggal_mulai: '2026-08-10',
    target_kelulusan: '2026-09-09',
    hari_berjalan: 18,
    minggu_aktif: 3,
    status_keseluruhan: 'On-Track',
    progres_persen: 70,
    mentor_nama: 'Dewi Lestari (Kepala Outlet)',
    skor_komposit_ojt: 92.4,
    breakdown_skor: {
      skor_harian: 94,
      skor_gates: 92.2,
      skor_teori: 92,
      skor_sikap: 95,
      rumus_kalkulasi: '(94 × 0.25) + (92.2 × 0.40) + (92 × 0.20) + (95 × 0.15) = 92.4'
    },
    evaluasi_gates: {
      gate_1_day_7: {
        id: 'gate-sr-1',
        kru_id: 'kru-siti',
        nama_kru: 'Siti Rahmawati',
        kode_outlet: 'HC-BTL01',
        gate_stage: 'GATE_1_DAY_7',
        hari_ke: 7,
        tanggal_evaluasi: '2026-08-17',
        evaluator_nama: 'Dewi Lestari',
        evaluator_role: 'Kepala Outlet',
        skor_teori: 94,
        skor_praktik: 92,
        skor_kepatuhan_sop: 95,
        skor_budaya_hara: 96,
        skor_akhir: 94.1,
        status: 'LULUS_MANDIRI',
        deviasi_kritis_ditemukan: [],
        catatan_evaluasi: 'Sopan santun 5S ramah, greeting alami dan menyenangkan pelanggan.',
      },
      gate_2_day_14: {
        id: 'gate-sr-2',
        kru_id: 'kru-siti',
        nama_kru: 'Siti Rahmawati',
        kode_outlet: 'HC-BTL01',
        gate_stage: 'GATE_2_DAY_14',
        hari_ke: 14,
        tanggal_evaluasi: '2026-08-24',
        evaluator_nama: 'Dewi Lestari',
        evaluator_role: 'Kepala Outlet',
        skor_teori: 90,
        skor_praktik: 88,
        skor_kepatuhan_sop: 91,
        skor_budaya_hara: 93,
        skor_akhir: 90.3,
        status: 'LULUS_MANDIRI',
        deviasi_kritis_ditemukan: [],
        catatan_evaluasi: 'Kecepatan transaksi kasir 42 detik, closing kas klop 100%.',
      },
    },
    tasks_harian: []
  },
  {
    id: 'ojt-4',
    kru_id: 'kru-rizky',
    nama_kru: 'Rizky Pratama',
    kode_outlet: 'HC-MLG01',
    nama_outlet: 'Hara Chicken Malang',
    divisi: 'Helper',
    tanggal_mulai: '2026-08-20',
    target_kelulusan: '2026-09-19',
    hari_berjalan: 9,
    minggu_aktif: 2,
    status_keseluruhan: 'Butuh Pendampingan',
    progres_persen: 35,
    mentor_nama: 'Fajar Nugroho (Kepala Outlet)',
    skor_komposit_ojt: 79.2,
    breakdown_skor: {
      skor_harian: 78,
      skor_gates: 77.2,
      skor_teori: 80,
      skor_sikap: 82,
      rumus_kalkulasi: '(78 × 0.25) + (77.2 × 0.40) + (80 × 0.20) + (82 × 0.15) = 78.8'
    },
    catatan_remedial_aktif: 'Perlu pendampingan: Kerap lupa label expiry date wadah marinasi ayam.',
    evaluasi_gates: {
      gate_1_day_7: {
        id: 'gate-rp-1',
        kru_id: 'kru-rizky',
        nama_kru: 'Rizky Pratama',
        kode_outlet: 'HC-MLG01',
        gate_stage: 'GATE_1_DAY_7',
        hari_ke: 7,
        tanggal_evaluasi: '2026-08-27',
        evaluator_nama: 'Fajar Nugroho',
        evaluator_role: 'Kepala Outlet',
        skor_teori: 78,
        skor_praktik: 75,
        skor_kepatuhan_sop: 76,
        skor_budaya_hara: 82,
        skor_akhir: 77.2,
        status: 'LULUS_BERSYARAT',
        deviasi_kritis_ditemukan: ['Kerap lupa label expiry date pada wadah marinasi'],
        catatan_evaluasi: 'Cepat bekerja namun perlu teliti pada date tagging bumbu marinasi.',
      },
    },
    tasks_harian: []
  },
  {
    id: 'ojt-5',
    kru_id: 'kru-dewi',
    nama_kru: 'Dewi Anggraini',
    kode_outlet: 'HC-SBY01',
    nama_outlet: 'Hara Chicken Rungkut',
    divisi: 'Geprek',
    tanggal_mulai: '2026-07-28',
    target_kelulusan: '2026-08-27',
    hari_berjalan: 30,
    minggu_aktif: 4,
    status_keseluruhan: 'Lulus Bersertifikat',
    progres_persen: 100,
    mentor_nama: 'Siti Sarah (Trainer)',
    skor_komposit_ojt: 94.6,
    breakdown_skor: {
      skor_harian: 95,
      skor_gates: 95.2,
      skor_teori: 94,
      skor_sikap: 96,
      rumus_kalkulasi: '(95 × 0.25) + (95.2 × 0.40) + (94 × 0.20) + (96 × 0.15) = 95.0'
    },
    evaluasi_gates: {
      gate_1_day_7: {
        id: 'gate-da-1',
        kru_id: 'kru-dewi',
        nama_kru: 'Dewi Anggraini',
        kode_outlet: 'HC-SBY01',
        gate_stage: 'GATE_1_DAY_7',
        hari_ke: 7,
        tanggal_evaluasi: '2026-08-04',
        evaluator_nama: 'Siti Sarah',
        evaluator_role: 'Trainer',
        skor_teori: 92,
        skor_praktik: 95,
        skor_kepatuhan_sop: 94,
        skor_budaya_hara: 95,
        skor_akhir: 94.2,
        status: 'LULUS_MANDIRI',
        deviasi_kritis_ditemukan: [],
        catatan_evaluasi: 'Dasar food safety dan budaya HARA sangat bagus.',
      },
      gate_4_day_30: {
        id: 'gate-da-4',
        kru_id: 'kru-dewi',
        nama_kru: 'Dewi Anggraini',
        kode_outlet: 'HC-SBY01',
        gate_stage: 'GATE_4_DAY_30',
        hari_ke: 30,
        tanggal_evaluasi: '2026-08-27',
        evaluator_nama: 'Siti Sarah',
        evaluator_role: 'Trainer',
        skor_teori: 96,
        skor_praktik: 95,
        skor_kepatuhan_sop: 96,
        skor_budaya_hara: 98,
        skor_akhir: 96.1,
        status: 'LULUS_MANDIRI',
        deviasi_kritis_ditemukan: [],
        catatan_evaluasi: 'Lulus komprehensif Gate 4 dengan predikat A+. Mahir geprek takaran 25g, speed 28 detik, siap solo shift!',
      },
    },
    tasks_harian: []
  }
];

const INITIAL_SETTINGS: SystemSettings = {
  email_penerima: 'haikal@harachicken.com',
  notif_prioritas_tinggi: 'Ya',
  ambang_pola_berulang: 3,
  hari_pola_berulang: 30,
  nama_perusahaan: 'HARA TRAINING & OPERATIONS',
  lead_trainer: 'Haikal Abi (Trainer Operasional)',
};

export const INITIAL_PENILAIAN_PRAKTIK_PRODUK: PenilaianPraktikOnboardingProduk[] = [
  {
    id: 'prak-prod-2301',
    tanggal: '2026-10-23',
    kru_id: 'kru-ob-2301',
    nama_kru: 'Excel Tri Anggoro',
    kode_outlet: 'HC-PRS01',
    batch_id: 'batch-ob-2026-10-23',
    nama_batch: 'Batch Onboarding & Retraining 23-24 Oktober 2026',
    divisi: 'Kitchen',
    day: 'Day 1',
    batch_name: 'Batch 1',
    station: 'Station 2',
    station_label: 'Station 2: Deep Fryer 160°C & Penirisan Crispy',
    produk_nama: 'Ayam Crispy (Goreng)',
    waktu_detik: 415,
    target_detik: 420,
    suhu_minyak_aktual: 161,
    gramatur_aktual: 125,
    skor_prosedur: 92,
    skor_waktu: 95,
    skor_kebersihan: 90,
    skor_kerjasama: 88,
    skor_knowledge: 90,
    skor_akhir: 91.2,
    status: 'KOMPETEN MANDIRI',
    gagal_titik_kritis: false,
    titik_kritis_gagal_detail: [],
    penilai_nama: 'Haikal (Trainer)',
    catatan: 'Teknik penepungan keriting rapi, suhu minyak stabil 161°C.',
    created_at: '2026-10-23T09:00:00.000Z',
  },
  {
    id: 'prak-prod-2302',
    tanggal: '2026-10-23',
    kru_id: 'kru-ob-2302',
    nama_kru: 'Restu Satriawan',
    kode_outlet: 'HC-RSI01',
    batch_id: 'batch-ob-2026-10-23',
    nama_batch: 'Batch Onboarding & Retraining 23-24 Oktober 2026',
    divisi: 'Kitchen',
    day: 'Day 1',
    batch_name: 'Batch 1',
    station: 'Station 1',
    station_label: 'Station 1: Tanak Nasi Miyako & Marinasi Daging',
    produk_nama: 'Nasi (Rice Cooker 4 Cup D1)',
    waktu_detik: 2050,
    target_detik: 2100,
    suhu_minyak_aktual: 0,
    gramatur_aktual: 120,
    skor_prosedur: 94,
    skor_waktu: 96,
    skor_kebersihan: 92,
    skor_kerjasama: 90,
    skor_knowledge: 92,
    skor_akhir: 93.0,
    status: 'KOMPETEN MANDIRI',
    gagal_titik_kritis: false,
    titik_kritis_gagal_detail: [],
    penilai_nama: 'Jihan (RnD)',
    catatan: 'Nasi pulen sempurna, rasio Miyako 1:1.25 tepat.',
    created_at: '2026-10-23T09:30:00.000Z',
  },
  {
    id: 'prak-prod-2303',
    tanggal: '2026-10-23',
    kru_id: 'kru-ob-2303',
    nama_kru: 'Sabyan Ezzar Cantona',
    kode_outlet: 'HC-NSI01',
    batch_id: 'batch-ob-2026-10-23',
    nama_batch: 'Batch Onboarding & Retraining 23-24 Oktober 2026',
    divisi: 'Kitchen',
    day: 'Day 1',
    batch_name: 'Batch 1',
    station: 'Station 2',
    station_label: 'Station 2: Deep Fryer 160°C & Penirisan Crispy',
    produk_nama: 'Ayam Crispy (Goreng)',
    waktu_detik: 410,
    target_detik: 420,
    suhu_minyak_aktual: 160,
    gramatur_aktual: 126,
    skor_prosedur: 95,
    skor_waktu: 98,
    skor_kebersihan: 92,
    skor_kerjasama: 92,
    skor_knowledge: 94,
    skor_akhir: 94.2,
    status: 'KOMPETEN MANDIRI',
    gagal_titik_kritis: false,
    titik_kritis_gagal_detail: [],
    penilai_nama: 'Feri (RnD)',
    catatan: 'Sangat responsif, hasil keriting ayam krispi merata emas.',
    created_at: '2026-10-23T10:00:00.000Z',
  },
  {
    id: 'prak-prod-2306',
    tanggal: '2026-10-23',
    kru_id: 'kru-ob-2306',
    nama_kru: 'Aini Amalia Safitri',
    kode_outlet: 'HC-MDL01',
    batch_id: 'batch-ob-2026-10-23',
    nama_batch: 'Batch Onboarding & Retraining 23-24 Oktober 2026',
    divisi: 'Kasir',
    day: 'Day 1',
    batch_name: 'Batch 1',
    station: 'Station 4',
    station_label: 'Station 4: POS ESB, Greeting 5S & Speed of Service',
    produk_nama: 'SOP Kasir POS ESB & Handling Complaint',
    waktu_detik: 38,
    target_detik: 40,
    suhu_minyak_aktual: 0,
    gramatur_aktual: 1,
    skor_prosedur: 90,
    skor_waktu: 95,
    skor_kebersihan: 92,
    skor_kerjasama: 90,
    skor_knowledge: 90,
    skor_akhir: 91.2,
    status: 'KOMPETEN MANDIRI',
    gagal_titik_kritis: false,
    titik_kritis_gagal_detail: [],
    penilai_nama: 'Ari (Trainer)',
    catatan: 'Greeting 5S ramah, transaksi POS ESB cepat 38 detik.',
    created_at: '2026-10-23T10:30:00.000Z',
  },
  {
    id: 'prak-prod-2307',
    tanggal: '2026-10-23',
    kru_id: 'kru-ob-2307',
    nama_kru: 'Rintis Selo Mukti',
    kode_outlet: 'HC-WTJ01',
    batch_id: 'batch-ob-2026-10-23',
    nama_batch: 'Batch Onboarding & Retraining 23-24 Oktober 2026',
    divisi: 'Geprek',
    day: 'Day 1',
    batch_name: 'Batch 1',
    station: 'Station 3',
    station_label: 'Station 3: Sambal Bawang Geprek & Standar Packaging',
    produk_nama: 'Geprek Ori & Sambal Bawang',
    waktu_detik: 42,
    target_detik: 45,
    suhu_minyak_aktual: 0,
    gramatur_aktual: 25,
    skor_prosedur: 94,
    skor_waktu: 95,
    skor_kebersihan: 92,
    skor_kerjasama: 92,
    skor_knowledge: 92,
    skor_akhir: 93.1,
    status: 'KOMPETEN MANDIRI',
    gagal_titik_kritis: false,
    titik_kritis_gagal_detail: [],
    penilai_nama: 'Haikal (Trainer)',
    catatan: 'Sambal bawang wangi siraman minyak panas, 2 ketukan ulek pas.',
    created_at: '2026-10-23T11:00:00.000Z',
  },
];

// Generic Database Engine
class StorageDatabase {
  private listeners: Map<string, Set<() => void>> = new Map();
  private memoryJsonCache: Map<string, string> = new Map();

  constructor() {
    this.init();
    this.hydrateFromIndexedDB();
  }

  private hydrateFromIndexedDB() {
    if (typeof window === 'undefined') return;
    idbGetAllTables()
      .then((records) => {
        let restored = false;
        for (const [key, val] of Object.entries(records)) {
          if (val === undefined || val === null) continue;
          const existingRaw = localStorage.getItem(key);
          // Restore heavy tables from IndexedDB if localStorage was evicted or empty
          if (!existingRaw || existingRaw === '[]') {
            try {
              const serialized = JSON.stringify(val);
              this.memoryJsonCache.set(key, serialized);
              try {
                localStorage.setItem(key, serialized);
              } catch {
                // Keep safely in memoryJsonCache + IndexedDB even when localStorage quota is full
              }
              restored = true;
            } catch {
              // ignore unserializable entries
            }
          }
        }
        if (restored) {
          this.notify('*');
        }
      })
      .catch(() => {});
  }

  private init() {
    if (typeof window === 'undefined') return;

    this.ensureSeed(STORAGE_KEYS.OUTLETS, INITIAL_OUTLETS);
    this.ensureSeed(STORAGE_KEYS.KRU, INITIAL_KRU);
    this.ensureSeed(STORAGE_KEYS.BANK_SOP, INITIAL_BANK_SOP);
    this.ensureSeed(STORAGE_KEYS.BANK_SOAL, INITIAL_BANK_SOAL);
    this.ensureSeed(STORAGE_KEYS.TNA, INITIAL_TNA);
    this.ensureSeed(STORAGE_KEYS.RENCANA_TRAINING, INITIAL_RENCANA_TRAINING);
    this.ensureSeed(STORAGE_KEYS.OBSERVASI, INITIAL_OBSERVASI);
    this.ensureSeed(STORAGE_KEYS.COACHING, INITIAL_COACHING);
    this.ensureSeed(STORAGE_KEYS.GAP_ANALYSIS, INITIAL_GAP_ANALYSIS);
    this.ensureSeed(STORAGE_KEYS.KARTU_KELUHAN, INITIAL_KARTU_KELUHAN);
    this.ensureSeed(STORAGE_KEYS.TALENT, INITIAL_TALENT);
    this.ensureSeed(STORAGE_KEYS.PENILAIAN_TEORI, INITIAL_PENILAIAN_TEORI);
    this.ensureSeed(STORAGE_KEYS.PENILAIAN_PRAKTIK, INITIAL_PENILAIAN_PRAKTIK);
    this.ensureSeed(STORAGE_KEYS.PENILAIAN_LISAN, INITIAL_PENILAIAN_LISAN);
    this.ensureSeed(STORAGE_KEYS.PENILAIAN_ONBOARDING_TC, INITIAL_PENILAIAN_ONBOARDING_TC);
    // Lazy-load 11k-line historical practice dataset on-demand so it never bloats the main JS entry bundle
    const pdfMergeFlag = 'hara_pdf_343_practice_merged_v1';
    const hasExistingPractice = Boolean(localStorage.getItem(STORAGE_KEYS.PENILAIAN_PRAKTIK_ONBOARDING_PRODUK));
    if (!hasExistingPractice || !localStorage.getItem(pdfMergeFlag)) {
      import('../data/importedOnboardingPracticeHistory')
        .then(({ IMPORTED_ONBOARDING_PRACTICE_HISTORY }) => {
          try {
            const existing = this.get<PenilaianPraktikOnboardingProduk[]>(
              STORAGE_KEYS.PENILAIAN_PRAKTIK_ONBOARDING_PRODUK,
              []
            );
            const byId = new Map<string, PenilaianPraktikOnboardingProduk>();
            IMPORTED_ONBOARDING_PRACTICE_HISTORY.forEach((rec) => {
              byId.set(rec.id, rec);
            });
            existing.forEach((rec) => {
              if (rec && rec.id && !byId.has(rec.id)) {
                byId.set(rec.id, rec);
              }
            });
            const merged = Array.from(byId.values()).sort((a, b) =>
              String(b.tanggal || '').localeCompare(String(a.tanggal || ''))
            );
            this.set(STORAGE_KEYS.PENILAIAN_PRAKTIK_ONBOARDING_PRODUK, merged);
            try {
              localStorage.setItem(STORAGE_KEYS.PENILAIAN_PRAKTIK_ONBOARDING_PRODUK + '_initialized', 'true');
              localStorage.setItem(pdfMergeFlag, new Date().toISOString());
            } catch {}
          } catch {
            // ignore storage errors
          }
        })
        .catch(() => {});
    }
    this.ensureSeed(STORAGE_KEYS.PENUGASAN_TRAINER, INITIAL_PENUGASAN_TRAINER);
    this.ensureSeed(STORAGE_KEYS.TRAINEE_OUTLET, INITIAL_TRAINEE_OUTLET);
    this.ensureSeed(STORAGE_KEYS.LAPORAN_TRAINER, INITIAL_LAPORAN_TRAINER);
    this.ensureSeed(STORAGE_KEYS.ONBOARDING_PROGRESS, INITIAL_ONBOARDING_PROGRESS);
    this.ensureSeed(STORAGE_KEYS.OFFICIAL_AUDITS, [OFFICIAL_HARA_AUDIT_BANTUL]);
    this.ensureSeed(STORAGE_KEYS.OFFICIAL_RAPOR_KRU, OFFICIAL_HARA_CREW_REPORTS);
    this.ensureSeed(STORAGE_KEYS.ONBOARDING_BATCHES, INITIAL_ONBOARDING_BATCHES);
    this.ensureSeed(STORAGE_KEYS.PENILAIAN_SIKAP_KEBERSIHAN_KRU, INITIAL_PENILAIAN_SIKAP_KEBERSIHAN);
    this.ensureSeed(STORAGE_KEYS.OJT_MONITORING, INITIAL_OJT_MONITORING);
    this.ensureSeed(STORAGE_KEYS.ATTITUDE_HARA, INITIAL_ATTITUDE_HARA);
    this.ensureSeed(STORAGE_KEYS.APP_USERS, INITIAL_USERS);
    this.ensureSeed(STORAGE_KEYS.LOG_AKTIVITAS, INITIAL_LOGS);
    this.ensureSeed(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS);
    // Migrate old settings if needed
    try {
      const storedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (storedSettings && (storedSettings.includes('People') || storedSettings.includes('HARA DEVELOPMENT'))) {
        const parsed = JSON.parse(storedSettings);
        parsed.lead_trainer = 'Haikal Abi (Trainer Operasional)';
        parsed.nama_perusahaan = 'HARA TRAINING & OPERATIONS';
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(parsed));
      }
      const storedUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      if (storedUser) {
        const u = JSON.parse(storedUser);
        if (u && u.nama === 'Haikal Abi' && u.role === 'Admin') {
          u.role = 'Trainer';
          localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(u));
        } else if (u && (u.email === 'feri@harachicken.com' || u.email === 'jihan@harachicken.com')) {
          u.role = 'RnD';
          localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(u));
        }
      }
      // Jalankan migrasi seed bawaan HANYA SEKALI per browser agar penambahan/pengeditan/penghapusan
      // data (akun baru, outlet, kru, batch, penilaian sikap) TIDAK pernah ditimpa ulang saat reload!
      const seedSyncFlag = 'hara_seed_sync_v2026_12_08_done';
      if (!localStorage.getItem(seedSyncFlag)) {
        const storedAppUsers = localStorage.getItem(STORAGE_KEYS.APP_USERS);
        if (storedAppUsers) {
          try {
            const list: AppUser[] = JSON.parse(storedAppUsers);
            if (Array.isArray(list)) {
              const mergedUsers = [...list];
              INITIAL_USERS.forEach((iu) => {
                if (!mergedUsers.some((f) => f?.email?.toLowerCase() === iu.email.toLowerCase())) {
                  mergedUsers.push(iu);
                }
              });
              localStorage.setItem(STORAGE_KEYS.APP_USERS, JSON.stringify(mergedUsers));
            }
          } catch {
            localStorage.setItem(STORAGE_KEYS.APP_USERS, JSON.stringify(INITIAL_USERS));
          }
        }

        const storedOutlets = localStorage.getItem(STORAGE_KEYS.OUTLETS);
        let outletList: Outlet[] = INITIAL_OUTLETS;
        if (storedOutlets) {
          try {
            const parsedOutlets: Outlet[] = JSON.parse(storedOutlets);
            if (Array.isArray(parsedOutlets)) {
              const cleanedOutlets = parsedOutlets.map((o) => ({
                ...o,
                kepala_outlet: isPlaceholderKepalaOutlet(o.kepala_outlet) ? '' : (o.kepala_outlet || ''),
              }));
              INITIAL_OUTLETS.forEach((io) => {
                const exists = cleanedOutlets.some(
                  (o) =>
                    o.id === io.id ||
                    o.kode_outlet.toLowerCase().trim() === io.kode_outlet.toLowerCase().trim()
                );
                if (!exists) {
                  cleanedOutlets.push(io);
                }
              });
              outletList = cleanedOutlets;
            }
          } catch {
            outletList = INITIAL_OUTLETS;
          }
        }
        localStorage.setItem(STORAGE_KEYS.OUTLETS, JSON.stringify(outletList));

        const storedKru = localStorage.getItem(STORAGE_KEYS.KRU);
        let kruList: Kru[] = INITIAL_KRU;
        if (storedKru) {
          try {
            const parsed: Kru[] = JSON.parse(storedKru);
            const filtered = parsed.filter((k) => k && k.nama_kru && !k.nama_kru.toLowerCase().includes('ridha'));
            INITIAL_KRU.forEach((ik) => {
              const idx = filtered.findIndex(
                (f) => f.id === ik.id || f.nama_kru.toLowerCase().trim() === ik.nama_kru.toLowerCase().trim()
              );
              if (idx >= 0) {
                filtered[idx] = { ...filtered[idx], ...ik };
              } else {
                filtered.push(ik);
              }
            });
            kruList = filtered;
          } catch {
            kruList = INITIAL_KRU;
          }
        }
        localStorage.setItem(STORAGE_KEYS.KRU, JSON.stringify(kruList));

        const storedBatches = localStorage.getItem(STORAGE_KEYS.ONBOARDING_BATCHES);
        let batchList: OnboardingBatch[] = INITIAL_ONBOARDING_BATCHES;
        if (storedBatches) {
          try {
            const parsed: OnboardingBatch[] = JSON.parse(storedBatches);
            parsed.forEach((b) => {
              if (Array.isArray(b.peserta)) {
                b.peserta = b.peserta.filter((p) => p && p.nama_kru && !p.nama_kru.toLowerCase().includes('ridha'));
              }
            });
            [...INITIAL_ONBOARDING_BATCHES].reverse().forEach((ib) => {
              const idx = parsed.findIndex((p) => p.id === ib.id || p.nomor_batch === ib.nomor_batch);
              if (idx >= 0) {
                const existingExtra = (parsed[idx].peserta || []).filter(
                  (ep) => !ib.peserta.some((ip) => ip.nama_kru.toLowerCase().trim() === ep.nama_kru.toLowerCase().trim())
                );
                parsed[idx] = {
                  ...ib,
                  peserta: [...ib.peserta, ...existingExtra],
                };
              } else {
                parsed.unshift(ib);
              }
            });
            batchList = parsed;
          } catch {
            batchList = INITIAL_ONBOARDING_BATCHES;
          }
        }
        localStorage.setItem(STORAGE_KEYS.ONBOARDING_BATCHES, JSON.stringify(batchList));

        const storedSikap = localStorage.getItem(STORAGE_KEYS.PENILAIAN_SIKAP_KEBERSIHAN_KRU);
        let sikapList: PenilaianSikapKebersihanKru[] = INITIAL_PENILAIAN_SIKAP_KEBERSIHAN;
        if (storedSikap) {
          try {
            const parsed: PenilaianSikapKebersihanKru[] = JSON.parse(storedSikap);
            const filtered = parsed.filter((s) => s && s.nama_kru && !s.nama_kru.toLowerCase().includes('ridha'));
            INITIAL_PENILAIAN_SIKAP_KEBERSIHAN.forEach((is) => {
              const idx = filtered.findIndex(
                (f) => f.id === is.id || f.nama_kru.toLowerCase().trim() === is.nama_kru.toLowerCase().trim()
              );
              if (idx >= 0) {
                filtered[idx] = { ...filtered[idx], ...is };
              } else {
                filtered.push(is);
              }
            });
            sikapList = filtered;
          } catch {
            sikapList = INITIAL_PENILAIAN_SIKAP_KEBERSIHAN;
          }
        }
        localStorage.setItem(STORAGE_KEYS.PENILAIAN_SIKAP_KEBERSIHAN_KRU, JSON.stringify(sikapList));
        localStorage.setItem('hara_pd_peserta_matrix_tc', JSON.stringify(DAFTAR_PESERTA_ONBOARDING_TC));
        localStorage.setItem(seedSyncFlag, 'done');
      }

      // Migrate default active batch to Batch 8-9 Des 2026 once
      const batchDec08Flag = 'hara_default_batch_2026_12_08_v1';
      if (!localStorage.getItem(batchDec08Flag)) {
        const curSel = localStorage.getItem('hara_onboarding_selected_batch_id');
        if (
          !curSel ||
          curSel === 'batch-ob-2026-12-01' ||
          curSel === 'batch-ob-2026-11-24' ||
          curSel === 'batch-ob-2026-11-17' ||
          curSel === 'batch-ob-2026-10-30'
        ) {
          localStorage.setItem('hara_onboarding_selected_batch_id', 'batch-ob-2026-12-08');
        }
        localStorage.setItem(batchDec08Flag, 'done');
      }

      // Sanitize active assessment sessions draft in localStorage if it contains "Ridha"
      const activeSessionsRaw = localStorage.getItem('hara_active_assessment_sessions');
      if (activeSessionsRaw) {
        try {
          const sessionsParsed = JSON.parse(activeSessionsRaw);
          if (Array.isArray(sessionsParsed)) {
            const hasRidha = sessionsParsed.some(s => s && s.namaKru && s.namaKru.toLowerCase().includes('ridha'));
            if (hasRidha) {
              localStorage.removeItem('hara_active_assessment_sessions');
            }
          }
        } catch {
          localStorage.removeItem('hara_active_assessment_sessions');
        }
      }
    } catch {
      // ignore
    }
    this.ensureSeed(STORAGE_KEYS.CURRENT_USER, INITIAL_USERS[0]);
  }

  private ensureSeed<T>(key: string, defaultData: T) {
    try {
      const initialized = localStorage.getItem(key + '_initialized');
      const existing = localStorage.getItem(key);
      if (initialized !== 'true' && (existing === null || existing === undefined)) {
        localStorage.setItem(key, JSON.stringify(defaultData));
        localStorage.setItem(key + '_initialized', 'true');
      } else if (existing !== null && existing !== undefined && initialized !== 'true') {
        localStorage.setItem(key + '_initialized', 'true');
      }
    } catch {
      // ignore
    }
  }

  private recentLocalMutations: Map<string, number> = new Map();
  private recentLocalRecords: Map<string, Map<string, { item: any; ts: number }>> = new Map();
  private recentDeletedIds: Map<string, Map<string, number>> = new Map();

  private normalizeTableKey(tableName: string): string {
    const clean = String(tableName || '').toLowerCase().replace(/^sync_/, '');
    if (
      clean === 'penilaian_praktik_onboarding_produk' ||
      clean === 'penilaian_onboarding_rnd' ||
      clean === 'penilaian_onboarding_tc'
    ) {
      return 'penilaian_praktik_onboarding_produk';
    }
    return clean;
  }

  public markTableMutated(tableName: string): void {
    const now = Date.now();
    const clean = String(tableName || '').toLowerCase();
    this.recentLocalMutations.set(clean, now);
    this.recentLocalMutations.set(this.mapKey(clean), now);
    if (
      clean === 'penilaian_praktik_onboarding_produk' ||
      clean === 'penilaian_onboarding_rnd' ||
      clean === 'penilaian_onboarding_tc'
    ) {
      this.recentLocalMutations.set('penilaian_praktik_onboarding_produk', now);
      this.recentLocalMutations.set('penilaian_onboarding_rnd', now);
      this.recentLocalMutations.set('penilaian_onboarding_tc', now);
    }
  }

  public trackRecentLocalRecord(tableName: string, item: any): void {
    if (!item || !item.id) return;
    const key = this.normalizeTableKey(tableName);
    const id = String(item.id);
    const now = Date.now();
    if (!this.recentLocalRecords.has(key)) {
      this.recentLocalRecords.set(key, new Map());
    }
    this.recentLocalRecords.get(key)!.set(id, { item, ts: now });
    this.recentDeletedIds.get(key)?.delete(id);
  }

  public trackRecentLocalDelete(tableName: string, id: string): void {
    if (!id) return;
    const key = this.normalizeTableKey(tableName);
    const cleanId = String(id);
    if (!this.recentDeletedIds.has(key)) {
      this.recentDeletedIds.set(key, new Map());
    }
    this.recentDeletedIds.get(key)!.set(cleanId, Date.now());
    this.recentLocalRecords.get(key)?.delete(cleanId);
  }

  /**
   * Melindungi rekaman yang baru saja disimpan / dihapus secara lokal (dalam 90 detik terakhir)
   * agar tidak terhapus oleh snapshot remote/realtime yang tertinggal saat sinkronisasi masih berjalan.
   */
  public mergeWithRecentLocalProtection<T extends { id?: string }>(
    tableName: string,
    incomingList: T[],
    windowMs: number = 90000
  ): T[] {
    if (!Array.isArray(incomingList)) return [];
    const key = this.normalizeTableKey(tableName);
    const now = Date.now();

    const deletedMap = this.recentDeletedIds.get(key);
    const activeDeleted = new Set<string>();
    if (deletedMap) {
      deletedMap.forEach((ts, id) => {
        if (now - ts < windowMs) {
          activeDeleted.add(id);
        } else {
          deletedMap.delete(id);
        }
      });
    }

    const filteredIncoming =
      activeDeleted.size > 0
        ? incomingList.filter((item) => !item?.id || !activeDeleted.has(String(item.id)))
        : [...incomingList];

    const pendingMap = this.recentLocalRecords.get(key);
    if (!pendingMap || pendingMap.size === 0) {
      return filteredIncoming;
    }

    const incomingIds = new Set(
      filteredIncoming.map((item) => (item?.id ? String(item.id) : '')).filter(Boolean)
    );
    const toPrepend: T[] = [];

    pendingMap.forEach((entry, id) => {
      if (now - entry.ts >= windowMs) {
        pendingMap.delete(id);
        return;
      }
      if (!incomingIds.has(id)) {
        toPrepend.push(entry.item as T);
      }
    });

    if (toPrepend.length === 0) return filteredIncoming;
    return [...toPrepend, ...filteredIncoming];
  }

  public isTableRecentlyMutated(tableName: string, windowMs: number = 12000): boolean {
    const clean = String(tableName || '').toLowerCase();
    const ts1 = this.recentLocalMutations.get(clean) || 0;
    const ts2 = this.recentLocalMutations.get(this.mapKey(clean)) || 0;
    const latest = Math.max(ts1, ts2);
    return latest > 0 && Date.now() - latest < windowMs;
  }

  public subscribe(key: string, callback: () => void): () => void {
    if (!this.listeners.has(key)) {
      this.listeners.set(key, new Set());
    }
    this.listeners.get(key)!.add(callback);
    return () => {
      this.listeners.get(key)?.delete(callback);
    };
  }

  public notify(key: string = '*') {
    // Defer listener execution to macrotask so React renders complete cleanly
    setTimeout(() => {
      const callbacks = new Set<() => void>();

      if (key === '*') {
        // Trigger EVERY subscribed listener (both '*' and table-specific subscribers like 'kru', 'outlets', 'app_users')
        this.listeners.forEach((set) => {
          set.forEach((cb) => callbacks.add(cb));
        });
      } else {
        const mappedKey = this.mapKey(key);
        this.listeners.get(key)?.forEach((cb) => callbacks.add(cb));
        this.listeners.get(mappedKey)?.forEach((cb) => callbacks.add(cb));
        // Also trigger any table-name subscriber whose mapped storage key matches `key` or `mappedKey`
        this.listeners.forEach((set, listenerKey) => {
          if (listenerKey === '*') {
            set.forEach((cb) => callbacks.add(cb));
          } else if (this.mapKey(listenerKey) === key || this.mapKey(listenerKey) === mappedKey) {
            set.forEach((cb) => callbacks.add(cb));
          }
        });
      }

      callbacks.forEach((cb) => {
        try {
          cb();
        } catch (err) {
          console.error('Storage listener error:', err);
        }
      });
    }, 0);
  }

  public get<T>(key: string, fallback: T): T {
    const cachedRaw = this.memoryJsonCache.get(key);
    if (cachedRaw !== undefined) {
      try {
        return JSON.parse(cachedRaw) as T;
      } catch {
        this.memoryJsonCache.delete(key);
      }
    }
    try {
      const val = localStorage.getItem(key);
      if (!val) return fallback;
      this.memoryJsonCache.set(key, val);
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }

  public set<T>(key: string, data: T): void {
    try {
      const serialized = JSON.stringify(data);
      this.memoryJsonCache.set(key, serialized);
      // Mirror asynchronously to IndexedDB so heavy tables survive localStorage 5MB quota pressure
      idbSetTable(key, data).catch(() => {});
      try {
        localStorage.setItem(key, serialized);
      } catch {
        // QuotaExceededError safely handled by memoryJsonCache + IndexedDB mirror
      }
    } catch {
      // ignore serialization errors
    }
    this.notify(key);
  }

  private logSyncTimer: ReturnType<typeof setTimeout> | null = null;

  // Activity Log creation
  public addLog(aksi: 'TAMBAH' | 'UBAH' | 'HAPUS', tabel: string, detail: string) {
    const user = this.getCurrentUser();
    const logs = this.get<LogAktivitas[]>(STORAGE_KEYS.LOG_AKTIVITAS, []);
    const newLog: LogAktivitas = {
      id: 'log-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      user_nama: user ? user.nama : 'System',
      aksi,
      tabel,
      detail,
      created_at: new Date().toISOString(),
    };
    const nextLogs = [newLog, ...logs.slice(0, 49)];
    this.set(STORAGE_KEYS.LOG_AKTIVITAS, nextLogs);
    // Debounced background sync for activity logs across devices
    if (this.logSyncTimer) clearTimeout(this.logSyncTimer);
    this.logSyncTimer = setTimeout(() => {
      const latestLogs = this.get<LogAktivitas[]>(STORAGE_KEYS.LOG_AKTIVITAS, []);
      import('./supabase').then(({ syncTableToSupabase }) => {
        syncTableToSupabase('log_aktivitas', latestLogs).catch(() => {});
      }).catch(() => {});
    }, 1500);
  }

  // Current User & Session
  public getCurrentUser(): AppUser {
    return this.get<AppUser>(STORAGE_KEYS.CURRENT_USER, INITIAL_USERS[0]);
  }

  public setCurrentUser(user: AppUser) {
    this.set(STORAGE_KEYS.CURRENT_USER, user);
    this.set(STORAGE_KEYS.AUTH_STATE, true);
  }

  public isLoggedIn(): boolean {
    return this.get<boolean>(STORAGE_KEYS.AUTH_STATE, false);
  }

  public setLoggedIn(status: boolean): void {
    this.set(STORAGE_KEYS.AUTH_STATE, status);
  }

  public logout(): void {
    const user = this.getCurrentUser();
    this.addLog('UBAH', 'Autentikasi', `User ${user ? user.nama : 'Unknown'} telah logout dari sistem.`);
    clearAuthToken();
    this.set(STORAGE_KEYS.AUTH_STATE, false);
  }

  private normalizeToArray<T>(val: any): T[] {
    if (Array.isArray(val)) return val;
    if (val && typeof val === 'object') return [val as T];
    return [];
  }

  public getSystemSettings(): SystemSettings {
    const raw = this.get<any>(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS);
    if (Array.isArray(raw)) {
      return raw[0] || INITIAL_SETTINGS;
    }
    if (raw && typeof raw === 'object') {
      return raw as SystemSettings;
    }
    return INITIAL_SETTINGS;
  }

  // Generic CRUD Helper for tables
  public getTable<T>(tableName: string): T[] {
    const key = this.mapKey(tableName);
    const data = this.normalizeToArray<T>(this.get<any>(key, []));
    if (data.length > 0 && typeof data[0] === 'object' && data[0] !== null) {
      const seenId = new Set<string>();
      const seenOutletCode = new Set<string>();
      return data.filter((item: any) => {
        if (!item) return false;
        if (tableName === 'outlets' && item.kode_outlet) {
          const code = String(item.kode_outlet).trim().toUpperCase();
          if (seenOutletCode.has(code)) return false;
          seenOutletCode.add(code);
        }
        if (item.id) {
          const idStr = String(item.id);
          if (seenId.has(idStr)) return false;
          seenId.add(idStr);
        }
        return true;
      });
    }
    return data;
  }

  public setDirectLocalOnly(tableName: string, data: any): void {
    const key = this.mapKey(tableName);
    if (tableName.toLowerCase() === 'exam_config') {
      const cfgObj = Array.isArray(data) ? data[0] : data;
      if (cfgObj && typeof cfgObj === 'object') {
        this.set(key, cfgObj);
      }
      return;
    }
    let sanitizedData = this.normalizeToArray<any>(data);
    if (sanitizedData.length > 0 && typeof sanitizedData[0] === 'object' && sanitizedData[0] !== null) {
      const seenId = new Set<string>();
      const seenOutletCode = new Set<string>();
      sanitizedData = sanitizedData.filter((item: any) => {
        if (!item) return false;
        if (tableName === 'outlets' && item.kode_outlet) {
          const code = String(item.kode_outlet).trim().toUpperCase();
          if (seenOutletCode.has(code)) return false;
          seenOutletCode.add(code);
        }
        if (item.id) {
          const idStr = String(item.id);
          if (seenId.has(idStr)) return false;
          seenId.add(idStr);
        }
        return true;
      });
    }
    this.set(key, sanitizedData);
  }

  public setTable(tableName: string, data: any[]): void {
    this.markTableMutated(tableName);
    this.setDirectLocalOnly(tableName, data);

    // Online Real-time Sync write to Supabase (Primary Cloud Database)
    import('./supabase').then(({ syncTableToSupabase }) => {
      syncTableToSupabase(tableName, data).catch(() => {});
    }).catch(() => {});

    // Online Sync to central server store (Authoritative REPLACE relay to all other devices)
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer(tableName, data, 'REPLACE').catch(() => {});
    }).catch(() => {});
  }

  public setDirect(tableName: string, data: any[]): void {
    this.markTableMutated(tableName);
    this.setDirectLocalOnly(tableName, data);

    // Online Real-time Sync write to Supabase (Primary Cloud Database)
    import('./supabase').then(({ syncTableToSupabase }) => {
      syncTableToSupabase(tableName, data).catch(() => {});
    }).catch(() => {});

    // Online Sync to central server store (Authoritative REPLACE relay to all other devices)
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer(tableName, data, 'REPLACE').catch(() => {});
    }).catch(() => {});
  }

  public insertRow<T = any>(tableName: string, payload: any): T {
    this.markTableMutated(tableName);
    const key = this.mapKey(tableName);
    const list = this.normalizeToArray<any>(this.get<any>(key, []));
    const id = (tableName.slice(0, 3) + '-' + Date.now()).toLowerCase();
    const newRow = {
      ...payload,
      id,
      created_at: new Date().toISOString(),
    };

    // Relasi Kru & Outlet Normalization: Cari & tautkan kru_id tervalidasi jika nama_kru ada
    if (newRow.nama_kru && !newRow.kru_id) {
      const allKru = this.getTable<Kru>('kru');
      const matchedKru = allKru.find(
        (k) =>
          k.nama_kru.toLowerCase().trim() === newRow.nama_kru.toLowerCase().trim() &&
          (!newRow.kode_outlet || newRow.kode_outlet === 'ALL' || k.kode_outlet === newRow.kode_outlet)
      ) || allKru.find((k) => k.nama_kru.toLowerCase().trim() === newRow.nama_kru.toLowerCase().trim());

      if (matchedKru) {
        newRow.kru_id = matchedKru.id;
        if (!newRow.kode_outlet || newRow.kode_outlet === 'ALL') {
          newRow.kode_outlet = matchedKru.kode_outlet;
        }
      }
    }
    
    // Auto Gap Calculation if table is gap_analysis
    if (tableName === 'gap_analysis' || tableName === 'gap') {
      const skorStd = Number((newRow as any).skor_standar) || 3;
      const skorAkt = Number((newRow as any).skor_aktual) || 1;
      (newRow as any).gap_score = Number((skorStd - skorAkt).toFixed(2));
    }

    this.set(key, [newRow, ...list]);
    this.addLog('TAMBAH', this.friendlyTableName(tableName), `Menambahkan data baru di ${tableName}: ${JSON.stringify(payload).slice(0, 60)}...`);

    // Async write to Supabase so database is stored online real-time
    import('./supabase').then(({ syncRowToSupabase }) => {
      syncRowToSupabase(tableName, newRow);
    }).catch(() => {});

    // Push to central server store for instant relay to other devices
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer(tableName, newRow, 'UPSERT').catch(() => {});
    }).catch(() => {});

    // Auto-relay evaluation or onboarding records to Google Sheets
    if (tableName === 'penilaian_praktik_onboarding_produk') {
      import('./googleSheetSync').then(({ syncPenilaianToGoogleSheets }) => {
        syncPenilaianToGoogleSheets(newRow).catch(() => {});
      }).catch(() => {});
    }

    return newRow as unknown as T;
  }

  /**
   * Auto-Trigger Remedial & TNA (Closed-Loop Workflow):
   * Saat kru menyelesaikan ujian di UjianKruPublicView atau dinilai di PelatihanEvaluasiView
   * dengan skor < 75, otomatis buat entri di tabel tna, gap_analysis, dan draft di coaching_log.
   */
  public triggerAutoRemedialAndTNA(data: {
    nama_kru: string;
    kru_id?: string;
    kode_outlet: string;
    divisi: Division;
    skor: number;
    topikSalah?: string[];
    sumberTemuan: string;
    catatan?: string;
  }) {
    const allKru = this.getTable<Kru>('kru');
    const matchedKru = allKru.find(
      (k) => (data.kru_id && k.id === data.kru_id) || k.nama_kru.toLowerCase().trim() === data.nama_kru.toLowerCase().trim()
    );
    const kruId = matchedKru?.id || data.kru_id || ('kru-' + Date.now());
    const outletCode = data.kode_outlet !== 'ALL' && data.kode_outlet ? data.kode_outlet : (matchedKru?.kode_outlet || 'HC-JTS01');
    const topTopic = data.topikSalah && data.topikSalah.length > 0
      ? data.topikSalah.join(', ')
      : 'SOP Penggorengan 160°C & Pemahaman Titik Kritis Stasiun';

    // 1. Buat entri TNA
    const tnaEntry: Partial<TNA> = {
      tanggal: new Date().toISOString().slice(0, 10),
      kode_outlet: outletCode,
      divisi: data.divisi || matchedKru?.divisi || 'Kitchen',
      sumber_temuan: data.sumberTemuan,
      deskripsi_gap: `Kru ${data.nama_kru} memperoleh skor ${data.skor}/100 (< KKM 75). Perlu remedial pada: ${topTopic}`,
      jenis_gap: data.skor < 60 ? 'Keterampilan' : 'Pengetahuan',
      prioritas: data.skor < 60 ? 'Tinggi' : 'Sedang',
      rencana_tindak_lanjut: `Sesi retraining intensif & coaching 1-on-1 materi ${topTopic}. Target evaluasi remedial 7 hari.`,
      status: 'Belum',
    };
    this.insertRow('tna', tnaEntry);

    // 2. Buat entri Gap Analysis
    const gapEntry: Partial<GapAnalysis> = {
      nama_kru: data.nama_kru,
      divisi: data.divisi || matchedKru?.divisi || 'Kitchen',
      kode_outlet: outletCode,
      kompetensi_dinilai: `Standar Kompetensi ${data.divisi || 'Stasiun'} (${topTopic.slice(0, 45)})`,
      skor_standar: 75,
      skor_aktual: data.skor,
      gap_score: Number((75 - data.skor).toFixed(1)),
      rekomendasi: `Pendampingan fokus pada materi ${topTopic} dan review panduan SOP sebelum shift.`,
    };
    this.insertRow('gap_analysis', gapEntry);

    // 3. Buat draft jadwal coaching_log (GROW)
    const coachingEntry: Partial<CoachingLog> = {
      tanggal: new Date().toISOString().slice(0, 10),
      kode_outlet: outletCode,
      nama_kru: data.nama_kru,
      goal: `Mencapai standar kelulusan KKM ≥ 75 pada stasiun ${data.divisi || 'Kerja'}`,
      reality: `Hasil evaluasi saat ini ${data.skor}/100. Kendala pemahaman pada: ${topTopic}`,
      options: `1) Demonstrasi langsung oleh trainer; 2) Micro-learning SOP 15 menit; 3) Evaluasi remedial`,
      will: `Kru berkomitmen mendalami SOP dan siap mengikuti ujian remedial ulang dalam 7 hari`,
      hasil_follow_up: 'Draft Terjadwal Otomatis (Closed-Loop Workflow)',
    };
    this.insertRow('coaching_log', coachingEntry);

    this.addLog(
      'TAMBAH',
      'Integrasi Closed-Loop',
      `Auto-trigger Remedial & TNA untuk ${data.nama_kru} (Skor ${data.skor}/100 di ${outletCode})`
    );
  }

  public updateRow<T = any>(tableName: string, id: string, payload: any): boolean {
    this.markTableMutated(tableName);
    const key = this.mapKey(tableName);
    const list = this.normalizeToArray<any>(this.get<any>(key, []));
    let idx = list.findIndex((item) => item && item.id === id);
    if (idx === -1 && tableName === 'settings' && list.length > 0) {
      idx = 0;
    }
    if (idx === -1) return false;

    const updated = {
      ...list[idx],
      ...payload,
      id: list[idx]?.id || id || (tableName === 'settings' ? 'settings-1' : undefined),
      updated_at: new Date().toISOString(),
    };

    // Auto compute gap score
    if (tableName === 'gap_analysis' || tableName === 'gap') {
      const skorStd = Number(updated.skor_standar) || 3;
      const skorAkt = Number(updated.skor_aktual) || 1;
      updated.gap_score = Number((skorStd - skorAkt).toFixed(2));
    }

    list[idx] = updated;
    this.set(key, list);
    this.addLog('UBAH', this.friendlyTableName(tableName), `Memperbarui data ID ${id}`);

    // Async write to Supabase real-time
    import('./supabase').then(({ syncRowToSupabase }) => {
      syncRowToSupabase(tableName, updated);
    }).catch(() => {});

    // Push update to central server store for instant relay to other devices
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer(tableName, updated, 'UPSERT').catch(() => {});
    }).catch(() => {});

    // Auto-relay evaluation or onboarding records to Google Sheets
    if (tableName === 'penilaian_praktik_onboarding_produk') {
      import('./googleSheetSync').then(({ syncPenilaianToGoogleSheets }) => {
        syncPenilaianToGoogleSheets(updated).catch(() => {});
      }).catch(() => {});
    }

    return true;
  }

  public deleteRow(tableName: string, id: string): boolean {
    this.markTableMutated(tableName);
    const key = this.mapKey(tableName);
    const list = this.normalizeToArray<any>(this.get<any>(key, []));
    const deletedItem = list.find((item) => item.id === id);
    const filtered = list.filter((item) => item.id !== id);
    if (filtered.length === list.length) return false;
    this.set(key, filtered);
    this.addLog('HAPUS', this.friendlyTableName(tableName), `Menghapus data ID ${id}`);

    // Cascading deletion for Kru: Also remove from batches and peserta matrix
    if (tableName === 'kru' && deletedItem) {
      try {
        const batches = this.getOnboardingBatches();
        let batchesChanged = false;
        batches.forEach(b => {
          if (Array.isArray(b.peserta)) {
            const beforeLen = b.peserta.length;
            b.peserta = b.peserta.filter(p => p.kru_id !== id && p.nama_kru.toLowerCase().trim() !== deletedItem.nama_kru.toLowerCase().trim());
            if (b.peserta.length !== beforeLen) batchesChanged = true;
          }
        });
        if (batchesChanged) {
          this.markTableMutated('onboarding_batches');
          this.set(STORAGE_KEYS.ONBOARDING_BATCHES, batches);
          import('./supabase').then(({ syncTableToSupabase }) => {
            syncTableToSupabase('onboarding_batches', batches).catch(() => {});
          }).catch(() => {});
          import('./serverSync').then(({ pushToServer }) => {
            pushToServer('onboarding_batches', batches, 'REPLACE').catch(() => {});
          }).catch(() => {});
        }

        const rawMatrix = localStorage.getItem('hara_pd_peserta_matrix_tc');
        if (rawMatrix) {
          const matrix: any[] = JSON.parse(rawMatrix);
          const updatedMatrix = matrix.filter(p => p.nama?.toLowerCase().trim() !== deletedItem.nama_kru.toLowerCase().trim());
          this.set('peserta_matrix_tc', updatedMatrix);
        }
      } catch {}
    }

    // Async delete from Supabase real-time
    import('./supabase').then(({ deleteRowFromSupabase }) => {
      deleteRowFromSupabase(tableName, id);
    }).catch(() => {});

    // Push delete to central server store
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer(tableName, { id }, 'DELETE').catch(() => {});
    }).catch(() => {});

    return true;
  }

  // Recurring Pattern Check
  public checkRecurringPattern(kode_outlet: string, divisi: string): { isRecurring: boolean; count: number } {
    const settings = this.getSystemSettings();
    const tnaList = this.getTable<TNA>('tna');
    const thresholdDays = settings.hari_pola_berulang || 30;
    const thresholdCount = settings.ambang_pola_berulang || 3;
    const cutoff = new Date(Date.now() - thresholdDays * 24 * 60 * 60 * 1000).toISOString();

    const matches = tnaList.filter(
      (item) => item.kode_outlet === kode_outlet && item.divisi === divisi && item.created_at >= cutoff
    );

    return {
      isRecurring: matches.length >= thresholdCount,
      count: matches.length,
    };
  }

  // Calculate Crew Competencies (Objective 360 Triangulation & Data Science)
  public getCrewCompetencySummaries(): CrewCompetencySummary[] {
    const kruList = this.getTable<Kru>('kru').filter((k) => k.status_aktif === 'Aktif');
    const teoriList = this.getTable<PenilaianTeori>('penilaian_teori');
    const praktikList = this.getTable<PenilaianPraktik>('penilaian_praktik');
    const lisanList = this.getTable<PenilaianLisan>('penilaian_lisan');
    const observasiList = this.getTable<ObservasiLapangan>('observasi_lapangan');
    const coachingList = this.getTable<CoachingLog>('coaching_log');

    const hasil: CrewCompetencySummary[] = [];

    for (const k of kruList) {
      const nama = k.nama_kru;
      const kTeori = teoriList
        .filter((t) => t.nama_kru === nama)
        .sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());
      const kPraktik = praktikList
        .filter((p) => p.nama_kru === nama)
        .sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());
      const kLisan = lisanList
        .filter((l) => l.nama_kru === nama)
        .sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());
      const kAudit = observasiList
        .filter((o) => o.nama_kru === nama);
      const kCoaching = coachingList.filter((c) => c.nama_kru === nama);

      const avg = (arr: number[]) => {
        if (!arr.length) return null;
        const top3 = arr.slice(0, 3);
        return Math.round(top3.reduce((a, b) => a + b, 0) / top3.length);
      };

      const sTeori = avg(kTeori.map((x) => x.skor));
      const sPraktik = avg(kPraktik.map((x) => x.skor_akhir));
      const sLisan = avg(kLisan.map((x) => x.skor));
      
      const sAudit = avg(
        kAudit.map((o) => (o.hasil === 'Sesuai Standar' ? 100 : o.hasil === 'Perlu Perbaikan' ? 70 : 40))
      );

      // Data Science Objective Weighted Index 4 Pilar Baku Resmi
      // Teori: 20% | Praktik SOS: 40% | Lisan HACCP: 15% | Sikap H.A.R.A: 25%
      const attList = this.getTable<AuditAttitudeHara>('attitude_hara').filter((a) => a.nama_kru === nama);
      const latestAtt = attList[0];
      const sAttitudeHara = latestAtt ? latestAtt.skor_rata_rata : (sAudit !== null ? sAudit : 82);

      const bobot: { skor: number; b: number }[] = [];
      if (sTeori !== null) bobot.push({ skor: sTeori, b: 0.20 });
      if (sPraktik !== null) bobot.push({ skor: sPraktik, b: 0.40 });
      if (sLisan !== null) bobot.push({ skor: sLisan, b: 0.15 });
      bobot.push({ skor: sAttitudeHara, b: 0.25 });

      let skorAkhir: number | null = null;
      if (bobot.length > 0) {
        const totalB = bobot.reduce((acc, curr) => acc + curr.b, 0);
        skorAkhir = Math.round(bobot.reduce((acc, curr) => acc + curr.skor * curr.b, 0) / totalB);
      }

      let badge: CompetencyBadge = 'Belum Ada Data';
      let statusKelulusan: 'LULUS' | 'BELUM LULUS' = 'BELUM LULUS';
      if (skorAkhir !== null) {
        if (skorAkhir >= 85) {
          badge = 'Mahir';
          statusKelulusan = 'LULUS';
        } else if (skorAkhir >= 75) {
          badge = 'Terampil';
          statusKelulusan = 'LULUS';
        } else {
          badge = 'Pemula';
          statusKelulusan = 'BELUM LULUS';
        }
      }

      const skorKnowledge = (sTeori !== null && sLisan !== null)
        ? Math.round(sTeori * 0.55 + sLisan * 0.45)
        : sTeori !== null ? sTeori : sLisan !== null ? sLisan : 75;

      const skorSkill = sPraktik !== null ? sPraktik : 75;
      const skorAttitude = Math.round(sAttitudeHara);

      const attitudeDetail = latestAtt ? {
        h_higienis: latestAtt.skor_h_higienis,
        a_antusias: latestAtt.skor_a_antusias,
        r_resik: latestAtt.skor_r_resik,
        a_amanah: latestAtt.skor_a_amanah,
      } : {
        h_higienis: Math.min(100, Math.round(skorAttitude * 0.98)),
        a_antusias: Math.min(100, Math.round(skorAttitude * 1.02)),
        r_resik: Math.min(100, Math.round(skorAttitude * 0.95)),
        a_amanah: Math.min(100, Math.round(skorAttitude * 1.03)),
      };

      const breakdownKSA = {
        knowledge: skorKnowledge,
        skill: skorSkill,
        attitude: skorAttitude,
        rumus: `(${skorKnowledge} × 0.30) + (${skorSkill} × 0.45) + (${skorAttitude} × 0.25) = ${Math.round(skorKnowledge * 0.30 + skorSkill * 0.45 + skorAttitude * 0.25)}`,
      };

      const radar360Axes = [
        { axis: 'Teori SOP', score: sTeori ?? 78, benchmark: 80, category: 'Knowledge' as const },
        { axis: 'Praktik SOS', score: sPraktik ?? 82, benchmark: 85, category: 'Skill' as const },
        { axis: 'Suhu & Gramasi', score: Math.round(((sPraktik ?? 80) * 0.9 + (sTeori ?? 80) * 0.1)), benchmark: 85, category: 'Skill' as const },
        { axis: 'Lisan HACCP', score: sLisan ?? 80, benchmark: 75, category: 'Knowledge' as const },
        { axis: 'Halal & Higienis', score: attitudeDetail.h_higienis, benchmark: 85, category: 'Attitude / Visi Misi' as const },
        { axis: 'Amanah & Kasir', score: attitudeDetail.a_amanah, benchmark: 90, category: 'Attitude / Visi Misi' as const },
        { axis: 'Responsif & SOS', score: attitudeDetail.a_antusias, benchmark: 80, category: 'Attitude / Visi Misi' as const },
        { axis: 'Adaptif & Belajar', score: attitudeDetail.r_resik, benchmark: 80, category: 'Attitude / Visi Misi' as const },
      ];

      hasil.push({
        namaKru: nama,
        divisi: k.divisi,
        kode_outlet: k.kode_outlet,
        skorTeori: sTeori,
        skorPraktik: sPraktik,
        skorLisan: sLisan,
        skorAudit: sAudit,
        skorAkhir,
        badge,
        statusKelulusan,
        riwayatTeoriCount: kTeori.length,
        riwayatPraktikCount: kPraktik.length,
        riwayatLisanCount: kLisan.length,
        riwayatAuditCount: kAudit.length,
        riwayatCoachingCount: kCoaching.length,
        skorKnowledge,
        skorSkill,
        skorAttitude,
        breakdownKSA,
        attitudeHaraDetail: attitudeDetail,
        radar360Axes,
      });
    }

    // Data Science Cohort Normal Distribution (Gauss Bell Curve Z-score & Percentiles)
    const validScores = hasil.filter((h) => h.skorAkhir !== null).map((h) => h.skorAkhir as number);
    if (validScores.length > 1) {
      const mean = validScores.reduce((a, b) => a + b, 0) / validScores.length;
      const variance = validScores.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (validScores.length - 1);
      const stdev = Math.sqrt(variance) || 1;

      for (const item of hasil) {
        if (item.skorAkhir !== null) {
          const z = Number(((item.skorAkhir - mean) / stdev).toFixed(2));
          item.zScore = z;
          const belowCount = validScores.filter((s) => s <= item.skorAkhir!).length;
          item.percentileRank = Math.round((belowCount / validScores.length) * 100);
        }
      }
    }

    hasil.sort((a, b) => (b.skorAkhir ?? -1) - (a.skorAkhir ?? -1));
    return hasil;
  }

  // Save or Update Attitude HARA Audit Record
  public saveAuditAttitudeHara(audit: AuditAttitudeHara): void {
    const list = this.getTable<AuditAttitudeHara>('attitude_hara');
    const existingIdx = list.findIndex(a => a.id === audit.id || (a.nama_kru === audit.nama_kru && a.tanggal.slice(0, 10) === audit.tanggal.slice(0, 10)));
    if (existingIdx !== -1) {
      list[existingIdx] = { ...list[existingIdx], ...audit };
      this.setDirect('attitude_hara', list);
    } else {
      this.insertRow<AuditAttitudeHara>('attitude_hara', audit);
    }
    this.addLog('TAMBAH', 'Audit Sikap HARA', `Mencatat evaluasi sikap H.A.R.A untuk ${audit.nama_kru}: Skor ${audit.skor_rata_rata}/100`);
  }

  // Get Activity Logs
  public getLogs(): LogAktivitas[] {
    return this.get<LogAktivitas[]>(STORAGE_KEYS.LOG_AKTIVITAS, []);
  }

  // Full System Export JSON
  public exportFullBackupJSON(): string {
    const backupData = {
      system: 'HARA TRAINER PRO Enterprise',
      version: '2.5.0',
      exported_at: new Date().toISOString(),
      exported_by: this.getCurrentUser()?.nama || 'System Administrator',
      data: {
        outlets: this.getTable('outlets'),
        kru: this.getTable('kru'),
        tna: this.getTable('tna'),
        rencana_training: this.getTable('rencana_training'),
        observasi_lapangan: this.getTable('observasi_lapangan'),
        coaching_log: this.getTable('coaching_log'),
        gap_analysis: this.getTable('gap_analysis'),
        kartu_keluhan: this.getTable('kartu_keluhan'),
        talent_tracker: this.getTable('talent_tracker'),
        bank_sop: this.getTable('bank_sop'),
        bank_soal: this.getTable('bank_soal'),
        penilaian_teori: this.getTable('penilaian_teori'),
        penilaian_praktik: this.getTable('penilaian_praktik'),
        penilaian_lisan: this.getTable('penilaian_lisan'),
        penugasan_trainer: this.getTable('penugasan_trainer'),
        trainee_outlet: this.getTable('trainee_outlet'),
        uji_lisan_v2: this.getTable('uji_lisan_v2'),
        praktik_ojt_v2: this.getTable('praktik_ojt_v2'),
        laporan_trainer: this.getTable('laporan_trainer'),
        app_users: this.getTable('app_users'),
        settings: this.getTable('settings'),
        logs: this.getLogs(),
      },
    };
    return JSON.stringify(backupData, null, 2);
  }

  // Restore Backup JSON
  public restoreBackupJSON(jsonString: string, mode: 'overwrite' | 'merge' = 'overwrite'): { success: boolean; message: string; stats?: Record<string, number> } {
    try {
      const parsed = JSON.parse(jsonString);
      const data = parsed.data || parsed;

      const tables = [
        'outlets', 'kru', 'tna', 'rencana_training', 'observasi_lapangan',
        'coaching_log', 'gap_analysis', 'kartu_keluhan', 'talent_tracker',
        'bank_sop', 'bank_soal', 'penilaian_teori', 'penilaian_praktik',
        'penilaian_lisan', 'penugasan_trainer', 'trainee_outlet', 'uji_lisan_v2', 'praktik_ojt_v2', 'laporan_trainer', 'app_users', 'settings'
      ];

      const stats: Record<string, number> = {};

      for (const t of tables) {
        if (Array.isArray(data[t])) {
          const key = this.mapKey(t);
          if (mode === 'overwrite') {
            this.set(key, data[t]);
            stats[t] = data[t].length;
          } else {
            const existing = this.get<any[]>(key, []);
            const existingIds = new Set(existing.map((x) => x.id));
            const newItems = data[t].filter((x: any) => !existingIds.has(x.id));
            const merged = [...existing, ...newItems];
            this.set(key, merged);
            stats[t] = merged.length;
          }
        }
      }

      this.addLog('TAMBAH', 'Sistem', `Restorasi database cadangan (${mode.toUpperCase()}) berhasil dijalankan`);
      return { success: true, message: 'Restorasi database cadangan berhasil diselesaikan!', stats };
    } catch (err: any) {
      return { success: false, message: `Gagal memproses file cadangan: ${err?.message || 'Format JSON tidak valid'}` };
    }
  }

  // Reset to Factory Seed
  public resetToInitialSeed(): void {
    this.memoryJsonCache.clear();
    idbClearAll().catch(() => {});
    localStorage.clear();
    // Re-seed all tables
    this.init();
    this.addLog('UBAH', 'Sistem', 'Database di-reset kembali ke data awal pabrik (Factory Reset)');
  }

  // Clear Activity Logs
  public clearActivityLogs(): void {
    this.set(STORAGE_KEYS.LOG_AKTIVITAS, []);
  }

  // Get Diagnostics & Storage Stats
  public getStorageDiagnostics(): {
    totalBytes: number;
    usedKb: string;
    totalRecords: number;
    tableCounts: Record<string, number>;
    inconsistencies: string[];
  } {
    let totalBytes = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k) {
        const v = localStorage.getItem(k) || '';
        totalBytes += (k.length + v.length) * 2;
      }
    }

    const tableNames = [
      'outlets', 'kru', 'tna', 'rencana_training', 'observasi_lapangan',
      'coaching_log', 'gap_analysis', 'kartu_keluhan', 'talent_tracker',
      'bank_sop', 'bank_soal', 'penilaian_teori', 'penilaian_praktik',
      'penilaian_lisan', 'penugasan_trainer', 'trainee_outlet', 'uji_lisan_v2', 'praktik_ojt_v2', 'laporan_trainer', 'app_users', 'settings', 'logs'
    ];

    const tableCounts: Record<string, number> = {};
    let totalRecords = 0;

    for (const t of tableNames) {
      const rows = t === 'logs' ? this.getLogs() : this.getTable(t);
      tableCounts[t] = rows.length;
      totalRecords += rows.length;
    }

    // Consistency Checks
    const inconsistencies: string[] = [];
    const outlets = this.getTable<Outlet>('outlets');
    const validOutletCodes = new Set(outlets.map((o) => o.kode_outlet));
    const krus = this.getTable<Kru>('kru');

    for (const k of krus) {
      if (k.kode_outlet && !validOutletCodes.has(k.kode_outlet)) {
        inconsistencies.push(`Kru '${k.nama_kru}' terhubung ke kode outlet tidak terdaftar: '${k.kode_outlet}'`);
      }
    }

    const sops = this.getTable<BankSOP>('bank_sop');
    for (const s of sops) {
      if (!s.langkah || !Array.isArray(s.langkah) || s.langkah.length === 0) {
        inconsistencies.push(`SOP '${s.judul_sop}' belum memiliki langkah-langkah kerja.`);
      }
    }

    return {
      totalBytes,
      usedKb: (totalBytes / 1024).toFixed(2),
      totalRecords,
      tableCounts,
      inconsistencies,
    };
  }

  // Key map helper
  private mapKey(name: string): string {
    switch (name.toLowerCase()) {
      case 'hasil_ujian_mingguan':
      case 'hasil_ujian':
        return STORAGE_KEYS.HASIL_UJIAN_MINGGUAN;
      case 'exam_config':
        return STORAGE_KEYS.EXAM_CONFIG;
      case 'outlets':
      case 'outlet':
        return STORAGE_KEYS.OUTLETS;
      case 'kru':
        return STORAGE_KEYS.KRU;
      case 'tna':
        return STORAGE_KEYS.TNA;
      case 'rencana_training':
      case 'rencana':
        return STORAGE_KEYS.RENCANA_TRAINING;
      case 'observasi_lapangan':
      case 'observasi':
        return STORAGE_KEYS.OBSERVASI;
      case 'coaching_log':
      case 'coaching':
        return STORAGE_KEYS.COACHING;
      case 'gap_analysis':
      case 'gap':
        return STORAGE_KEYS.GAP_ANALYSIS;
      case 'kartu_keluhan':
      case 'keluhan':
        return STORAGE_KEYS.KARTU_KELUHAN;
      case 'talent_tracker':
      case 'talent':
        return STORAGE_KEYS.TALENT;
      case 'bank_sop':
        return STORAGE_KEYS.BANK_SOP;
      case 'bank_soal':
        return STORAGE_KEYS.BANK_SOAL;
      case 'penilaian_teori':
        return STORAGE_KEYS.PENILAIAN_TEORI;
      case 'penilaian_praktik':
        return STORAGE_KEYS.PENILAIAN_PRAKTIK;
      case 'penilaian_lisan':
        return STORAGE_KEYS.PENILAIAN_LISAN;
      case 'penilaian_onboarding_tc':
      case 'penilaian_onboarding':
      case 'onboarding_tc':
        return STORAGE_KEYS.PENILAIAN_ONBOARDING_TC;
      case 'penilaian_praktik_onboarding_produk':
      case 'penilaian_produk':
        return STORAGE_KEYS.PENILAIAN_PRAKTIK_ONBOARDING_PRODUK;
      case 'penilaian_onboarding_rnd':
      case 'penilaian_rnd':
      case 'onboarding_rnd':
        return STORAGE_KEYS.PENILAIAN_ONBOARDING_RND;
      case 'penilaian_jobdesk_stasiun':
      case 'jobdesk_stasiun':
        return STORAGE_KEYS.PENILAIAN_JOBDESK_STASIUN;
      case 'retraining_records':
      case 'retraining':
        return STORAGE_KEYS.RETRAINING_RECORDS;
      case 'jadwal_kunjungan':
      case 'jadwal':
        return STORAGE_KEYS.JADWAL_KUNJUNGAN;
      case 'rapid_audits':
      case 'rapid_audit':
        return STORAGE_KEYS.RAPID_AUDITS;
      case 'penugasan_trainer':
      case 'penugasan':
        return STORAGE_KEYS.PENUGASAN_TRAINER;
      case 'trainee_outlet':
      case 'trainee':
        return STORAGE_KEYS.TRAINEE_OUTLET;
      case 'uji_lisan_v2':
        return STORAGE_KEYS.UJI_LISAN_V2;
      case 'praktik_ojt_v2':
        return STORAGE_KEYS.PRAKTIK_OJT_V2;
      case 'laporan_trainer':
      case 'laporan_outlet':
        return STORAGE_KEYS.LAPORAN_TRAINER;
      case 'onboarding_progress':
      case 'kurikulum':
      case 'roadmap':
        return STORAGE_KEYS.ONBOARDING_PROGRESS;
      case 'official_audits':
      case 'rapor_outlet':
      case 'audit_resmi':
        return STORAGE_KEYS.OFFICIAL_AUDITS;
      case 'official_rapor_kru':
      case 'rapor_kru':
        return STORAGE_KEYS.OFFICIAL_RAPOR_KRU;
      case 'onboarding_batches':
      case 'batch_onboarding':
      case 'onboarding':
        return STORAGE_KEYS.ONBOARDING_BATCHES;
      case 'penilaian_tim_stasiun':
      case 'penilaian_tim':
        return STORAGE_KEYS.PENILAIAN_TIM_STASIUN;
      case 'penilaian_sikap_kebersihan_kru':
      case 'penilaian_sikap':
        return STORAGE_KEYS.PENILAIAN_SIKAP_KEBERSIHAN_KRU;
      case 'trainer_financial_reports':
      case 'laporan_keuangan_trainer':
      case 'rekomendasi_atasan':
        return STORAGE_KEYS.TRAINER_FINANCIAL_REPORTS;
      case 'ojt_monitoring':
      case 'monitoring_training':
      case 'kru_training':
        return STORAGE_KEYS.OJT_MONITORING;
      case 'attitude_hara':
      case 'audit_attitude':
      case 'sikap_hara':
        return STORAGE_KEYS.ATTITUDE_HARA;
      case 'app_users':
      case 'users':
        return STORAGE_KEYS.APP_USERS;
      case 'log_aktivitas':
      case 'logs':
        return STORAGE_KEYS.LOG_AKTIVITAS;
      case 'settings':
        return STORAGE_KEYS.SETTINGS;
      default:
        return 'hara_pd_' + name;
    }
  }

  public getOutlets(): Outlet[] {
    return this.getTable<Outlet>('outlets');
  }

  public getKru(): Kru[] {
    return this.getTable<Kru>('kru');
  }

  public getKartuKeluhan(): KartuKeluhan[] {
    return this.getTable<KartuKeluhan>('kartu_keluhan');
  }

  public getOJTMonitoring(): OJTCrewMonitoringRecord[] {
    return this.get<OJTCrewMonitoringRecord[]>(STORAGE_KEYS.OJT_MONITORING, INITIAL_OJT_MONITORING);
  }

  public saveOJTMonitoring(item: OJTCrewMonitoringRecord): void {
    this.markTableMutated('ojt_monitoring');
    const list = this.getOJTMonitoring();
    const idx = list.findIndex(r => r.id === item.id || r.kru_id === item.kru_id);
    if (idx >= 0) {
      list[idx] = item;
    } else {
      list.push(item);
    }
    this.set(STORAGE_KEYS.OJT_MONITORING, list);
    this.addLog('UBAH', 'Monitoring Kru Training', `Pembaruan status OJT kru: ${item.nama_kru}`);
    import('./supabase').then(({ syncRecordToSupabase }) => {
      syncRecordToSupabase('ojt_monitoring', item).catch(() => {});
    }).catch(() => {});
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('ojt_monitoring', item, 'UPSERT').catch(() => {});
    }).catch(() => {});
  }

  public toggleOJTDayCheck(kruId: string, dayNumber: number): boolean {
    const list = this.getOJTMonitoring();
    const record = list.find(r => r.kru_id === kruId || r.id === kruId);
    if (!record) return false;
    
    if (!record.checked_days) {
      record.checked_days = {};
    }
    const current = !!record.checked_days[dayNumber];
    record.checked_days[dayNumber] = !current;
    
    // Auto-compute completed days count
    const checkedCount = Object.values(record.checked_days).filter(Boolean).length;
    record.progres_persen = Math.round((checkedCount / 30) * 100);
    
    // Recalculate breakdown skor harian
    const sHarian = Math.min(100, Math.round((checkedCount / Math.max(record.hari_berjalan, checkedCount, 1)) * 100));
    const w = EVALUATION_STANDARDS.ojtCompositeWeights;
    if (!record.breakdown_skor) {
      const initComposite = Number(((sHarian * w.harian) + (85 * w.gates) + (85 * w.teori) + (90 * w.budayaHara)).toFixed(1));
      record.skor_komposit_ojt = initComposite;
      record.breakdown_skor = {
        skor_harian: sHarian,
        skor_gates: 85,
        skor_teori: 85,
        skor_sikap: 90,
        rumus_kalkulasi: `(${sHarian} × ${w.harian.toFixed(2)}) + (85 × ${w.gates.toFixed(2)}) + (85 × ${w.teori.toFixed(2)}) + (90 × ${w.budayaHara.toFixed(2)}) = ${initComposite}`
      };
    } else {
      record.breakdown_skor.skor_harian = sHarian;
      const composite = Number(((sHarian * w.harian) + (record.breakdown_skor.skor_gates * w.gates) + (record.breakdown_skor.skor_teori * w.teori) + (record.breakdown_skor.skor_sikap * w.budayaHara)).toFixed(1));
      record.skor_komposit_ojt = composite;
      record.breakdown_skor.rumus_kalkulasi = `(${sHarian} × ${w.harian.toFixed(2)}) + (${record.breakdown_skor.skor_gates} × ${w.gates.toFixed(2)}) + (${record.breakdown_skor.skor_teori} × ${w.teori.toFixed(2)}) + (${record.breakdown_skor.skor_sikap} × ${w.budayaHara.toFixed(2)}) = ${composite}`;
    }

    this.saveOJTMonitoring(record);
    return true;
  }

  public saveGateEvaluation(kruId: string, evaluation: GateEvaluationRecord): void {
    const list = this.getOJTMonitoring();
    const record = list.find(r => r.kru_id === kruId || r.id === kruId);
    if (record) {
      if (evaluation.gate_stage === 'GATE_1_DAY_7') record.evaluasi_gates.gate_1_day_7 = evaluation;
      if (evaluation.gate_stage === 'GATE_2_DAY_14') record.evaluasi_gates.gate_2_day_14 = evaluation;
      if (evaluation.gate_stage === 'GATE_3_DAY_21') record.evaluasi_gates.gate_3_day_21 = evaluation;
      if (evaluation.gate_stage === 'GATE_4_DAY_30') record.evaluasi_gates.gate_4_day_30 = evaluation;

      // Dynamic Mathematical Recalculation:
      const gateScores = [
        record.evaluasi_gates.gate_1_day_7?.skor_akhir,
        record.evaluasi_gates.gate_2_day_14?.skor_akhir,
        record.evaluasi_gates.gate_3_day_21?.skor_akhir,
        record.evaluasi_gates.gate_4_day_30?.skor_akhir,
      ].filter((s): s is number => typeof s === 'number');

      const avgGate = gateScores.length > 0
        ? Number((gateScores.reduce((a, b) => a + b, 0) / gateScores.length).toFixed(1))
        : evaluation.skor_akhir;

      const sHarian = record.breakdown_skor?.skor_harian || 85;
      const sTeori = evaluation.skor_teori || record.breakdown_skor?.skor_teori || 85;
      const sSikap = evaluation.skor_budaya_hara || record.breakdown_skor?.skor_sikap || 90;

      const w = EVALUATION_STANDARDS.ojtCompositeWeights;
      const composite = Number(((sHarian * w.harian) + (avgGate * w.gates) + (sTeori * w.teori) + (sSikap * w.budayaHara)).toFixed(1));
      record.skor_komposit_ojt = composite;
      record.breakdown_skor = {
        skor_harian: sHarian,
        skor_gates: avgGate,
        skor_teori: sTeori,
        skor_sikap: sSikap,
        rumus_kalkulasi: `(${sHarian} × ${w.harian.toFixed(2)}) + (${avgGate} × ${w.gates.toFixed(2)}) + (${sTeori} × ${w.teori.toFixed(2)}) + (${sSikap} × ${w.budayaHara.toFixed(2)}) = ${composite}`,
      };

      // Strict SOP Gate Status Rule: Wajib seluruh Gate 1–4 terisi & lulus sebelum Lulus Bersertifikat
      const hasAnyRemedialGate = Object.values(record.evaluasi_gates).some(g => g && g.status === 'REMEDIAL_TERBIMBING');
      const hasCriticalDeviations = (evaluation.deviasi_kritis_ditemukan && evaluation.deviasi_kritis_ditemukan.length > 0);
      const allGatesPassed = areAllOjtGatesPassed(record.evaluasi_gates);

      if (hasAnyRemedialGate || hasCriticalDeviations || evaluation.status === 'REMEDIAL_TERBIMBING') {
        record.status_keseluruhan = 'Kritis / Remedial';
        record.catatan_remedial_aktif = evaluation.tindakan_remedial || 'Wajib pendampingan remedial intensif trainer sebelum diizinkan solo shift.';
      } else if (allGatesPassed && composite >= 85) {
        record.status_keseluruhan = 'Lulus Bersertifikat';
        record.progres_persen = 100;
        record.catatan_remedial_aktif = undefined;
      } else if (evaluation.gate_stage === 'GATE_4_DAY_30' && !allGatesPassed) {
        record.status_keseluruhan = 'Butuh Pendampingan';
        record.catatan_remedial_aktif = 'Gate 1–3 wajib lengkap & lulus sebelum kru dapat memperoleh status Lulus Bersertifikat.';
      } else if (composite < 75) {
        record.status_keseluruhan = 'Butuh Pendampingan';
        record.catatan_remedial_aktif = undefined;
      } else {
        record.status_keseluruhan = 'On-Track';
        record.catatan_remedial_aktif = undefined;
      }

      this.saveOJTMonitoring(record);
      this.addLog('UBAH', 'Monitoring Kru Training', `Evaluasi Gate ${evaluation.gate_stage} untuk ${record.nama_kru}: Skor Gate ${evaluation.skor_akhir}, Skor Komposit ${composite}, Status: ${record.status_keseluruhan}`);
    }
  }

  public verifySecurityPIN(pin: string, requiredRoles?: UserRole[]): { success: boolean; message: string; verifiedUser?: string; role?: UserRole } {
    const cleanPin = pin.trim();
    const PIN_REGISTRY: Record<string, { nama: string; role: UserRole }> = {
      '9900': { nama: 'Administrator HQ', role: 'Admin' },
      '8899': { nama: 'Haikal Abi (Lead Trainer)', role: 'Trainer' },
      '7788': { nama: 'Rian Hidayat (Store Manager)', role: 'Kepala Outlet' },
      '6677': { nama: 'Area Supervisor HARA', role: 'Area Supervisor' },
      '1234': { nama: 'Super Dev Master Access', role: 'Admin' },
    };

    const match = PIN_REGISTRY[cleanPin];
    if (!match) {
      return { success: false, message: 'PIN Otorisasi salah atau tidak terdaftar!' };
    }

    if (requiredRoles && requiredRoles.length > 0 && !requiredRoles.includes(match.role) && match.role !== 'Admin') {
      return {
        success: false,
        message: `Wewenang tidak cukup. Aksi ini membutuhkan wewenang: ${requiredRoles.join(' atau ')}. (Peran Anda: ${match.role})`,
      };
    }

    return {
      success: true,
      message: `Otorisasi berhasil sebagai ${match.nama} (${match.role})`,
      verifiedUser: match.nama,
      role: match.role
    };
  }

  public getHasilUjianMingguan(): HasilUjianKruMingguan[] {
    return this.get<HasilUjianKruMingguan[]>(STORAGE_KEYS.HASIL_UJIAN_MINGGUAN, []);
  }

  public saveHasilUjianMingguan(result: HasilUjianKruMingguan): void {
    this.markTableMutated('hasil_ujian_mingguan');
    const list = this.getHasilUjianMingguan();
    const existingIdx = list.findIndex(r => r.id === result.id);
    if (existingIdx >= 0) {
      list[existingIdx] = result;
    } else {
      list.unshift(result);
    }
    this.set(STORAGE_KEYS.HASIL_UJIAN_MINGGUAN, list);
    this.addLog('TAMBAH', 'Hasil Ujian Mingguan', `Ujian ${result.minggu} untuk ${result.nama_kru} (${result.divisi}) tersimpan (Skor: ${result.skor_akhir_komposit})`);
    // Real-time online write to Supabase & Server
    import('./supabase').then(({ syncRecordToSupabase }) => {
      syncRecordToSupabase('hasil_ujian_mingguan', result).catch(() => {});
    }).catch(() => {});
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('hasil_ujian_mingguan', result, 'UPSERT').catch(() => {});
    }).catch(() => {});
  }

  public getExamConfig(): TrainerExamConfig {
    return this.get<TrainerExamConfig>(STORAGE_KEYS.EXAM_CONFIG, {
      mode: 'otomatis_ojt',
      paket_terkunci: 'MINGGU_2',
      durasi_menit: 20,
      durasi_per_soal_detik: 90,
      passing_grade: 75,
      pesan_trainer: 'Kerjakan secara mandiri dan teliti sesuai standar SOP HARA Chicken yang telah dipelajari.',
    });
  }

  public saveExamConfig(cfg: TrainerExamConfig): void {
    this.markTableMutated('exam_config');
    this.set(STORAGE_KEYS.EXAM_CONFIG, cfg);
    this.addLog('UBAH', 'Pengaturan Ujian', `Konfigurasi paket ujian diubah ke mode: ${cfg.mode} ${cfg.paket_terkunci ? `(${cfg.paket_terkunci})` : ''}`);
    import('./supabase').then(({ syncTableToSupabase }) => {
      syncTableToSupabase('exam_config', [cfg]).catch(() => {});
    }).catch(() => {});
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('exam_config', [cfg], 'REPLACE').catch(() => {});
    }).catch(() => {});
  }

  // ==========================================
  // MANAJEMEN ONBOARDING & RETRAINING 3 HARI
  // ==========================================
  public getOnboardingBatches(): OnboardingBatch[] {
    const raw = this.get<OnboardingBatch[] | null>(STORAGE_KEYS.ONBOARDING_BATCHES, null);
    if (raw === null) {
      const initialized = localStorage.getItem(STORAGE_KEYS.ONBOARDING_BATCHES + '_initialized');
      if (initialized !== 'true') {
        this.set(STORAGE_KEYS.ONBOARDING_BATCHES, INITIAL_ONBOARDING_BATCHES);
        localStorage.setItem(STORAGE_KEYS.ONBOARDING_BATCHES + '_initialized', 'true');
        return INITIAL_ONBOARDING_BATCHES;
      }
      return [];
    }
    return raw.map(b => ({
      ...b,
      peserta: Array.isArray(b?.peserta) ? b.peserta : [],
    }));
  }

  public saveOnboardingBatch(batch: OnboardingBatch): void {
    this.markTableMutated('onboarding_batches');
    const list = this.getOnboardingBatches();
    const idx = list.findIndex(b => b.id === batch.id);
    if (idx >= 0) {
      list[idx] = batch;
    } else {
      list.unshift(batch);
    }
    this.set(STORAGE_KEYS.ONBOARDING_BATCHES, list);
    this.addLog('UBAH', 'Onboarding 3 Hari', `Batch ${batch.nomor_batch} (${batch.nama_batch}) disimpan dengan ${batch.peserta.length} peserta.`);

    // Supabase auto-sync
    import('./supabase').then(({ syncRecordToSupabase }) => {
      syncRecordToSupabase('onboarding_batches', batch).catch(() => {});
    }).catch(() => {});

    // Server Proxy auto-sync
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('onboarding_batches', batch, 'UPSERT').catch(() => {});
    }).catch(() => {});

    // Google Sheets Auto-Relay via Server Proxy
    import('./serverSync').then(({ proxyGoogleSheetSync }) => {
      proxyGoogleSheetSync({
        action: 'SAVE_ONBOARDING_BATCH',
        batch_id: batch.id,
        nomor_batch: batch.nomor_batch,
        nama_batch: batch.nama_batch,
        tanggal_mulai: batch.tanggal_mulai,
        tanggal_selesai: batch.tanggal_selesai,
        total_peserta: batch.peserta?.length || 0,
        peserta: batch.peserta,
      }).catch(() => {});
    }).catch(() => {});
  }

  public deleteOnboardingBatch(batchId: string): void {
    this.markTableMutated('onboarding_batches');
    const list = this.getOnboardingBatches();
    const updated = list.filter(b => b.id !== batchId);
    this.set(STORAGE_KEYS.ONBOARDING_BATCHES, updated);
    this.addLog('HAPUS', 'Onboarding 3 Hari', `Batch ID ${batchId} dihapus dari sistem.`);

    // Supabase auto-delete
    import('./supabase').then(({ deleteRecordFromSupabase }) => {
      deleteRecordFromSupabase('onboarding_batches', batchId).catch(() => {});
    }).catch(() => {});

    // Server Proxy auto-delete
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('onboarding_batches', { id: batchId }, 'DELETE').catch(() => {});
    }).catch(() => {});
  }

  public getPenilaianPraktikProduk(): PenilaianPraktikOnboardingProduk[] {
    const list = this.get<PenilaianPraktikOnboardingProduk[]>(STORAGE_KEYS.PENILAIAN_PRAKTIK_ONBOARDING_PRODUK, INITIAL_PENILAIAN_PRAKTIK_PRODUK);
    if (!Array.isArray(list)) return [];
    const seen = new Set<string>();
    return list.filter(item => {
      if (!item || !item.id) return false;
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }

  private getPracticeCompositeKey(item: Partial<PenilaianPraktikOnboardingProduk> | null | undefined): string {
    if (!item) return '';
    const batchKey = (item.batch_id || item.nama_batch || item.batch_name || 'umum').trim().toLowerCase();
    const crewKey = (item.nama_kru || item.kru_id || '').trim().toLowerCase();
    const prodKey = (item.produk_nama || '').trim().toLowerCase();
    if (!crewKey || !prodKey) return '';
    return `${batchKey}::${crewKey}::${prodKey}`;
  }

  public savePenilaianPraktikProduk(item: PenilaianPraktikOnboardingProduk): void {
    this.markTableMutated('penilaian_praktik_onboarding_produk');
    const list = this.getPenilaianPraktikProduk();
    const targetCompKey = this.getPracticeCompositeKey(item);
    const idIdx = list.findIndex((p) => p.id === item.id);
    const compIdx =
      idIdx >= 0
        ? idIdx
        : targetCompKey
        ? list.findIndex((p) => this.getPracticeCompositeKey(p) === targetCompKey)
        : -1;

    let finalItem = item;
    let updated: PenilaianPraktikOnboardingProduk[];
    let replacedOldIds: string[] = [];

    if (compIdx >= 0) {
      const existingRecord = list[compIdx];
      finalItem = { ...item, id: existingRecord.id };
      // Hapus seluruh baris lain yang memiliki kombinasi (batch + kru + produk) yang sama agar tidak dobel
      replacedOldIds = list
        .filter((p, i) => i !== compIdx && targetCompKey && this.getPracticeCompositeKey(p) === targetCompKey)
        .map((p) => p.id);
      updated = list
        .map((p, i) => (i === compIdx ? finalItem : p))
        .filter((p, i) => i === compIdx || !targetCompKey || this.getPracticeCompositeKey(p) !== targetCompKey);
      this.addLog('UBAH', 'Penilaian Praktik Produk SOP', `Perbarui evaluasi ${finalItem.produk_nama} kru ${finalItem.nama_kru} (Skor: ${finalItem.skor_akhir})`);
    } else {
      updated = [finalItem, ...list];
      this.addLog('TAMBAH', 'Penilaian Praktik Produk SOP', `Input evaluasi baru ${finalItem.produk_nama} kru ${finalItem.nama_kru} (Skor: ${finalItem.skor_akhir})`);
    }

    this.trackRecentLocalRecord('penilaian_praktik_onboarding_produk', finalItem);
    replacedOldIds.forEach((oldId) => this.trackRecentLocalDelete('penilaian_praktik_onboarding_produk', oldId));

    this.set(STORAGE_KEYS.PENILAIAN_PRAKTIK_ONBOARDING_PRODUK, updated);
    this.set(STORAGE_KEYS.PENILAIAN_ONBOARDING_RND, updated);

    // Supabase auto-sync (immediate structured row + coalesced app_store snapshot)
    import('./supabase').then(({ syncRecordToSupabase, deleteRecordFromSupabase }) => {
      syncRecordToSupabase('penilaian_praktik_onboarding_produk', finalItem).catch(() => {});
      replacedOldIds.forEach((oldId) => {
        deleteRecordFromSupabase('penilaian_praktik_onboarding_produk', oldId).catch(() => {});
      });
    }).catch(() => {});

    // Server Proxy auto-sync (serialized FIFO queue)
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('penilaian_praktik_onboarding_produk', finalItem, 'UPSERT').catch(() => {});
      if (replacedOldIds.length > 0) {
        pushToServer('penilaian_praktik_onboarding_produk', replacedOldIds.map((id) => ({ id })), 'DELETE').catch(() => {});
      }
    }).catch(() => {});

    // Google Sheets Auto-Sync
    import('./googleSheetSync').then(({ syncPenilaianToGoogleSheets }) => {
      syncPenilaianToGoogleSheets(finalItem).catch(() => {});
    }).catch(() => {});

    // Free Google Sheets Webhook Sync (Cadangan Gratis Selamanya)
    try {
      const settings = this.getSystemSettings();
      const webhookUrl = settings?.google_sheets_webhook_url || (typeof localStorage !== 'undefined' ? localStorage.getItem('hara_google_sheets_webhook_url') : null);
      if (webhookUrl && webhookUrl.trim().startsWith('http')) {
        fetch(webhookUrl.trim(), {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'PENILAIAN_ONBOARDING_SAVED',
            source: 'HARA_TRAINER_PRO_SYSTEM',
            timestamp: new Date().toISOString(),
            payload: finalItem,
          }),
        }).catch((err) => console.warn('Google Sheets Webhook notice:', err));
      }
    } catch {
      // ignore
    }
  }

  public savePenilaianPraktikProdukBatch(items: PenilaianPraktikOnboardingProduk[]): void {
    if (!Array.isArray(items) || items.length === 0) return;
    this.markTableMutated('penilaian_praktik_onboarding_produk');
    const list = this.getPenilaianPraktikProduk();

    // Map existing records by composite key so batch save reuses existing IDs instead of duplicating
    const existingByComp = new Map<string, PenilaianPraktikOnboardingProduk>();
    list.forEach((rec) => {
      const ck = this.getPracticeCompositeKey(rec);
      if (ck && !existingByComp.has(ck)) {
        existingByComp.set(ck, rec);
      }
    });

    const normalizedItems: PenilaianPraktikOnboardingProduk[] = [];
    const seenBatchComp = new Set<string>();
    const mapById = new Map<string, PenilaianPraktikOnboardingProduk>();
    const incomingCompKeys = new Set<string>();

    items.forEach((it) => {
      if (!it || !it.id) return;
      const ck = this.getPracticeCompositeKey(it);
      if (ck && seenBatchComp.has(ck)) return;
      if (ck) {
        seenBatchComp.add(ck);
        incomingCompKeys.add(ck);
      }
      const prev = ck ? existingByComp.get(ck) : undefined;
      const finalIt = prev ? { ...it, id: prev.id } : it;
      this.trackRecentLocalRecord('penilaian_praktik_onboarding_produk', finalIt);
      mapById.set(finalIt.id, finalIt);
      normalizedItems.push(finalIt);
    });

    const removedDuplicateIds: string[] = [];
    const remaining = list.filter((existing) => {
      if (!existing?.id) return false;
      if (mapById.has(existing.id)) return false;
      const ck = this.getPracticeCompositeKey(existing);
      if (ck && incomingCompKeys.has(ck)) {
        removedDuplicateIds.push(existing.id);
        this.trackRecentLocalDelete('penilaian_praktik_onboarding_produk', existing.id);
        return false;
      }
      return true;
    });

    const updated = [...normalizedItems, ...remaining];

    this.set(STORAGE_KEYS.PENILAIAN_PRAKTIK_ONBOARDING_PRODUK, updated);
    this.set(STORAGE_KEYS.PENILAIAN_ONBOARDING_RND, updated);
    this.addLog(
      'TAMBAH',
      'Penilaian Praktik Produk SOP',
      `Simpan serentak ${normalizedItems.length} evaluasi praktik produk (${normalizedItems.map((i) => i.nama_kru).slice(0, 4).join(', ')}${normalizedItems.length > 4 ? ', dll.' : ''})`
    );

    import('./supabase').then(({ syncTableToSupabase }) => {
      syncTableToSupabase('penilaian_praktik_onboarding_produk', updated).catch(() => {});
    }).catch(() => {});

    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('penilaian_praktik_onboarding_produk', normalizedItems, 'UPSERT').catch(() => {});
      if (removedDuplicateIds.length > 0) {
        pushToServer('penilaian_praktik_onboarding_produk', removedDuplicateIds.map((id) => ({ id })), 'DELETE').catch(() => {});
      }
    }).catch(() => {});

    import('./googleSheetSync').then(({ syncPenilaianToGoogleSheets }) => {
      normalizedItems.forEach((it) => {
        syncPenilaianToGoogleSheets(it).catch(() => {});
      });
    }).catch(() => {});
  }

  public deduplicatePenilaianPraktikProduk(): number {
    const list = this.getPenilaianPraktikProduk();
    const seenComp = new Set<string>();
    const kept: PenilaianPraktikOnboardingProduk[] = [];
    const removedIds: string[] = [];

    // Sort newest first so we keep the latest evaluation for each (batch + crew + product)
    const sorted = [...list].sort((a, b) =>
      String(b.created_at || b.tanggal || '').localeCompare(String(a.created_at || a.tanggal || ''))
    );

    sorted.forEach((item) => {
      const ck = this.getPracticeCompositeKey(item);
      if (ck && seenComp.has(ck)) {
        removedIds.push(item.id);
        this.trackRecentLocalDelete('penilaian_praktik_onboarding_produk', item.id);
      } else {
        if (ck) seenComp.add(ck);
        kept.push(item);
      }
    });

    if (removedIds.length > 0) {
      this.markTableMutated('penilaian_praktik_onboarding_produk');
      this.set(STORAGE_KEYS.PENILAIAN_PRAKTIK_ONBOARDING_PRODUK, kept);
      this.set(STORAGE_KEYS.PENILAIAN_ONBOARDING_RND, kept);
      this.addLog('HAPUS', 'Penilaian Praktik Produk SOP', `Bersihkan ${removedIds.length} data penilaian praktik dobel`);

      import('./supabase').then(async ({ syncTableToSupabase, getSupabase }) => {
        await syncTableToSupabase('penilaian_praktik_onboarding_produk', kept).catch(() => {});
        const sb = getSupabase();
        if (sb) {
          try {
            await sb.from('penilaian_praktik_onboarding_produk').delete().in('id', removedIds);
          } catch {}
        }
      }).catch(() => {});

      import('./serverSync').then(({ pushToServer }) => {
        pushToServer('penilaian_praktik_onboarding_produk', removedIds.map((id) => ({ id })), 'DELETE').catch(() => {});
      }).catch(() => {});
    }

    return removedIds.length;
  }

  public deletePenilaianPraktikProduk(id: string): void {
    this.markTableMutated('penilaian_praktik_onboarding_produk');
    this.trackRecentLocalDelete('penilaian_praktik_onboarding_produk', id);
    const list = this.getPenilaianPraktikProduk();
    const target = list.find(p => p.id === id);
    const updated = list.filter(p => p.id !== id);
    this.set(STORAGE_KEYS.PENILAIAN_PRAKTIK_ONBOARDING_PRODUK, updated);
    this.set(STORAGE_KEYS.PENILAIAN_ONBOARDING_RND, updated);
    this.addLog('HAPUS', 'Penilaian Praktik Produk SOP', `Hapus evaluasi ${target ? target.produk_nama : id}`);

    // Supabase auto-delete
    import('./supabase').then(({ deleteRecordFromSupabase }) => {
      deleteRecordFromSupabase('penilaian_praktik_onboarding_produk', id).catch(() => {});
    }).catch(() => {});

    // Server Proxy auto-delete
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('penilaian_praktik_onboarding_produk', { id }, 'DELETE').catch(() => {});
    }).catch(() => {});
  }

  public deletePenilaianPraktikProdukBulk(ids: string[]): void {
    if (!ids || ids.length === 0) return;
    this.markTableMutated('penilaian_praktik_onboarding_produk');
    ids.forEach((id) => this.trackRecentLocalDelete('penilaian_praktik_onboarding_produk', id));
    const list = this.getPenilaianPraktikProduk();
    const idSet = new Set(ids);
    const updated = list.filter(p => !idSet.has(p.id));
    this.set(STORAGE_KEYS.PENILAIAN_PRAKTIK_ONBOARDING_PRODUK, updated);
    this.set(STORAGE_KEYS.PENILAIAN_ONBOARDING_RND, updated);
    this.addLog('HAPUS', 'Penilaian Praktik Produk SOP', `Hapus massal ${ids.length} data evaluasi onboarding`);

    import('./supabase').then(async ({ syncTableToSupabase, getSupabase }) => {
      await syncTableToSupabase('penilaian_praktik_onboarding_produk', updated).catch(() => {});
      const sb = getSupabase();
      if (sb) {
        try {
          await sb.from('penilaian_praktik_onboarding_produk').delete().in('id', ids);
        } catch {}
      }
    }).catch(() => {});

    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('penilaian_praktik_onboarding_produk', ids.map(id => ({ id })), 'DELETE').catch(() => {});
    }).catch(() => {});
  }

  // ==========================================
  // PENILAIAN JOBDESK & STASIUN (5S & KERJASAMA TIM)
  // ==========================================
  public getPenilaianJobdeskStasiun(): PenilaianJobdeskStasiun[] {
    const defaultData: PenilaianJobdeskStasiun[] = [
      {
        id: 'pjs-seed-01',
        tanggal: '2026-10-23',
        batch_id: 'batch-ob-01',
        batch_name: 'Batch Onboarding 23-24 Okt',
        kode_outlet: 'HC-PRS01',
        nama_outlet: 'Hara Chicken Jl Paris',
        stasiun: 'Stasiun 1: Nasi, Teh, & Sup',
        shift: 'Pagi',
        kru_names: ['Excel Tri Anggoro', 'Restu Satriawan'],
        penilai_nama: 'Haikal Abi',
        skor_5s_kebersihan: 92,
        detail_5s: {
          ringkas_seiri: true,
          rapi_seiton: true,
          resik_seiso: true,
          rawat_seiketsu: true,
          rajin_shitsuke: false,
        },
        skor_kerjasama_komunikasi: 90,
        detail_kerjasama: {
          calling_yes_chef: true,
          kelancaran_handover: true,
          bantu_rekan_stalling: true,
          komunikasi_habis_stok: false,
          disiplin_alur_fifo: true,
        },
        skor_akhir: 91,
        catatan: 'Area rice cooker gas Miyako dan dispenser teh bersih, estafet nasi pulen berjalan tepat waktu.',
        created_at: '2026-10-23T10:30:00.000Z'
      },
      {
        id: 'pjs-seed-02',
        tanggal: '2026-10-23',
        batch_id: 'batch-ob-01',
        batch_name: 'Batch Onboarding 23-24 Okt',
        kode_outlet: 'HC-PRS01',
        nama_outlet: 'Hara Chicken Jl Paris',
        stasiun: 'Stasiun 2: Marinate, Breading, & Fryer',
        shift: 'Siang/Rush',
        kru_names: ['Sabyan Ezzar Cantona', 'Henandya Lova Reyza Putra'],
        penilai_nama: 'Haikal Abi',
        skor_5s_kebersihan: 86,
        detail_5s: {
          ringkas_seiri: true,
          rapi_seiton: true,
          resik_seiso: false,
          rawat_seiketsu: true,
          rajin_shitsuke: false,
        },
        skor_kerjasama_komunikasi: 88,
        detail_kerjasama: {
          calling_yes_chef: true,
          kelancaran_handover: true,
          bantu_rekan_stalling: false,
          komunikasi_habis_stok: true,
          disiplin_alur_fifo: true,
        },
        skor_akhir: 87,
        catatan: 'Koordinasi dropping ayam 12 potong vokal dan lantang. Meja tepung perlu disaring saat pergantian batch.',
        created_at: '2026-10-23T13:45:00.000Z'
      },
      {
        id: 'pjs-seed-03',
        tanggal: '2026-10-24',
        batch_id: 'batch-ob-01',
        batch_name: 'Batch Onboarding 23-24 Okt',
        kode_outlet: 'HC-PRS01',
        nama_outlet: 'Hara Chicken Jl Paris',
        stasiun: 'Stasiun 3: Sambal Cobek, Holding, Kasir/Packing',
        shift: 'Siang/Rush',
        kru_names: ['M. Alfin Dwi Santoso', 'Muhammad Rifai'],
        penilai_nama: 'Jihan',
        skor_5s_kebersihan: 94,
        detail_5s: {
          ringkas_seiri: true,
          rapi_seiton: true,
          resik_seiso: true,
          rawat_seiketsu: true,
          rajin_shitsuke: true,
        },
        skor_kerjasama_komunikasi: 95,
        detail_kerjasama: {
          calling_yes_chef: true,
          kelancaran_handover: true,
          bantu_rekan_stalling: true,
          komunikasi_habis_stok: true,
          disiplin_alur_fifo: true,
        },
        skor_akhir: 94.5,
        catatan: 'Ulekan sambal cobek cepat, waktu holding ayam terpantau di display, packing serah terima sangat rapi.',
        created_at: '2026-10-24T12:15:00.000Z'
      }
    ];

    const list = this.get<PenilaianJobdeskStasiun[]>(STORAGE_KEYS.PENILAIAN_JOBDESK_STASIUN, defaultData);
    if (!Array.isArray(list)) return [];
    const seen = new Set<string>();
    return list.filter(item => {
      if (!item || !item.id) return false;
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }

  public savePenilaianJobdeskStasiun(item: PenilaianJobdeskStasiun): void {
    this.markTableMutated('penilaian_jobdesk_stasiun');
    const list = this.getPenilaianJobdeskStasiun();
    const idx = list.findIndex(p => p.id === item.id);
    let updated: PenilaianJobdeskStasiun[];
    if (idx >= 0) {
      updated = [...list];
      updated[idx] = item;
      this.addLog('UBAH', 'Penilaian Jobdesk & Stasiun', `Update evaluasi ${item.stasiun} (${item.shift})`);
    } else {
      updated = [item, ...list];
      this.addLog('TAMBAH', 'Penilaian Jobdesk & Stasiun', `Input evaluasi baru ${item.stasiun} (${item.shift}) - Skor: ${item.skor_akhir}`);
    }
    this.set(STORAGE_KEYS.PENILAIAN_JOBDESK_STASIUN, updated);

    // Supabase auto-sync
    import('./supabase').then(({ syncRecordToSupabase }) => {
      syncRecordToSupabase('penilaian_jobdesk_stasiun', item).catch(() => {});
    }).catch(() => {});

    // Server Proxy auto-sync
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('penilaian_jobdesk_stasiun', item, 'UPSERT').catch(() => {});
    }).catch(() => {});
  }

  public deletePenilaianJobdeskStasiun(id: string): void {
    this.markTableMutated('penilaian_jobdesk_stasiun');
    const list = this.getPenilaianJobdeskStasiun();
    const updated = list.filter(p => p.id !== id);
    this.set(STORAGE_KEYS.PENILAIAN_JOBDESK_STASIUN, updated);
    this.addLog('HAPUS', 'Penilaian Jobdesk & Stasiun', `Hapus evaluasi stasiun ID ${id}`);

    // Supabase auto-delete
    import('./supabase').then(({ deleteRecordFromSupabase }) => {
      deleteRecordFromSupabase('penilaian_jobdesk_stasiun', id).catch(() => {});
    }).catch(() => {});

    // Server Proxy auto-delete
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('penilaian_jobdesk_stasiun', { id }, 'DELETE').catch(() => {});
    }).catch(() => {});
  }

  public getPenilaianSikapKebersihanKru(): PenilaianSikapKebersihanKru[] {
    return this.get<PenilaianSikapKebersihanKru[]>(STORAGE_KEYS.PENILAIAN_SIKAP_KEBERSIHAN_KRU, INITIAL_PENILAIAN_SIKAP_KEBERSIHAN);
  }

  public savePenilaianSikapKebersihanKru(item: PenilaianSikapKebersihanKru): void {
    this.markTableMutated('penilaian_sikap_kebersihan_kru');
    const list = this.getPenilaianSikapKebersihanKru();
    const idx = list.findIndex(p => p.id === item.id);
    let updated: PenilaianSikapKebersihanKru[];
    if (idx >= 0) {
      updated = [...list];
      updated[idx] = item;
    } else {
      updated = [item, ...list];
    }
    this.set(STORAGE_KEYS.PENILAIAN_SIKAP_KEBERSIHAN_KRU, updated);
    this.addLog(
      idx >= 0 ? 'UBAH' : 'TAMBAH',
      'Penilaian Sikap & Kebersihan',
      `Simpan evaluasi sikap ${item.nama_kru} (Skor: ${item.skor_total})`
    );

    // Supabase auto-sync
    import('./supabase').then(({ syncRecordToSupabase }) => {
      syncRecordToSupabase('penilaian_sikap_kebersihan_kru', item).catch(() => {});
    }).catch(() => {});

    // Server Proxy auto-sync
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('penilaian_sikap_kebersihan_kru', item, 'UPSERT').catch(() => {});
    }).catch(() => {});
  }

  public deletePenilaianSikapKebersihanKru(id: string): void {
    this.markTableMutated('penilaian_sikap_kebersihan_kru');
    const list = this.getPenilaianSikapKebersihanKru();
    const updated = list.filter(p => p.id !== id);
    this.set(STORAGE_KEYS.PENILAIAN_SIKAP_KEBERSIHAN_KRU, updated);
    this.addLog('HAPUS', 'Penilaian Sikap & Kebersihan', `Hapus evaluasi sikap & kebersihan ID ${id}`);

    // Supabase auto-delete
    import('./supabase').then(({ deleteRecordFromSupabase }) => {
      deleteRecordFromSupabase('penilaian_sikap_kebersihan_kru', id).catch(() => {});
    }).catch(() => {});

    // Server Proxy auto-delete
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('penilaian_sikap_kebersihan_kru', { id }, 'DELETE').catch(() => {});
    }).catch(() => {});
  }

  public getPenilaianTimStasiun(): PenilaianTimStasiun[] {
    return this.get<PenilaianTimStasiun[]>(STORAGE_KEYS.PENILAIAN_TIM_STASIUN, []);
  }

  public savePenilaianTimStasiun(item: PenilaianTimStasiun): void {
    this.markTableMutated('penilaian_tim_stasiun');
    const list = this.getPenilaianTimStasiun();
    const idx = list.findIndex(p => p.id === item.id);
    let updated: PenilaianTimStasiun[];
    if (idx >= 0) {
      updated = [...list];
      updated[idx] = item;
    } else {
      updated = [item, ...list];
    }
    this.set(STORAGE_KEYS.PENILAIAN_TIM_STASIUN, updated);
    this.addLog(
      idx >= 0 ? 'UBAH' : 'TAMBAH',
      'Penilaian Tim Stasiun',
      `Simpan evaluasi tim ${item.stasiun} (${item.anggota_kru_nama?.join(', ') || 'Tim'}) - Skor: ${item.skor_total}`
    );

    // Supabase auto-sync
    import('./supabase').then(({ syncRecordToSupabase }) => {
      syncRecordToSupabase('penilaian_tim_stasiun', item).catch(() => {});
    }).catch(() => {});

    // Server Proxy auto-sync
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('penilaian_tim_stasiun', item, 'UPSERT').catch(() => {});
    }).catch(() => {});
  }

  public deletePenilaianTimStasiun(id: string): void {
    this.markTableMutated('penilaian_tim_stasiun');
    const list = this.getPenilaianTimStasiun();
    const updated = list.filter(p => p.id !== id);
    this.set(STORAGE_KEYS.PENILAIAN_TIM_STASIUN, updated);
    this.addLog('HAPUS', 'Penilaian Tim Stasiun', `Hapus evaluasi tim stasiun ID ${id}`);

    // Supabase auto-delete
    import('./supabase').then(({ deleteRecordFromSupabase }) => {
      deleteRecordFromSupabase('penilaian_tim_stasiun', id).catch(() => {});
    }).catch(() => {});

    // Server Proxy auto-delete
    import('./serverSync').then(({ pushToServer }) => {
      pushToServer('penilaian_tim_stasiun', { id }, 'DELETE').catch(() => {});
    }).catch(() => {});
  }

  public exportBackupDataJSON(): string {
    const backupObj = {
      appName: 'HARA_TRAINER_PRO_SYSTEM',
      exportDate: new Date().toISOString(),
      version: '2.0.0',
      tables: {
        penilaian_praktik_onboarding_produk: this.getPenilaianPraktikProduk(),
        onboarding_batches: this.getOnboardingBatches(),
        bank_sop_products: this.getTable('bank_sop_products'),
        kru: this.getTable('kru'),
        outlets: this.getTable('outlets'),
        ojt_monitoring: this.getTable('ojt_monitoring'),
        hasil_ujian_mingguan: this.getTable('hasil_ujian_mingguan'),
      }
    };
    return JSON.stringify(backupObj, null, 2);
  }

  public restoreBackupDataJSON(jsonStr: string): { success: boolean; message: string; restoredCount: number } {
    try {
      const parsed = JSON.parse(jsonStr);
      if (!parsed || typeof parsed !== 'object') {
        return { success: false, message: 'Format berkas JSON tidak valid.', restoredCount: 0 };
      }

      let count = 0;
      const tables = parsed.tables || parsed;

      if (Array.isArray(tables.penilaian_praktik_onboarding_produk)) {
        const existing = this.getPenilaianPraktikProduk();
        const existingIds = new Set(existing.map(x => x.id));
        const merged = [...existing];
        tables.penilaian_praktik_onboarding_produk.forEach((item: any) => {
          if (item && item.id && !existingIds.has(item.id)) {
            merged.push(item);
            count++;
          }
        });
        this.set(STORAGE_KEYS.PENILAIAN_PRAKTIK_ONBOARDING_PRODUK, merged);
        this.set(STORAGE_KEYS.PENILAIAN_ONBOARDING_RND, merged);
      }

      if (Array.isArray(tables.onboarding_batches)) {
        const existing = this.getOnboardingBatches();
        const existingIds = new Set(existing.map(x => x.id));
        const merged = [...existing];
        tables.onboarding_batches.forEach((item: any) => {
          if (item && item.id && !existingIds.has(item.id)) {
            merged.push(item);
            count++;
          }
        });
        this.set(STORAGE_KEYS.ONBOARDING_BATCHES, merged);
      }

      if (Array.isArray(tables.bank_sop_products)) {
        this.set('bank_sop_products', tables.bank_sop_products);
      }

      this.addLog('TAMBAH', 'Cadangan Data', `Pemulihan cadangan data berhasil (${count} catatan baru)`);
      return {
        success: true,
        message: `Berhasil memulihkan ${count} catatan evaluasi baru ke dalam sistem.`,
        restoredCount: count,
      };
    } catch (err: any) {
      return { success: false, message: `Gagal memulihkan cadangan: ${err?.message || 'Error parsing'}`, restoredCount: 0 };
    }
  }

  private friendlyTableName(name: string): string {
    const map: Record<string, string> = {
      outlets: 'Master Outlet',
      kru: 'Master Kru',
      tna: 'TNA Analysis',
      rencana_training: 'Rencana Training',
      observasi_lapangan: 'Observasi Lapangan',
      coaching_log: 'Coaching Log',
      gap_analysis: 'Gap Analysis',
      kartu_keluhan: 'Kartu Keluhan',
      talent_tracker: 'Talent Tracker',
      bank_sop: 'Bank SOP',
      bank_soal: 'Bank Soal',
      penilaian_teori: 'Penilaian Teori',
      penilaian_praktik: 'Penilaian Praktik',
      penilaian_lisan: 'Penilaian Lisan',
      penugasan_trainer: 'Penugasan Trainer',
      trainee_outlet: 'Trainee Outlet Khusus',
      uji_lisan_v2: 'Uji Lisan SOP v2 (15/38 Topik)',
      praktik_ojt_v2: 'Formulir Praktik OJT v2 (97 Item)',
      laporan_trainer: 'Laporan Trainer Outlet',
      onboarding_progress: 'Kurikulum & Onboarding Kru',
      ojt_monitoring: 'Monitoring Kru Training OJT 30 Hari',
      official_audits: 'Rapor Audit Kinerja Outlet',
      official_rapor_kru: 'Rapor Kompetensi Kru Resmi',
      trainer_financial_reports: 'Laporan Finansial & Rekomendasi Trainer',
      app_users: 'Kelola User',
      settings: 'Pengaturan Sistem',
    };
    return map[name] || name;
  }
}

export const db = new StorageDatabase();
export { STORAGE_KEYS };
