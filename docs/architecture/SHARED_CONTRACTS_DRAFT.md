# SHARED CONTRACTS DRAFT — Kiến trúc Giao tiếp & Hợp đồng API (`src/shared/`)

> **Mục đích:** Tài liệu này là "bản vẽ giao diện chung" để **Lane 1 (Core AI)**, **Lane 2 (Consumer Shield)** và **Lane 3 (Ops Workspace)** làm việc song song **không chờ đợi nhau**. Sau khi 3 thành viên rà soát, file `src/shared/types.ts` và `src/shared/mocks.ts` sẽ được khóa trên `main` ngay đầu Phase 2.

---

## 1. Domain Models (`src/shared/types.ts` — Bản thiết kế chuẩn)

```ts
export type RiskLevel = 'SAFE' | 'CAUTION' | 'HIGH' | 'CRITICAL';

export type ScamTypology =
  | 'AUTHORITY_IMPERSONATION'   // Giả danh Công an / VNeID / Thuế
  | 'INVESTMENT_TASK_SCAM'      // Việc nhẹ lương cao / Đầu tư ảo
  | 'FAKE_RECEIPT'              // Bill chuyển khoản giả
  | 'PHISHING_QR_URL'           // Mã QR / Link lừa đảo
  | 'URGENCY_IMPERSONATION'     // Giả danh người quen / Shipper
  | 'MONEY_MULE_RING'           // Chùm tài khoản rửa tiền / ATO
  | 'LEGITIMATE';               // Giao dịch hợp lệ

export interface ForensicsSignal {
  id: string;
  layer: 'DETERMINISTIC' | 'RAG_MEMORY' | 'MULTIMODAL_AI' | 'POLICY_ENGINE';
  category: 'VIETQR' | 'URL_DOMAIN' | 'IMAGE_FORENSICS' | 'PSYCHOLOGY_CUE' | 'GRAPH_MULE';
  severity: RiskLevel;
  title: string;
  evidence: string;
  scoreDelta: number; // 0..100
  latencyMs?: number;
}

export interface ScanRequest {
  scenarioId?: string;          // Nếu chạy từ 1-click Demo Preset
  channel: 'TRANSFER' | 'QR_SCAN' | 'CHAT_CHECK' | 'RECEIPT_CHECK';
  amountVnd?: number;
  recipientName?: string;
  recipientAccountMasked?: string;
  bankOrWallet?: string;
  qrPayload?: string;
  url?: string;
  chatText?: string;
  imageBase64?: string;         // Đã nén < 1.5MB ở client
}

export interface RiskVerdict {
  alertId: string;
  riskScore: number;            // 0..100
  riskLevel: RiskLevel;
  typology: ScamTypology;
  headline: string;
  explanationSummary: string;
  recommendedAction: 'PROCEED' | 'COOLING_OFF_15S' | 'REQUIRE_GUARDIAN_COSIGN' | 'BLOCK_RECOMMENDED';
  matchedPolicyIds: string[];
  signals: ForensicsSignal[];
  coolingOffQuestions?: string[];
  piiRedactedPreview?: string;  // Chứng minh PII đã được che trước khi gửi LLM
  telemetry: {
    fastFilterMs: number;
    totalMs: number;
    modelUsed: string;
    estimatedCostVnd: number;
  };
}

export interface GuardianApprovalRequest {
  requestId: string;
  alertId: string;
  senderAlias: string;
  guardianName: string;
  amountVnd: number;
  riskSummary: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED_STOP_TRANSFER';
  shareToken: string;
  createdAt: string;
}

export interface AgentTraceStep {
  stepOrder: number;
  agentName: 'TRIAGE_ROUTER' | 'FORENSICS_AGENT' | 'MULE_GRAPH_AGENT' | 'POLICY_DRAFTER_AGENT';
  status: 'RUNNING' | 'DONE' | 'FAILED';
  summary: string;
  toolCalls: string[];
  durationMs: number;
}

export interface PolicyRuleAST {
  ruleId: string;
  name: string;
  description: string;
  effect: 'WARN' | 'COOLING_OFF' | 'REQUIRE_GUARDIAN' | 'BLOCK';
  conditions: {
    typology?: ScamTypology[];
    minAmountVnd?: number;
    domainPatterns?: string[];
    accountPatterns?: string[];
    keywords?: string[];
  };
  status: 'DRAFT_BY_AI' | 'ACTIVE' | 'REVOKED';
  createdByAgent: boolean;
  approvedByHuman?: string;
  createdAt: string;
}

export interface EntityGraphPayload {
  caseId: string;
  nodes: Array<{
    id: string;
    type: 'VICTIM_SIM' | 'MULE_ACCOUNT' | 'PHISHING_DOMAIN' | 'DEVICE_FP' | 'CAMPAIGN';
    label: string;
    riskScore: number;
  }>;
  edges: Array<{
    source: string;
    target: string;
    relation: 'TRANSFERRED_TO' | 'SHARED_DEVICE' | 'HOSTED_QR' | 'LINKED_CAMPAIGN';
    amountVnd?: number;
  }>;
}
```

---

## 2. API Endpoints & Quyền sở hữu

| Endpoint | Method | Lane sở hữu | Mô tả & Streaming |
| :--- | :-: | :-: | :--- |
| `/api/health` | `GET` | `Shared / L3` | Ping Supabase (`SELECT 1`) + kiểm tra env AI key. Dùng cho **Vercel Daily Cron** chống ngủ DB. |
| `/api/shield/analyze` | `POST` | `Lane 2 + L1` | Nhận `ScanRequest`, chạy Layer 1–4, **stream tiến trình từng tầng (SSE)** rồi trả `RiskVerdict`; nếu `riskScore >= 50` tự tạo bản ghi ẩn danh trong `scam_alerts`. |
| `/api/shield/guardian-request` | `POST` | `Lane 2` | Tạo yêu cầu **Family Guardian Co-Sign** kèm mã xác nhận / link giả lập mở tab thứ 2. |
| `/api/shield/guardian-respond` | `POST` | `Lane 2` | Người thân bấm *"Dừng ngay, đây là lừa đảo"* hoặc *"Xác nhận an toàn"*. |
| `/api/shield/policies/active` | `GET` | `Lane 2` | Lấy danh sách `PolicyRuleAST` đang `ACTIVE` (kèm Realtime listener trên client). |
| `/api/workspace/alerts` | `GET` | `Lane 3` | Danh sách cảnh báo & chiến dịch đang gom cụm cho bảng Ops. |
| `/api/workspace/investigate` | `POST` | `Lane 3 + L1` | Chạy **3-Agent Investigation Pipeline** (stream `AgentTraceStep[]`), trả `EntityGraphPayload` + bản nháp `PolicyRuleAST` (`DRAFT_BY_AI`). |
| `/api/workspace/policies/approve` | `POST` | `Lane 3` | **Human-in-the-Loop Gate:** Chuyên viên bấm duyệt luật -> chuyển `ACTIVE` -> Supabase Realtime phát về Consumer Shield! |
| `/api/workspace/simulate` | `POST` | `Lane 3 + L1` | Bơm kịch bản tấn công/gian lận mô phỏng (ATO, Mule Ring, Brand Phishing Wave, Fake Bill Wave) vào Workspace cho BGK test. |

---

## 3. Lược đồ Cơ sở Dữ liệu Supabase (7 Bảng Cốt lõi)

1. `scam_alerts` *(Realtime enabled)*: `id`, `typology`, `risk_score`, `risk_level`, `amount_vnd`, `masked_target`, `signals_json`, `status` (`NEW` | `INVESTIGATING` | `CONTAINED`), `created_at`.
2. `guardian_requests` *(Realtime enabled)*: `id`, `alert_id`, `sender_alias`, `guardian_name`, `amount_vnd`, `status`, `share_token`, `created_at`, `responded_at`.
3. `investigation_cases`: `id`, `alert_id`, `campaign_name`, `agent_traces_json`, `graph_json`, `draft_policy_id`, `analyst_notes`, `created_at`.
4. `policy_rules` *(Realtime enabled)*: `id`, `name`, `description`, `effect`, `conditions_json`, `status`, `created_by_agent`, `approved_by_human`, `created_at`.
5. `scam_patterns_kb` (`pgvector` `vector(768)`): `id`, `typology`, `title`, `pattern_text`, `embedding`, `source_note`.
6. `eval_runs`: `id`, `run_name`, `total_cases`, `recall_critical`, `fpr_legit`, `p95_fast_ms`, `avg_cost_vnd`, `details_json`, `created_at`.
7. `audit_logs`: `id`, `actor` (`CONSUMER` | `AI_AGENT` | `HUMAN_ANALYST`), `action`, `target_id`, `metadata_json`, `created_at`.

---

## 4. Bốn (04) Kịch bản Demo "3 Phút BGK" (1-Click Closed Loop)

1. **Kịch bản 1 (The Closed-Loop Hero — Giả danh Công an / VNeID + Chùm Mule):**
   - *Bước 1 (Consumer):* BGK bấm nút thử kịch bản *"Cuộc gọi giả danh Công an ép chuyển 15 triệu"*. Layer 1 phát hiện ép giữ bí mật + khẩn cấp, AI phân tích ảnh chat, bật **Cooling-Off 15s** + **Guardian Co-Sign** (mở tab/modal Người thân bấm Dừng kịp thời!).
   - *Bước 2 (Ops Workspace):* Cảnh báo ẩn danh lập tức nổi lên màn hình `/workspace`. Chuyên viên bấm **Investigate with 3 Agents** -> lộ ra 1 tài khoản mule đang nhận tiền từ 4 nạn nhân khác qua **Entity Graph**.
   - *Bước 3 (Closed Loop):* Policy Agent soạn sẵn luật `RULE-VNEID-MULE-01`. Chuyên viên bấm **Approve & Broadcast** -> Consumer Shield bên tab kia lập tức hiển thị lá chắn mới được kích hoạt!
2. **Kịch bản 2 (Fake Receipt Forensics — Bill Chuyển khoản Giả):**
   - Upload hoặc chọn mẫu *"Bill chuyển khoản 8.500.000đ bị sửa số"* -> Layer 1 chỉ ra vùng bất thường pixel/metadata + AI giải thích sai lệch font/mã giao dịch -> Cảnh báo `CRITICAL`.
3. **Kịch bản 3 (QR / Phishing Link Trap — Hoán đổi QR & Domain giả):**
   - Chọn mẫu *"QR giả hoàn tiền / link `m0mo-quatang[.]example`"* -> VietQR EMVCo parser giải mã tên thật người nhận không khớp nội dung quảng cáo + URL homograph scorer đánh dấu đỏ.
4. **Kịch bản 4 (Giao dịch Sạch — Chứng minh False-Positive Thấp):**
   - Chọn mẫu *"Chuyển 250.000đ trả tiền ăn trưa cho bạn / mua sách hợp lệ"* -> Layer 1 chạy `< 200ms` cho qua `SAFE` mượt mà, không gây ức chế người dùng.
