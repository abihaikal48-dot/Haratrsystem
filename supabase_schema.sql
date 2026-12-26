-- =========================================================================
-- HARA CHICKEN TRAINER & OPS - SUPABASE FULL-STACK SCHEMA (IDEMPOTENT)
-- Jalankan skrip ini di Supabase Dashboard -> SQL Editor -> Klik "Run"
-- =========================================================================

-- 1. Tabel Sinkronisasi Fleksibel (Backup & Real-Time Sync Mirror)
CREATE TABLE IF NOT EXISTS public.app_store (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabel Outlets (Cabang Hara Chicken)
CREATE TABLE IF NOT EXISTS public.outlets (
  id TEXT PRIMARY KEY,
  nama_outlet TEXT NOT NULL,
  kode_outlet TEXT NOT NULL UNIQUE,
  alamat TEXT,
  kepala_outlet TEXT,
  area_supervisor TEXT,
  status_aktif TEXT DEFAULT 'Aktif',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabel Kru & Peserta Pelatihan
CREATE TABLE IF NOT EXISTS public.kru (
  id TEXT PRIMARY KEY,
  nama_kru TEXT NOT NULL,
  jabatan TEXT DEFAULT 'Crew Store',
  divisi TEXT NOT NULL,
  kode_outlet TEXT,
  status_karyawan TEXT DEFAULT 'Karyawan Baru',
  tanggal_masuk DATE,
  status_aktif TEXT DEFAULT 'Aktif',
  catatan TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.kru ADD COLUMN IF NOT EXISTS status_karyawan TEXT DEFAULT 'Karyawan Baru';

-- 4. Tabel Bank SOP
CREATE TABLE IF NOT EXISTS public.bank_sop (
  id TEXT PRIMARY KEY,
  kode_sop TEXT,
  judul_sop TEXT,
  judul TEXT,
  divisi TEXT DEFAULT 'Kitchen',
  station TEXT,
  durasi_standar_detik INT DEFAULT 300,
  kategori TEXT,
  sub_kategori TEXT,
  versi TEXT DEFAULT '1.0',
  tanggal_berlaku DATE,
  tujuan TEXT,
  cakupan TEXT,
  langkah JSONB DEFAULT '[]'::jsonb,
  langkah_langkah JSONB DEFAULT '[]'::jsonb,
  parameter_kritis JSONB DEFAULT '[]'::jsonb,
  poin_kritis TEXT,
  standar_waktu TEXT,
  alat_bahan JSONB DEFAULT '[]'::jsonb,
  referensi_dokumen TEXT,
  sumber TEXT DEFAULT 'Standar Mutu HARA HQ',
  status_aktif TEXT DEFAULT 'Aktif',
  status TEXT DEFAULT 'Aktif',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.bank_sop ADD COLUMN IF NOT EXISTS judul_sop TEXT;
ALTER TABLE public.bank_sop ADD COLUMN IF NOT EXISTS divisi TEXT DEFAULT 'Kitchen';
ALTER TABLE public.bank_sop ADD COLUMN IF NOT EXISTS station TEXT;
ALTER TABLE public.bank_sop ADD COLUMN IF NOT EXISTS durasi_standar_detik INT DEFAULT 300;
ALTER TABLE public.bank_sop ADD COLUMN IF NOT EXISTS langkah JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.bank_sop ADD COLUMN IF NOT EXISTS poin_kritis TEXT;
ALTER TABLE public.bank_sop ADD COLUMN IF NOT EXISTS standar_waktu TEXT;
ALTER TABLE public.bank_sop ADD COLUMN IF NOT EXISTS sumber TEXT DEFAULT 'Standar Mutu HARA HQ';
ALTER TABLE public.bank_sop ADD COLUMN IF NOT EXISTS status_aktif TEXT DEFAULT 'Aktif';

-- 5. Tabel Bank Soal Ujian
CREATE TABLE IF NOT EXISTS public.bank_soal (
  id TEXT PRIMARY KEY,
  topik TEXT,
  divisi TEXT,
  pertanyaan TEXT NOT NULL,
  opsi_a TEXT,
  opsi_b TEXT,
  opsi_c TEXT,
  opsi_d TEXT,
  jawaban_benar TEXT,
  bobot INT DEFAULT 20,
  status_aktif TEXT DEFAULT 'Aktif',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Tabel Batch Onboarding
CREATE TABLE IF NOT EXISTS public.onboarding_batches (
  id TEXT PRIMARY KEY,
  nomor_batch TEXT,
  nama_batch TEXT NOT NULL,
  tanggal_mulai TEXT NOT NULL,
  tanggal_selesai TEXT NOT NULL,
  kode_outlet_lokasi TEXT,
  status TEXT DEFAULT 'Berjalan',
  kuota_min INT DEFAULT 11,
  kuota_max INT DEFAULT 17,
  peserta JSONB DEFAULT '[]'::jsonb,
  lead_trainer TEXT,
  catatan_batch TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Tabel Penilaian Praktik Produk SOP (Terpadu 2 Pilar: Teknis & Sikap)
CREATE TABLE IF NOT EXISTS public.penilaian_praktik_onboarding_produk (
  id TEXT PRIMARY KEY,
  tanggal TEXT NOT NULL,
  kru_id TEXT,
  nama_kru TEXT NOT NULL,
  kode_outlet TEXT,
  nama_outlet TEXT,
  batch_id TEXT,
  nama_batch TEXT,
  divisi TEXT,
  produk_nama TEXT NOT NULL,
  kode_sop TEXT,
  station TEXT,
  station_label TEXT,
  day TEXT,
  waktu_detik INT,
  target_detik INT,
  suhu_minyak_probe NUMERIC,
  gramatur_aktual NUMERIC,
  skor_prosedur NUMERIC,
  skor_waktu NUMERIC,
  skor_knowledge NUMERIC,
  skor_kebersihan NUMERIC,
  skor_kerjasama NUMERIC,
  skor_keaktifan NUMERIC,
  skor_ketepatan NUMERIC,
  subskor_teknis NUMERIC,
  subskor_sikap NUMERIC,
  skor_akhir NUMERIC NOT NULL DEFAULT 0,
  status_kelulusan TEXT,
  status TEXT,
  gagal_titik_kritis BOOLEAN DEFAULT FALSE,
  titik_kritis_gagal_detail JSONB DEFAULT '[]'::jsonb,
  knowledge_questions JSONB,
  checklist_langkah JSONB DEFAULT '[]'::jsonb,
  penilai_nama TEXT,
  catatan TEXT,
  catatan_trainer TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Tabel Evaluasi Sikap & Budaya H.A.R.A
CREATE TABLE IF NOT EXISTS public.attitude_hara (
  id TEXT PRIMARY KEY,
  tanggal TEXT NOT NULL,
  kru_id TEXT,
  nama_kru TEXT NOT NULL,
  kode_outlet TEXT,
  divisi TEXT,
  skor_h_higienis NUMERIC,
  skor_a_antusias NUMERIC,
  skor_r_resik NUMERIC,
  skor_a_amanah NUMERIC,
  skor_rata_rata NUMERIC NOT NULL DEFAULT 90,
  checklist_items JSONB DEFAULT '{}'::jsonb,
  catatan_perilaku TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Tabel Penilaian Sikap & Kebersihan Kru
CREATE TABLE IF NOT EXISTS public.penilaian_sikap_kebersihan_kru (
  id TEXT PRIMARY KEY,
  tanggal TEXT NOT NULL,
  kru_id TEXT,
  nama_kru TEXT NOT NULL,
  kode_outlet TEXT,
  nama_outlet TEXT,
  batch_id TEXT,
  shift TEXT,
  skor_grooming NUMERIC,
  skor_resik NUMERIC,
  skor_attitude NUMERIC,
  skor_disiplin NUMERIC,
  skor_total NUMERIC NOT NULL DEFAULT 90,
  status_kelulusan TEXT,
  checklist_detail JSONB DEFAULT '[]'::jsonb,
  catatan TEXT,
  penilai_nama TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Tabel Evaluasi Jobdesk & 5S Stasiun
CREATE TABLE IF NOT EXISTS public.penilaian_jobdesk_stasiun (
  id TEXT PRIMARY KEY,
  tanggal TEXT NOT NULL,
  batch_id TEXT,
  batch_name TEXT,
  kode_outlet TEXT,
  nama_outlet TEXT,
  stasiun TEXT NOT NULL,
  shift TEXT,
  kru_names JSONB DEFAULT '[]'::jsonb,
  penilai_nama TEXT,
  skor_5s_kebersihan NUMERIC,
  detail_5s JSONB DEFAULT '{}'::jsonb,
  skor_kerjasama_komunikasi NUMERIC,
  detail_kerjasama JSONB DEFAULT '{}'::jsonb,
  skor_akhir NUMERIC NOT NULL DEFAULT 90,
  catatan TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Tabel Penugasan Trainer
CREATE TABLE IF NOT EXISTS public.penugasan_trainer (
  id TEXT PRIMARY KEY,
  nama_trainer TEXT,
  kode_outlet TEXT,
  tanggal_mulai TEXT,
  tanggal_selesai TEXT,
  fokus_materi TEXT,
  status TEXT DEFAULT 'Aktif',
  catatan TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Tabel Hasil Ujian Mingguan
CREATE TABLE IF NOT EXISTS public.hasil_ujian_mingguan (
  id TEXT PRIMARY KEY,
  tanggal TEXT,
  kru_id TEXT,
  nama_kru TEXT NOT NULL,
  kode_outlet TEXT,
  nama_outlet TEXT,
  divisi TEXT,
  minggu_ke INT,
  tipe_ujian TEXT,
  tanggal_ujian TIMESTAMPTZ DEFAULT NOW(),
  skor NUMERIC DEFAULT 0,
  skor_akhir_komposit NUMERIC DEFAULT 0,
  detail_jawaban JSONB DEFAULT '[]'::jsonb,
  jawaban_detail JSONB DEFAULT '{}'::jsonb,
  topik_salah JSONB DEFAULT '[]'::jsonb,
  status_kelulusan TEXT,
  catatan TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.hasil_ujian_mingguan ADD COLUMN IF NOT EXISTS tanggal TEXT;
ALTER TABLE public.hasil_ujian_mingguan ADD COLUMN IF NOT EXISTS nama_outlet TEXT;
ALTER TABLE public.hasil_ujian_mingguan ADD COLUMN IF NOT EXISTS tipe_ujian TEXT;
ALTER TABLE public.hasil_ujian_mingguan ADD COLUMN IF NOT EXISTS skor_akhir_komposit NUMERIC DEFAULT 0;
ALTER TABLE public.hasil_ujian_mingguan ADD COLUMN IF NOT EXISTS jawaban_detail JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.hasil_ujian_mingguan ADD COLUMN IF NOT EXISTS topik_salah JSONB DEFAULT '[]'::jsonb;

-- 13. Tabel Kartu Keluhan Pelanggan
CREATE TABLE IF NOT EXISTS public.kartu_keluhan (
  id TEXT PRIMARY KEY,
  tanggal TEXT,
  tanggal_shift TEXT,
  kode_outlet TEXT,
  pelapor TEXT,
  sumber_keluhan TEXT,
  tingkat_keparahan TEXT,
  tipe TEXT,
  keluhan TEXT,
  deskripsi_keluhan TEXT,
  divisi_terkait TEXT,
  akar_masalah TEXT,
  nama_kru_terkait TEXT,
  tindakan_diambil TEXT,
  tindakan_perbaikan TEXT,
  status TEXT DEFAULT 'Dalam kajian',
  tindak_lanjut_training TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.kartu_keluhan ADD COLUMN IF NOT EXISTS tanggal TEXT;
ALTER TABLE public.kartu_keluhan ADD COLUMN IF NOT EXISTS pelapor TEXT;
ALTER TABLE public.kartu_keluhan ADD COLUMN IF NOT EXISTS sumber_keluhan TEXT;
ALTER TABLE public.kartu_keluhan ADD COLUMN IF NOT EXISTS tingkat_keparahan TEXT;
ALTER TABLE public.kartu_keluhan ADD COLUMN IF NOT EXISTS keluhan TEXT;
ALTER TABLE public.kartu_keluhan ADD COLUMN IF NOT EXISTS divisi_terkait TEXT;
ALTER TABLE public.kartu_keluhan ADD COLUMN IF NOT EXISTS akar_masalah TEXT;
ALTER TABLE public.kartu_keluhan ADD COLUMN IF NOT EXISTS tindakan_perbaikan TEXT;

-- 14. Tabel TNA (Training Needs Analysis)
CREATE TABLE IF NOT EXISTS public.tna (
  id TEXT PRIMARY KEY,
  tanggal TEXT,
  kode_outlet TEXT,
  divisi TEXT,
  sumber_temuan TEXT,
  deskripsi_gap TEXT,
  jenis_gap TEXT,
  prioritas TEXT DEFAULT 'Sedang',
  rencana_tindak_lanjut TEXT,
  status TEXT DEFAULT 'Belum',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. Tabel Rencana Training
CREATE TABLE IF NOT EXISTS public.rencana_training (
  id TEXT PRIMARY KEY,
  kode_outlet TEXT,
  topik TEXT NOT NULL,
  tujuan_pembelajaran TEXT,
  peserta TEXT,
  metode TEXT,
  durasi TEXT,
  alat_bantu TEXT,
  fasilitator TEXT,
  tanggal_pelaksanaan TEXT,
  status TEXT DEFAULT 'Direncanakan',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. Tabel Observasi Lapangan
CREATE TABLE IF NOT EXISTS public.observasi_lapangan (
  id TEXT PRIMARY KEY,
  tanggal_shift TEXT,
  kode_outlet TEXT,
  nama_kru TEXT,
  divisi TEXT,
  standar_sop_diamati TEXT,
  hasil TEXT,
  catatan_detail TEXT,
  rencana_follow_up TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 17. Tabel Coaching Log (GROW)
CREATE TABLE IF NOT EXISTS public.coaching_log (
  id TEXT PRIMARY KEY,
  tanggal TEXT,
  kode_outlet TEXT,
  nama_kru TEXT,
  goal TEXT,
  reality TEXT,
  options TEXT,
  will TEXT,
  hasil_follow_up TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 18. Tabel Gap Analysis
CREATE TABLE IF NOT EXISTS public.gap_analysis (
  id TEXT PRIMARY KEY,
  nama_kru TEXT,
  divisi TEXT,
  kode_outlet TEXT,
  kompetensi_dinilai TEXT,
  skor_standar NUMERIC,
  skor_aktual NUMERIC,
  gap_score NUMERIC,
  rekomendasi TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 19. Tabel Penilaian Teori, Praktik, Lisan
CREATE TABLE IF NOT EXISTS public.penilaian_teori (
  id TEXT PRIMARY KEY,
  tanggal TIMESTAMPTZ DEFAULT NOW(),
  nama_kru TEXT NOT NULL,
  topik TEXT,
  jumlah_benar INT,
  total_soal INT,
  skor NUMERIC,
  catatan TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.penilaian_praktik (
  id TEXT PRIMARY KEY,
  tanggal TIMESTAMPTZ DEFAULT NOW(),
  nama_kru TEXT NOT NULL,
  stasiun TEXT,
  skor NUMERIC,
  catatan TEXT,
  detail_skor JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.penilaian_lisan (
  id TEXT PRIMARY KEY,
  tanggal TIMESTAMPTZ DEFAULT NOW(),
  nama_kru TEXT NOT NULL,
  topik TEXT,
  skor NUMERIC,
  catatan TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 20. Tabel Talent Tracker & OJT
CREATE TABLE IF NOT EXISTS public.talent_tracker (
  id TEXT PRIMARY KEY,
  nama_kandidat TEXT,
  divisi TEXT,
  kode_outlet TEXT,
  target_posisi TEXT,
  tanggung_jawab_uji_coba TEXT,
  progres_terkini TEXT,
  target_waktu_siap TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ojt_monitoring (
  id TEXT PRIMARY KEY,
  kru_id TEXT,
  nama_kru TEXT,
  kode_outlet TEXT,
  data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 21. Tabel Log Aktivitas (Kompatibel kedua format kolom)
CREATE TABLE IF NOT EXISTS public.log_aktivitas (
  id TEXT PRIMARY KEY,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  user_id TEXT,
  user_nama TEXT,
  role TEXT,
  tipe TEXT,
  tipe_aksi TEXT,
  modul TEXT,
  deskripsi TEXT,
  detail TEXT
);
ALTER TABLE public.log_aktivitas ADD COLUMN IF NOT EXISTS tipe TEXT;
ALTER TABLE public.log_aktivitas ADD COLUMN IF NOT EXISTS deskripsi TEXT;
ALTER TABLE public.log_aktivitas ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

-- 22. Tabel Akun Pengguna / User Management (Auth Database + Supabase Auth Bridge)
CREATE TABLE IF NOT EXISTS public.app_users (
  id TEXT PRIMARY KEY,
  auth_uid UUID,
  nama TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  username TEXT,
  role TEXT NOT NULL DEFAULT 'Trainer',
  outlet_id TEXT,
  kode_outlet TEXT DEFAULT 'Kantor Lempongsari',
  outlet_akses JSONB DEFAULT '[]'::jsonb,
  divisi_akses JSONB DEFAULT '[]'::jsonb,
  status_aktif TEXT DEFAULT 'Aktif',
  password_hash TEXT,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS auth_uid UUID;
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS username TEXT;
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS outlet_akses JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS divisi_akses JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ;

-- =========================================================================
-- KEBIJAKAN ROW LEVEL SECURITY (RLS) TERPERKETAT (PRODUCTION-GRADE)
-- =========================================================================
-- Helper: Ambil peran aktif & kode outlet dari tabel app_users berdasarkan Supabase Auth UID
CREATE OR REPLACE FUNCTION public.hara_current_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT COALESCE(
    (SELECT role FROM public.app_users WHERE auth_uid = auth.uid() AND status_aktif <> 'Nonaktif' LIMIT 1),
    auth.jwt() -> 'user_metadata' ->> 'role',
    ''
  );
$$;

CREATE OR REPLACE FUNCTION public.hara_current_outlet()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT COALESCE(
    (SELECT kode_outlet FROM public.app_users WHERE auth_uid = auth.uid() AND status_aktif <> 'Nonaktif' LIMIT 1),
    auth.jwt() -> 'user_metadata' ->> 'kode_outlet',
    ''
  );
$$;

CREATE OR REPLACE FUNCTION public.hara_is_hq_staff()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT public.hara_current_role() IN (
    'Admin', 'Trainer', 'Onboarding', 'RnD', 'Area Supervisor', 'SPV Rekrutmen'
  );
$$;

-- Cabut izin akses bebas untuk role anon terlebih dahulu
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- 1. Kunci ketat tabel akun pengguna (app_users): anon dilarang total
ALTER TABLE IF EXISTS public.app_users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public full access for app_users" ON public.app_users;
DROP POLICY IF EXISTS "hara_ops_access" ON public.app_users;
DROP POLICY IF EXISTS "app_users_self_read" ON public.app_users;
DROP POLICY IF EXISTS "app_users_admin_manage" ON public.app_users;

CREATE POLICY "app_users_self_read"
  ON public.app_users
  FOR SELECT
  TO authenticated
  USING (auth_uid = auth.uid() OR public.hara_current_role() = 'Admin');

CREATE POLICY "app_users_admin_manage"
  ON public.app_users
  FOR ALL
  TO authenticated
  USING (public.hara_current_role() = 'Admin')
  WITH CHECK (public.hara_current_role() = 'Admin');

GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_users TO authenticated;

-- 2. Tabel app_store: lindungi key kredensial internal dari akses publik maupun non-Admin
ALTER TABLE IF EXISTS public.app_store ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public full access for app_store" ON public.app_store;
DROP POLICY IF EXISTS "hara_app_store_public_ops" ON public.app_store;
DROP POLICY IF EXISTS "app_store_authenticated_ops" ON public.app_store;

CREATE POLICY "app_store_authenticated_ops"
  ON public.app_store
  FOR ALL
  TO authenticated
  USING (
    key NOT IN ('app_users_credentials', 'app_users_deleted_ids')
    OR public.hara_current_role() = 'Admin'
  )
  WITH CHECK (
    key NOT IN ('app_users_credentials', 'app_users_deleted_ids')
    OR public.hara_current_role() = 'Admin'
  );

GRANT SELECT, INSERT, UPDATE ON public.app_store TO authenticated;

-- 3. Tabel operasional lainnya: hanya staff terautentikasi (HQ atau sesuai outlet untuk Kepala Outlet)
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'outlets', 'kru', 'bank_sop', 'bank_soal',
      'onboarding_batches', 'penilaian_praktik_onboarding_produk',
      'attitude_hara', 'penilaian_sikap_kebersihan_kru', 'penilaian_jobdesk_stasiun',
      'penugasan_trainer', 'hasil_ujian_mingguan', 'kartu_keluhan',
      'tna', 'rencana_training', 'observasi_lapangan', 'coaching_log',
      'gap_analysis', 'penilaian_teori', 'penilaian_praktik', 'penilaian_lisan',
      'talent_tracker', 'ojt_monitoring', 'log_aktivitas'
    ])
  LOOP
    EXECUTE format('ALTER TABLE IF EXISTS public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Public full access for %s" ON public.%I;', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS "hara_ops_access" ON public.%I;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "hara_auth_access_%s" ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "hara_auth_access_%s" ON public.%I FOR ALL TO authenticated USING (public.hara_current_role() <> '''') WITH CHECK (public.hara_current_role() <> '''');',
      tbl, tbl
    );
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);
  END LOOP;
END $$;

-- 4. Akses publik minimal khusus Portal Ujian Kru (#ujian): baca outlet/kru aktif & submit hasil ujian
GRANT SELECT ON public.outlets, public.onboarding_batches TO anon;
GRANT INSERT ON public.hasil_ujian_mingguan TO anon;

DROP POLICY IF EXISTS "public_exam_read_outlets" ON public.outlets;
CREATE POLICY "public_exam_read_outlets" ON public.outlets FOR SELECT TO anon USING (status_aktif = 'Aktif');

DROP POLICY IF EXISTS "public_exam_read_batches" ON public.onboarding_batches;
CREATE POLICY "public_exam_read_batches" ON public.onboarding_batches FOR SELECT TO anon USING (true);

DROP POLICY IF EXISTS "public_exam_insert_result" ON public.hasil_ujian_mingguan;
CREATE POLICY "public_exam_insert_result" ON public.hasil_ujian_mingguan FOR INSERT TO anon WITH CHECK (nama_kru IS NOT NULL AND length(trim(nama_kru)) >= 2);

-- =========================================================================
-- AKTIFKAN SUPABASE REALTIME UNTUK SINKRONISASI MULTI-PERANGKAT
-- =========================================================================
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'app_store', 'outlets', 'kru', 'bank_sop', 'bank_soal',
      'onboarding_batches', 'penilaian_praktik_onboarding_produk',
      'attitude_hara', 'penilaian_sikap_kebersihan_kru', 'penilaian_jobdesk_stasiun',
      'penugasan_trainer', 'hasil_ujian_mingguan', 'kartu_keluhan',
      'tna', 'rencana_training', 'observasi_lapangan', 'coaching_log',
      'gap_analysis', 'penilaian_teori', 'penilaian_praktik', 'penilaian_lisan',
      'talent_tracker', 'ojt_monitoring', 'log_aktivitas', 'app_users'
    ])
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', tbl);
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END LOOP;
END $$;
