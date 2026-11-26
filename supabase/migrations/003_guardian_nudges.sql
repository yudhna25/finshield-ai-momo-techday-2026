-- FinShield AI — MoMo Tech Contest 2026
-- Migration 003: Persistent Guardian Quick Nudges & Sender-On-Call Column
-- Additive migration preserving 001_init.sql and 002_ops_security_and_tx.sql untouched.

-- 1. Persist pre-written guardian quick nudges across serverless instances (Vercel Hobby)
CREATE TABLE IF NOT EXISTS guardian_nudges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  share_token TEXT NOT NULL REFERENCES guardian_requests(share_token) ON DELETE CASCADE,
  code TEXT NOT NULL CHECK (
    code IN ('HANG_UP_CALL_ME', 'STOP_COMING_OVER', 'CHECK_ZALO', 'CALL_BANK_NOW')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_guardian_nudges_token_created
  ON guardian_nudges (share_token, created_at ASC);

-- Strictly server-side service_role access (no anon/authenticated policies — matches guardian_requests)
ALTER TABLE guardian_nudges ENABLE ROW LEVEL SECURITY;

-- 2. Explicit column for whether the sender reported being on a suspicious call
ALTER TABLE guardian_requests
  ADD COLUMN IF NOT EXISTS sender_on_call BOOLEAN NOT NULL DEFAULT FALSE;
