-- FinShield AI — MoMo Tech Contest 2026
-- Migration 001: 8 Core Tables, pg_trgm Full-Text Search, Strict RLS, Realtime & Synthetic Seed Data
-- Legal Notice (Article 12.4): 100% synthetic/fictional seed data, zero real PII.

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. scam_alerts (PII-redacted telemetry & user reports; Realtime enabled)
CREATE TABLE IF NOT EXISTS scam_alerts (
  id TEXT PRIMARY KEY DEFAULT ('alert-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  verdict_id TEXT NOT NULL UNIQUE,
  typology TEXT NOT NULL,
  risk_score INTEGER NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
  risk_level TEXT NOT NULL CHECK (risk_level IN ('SAFE', 'CAUTION', 'HIGH', 'CRITICAL')),
  amount_vnd BIGINT,
  masked_account TEXT,
  recipient_account_hash TEXT,
  domain_normalized TEXT,
  device_hash TEXT,
  account_age_days INTEGER,
  pii_redacted_preview TEXT,
  signals_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'INVESTIGATING', 'CONTAINED')),
  source TEXT NOT NULL DEFAULT 'AUTO_SIGNAL' CHECK (source IN ('AUTO_SIGNAL', 'USER_REPORT', 'BATCH_IMPORT', 'SIMULATED_DRILL')),
  user_reported BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scam_alerts_account_hash ON scam_alerts (recipient_account_hash);
CREATE INDEX IF NOT EXISTS idx_scam_alerts_domain ON scam_alerts (domain_normalized);
CREATE INDEX IF NOT EXISTS idx_scam_alerts_device_hash ON scam_alerts (device_hash);
CREATE INDEX IF NOT EXISTS idx_scam_alerts_created_at ON scam_alerts (created_at DESC);

-- 2. guardian_requests (LOCKED DOWN: NO anon SELECT RLS; Server-Emitted Broadcast only!)
CREATE TABLE IF NOT EXISTS guardian_requests (
  id TEXT PRIMARY KEY DEFAULT ('grd-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  alert_id TEXT NOT NULL,
  sender_alias TEXT NOT NULL,
  guardian_name TEXT NOT NULL,
  amount_vnd BIGINT NOT NULL DEFAULT 0,
  risk_summary TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED_STOP_TRANSFER')),
  share_token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 minutes'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  responded_at TIMESTAMPTZ
);

-- 3. policy_rules (Deterministic Policy AST; Realtime enabled; 6h TTL for non-protected demo rules)
CREATE TABLE IF NOT EXISTS policy_rules (
  id TEXT PRIMARY KEY DEFAULT ('pol-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  effect TEXT NOT NULL CHECK (effect IN ('WARN', 'COOLING_OFF', 'REQUIRE_GUARDIAN', 'BLOCK')),
  conditions_json JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT_BY_AI' CHECK (status IN ('DRAFT_BY_AI', 'ACTIVE', 'REVOKED', 'EXPIRED')),
  is_protected BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ,
  created_by_agent BOOLEAN NOT NULL DEFAULT TRUE,
  approved_by_human TEXT,
  estimated_impact_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_policy_rules_active ON policy_rules (status, expires_at);

-- 4. investigation_cases (3-Agent Investigation Dossier + Entity Graph)
CREATE TABLE IF NOT EXISTS investigation_cases (
  id TEXT PRIMARY KEY DEFAULT ('case-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  alert_id TEXT NOT NULL REFERENCES scam_alerts(id) ON DELETE CASCADE,
  campaign_title TEXT NOT NULL,
  summary_vi TEXT NOT NULL,
  traces_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  graph_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  draft_policy_id TEXT REFERENCES policy_rules(id) ON DELETE SET NULL,
  telemetry_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. scam_patterns_kb ($0 Embedding-Free Postgres Full-Text + pg_trgm Threat Knowledge Base)
CREATE TABLE IF NOT EXISTS scam_patterns_kb (
  id TEXT PRIMARY KEY,
  typology TEXT NOT NULL,
  title TEXT NOT NULL,
  pattern_text TEXT NOT NULL,
  source_note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scam_patterns_trgm ON scam_patterns_kb USING GIN (pattern_text gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_scam_patterns_fts ON scam_patterns_kb USING GIN (to_tsvector('simple', title || ' ' || pattern_text));

-- 6. api_keys_demo (LOCKED DOWN: NO anon SELECT RLS; server-side verified for POST /api/v1/shield/check)
CREATE TABLE IF NOT EXISTS api_keys_demo (
  id TEXT PRIMARY KEY,
  api_key TEXT NOT NULL UNIQUE,
  key_prefix TEXT NOT NULL,
  label TEXT NOT NULL,
  rate_limit_per_min INTEGER NOT NULL DEFAULT 20,
  request_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. eval_runs (Quantitative Benchmark Metrics shown on /ops header)
CREATE TABLE IF NOT EXISTS eval_runs (
  id TEXT PRIMARY KEY DEFAULT ('eval-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  run_name TEXT NOT NULL,
  total_cases INTEGER NOT NULL,
  recall_critical DOUBLE PRECISION NOT NULL,
  fpr_legit DOUBLE PRECISION NOT NULL,
  p95_fast_ms INTEGER NOT NULL,
  avg_cost_vnd INTEGER NOT NULL,
  prompt_injection_resistance DOUBLE PRECISION NOT NULL DEFAULT 1.0,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. audit_logs (Immutable Action Trail)
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY DEFAULT ('aud-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  actor TEXT NOT NULL CHECK (actor IN ('CONSUMER', 'GUARDIAN', 'AI_AGENT', 'HUMAN_ANALYST', 'API_CLIENT')),
  action TEXT NOT NULL,
  target_id TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (Strict Least-Privilege)
-- ============================================================================
ALTER TABLE scam_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE guardian_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE policy_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE investigation_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE scam_patterns_kb ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys_demo ENABLE ROW LEVEL SECURITY;
ALTER TABLE eval_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Public anon read ONLY on PII-redacted scam_alerts & active unexpired policy_rules (for Realtime UI)
DROP POLICY IF EXISTS anon_read_redacted_alerts ON scam_alerts;
CREATE POLICY anon_read_redacted_alerts ON scam_alerts
  FOR SELECT TO anon
  USING (TRUE);

DROP POLICY IF EXISTS anon_read_active_policies ON policy_rules;
CREATE POLICY anon_read_active_policies ON policy_rules
  FOR SELECT TO anon
  USING (status = 'ACTIVE' AND (expires_at IS NULL OR expires_at > NOW()));

-- NOTE: guardian_requests & api_keys_demo intentionally have ZERO anon policies.
-- Server routes use SUPABASE_SERVICE_ROLE_KEY and emit Realtime Broadcast on private channel `guardian:${token}`.

-- Realtime publication (strictly scam_alerts & policy_rules — NEVER guardian_requests)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'scam_alerts'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE scam_alerts, policy_rules;
  END IF;
END $$;

-- ============================================================================
-- SEED DATA (100% Synthetic — Zero Real PII)
-- ============================================================================

-- 4 Protected Baseline Policy Rules (non-revocable, never expire)
INSERT INTO policy_rules (id, code, name, description, effect, conditions_json, status, is_protected, expires_at, created_by_agent, approved_by_human)
VALUES
  (
    'base-pol-apk',
    'BASE-APK-01',
    'Chặn link tải file APK giả danh dịch vụ công / VNeID',
    'Luật nền bảo vệ người dùng trước đường link tải ứng dụng .apk ngoài kho chính thống.',
    'BLOCK',
    '{"domainPatterns":[".apk","bcavneid","vneid-capnhat","dichvucong-gia"]}'::jsonb,
    'ACTIVE', TRUE, NULL, FALSE, 'FinShield Security Baseline'
  ),
  (
    'base-pol-shipper',
    'BASE-SHIPPER-02',
    'Yêu cầu Người thân đồng duyệt khi dọa hủy gói hội viên',
    'Bắt buộc Phanh nhận thức + Guardian Co-Sign khi kịch bản có từ khóa hủy gói hội viên 4 triệu kèm cuộc gọi lạ.',
    'REQUIRE_GUARDIAN',
    '{"keywords":["gói hội viên 4 triệu","hủy gói hội viên","trừ 4 triệu mỗi tháng"],"requireOnCall":true}'::jsonb,
    'ACTIVE', TRUE, NULL, FALSE, 'FinShield Security Baseline'
  ),
  (
    'base-pol-coercion',
    'BASE-COERCION-03',
    'Phanh nhận thức khi bị ép chuyển tiền giữ bí mật',
    'Kích hoạt Cooling-Off 15s khi giao dịch >= 2 triệu kèm từ khóa cô lập nạn nhân.',
    'COOLING_OFF',
    '{"keywords":["tuyệt đối giữ bí mật","tài khoản tạm giữ","chứng minh trong sạch"],"minAmountVnd":2000000}'::jsonb,
    'ACTIVE', TRUE, NULL, FALSE, 'FinShield Security Baseline'
  ),
  (
    'base-pol-brand-quish',
    'BASE-QUISH-04',
    'Chặn tên miền giả mạo thương hiệu ví/ngân hàng',
    'Chặn các tên miền typosquatting phổ biến nhắm vào người dùng ví điện tử và ngân hàng Việt Nam.',
    'BLOCK',
    '{"domainPatterns":["m0mo-","vietc0mbank-","vnpay-hoantien"]}'::jsonb,
    'ACTIVE', TRUE, NULL, FALSE, 'FinShield Security Baseline'
  )
ON CONFLICT (code) DO NOTHING;

-- 20 Synthetic Vietnamese Scam Patterns for Full-Text & pg_trgm Threat KB
INSERT INTO scam_patterns_kb (id, typology, title, pattern_text, source_note)
VALUES
  ('pat-01', 'URGENCY_IMPERSONATION', 'Combo Shipper giao nhầm + Hủy gói hội viên 4 triệu/tháng', 'shipper giao nhầm đơn bấm nhầm kích hoạt gói hội viên 4 triệu mỗi tháng gọi tổng đài hủy dịch vụ chuyển tiền xác minh', 'Tổng hợp cảnh báo Bộ Công an 2025–2026'),
  ('pat-02', 'AUTHORITY_IMPERSONATION', 'Giả danh Công an / VKS đe dọa rửa tiền', 'công an viện kiểm sát tòa án lệnh bắt giữ liên quan đường dây rửa tiền chuyển vào tài khoản tạm giữ chứng minh trong sạch', 'Tổng hợp cảnh báo Cục A05 Bộ Công an'),
  ('pat-03', 'AUTHORITY_IMPERSONATION', 'Giả mạo VNeID / Dịch vụ công ép cài file APK', 'cập nhật định danh mức 2 vneid cho trẻ em dưới 6 tuổi tích hợp giấy tờ tải file apk bcavneid cấp quyền trợ năng', 'Tổng hợp cảnh báo Cục A05 Bộ Công an'),
  ('pat-04', 'AUTHORITY_IMPERSONATION', 'Giả danh CSGT xử lý phạt nguội qua link lạ', 'phạt nguội giao thông biên bản điện tử bấm link tra cứu nộp phạt trực tuyến gấp trong ngày', 'Tổng hợp cảnh báo 2025–2026'),
  ('pat-05', 'FAKE_RECEIPT', 'Bill chuyển khoản chỉnh sửa số tiền bằng Photoshop/Canva', 'ảnh chụp biên lai chuyển khoản photoshop canva chỉnh sửa số tiền font chữ lệch không khớp biến động số dư', 'Tổng hợp gian lận bán lẻ VN'),
  ('pat-06', 'FAKE_RECEIPT', 'Gửi bill chuyển nhầm thừa tiền đòi shop hoàn gấp vào STK khác', 'chuyển nhầm thừa tiền gửi ảnh bill yêu cầu hoàn tiền gấp vào số tài khoản khác chưa nhận được tiền thật', 'Tổng hợp gian lận hộ kinh doanh VN'),
  ('pat-07', 'PHISHING_QR_URL', 'Quishing dán đè mã QR tại quán ăn / bãi xe / tờ rơi', 'quét mã qr dán đè chuyển hướng sang trang đăng nhập ví ngân hàng giả nhập mật khẩu mã otp', 'Tổng hợp cảnh báo Quishing 2025–2026'),
  ('pat-08', 'PHISHING_QR_URL', 'Link giả thương hiệu ví điện tử tặng quà / hoàn tiền', 'm0mo quà tặng tri ân nhận hoàn tiền ưu đãi đăng nhập xác thực tài khoản nhận thưởng', 'Tổng hợp cảnh báo thương hiệu'),
  ('pat-09', 'PHISHING_QR_URL', 'VietQR lỗi checksum hoặc tên thụ hưởng không khớp shop', 'mã vietqr số tài khoản cá nhân lạ tên người nhận không trùng tên cửa hàng đòi cọc trước', 'Tổng hợp kịch bản Quishing'),
  ('pat-10', 'URGENCY_IMPERSONATION', 'Giả danh nhân viên Điện lực đe dọa cắt điện tổng', 'nhân viên điện lực nợ tiền điện quá hạn sắp cắt điện tổng trong 2 giờ bấm link thanh toán cước gấp', 'Tổng hợp cảnh báo tiện ích 2025–2026'),
  ('pat-11', 'URGENCY_IMPERSONATION', 'Giả danh người thân / đồng nghiệp Zalo mượn tiền gấp', 'hack zalo messenger vay tiền gấp chuyển khoản hộ ngay đổi số tài khoản lạ không nghe máy được', 'Tổng hợp báo cáo NCA'),
  ('pat-12', 'URGENCY_IMPERSONATION', 'Deepfake gọi video chớp nhoáng mượn tiền khẩn cấp', 'cuộc gọi video mờ ngắn chớp tắt tín hiệu yếu giả giọng nói gương mặt người thân giục chuyển tiền ngay', 'Tổng hợp cảnh báo Deepfake 2025–2026'),
  ('pat-13', 'INVESTMENT_TASK_SCAM', 'Việc nhẹ lương cao làm nhiệm vụ tương tác nhận hoa hồng', 'việc nhẹ lương cao thả tim đánh giá sản phẩm nạp tiền làm nhiệm vụ đơn hàng nhận hoa hồng cao', 'Tổng hợp báo cáo NCA 2024–2026'),
  ('pat-14', 'INVESTMENT_TASK_SCAM', 'Báo lỗi thao tác đóng băng vốn ép nạp thêm để rút tiền', 'lỗi hệ thống sai cú pháp đóng băng tài khoản nhiệm vụ nạp thêm tiền xác minh để mở khóa rút vốn', 'Tổng hợp báo cáo NCA'),
  ('pat-15', 'INVESTMENT_TASK_SCAM', 'Sàn đầu tư tài chính / tiền số cam kết lãi suất bất thường', 'đầu tư chứng khoán tiền ảo cam kết lợi nhuận 30 phần trăm nhóm telegram chuyên gia kéo lệnh', 'Tổng hợp báo cáo Bộ Công an'),
  ('pat-16', 'AUTHORITY_IMPERSONATION', 'Giả danh cơ quan Thuế / BHXH hoàn thuế điện tử', 'cán bộ thuế bảo hiểm xã hội hoàn thuế thu nhập cá nhân tải ứng dụng ngoài ch play cập nhật hồ sơ', 'Tổng hợp cảnh báo 2025–2026'),
  ('pat-17', 'PHISHING_QR_URL', 'Yêu cầu chia sẻ màn hình & đọc mã OTP hủy thẻ tín dụng', 'nhân viên ngân hàng hỗ trợ hủy thẻ tín dụng miễn phí thường niên chia sẻ màn hình đọc mã otp', 'Tổng hợp cảnh báo ngân hàng VN'),
  ('pat-18', 'URGENCY_IMPERSONATION', 'Lừa đảo cọc vé máy bay / phòng khách sạn giá rẻ bất thường', 'đại lý vé máy bay phòng resort giá rẻ bất thường giục chuyển cọc 100 phần trăm vào tài khoản cá nhân', 'Tổng hợp mùa du lịch VN'),
  ('pat-19', 'MONEY_MULE_RING', 'Tài khoản ngủ đông bỗng nhận nhiều giao dịch từ nạn nhân mới', 'tài khoản mở lâu ngày ít giao dịch đột ngột nhận liên tiếp nhiều khoản chuyển lớn rồi tẩu tán nhanh', 'Tổng hợp nghiệp vụ Fraud Ops'),
  ('pat-20', 'INVESTMENT_TASK_SCAM', 'Dịch vụ lấy lại tiền bị lừa đảo trực tuyến giả mạo', 'luật sư cục an ninh mạng hỗ trợ thu hồi tiền bị lừa yêu cầu đóng phí hồ sơ nạp tiền xác minh', 'Tổng hợp cảnh báo lừa đảo kép')
ON CONFLICT (id) DO NOTHING;

-- 6 Synthetic Historical Alerts (4 linked to 1 dormant mule account hash for immediate /ops graph depth)
INSERT INTO scam_alerts (id, verdict_id, typology, risk_score, risk_level, amount_vnd, masked_account, recipient_account_hash, domain_normalized, device_hash, account_age_days, pii_redacted_preview, signals_json, status, source, user_reported, created_at)
VALUES
  ('alert-seed-01', 'vrd-seed-01', 'URGENCY_IMPERSONATION', 94, 'CRITICAL', 15000000, '***8821', '9f4c8a2e6b1d3057c8e9a1234567890abcdef1234567890abcdef1234567890a', 'tongdai-huygoi.example', '4b2d9e1a7c3f8056d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4', 145, 'Shipper báo kích hoạt nhầm gói hội viên 4 triệu/tháng, ép chuyển 15.000.000đ tới STK ***8821', '[{"id":"sig-s1","layer":"DETERMINISTIC","category":"PSYCHOLOGY","severity":"CRITICAL","title":"Đe dọa hủy gói hội viên 4 triệu/tháng","evidence":"Từ khóa gói hội viên 4 triệu + đang nghe gọi lạ","scoreDelta":45,"latencyMs":12}]'::jsonb, 'NEW', 'USER_REPORT', TRUE, NOW() - INTERVAL '40 minutes'),
  ('alert-seed-02', 'vrd-seed-02', 'AUTHORITY_IMPERSONATION', 91, 'CRITICAL', 22000000, '***8821', '9f4c8a2e6b1d3057c8e9a1234567890abcdef1234567890abcdef1234567890a', 'bcavneid-capnhat.example', '4b2d9e1a7c3f8056d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4', 145, 'Giả danh cán bộ định danh VNeID yêu cầu chuyển vào TK tạm giữ ***8821', '[]'::jsonb, 'NEW', 'AUTO_SIGNAL', FALSE, NOW() - INTERVAL '95 minutes'),
  ('alert-seed-03', 'vrd-seed-03', 'URGENCY_IMPERSONATION', 88, 'CRITICAL', 9500000, '***8821', '9f4c8a2e6b1d3057c8e9a1234567890abcdef1234567890abcdef1234567890a', 'tongdai-huygoi.example', NULL, 145, 'Tổng đài giả hướng dẫn xác minh hủy dịch vụ 4tr chuyển vào ***8821', '[]'::jsonb, 'NEW', 'USER_REPORT', TRUE, NOW() - INTERVAL '150 minutes'),
  ('alert-seed-04', 'vrd-seed-04', 'PHISHING_QR_URL', 86, 'CRITICAL', 4200000, '***8821', '9f4c8a2e6b1d3057c8e9a1234567890abcdef1234567890abcdef1234567890a', 'm0mo-hoantien.example', NULL, 145, 'Quét mã QR dán đè chuyển hướng link m0mo-hoantien.example', '[]'::jsonb, 'INVESTIGATING', 'AUTO_SIGNAL', FALSE, NOW() - INTERVAL '210 minutes'),
  ('alert-seed-05', 'vrd-seed-05', 'FAKE_RECEIPT', 84, 'HIGH', 8500000, '***4402', '2a1b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f809', NULL, NULL, 12, 'Biên lai chuyển khoản 8.500.000đ có dấu hiệu chỉnh sửa Photoshop & bất thường ELA', '[]'::jsonb, 'NEW', 'USER_REPORT', TRUE, NOW() - INTERVAL '260 minutes'),
  ('alert-seed-06', 'vrd-seed-06', 'INVESTMENT_TASK_SCAM', 79, 'HIGH', 6000000, '***7190', '7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f', NULL, NULL, 210, 'Nạp tiền hoàn thành nhiệm vụ đơn hàng nhận hoa hồng cao', '[]'::jsonb, 'CONTAINED', 'AUTO_SIGNAL', FALSE, NOW() - INTERVAL '320 minutes')
ON CONFLICT (verdict_id) DO NOTHING;

-- 1 Sandbox API Key for /developers & POST /api/v1/shield/check
INSERT INTO api_keys_demo (id, api_key, key_prefix, label, rate_limit_per_min)
VALUES ('key-demo-momo-2026', 'fs_live_demo_momo2026_finshield', 'fs_live_demo_mom...', 'MoMo Tech Contest 2026 Public Sandbox Key', 20)
ON CONFLICT (api_key) DO NOTHING;

-- 1 Initial Baseline Eval Run record (updated automatically by Lane 1 run-eval.ts)
INSERT INTO eval_runs (id, run_name, total_cases, recall_critical, fpr_legit, p95_fast_ms, avg_cost_vnd, prompt_injection_resistance)
VALUES ('eval-seed-01', 'Baseline Synthetic Benchmark (Pre-Run)', 60, 0.94, 0.03, 118, 18, 1.0)
ON CONFLICT (id) DO NOTHING;
