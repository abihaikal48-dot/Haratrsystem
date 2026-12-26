-- ============================================================================
-- HARA TROS v2.0 — SUPABASE MIGRATION SCRIPT (IDEMPOTENT)
-- Cakupan:
--   - Fase 1: Keamanan, Autentikasi Aman, Audit Trail, PIN Sesi Ujian, RBAC
--   - Fase 2 (Persiapan Skema): ID Kanonik (employee_id / outlet_id / product_id),
--     Master Produk, Evaluation Standards, Gate 1-4 OJT, Indeks Unik Anti-Duplikat
--
-- Aman dijalankan berulang kali (IF NOT EXISTS / DROP IF EXISTS / EXCEPTION).
-- Jalankan di Supabase SQL Editor dengan role postgres.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. PENGUATAN TABEL app_users (RBAC 7 PERAN, VALIDASI USERNAME, AUTH PROVIDER)
-- ============================================================================
ALTER TABLE IF EXISTS public.app_users
  ADD COLUMN IF NOT EXISTS assigned_outlet_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS must_reset_password BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS auth_provider TEXT NOT NULL DEFAULT 'supabase_auth';

-- Backfill outlet_akses lama ke assigned_outlet_ids jika masih kosong
UPDATE public.app_users
SET assigned_outlet_ids = outlet_akses
WHERE (assigned_outlet_ids IS NULL OR assigned_outlet_ids = '[]'::jsonb)
  AND outlet_akses IS NOT NULL
  AND jsonb_typeof(outlet_akses) = 'array'
  AND jsonb_array_length(outlet_akses) > 0;

-- Normalisasi format username yang pernah mengandung spasi atau karakter ganda '@'
UPDATE public.app_users
SET username = regexp_replace(
  lower(btrim(regexp_replace(coalesce(username, split_part(email, '@', 1)), '^@+', ''))),
  '[^a-z0-9._-]+',
  '-',
  'g'
)
WHERE username IS NOT NULL
  AND (username ~ '\s' OR username LIKE '%@%@%' OR username LIKE '@%' OR username LIKE '%@');

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'app_users'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'chk_app_users_username_format'
    ) THEN
      ALTER TABLE public.app_users
        ADD CONSTRAINT chk_app_users_username_format
        CHECK (
          username IS NULL
          OR (
            username = btrim(username)
            AND username !~ '\s'
            AND username !~ '@.*@'
            AND username !~ '^@|@$'
          )
        ) NOT VALID;
    END IF;
  END IF;
END $$;

-- ============================================================================
-- 2. AUDIT TRAIL PERMANEN (admin_audit_logs — APPEND-ONLY)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  actor_nama TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  target_user_id TEXT,
  target_label TEXT,
  action TEXT NOT NULL CHECK (
    action IN (
      'IMPERSONATE',
      'UPDATE_STANDARDS',
      'BACKUP_EXPORT',
      'ROLE_CHANGE',
      'USER_UPSERT',
      'USER_DELETE',
      'PIN_ISSUE',
      'PIN_REVOKE',
      'DATA_REPAIR',
      'REAUTH_SUCCESS'
    )
  ),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at
  ON public.admin_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_actor
  ON public.admin_audit_logs (actor_id, action);

-- ============================================================================
-- 3. SESI UJIAN KRU BER-PIN (exam_sessions & exam_attempts)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.exam_sessions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  batch_id TEXT,
  outlet_id TEXT,
  minggu_paket TEXT NOT NULL DEFAULT 'MINGGU_1',
  pin_hash TEXT NOT NULL,
  created_by_id TEXT NOT NULL,
  created_by_nama TEXT NOT NULL,
  max_attempts_per_kru INTEGER NOT NULL DEFAULT 2,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exam_sessions_active_expiry
  ON public.exam_sessions (is_active, expires_at DESC);

CREATE TABLE IF NOT EXISTS public.exam_attempts (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES public.exam_sessions(id) ON DELETE RESTRICT,
  employee_id TEXT NOT NULL,
  nama_kru TEXT NOT NULL,
  outlet_id TEXT,
  kode_outlet TEXT,
  divisi TEXT,
  minggu_paket TEXT,
  started_at TIMESTAMPTZ NOT NULL,
  finished_at TIMESTAMPTZ NOT NULL,
  tab_switch_count INTEGER NOT NULL DEFAULT 0 CHECK (tab_switch_count >= 0),
  skor_pilihan_ganda NUMERIC,
  skor_essay NUMERIC,
  skor_akhir NUMERIC,
  status_kelulusan TEXT,
  hasil_ujian_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exam_attempts_session_employee
  ON public.exam_attempts (session_id, employee_id);

-- ============================================================================
-- 4. PERSIAPAN SKEMA FASE 2 (SINGLE SOURCE OF TRUTH & ID KANONIK)
-- ============================================================================
ALTER TABLE IF EXISTS public.outlets
  ADD COLUMN IF NOT EXISTS outlet_type TEXT NOT NULL DEFAULT 'outlet'
    CHECK (outlet_type IN ('outlet', 'office', 'spv_area', 'pooling', 'event', 'test')),
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS merged_into_outlet_id TEXT;

ALTER TABLE IF EXISTS public.kru
  ADD COLUMN IF NOT EXISTS employee_id TEXT,
  ADD COLUMN IF NOT EXISTS outlet_id TEXT,
  ADD COLUMN IF NOT EXISTS is_test_data BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE public.kru
SET employee_id = id
WHERE employee_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_kru_employee_id
  ON public.kru (employee_id)
  WHERE employee_id IS NOT NULL;

-- Master Produk SOP Terkunci
CREATE TABLE IF NOT EXISTS public.master_products (
  product_id TEXT PRIMARY KEY,
  kode_sop TEXT,
  nama_produk TEXT NOT NULL,
  aliases JSONB NOT NULL DEFAULT '[]'::jsonb,
  station TEXT,
  divisi TEXT,
  target_detik INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  discontinued_reason TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Standar Evaluasi Nasional (Satu Sumber Kebenaran KKM & Bobot)
CREATE TABLE IF NOT EXISTS public.evaluation_standards (
  id TEXT PRIMARY KEY,
  instrument_key TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL,
  kkm NUMERIC NOT NULL,
  weights JSONB NOT NULL DEFAULT '{}'::jsonb,
  grade_bands JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Kolom ID kanonik pada seluruh tabel transaksi
DO $$
DECLARE
  tbl TEXT;
  tx_tables TEXT[] := ARRAY[
    'penilaian_praktik_onboarding_produk',
    'ojt_monitoring',
    'hasil_ujian_mingguan',
    'tna',
    'observasi_lapangan',
    'coaching_log',
    'gap_analysis',
    'attitude_hara',
    'penilaian_teori',
    'penilaian_praktik',
    'penilaian_lisan'
  ];
BEGIN
  FOREACH tbl IN ARRAY tx_tables LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = tbl
    ) THEN
      EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS employee_id TEXT;', tbl);
      EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS outlet_id TEXT;', tbl);
      EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS product_id TEXT;', tbl);
    END IF;
  END LOOP;
END $$;

-- Kolom Gate 1-4 wajib pada ojt_monitoring
ALTER TABLE IF EXISTS public.ojt_monitoring
  ADD COLUMN IF NOT EXISTS gate_1_passed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS gate_2_passed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS gate_3_passed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS gate_4_passed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS evaluation_window_days INTEGER NOT NULL DEFAULT 30;

-- Tambahan kolom integritas pada hasil_ujian_mingguan
ALTER TABLE IF EXISTS public.hasil_ujian_mingguan
  ADD COLUMN IF NOT EXISTS exam_session_id TEXT,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS finished_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS tab_switch_count INTEGER NOT NULL DEFAULT 0;

-- Indeks unik anti-duplikat TNA & Log Aktivitas
CREATE UNIQUE INDEX IF NOT EXISTS uq_tna_employee_topic_date
  ON public.tna (employee_id, kode_outlet, tanggal, md5(coalesce(deskripsi_gap, '')))
  WHERE employee_id IS NOT NULL;

ALTER TABLE IF EXISTS public.log_aktivitas
  ADD COLUMN IF NOT EXISTS event_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_log_aktivitas_event_id
  ON public.log_aktivitas (event_id)
  WHERE event_id IS NOT NULL;

-- ============================================================================
-- 5. FUNGSI & KEBIJAKAN RLS KETAT (AREA SUPERVISOR TERBATAS PER WILAYAH)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.hara_can_access_outlet(target_outlet TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT CASE
    -- Admin, Trainer, Onboarding, RnD, SPV Rekrutmen memiliki akses HQ
    WHEN public.hara_current_role() IN ('Admin', 'Trainer', 'Onboarding', 'RnD', 'SPV Rekrutmen') THEN TRUE
    -- Kepala Outlet hanya boleh mengakses cabangnya sendiri
    WHEN public.hara_current_role() = 'Kepala Outlet' THEN
      coalesce(target_outlet, '') = public.hara_current_outlet()
    -- Area Supervisor hanya boleh mengakses outlet dalam assigned_outlet_ids / outlet_akses
    WHEN public.hara_current_role() = 'Area Supervisor' THEN EXISTS (
      SELECT 1
      FROM public.app_users u
      WHERE (u.auth_uid = auth.uid()::text OR lower(u.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
        AND u.status_aktif IS TRUE
        AND (
          (jsonb_typeof(u.assigned_outlet_ids) = 'array' AND u.assigned_outlet_ids ? coalesce(target_outlet, ''))
          OR (jsonb_typeof(u.outlet_akses) = 'array' AND u.outlet_akses ? coalesce(target_outlet, ''))
        )
    )
    ELSE FALSE
  END;
$$;

-- Update hara_is_hq_staff agar Area Supervisor tidak lagi dianggap unrestricted HQ
CREATE OR REPLACE FUNCTION public.hara_is_hq_staff()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT public.hara_current_role() IN (
    'Admin', 'Trainer', 'Onboarding', 'RnD', 'SPV Rekrutmen'
  );
$$;

-- RLS admin_audit_logs: APPEND-ONLY, hanya Admin yang dapat membaca
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_audit_logs FROM anon;
REVOKE UPDATE, DELETE ON public.admin_audit_logs FROM authenticated;
DROP POLICY IF EXISTS "audit_logs_admin_select" ON public.admin_audit_logs;
DROP POLICY IF EXISTS "audit_logs_authenticated_insert" ON public.admin_audit_logs;

CREATE POLICY "audit_logs_admin_select"
  ON public.admin_audit_logs
  FOR SELECT
  TO authenticated
  USING (public.hara_current_role() = 'Admin');

CREATE POLICY "audit_logs_authenticated_insert"
  ON public.admin_audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.hara_current_role() <> '');

GRANT SELECT, INSERT ON public.admin_audit_logs TO authenticated;

-- RLS exam_sessions & exam_attempts: tertutup untuk anon (diverifikasi lewat backend API /api/exam/*)
ALTER TABLE public.exam_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.exam_sessions FROM anon;
REVOKE ALL ON public.exam_attempts FROM anon;

DROP POLICY IF EXISTS "exam_sessions_staff_manage" ON public.exam_sessions;
CREATE POLICY "exam_sessions_staff_manage"
  ON public.exam_sessions
  FOR ALL
  TO authenticated
  USING (public.hara_current_role() IN ('Admin', 'Trainer', 'Onboarding', 'Kepala Outlet', 'Area Supervisor'))
  WITH CHECK (public.hara_current_role() IN ('Admin', 'Trainer', 'Onboarding', 'Kepala Outlet', 'Area Supervisor'));

DROP POLICY IF EXISTS "exam_attempts_staff_read" ON public.exam_attempts;
CREATE POLICY "exam_attempts_staff_read"
  ON public.exam_attempts
  FOR SELECT
  TO authenticated
  USING (public.hara_can_access_outlet(coalesce(outlet_id, kode_outlet)));

GRANT SELECT, INSERT, UPDATE ON public.exam_sessions TO authenticated;
GRANT SELECT ON public.exam_attempts TO authenticated;

-- RLS master_products & evaluation_standards
ALTER TABLE public.master_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluation_standards ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.master_products FROM anon;
REVOKE ALL ON public.evaluation_standards FROM anon;

DROP POLICY IF EXISTS "master_products_staff_read" ON public.master_products;
CREATE POLICY "master_products_staff_read"
  ON public.master_products FOR SELECT TO authenticated
  USING (public.hara_current_role() <> '');

DROP POLICY IF EXISTS "master_products_admin_rnd_write" ON public.master_products;
CREATE POLICY "master_products_admin_rnd_write"
  ON public.master_products FOR ALL TO authenticated
  USING (public.hara_current_role() IN ('Admin', 'RnD', 'Trainer'))
  WITH CHECK (public.hara_current_role() IN ('Admin', 'RnD', 'Trainer'));

DROP POLICY IF EXISTS "evaluation_standards_staff_read" ON public.evaluation_standards;
CREATE POLICY "evaluation_standards_staff_read"
  ON public.evaluation_standards FOR SELECT TO authenticated
  USING (public.hara_current_role() <> '');

DROP POLICY IF EXISTS "evaluation_standards_admin_write" ON public.evaluation_standards;
CREATE POLICY "evaluation_standards_admin_write"
  ON public.evaluation_standards FOR ALL TO authenticated
  USING (public.hara_current_role() = 'Admin')
  WITH CHECK (public.hara_current_role() = 'Admin');

GRANT SELECT, INSERT, UPDATE, DELETE ON public.master_products TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.evaluation_standards TO authenticated;

-- Cabut izin anon INSERT bebas pada hasil_ujian_mingguan (wajib lewat /api/exam/submit ber-PIN)
REVOKE INSERT ON public.hasil_ujian_mingguan FROM anon;
DROP POLICY IF EXISTS "public_exam_insert_result" ON public.hasil_ujian_mingguan;

-- Terapkan filter outlet pada tabel monitoring utama untuk Kepala Outlet & Area Supervisor
DO $$
DECLARE
  tbl TEXT;
  scoped_tables TEXT[] := ARRAY[
    'ojt_monitoring',
    'penilaian_praktik_onboarding_produk',
    'hasil_ujian_mingguan',
    'tna',
    'observasi_lapangan',
    'coaching_log',
    'kartu_keluhan'
  ];
BEGIN
  FOREACH tbl IN ARRAY scoped_tables LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = tbl
    ) THEN
      EXECUTE format('DROP POLICY IF EXISTS "hara_auth_access_%s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "hara_scoped_access_%s" ON public.%I;', tbl, tbl);
      EXECUTE format(
        'CREATE POLICY "hara_scoped_access_%s" ON public.%I FOR ALL TO authenticated ' ||
        'USING (public.hara_can_access_outlet(coalesce(outlet_id, kode_outlet))) ' ||
        'WITH CHECK (public.hara_can_access_outlet(coalesce(outlet_id, kode_outlet)));',
        tbl, tbl
      );
    END IF;
  END LOOP;
END $$;

-- Daftarkan tabel baru ke Supabase Realtime bila publikasi tersedia
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY['admin_audit_logs', 'exam_sessions', 'exam_attempts', 'master_products', 'evaluation_standards'])
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', tbl);
    EXCEPTION WHEN duplicate_object OR undefined_object THEN
      NULL;
    END;
  END LOOP;
END $$;
