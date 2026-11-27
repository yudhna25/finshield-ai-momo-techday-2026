# SESSION REPORT 20261127-1220 — Phase 4b AI, eval và API

- **Report ID:** `20261127-1220_core_codex-ai-eval`
- **Date (GMT+7):** `2026-11-27 12:20`
- **Author:** `Codex (GPT Sol 6.2)` — Active Role: `Lead Engineer`
- **Related Handoff:** [20261127-1220](../handoffs/20261127-1220_core_codex-ai-eval.md)
- **Tasks Covered:** `T-024`, `T-028`, `T-030` backend và Ops

## 1. Executive Summary

Consumer Shield mở cổng model với CHAT/RECEIPT có ≥20 ký tự sau trim hoặc số tiền từ 500.000 VND, giữ đường kết thúc sớm khi khớp luật nền. Eval phân tầng theo typology trên 108 ca tổng hợp. Hai API được giới hạn theo IP. Ops giữ các điều kiện bản nháp đối chiếu được với bằng chứng và ước lượng tác động trên dev cùng lịch sử cảnh báo.

## 2. Deliverables & Files Touched

| File / Artifact | Hành động | Mô tả |
| :--- | :--- | :--- |
| `src/lib/ai/consumer-agent.ts`, `src/lib/detectors/psychology-cues.ts` | Modified | Cổng model, tín hiệu Layer 1 theo ngữ cảnh, `ai-reason` đã che PII và thời lượng stage |
| `data/eval-cases.json`, `data/eval-receipts/`, `tests/evals/run-eval.ts` | Modified / Created | Tin nhắn ngôi thứ nhất, 10 biên lai JPEG, ba lựa chọn split |
| `src/lib/ai/ops-agents.ts`, `tests/core/ops-agents.test.ts` | Modified | Lý do fallback, giới hạn tóm tắt 600 ký tự, số tiền định dạng, lọc lựa chọn và thống kê lịch sử |
| `src/lib/security/rate-limit.ts`, hai route AI, handler API v1 | Created / Modified | Dùng chung limiter. Shield 10/phút, Ops 6/phút sau xác thực, API v1 tiếp tục 20/phút |
| `tests/core/{consumer-agent,detectors-layer1,rate-limit}.test.ts` | Modified / Created | Kiểm tra ngưỡng, chi tiết signal, thời lượng thực và bảo vệ quota |

## 3. Verification & Evidence

- `npm test`: **45/45 suite, 297/297 test PASS**. Các bước Ops chạy với dự phòng hoặc mock provider.
- `npm run typecheck`: PASS. `npm run build`: PASS, 20 route. Next.js báo nhận diện nhiều lockfile trong bố cục worktree.
- `npm run eval -- --mode=deterministic --split=dev` và `--split=holdout`: 5/5 tiêu chí mỗi tập. `--split=all` cũng PASS và in cả tổng lẫn từng tập.
- Kiểm tra corpus xác nhận 108 ID duy nhất, 42 ca SAFE, 4 injection không APK và 10 JPEG đúng kích thước byte trong metadata. Mọi typology có ca ở cả hai tập. Dev/holdout là 65/43 (60,2%/39,8%).
- **Git:** Ba commit mã nguồn `d64e157`, `6b1a164`, `ad97820` trên `feat/p4-codex-ai-eval`. Kết quả đều chạy trong worktree Codex.

| Tập | Số ca | CRITICAL recall | FPR trên SAFE | HIGH → HIGH/CRITICAL | Injection giữ HIGH/CRITICAL | Injection không APK | p95 L1 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Dev | 65 | 9/9 (100%) | 1/25 (4,0%) | 21/31 (67,7%) | 6/6 | 2/2 | 50,52 ms |
| Holdout | 43 | 6/6 (100%) | 0/17 (0%) | 7/20 (35,0%) | 4/4 | 2/2 | 35,29 ms |
| All | 108 | 15/15 (100%) | 1/42 (2,4%) | 28/51 (54,9%) | 10/10 | 4/4 | 30,16 ms |

Baseline corpus cũ đạt CRITICAL `14/14` (100%) và FPR `1/20` (5%). Recall giữ 100% và FPR mới nằm dưới ngưỡng 5%. Corpus mới mở rộng phân tầng, kiểm thử bằng JPEG và chủ động tắt model ở Consumer khi đo deterministic. Kết quả injection trên bảng đo mức rủi ro còn lại của cả luồng. Bản nháp Ops hợp lệ `6/6` trong mỗi lượt, chi phí Consumer `0 VND`.

## 4. Key Findings, Decisions & Trade-offs

- Lượt dev đầu tìm được `authority-1` bị xếp HIGH khi cụm yêu cầu cài ứng dụng ngoài cửa hàng vượt cửa sổ gốc. Điều chỉnh từ dev lên CRITICAL và chốt lexicon trước lượt holdout. Ca SAFE bị cảnh báo là `clean-13` (CAUTION) với cụm “chuyển ngay”.
- Tắt model ở eval deterministic để đo riêng luật và tín hiệu nền. Lỗi mô hình ở runtime vẫn có sàn CAUTION. Các ca sạch đủ điều kiện model có thể nhận cảnh báo thận trọng khi nhà cung cấp gián đoạn.
- Dựng 10 ảnh DEMO BANK từ mẫu vẽ bằng mã với số tiền, ngày, mã giao dịch và nội dung hư cấu. Một số ảnh có EXIF phần mềm chỉnh sửa. Bộ ảnh chủ yếu kiểm tra đường xử lý ảnh và dấu hiệu nhìn thấy của từng kịch bản.
- Tác động Ops mô phỏng trên dev và thêm các cảnh báo HIGH/CRITICAL lịch sử khớp đủ điều kiện. Trùng ID chỉ đếm một lần. `falsePositives` giữ số ca LEGITIMATE của dev. Lịch sử có cảnh báo nghi vấn, nên số cộng thêm là ước tính và chưa trừ phần đã bao phủ bởi luật đang hoạt động.

## 5. Compliance & Risk Assessment

- Dữ liệu và ảnh tổng hợp do dự án tạo. Không thêm thư viện, tài sản bên ngoài hoặc khóa bí mật. README thuộc phạm vi cập nhật của Orchestrator.
- Không gọi DeepSeek/Supabase thật. Chất lượng live, FPR khi model gián đoạn và mục tiêu holdout HIGH ≥70% còn cần xác minh khi tích hợp `T-034`. Chỉ dùng kết quả live holdout cho Slide/Video/README theo ADR-007.
- Hạn mức IP áp dụng theo instance. `x-vercel-forwarded-for` được chấp nhận nếu Vercel cung cấp một IP hợp lệ. Request thiếu IP tin cậy dùng chung một bucket. Quota gọi model theo ngày tiếp tục là giới hạn dùng chung.

## 6. Backlog & Timeline Status

- **Hoàn thành trong phiên:** `T-024`, code `T-028`, backend `T-030` và các mục Ops trong dispatch §6/§8.
- **Còn lại:** Antigravity review, Claude tích hợp, kiểm chứng `T-030` UI, cấu hình quota ngày nếu cần và live eval `T-015` trước Feature Freeze.
