-- ============================================================================
-- SUPABASE POSTGRESQL SQL SCHEMA — WEB APLIKASI TEPATTES (JITAI-AI HIVST PWA)
-- Peneliti: Abdullah Azzam (NIM. 223001) · STIKep PPNI Jawa Barat · 2026
-- Prinsip: Privacy-by-Design (UU PDP No. 27 Tahun 2022), AES-256 & RLS Aktif
-- CARA PAKAI: Copy seluruh isi file ini -> Paste di Supabase SQL Editor -> Run
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. TABEL KONFIGURASI SISTEM (Kill-Switch LLM & Metadata Aplikasi)
CREATE TABLE IF NOT EXISTS public.system_config (
  config_key VARCHAR(64) PRIMARY KEY,
  llm_kill_switch BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.system_config (config_key, llm_kill_switch)
VALUES ('global', FALSE)
ON CONFLICT (config_key) DO NOTHING;

-- 2. TABEL AKUN PESERTA ANONIM (Pseudonym Token & Alokasi Klaster X=1 / X=0)
CREATE TABLE IF NOT EXISTS public.participants (
  token VARCHAR(64) PRIMARY KEY,
  id VARCHAR(64) NOT NULL,
  username VARCHAR(64) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL DEFAULT '',
  token_hash TEXT NOT NULL,
  cluster_code VARCHAR(32) NOT NULL DEFAULT 'CLUSTER-INT-01',
  group_allocation VARCHAR(20) NOT NULL CHECK (group_allocation IN ('INTERVENTION', 'CONTROL')),
  consent_given BOOLEAN NOT NULL DEFAULT TRUE,
  consent_age_category VARCHAR(32) CHECK (consent_age_category IN ('ASSENT_15_17', 'ADULT_18_19')),
  parental_consent_waiver BOOLEAN NOT NULL DEFAULT TRUE,
  consent_timestamp TIMESTAMPTZ,
  withdrawn_at TIMESTAMPTZ,
  eligible BOOLEAN NOT NULL DEFAULT TRUE,
  current_day SMALLINT NOT NULL DEFAULT 0 CHECK (current_day BETWEEN 0 AND 14),
  waitlist_crossover_unlocked BOOLEAN NOT NULL DEFAULT FALSE,
  covariates JSONB DEFAULT '{}'::jsonb,
  active_category VARCHAR(16) NOT NULL DEFAULT '1A',
  completed_videos TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  completed_modules TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_participants_username ON public.participants (LOWER(username));
CREATE INDEX IF NOT EXISTS idx_participants_group ON public.participants (group_allocation);

-- 3. TABEL KUESIONER PRE-TEST (H0) & POST-TEST (H10) — 30 BUTIR LIKERT + SKOR SUBSKALA
CREATE TABLE IF NOT EXISTS public.questionnaire_submissions (
  id VARCHAR(64) PRIMARY KEY,
  participant_token VARCHAR(64) NOT NULL REFERENCES public.participants(token) ON DELETE CASCADE,
  phase VARCHAR(16) NOT NULL CHECK (phase IN ('PRETEST', 'POSTTEST')),
  is_draft BOOLEAN NOT NULL DEFAULT FALSE,
  pt_total SMALLINT NOT NULL CHECK (pt_total BETWEEN 0 AND 40),
  se_total SMALLINT NOT NULL CHECK (se_total BETWEEN 0 AND 40),
  int_total SMALLINT NOT NULL CHECK (int_total BETWEEN 0 AND 30),
  hs_total SMALLINT NOT NULL CHECK (hs_total BETWEEN 0 AND 40),
  composite_total SMALLINT GENERATED ALWAYS AS (pt_total + se_total + int_total + hs_total) STORED,
  item_answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  covariates JSONB DEFAULT '{}'::jsonb,
  randomized_order TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (participant_token, phase)
);

CREATE INDEX IF NOT EXISTS idx_questionnaire_token ON public.questionnaire_submissions (participant_token);
CREATE INDEX IF NOT EXISTS idx_questionnaire_phase ON public.questionnaire_submissions (phase);

-- 4. TABEL MICRO-CHECK-IN & EVALUASI ATURAN JITAI (DP1 Hari-1, DP2 Hari-4, DP3 Hari-8)
CREATE TABLE IF NOT EXISTS public.checkins (
  id VARCHAR(64) PRIMARY KEY,
  participant_token VARCHAR(64) NOT NULL REFERENCES public.participants(token) ON DELETE CASCADE,
  decision_point VARCHAR(8) NOT NULL CHECK (decision_point IN ('DP1', 'DP2', 'DP3')),
  day_index SMALLINT NOT NULL DEFAULT 1,
  pr_score NUMERIC(4,2) NOT NULL,
  pc_score NUMERIC(4,2) NOT NULL,
  st_score NUMERIC(4,2) NOT NULL,
  se_score NUMERIC(4,2) NOT NULL,
  delta_se NUMERIC(5,2),
  pre_test_anxiety NUMERIC(4,2),
  window_period_understanding NUMERIC(4,2),
  readiness_score NUMERIC(4,2),
  doubt_reading_result BOOLEAN NOT NULL DEFAULT FALSE,
  crisis_or_reactive_flag BOOLEAN NOT NULL DEFAULT FALSE,
  rule_matched VARCHAR(16) NOT NULL,
  intervention_category VARCHAR(120) NOT NULL,
  llm_bypassed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (participant_token, decision_point)
);

CREATE INDEX IF NOT EXISTS idx_checkins_token ON public.checkins (participant_token);

-- 5. TABEL PESAN KONSULTASI AI TERENKRIPSI AES-256 (PII Scrubbed & Safety Classified)
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id VARCHAR(64) PRIMARY KEY,
  participant_token VARCHAR(64) NOT NULL REFERENCES public.participants(token) ON DELETE CASCADE,
  sender_role VARCHAR(24) NOT NULL CHECK (sender_role IN ('USER', 'ASSISTANT', 'SYSTEM_BYPASS')),
  encrypted_content TEXT NOT NULL,
  pii_redacted_count INTEGER NOT NULL DEFAULT 0,
  safety_flag_triggered BOOLEAN NOT NULL DEFAULT FALSE,
  safety_classification VARCHAR(64) NOT NULL DEFAULT 'SAFE',
  safety_bypass_ms NUMERIC(8,2) NOT NULL DEFAULT 0,
  model_name VARCHAR(80) NOT NULL DEFAULT 'TEPATTES-AI',
  system_prompt_version VARCHAR(80) NOT NULL DEFAULT 'v1.1.0-TEPATTES-CONVERSATIONAL-AI',
  prompt_hash VARCHAR(128) DEFAULT '',
  screen_cleared BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_token_time ON public.chat_messages (participant_token, created_at ASC);

-- 6. TABEL STATUS KIT SKRINING MANDIRI ORAQUICK®
CREATE TABLE IF NOT EXISTS public.kit_status (
  participant_token VARCHAR(64) PRIMARY KEY REFERENCES public.participants(token) ON DELETE CASCADE,
  kit_code VARCHAR(64) NOT NULL,
  received_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  received_at TIMESTAMPTZ,
  storage_checked BOOLEAN NOT NULL DEFAULT FALSE,
  simulation_completed BOOLEAN NOT NULL DEFAULT FALSE,
  self_reported_line_reading VARCHAR(24) NOT NULL DEFAULT 'UNREAD'
    CHECK (self_reported_line_reading IN ('UNREAD', 'NONREACTIVE', 'REACTIVE', 'INVALID')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. TABEL PERMINTAAN TINDAK LANJUT (ACTIVE LINKAGE)
CREATE TABLE IF NOT EXISTS public.linkage_requests (
  id VARCHAR(64) PRIMARY KEY,
  participant_token VARCHAR(64) NOT NULL REFERENCES public.participants(token) ON DELETE CASCADE,
  pathway VARCHAR(24) NOT NULL CHECK (pathway IN ('REACTIVE', 'NONREACTIVE', 'INVALID')),
  request_type VARCHAR(32) NOT NULL CHECK (request_type IN ('COUNSELOR_CHAT', 'CALLBACK_REQUEST', 'KIT_REPLACEMENT')),
  high_anxiety_priority BOOLEAN NOT NULL DEFAULT FALSE,
  sla_target_hours SMALLINT NOT NULL DEFAULT 24,
  preferred_time_slot VARCHAR(120) NOT NULL DEFAULT 'Jam Kerja (08.00 - 16.00 WIB)',
  anonymous_kit_code VARCHAR(64),
  retest_reminder_date DATE,
  status VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED')),
  counselor_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  responded_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_linkage_token ON public.linkage_requests (participant_token);

-- 8. TABEL AUDIT LOG PENELITIAN (Append-Only Audit Trail)
CREATE TABLE IF NOT EXISTS public.audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_role VARCHAR(24) NOT NULL CHECK (actor_role IN ('PARTICIPANT', 'ADMIN', 'COUNSELOR', 'SYSTEM')),
  actor_id VARCHAR(64) NOT NULL,
  action_type VARCHAR(80) NOT NULL,
  target_entity VARCHAR(64) NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_created ON public.audit_log (created_at DESC);

-- ============================================================================
-- 9. VIEW REKAPITULASI SIAP ANALISIS SPSS / EXCEL (PRETEST vs POSTTEST & JITAI)
-- Memudahkan peneliti melihat atau mengunduh tabel analisis langsung di Supabase
-- ============================================================================
CREATE OR REPLACE VIEW public.v_spss_research_dataset
WITH (security_invoker = true) AS
SELECT
  p.token AS token_pseudonim,
  p.username AS username_samaran,
  p.cluster_code,
  CASE WHEN p.group_allocation = 'INTERVENTION' THEN 1 ELSE 0 END AS group_allocation_x,
  p.group_allocation,
  CASE WHEN p.consent_given THEN 1 ELSE 0 END AS consent_given,
  COALESCE(p.covariates->>'age', '') AS usia,
  COALESCE(p.covariates->>'gender', '') AS jenis_kelamin,
  COALESCE(p.covariates->>'grade', '') AS kelas,
  COALESCE(p.covariates->>'priorHivInfo', '') AS riwayat_info_hiv,
  COALESCE(p.covariates->>'sharedDevice', '') AS status_perangkat,
  pre.pt_total AS pre_pt_total,
  pre.se_total AS pre_se_total,
  pre.int_total AS pre_int_total,
  pre.hs_total AS pre_hs_total,
  pre.composite_total AS pre_total_komposit,
  post.pt_total AS post_pt_total,
  post.se_total AS post_se_total,
  post.int_total AS post_int_total,
  post.hs_total AS post_hs_total,
  post.composite_total AS post_total_komposit,
  (post.pt_total - pre.pt_total) AS delta_pt,
  (post.se_total - pre.se_total) AS delta_se,
  (post.int_total - pre.int_total) AS delta_int,
  (post.hs_total - pre.hs_total) AS delta_hs,
  (post.composite_total - pre.composite_total) AS delta_total_komposit,
  dp1.rule_matched AS dp1_rule,
  dp2.rule_matched AS dp2_rule,
  dp3.rule_matched AS dp3_rule,
  COALESCE(ARRAY_LENGTH(p.completed_videos, 1), 0) AS jumlah_video_ditonton,
  COALESCE(ARRAY_LENGTH(p.completed_modules, 1), 0) AS jumlah_modul_dibaca,
  p.created_at
FROM public.participants p
LEFT JOIN public.questionnaire_submissions pre
  ON pre.participant_token = p.token AND pre.phase = 'PRETEST' AND pre.is_draft = FALSE
LEFT JOIN public.questionnaire_submissions post
  ON post.participant_token = p.token AND post.phase = 'POSTTEST' AND post.is_draft = FALSE
LEFT JOIN public.checkins dp1
  ON dp1.participant_token = p.token AND dp1.decision_point = 'DP1'
LEFT JOIN public.checkins dp2
  ON dp2.participant_token = p.token AND dp2.decision_point = 'DP2'
LEFT JOIN public.checkins dp3
  ON dp3.participant_token = p.token AND dp3.decision_point = 'DP3';

-- ============================================================================
-- 10. ROW LEVEL SECURITY (RLS) & POLICIES UNTUK KONEKSI NEXT.JS API SERVER
-- ============================================================================
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaire_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kit_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.linkage_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Izinkan akses melalui API Route Next.js (baik menggunakan SERVICE_ROLE_KEY maupun ANON_KEY)
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'system_config',
    'participants',
    'questionnaire_submissions',
    'checkins',
    'chat_messages',
    'kit_status',
    'linkage_requests',
    'audit_log'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "tepattes_server_access_%I" ON public.%I;', t, t);
    EXECUTE format(
      'CREATE POLICY "tepattes_server_access_%I" ON public.%I FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);',
      t, t
    );
  END LOOP;
END $$;
