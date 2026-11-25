# MoMo Tech Contest 2026 — Project Workspace

> **Chủ đề:** *Imagine The Future Workspace (Human Centered. AI Powered)*  
> **Trạng thái hiện tại:** Phase 0 hoàn tất (Khởi tạo workspace đa-agent & phân tích đề thi) -> Chuẩn bị bước vào Phase 1 (Nghiên cứu sâu & chọn hướng giải pháp).

---

## 1. Tổng quan sản phẩm & Link dùng thử trực tuyến

- **Tên sản phẩm:** `[CHƯA CHỐT — sẽ cập nhật sau ADR-001]`
- **Chủ đề dự thi:** `[Trợ lý AI / An ninh mạng / Chống lừa đảo — cập nhật sau ADR-001]`
- **Đối tượng người dùng mục tiêu:** `[Cập nhật sau ADR-001]`
- **Link sản phẩm trực tuyến (Live URL):** `[Sẽ deploy và kiểm thử trước 02/12/2026]`
- **Tài khoản dùng thử (nếu có):** `[Ưu tiên chế độ 1-click Demo Sandbox cho BGK]`

---

## 2. Kiến trúc & Công nghệ sử dụng

- **Trạng thái:** Đang ở giai đoạn phân tích đề bài và lựa chọn hướng giải pháp (Phase 1).
- Tài liệu điều phối đa-agent xem tại [AGENTS.md](./AGENTS.md) và [.ai/STATE.md](./.ai/STATE.md).
- Phân tích đề thi chi tiết xem tại [docs/contest/TOPIC_DEEP_ANALYSIS.md](./docs/contest/TOPIC_DEEP_ANALYSIS.md).

---

## 3. Hướng dẫn cài đặt & chạy cục bộ (How to Run)

```bash
# Sẽ được hoàn thiện ngay sau khi chốt tech stack (ADR-002) và scaffold src/
```

---

## 4. Khai báo Tài sản có sẵn (Pre-existing Assets — Điều 12.5, 28.1 & 31.7 Thể lệ)

> **Lưu ý tuân thủ:** Mọi tài sản có sẵn (mã nguồn nền, bộ dữ liệu công khai, template UI, icon pack...) dùng để xây dựng sản phẩm PHẢI được liệt kê trung thực tại đây. Phần không liệt kê được suy đoán là tạo ra trong thời gian cuộc thi.

| Tên tài sản | Nguồn / Tác giả | Giấy phép | Phạm vi sử dụng trong dự án |
| :--- | :--- | :--- | :--- |
| Chưa sử dụng tài sản có sẵn ngoài các thư viện chuẩn sẽ khai báo bên dưới | — | — | — |

---

## 5. Thư viện mã nguồn mở & Công cụ nền tảng (Điều 28.3 Thể lệ)

| Thư viện / Framework | Phiên bản | Giấy phép | Mục đích sử dụng |
| :--- | :--- | :--- | :--- |
| *(Sẽ cập nhật liên tục ngay khi cài đặt package trong Phase 2–3)* | — | — | — |

---

## 6. Khai báo Công cụ & Mô hình AI đã sử dụng (Điều 28.4 Thể lệ)

### 6.1. Công cụ AI hỗ trợ phát triển (Development AI Agents)
| Công cụ / Mô hình AI | Vai trò trong quy trình phát triển | Ghi chú |
| :--- | :--- | :--- |
| Claude (`Opus 5.5`, `medium–xhigh`) | Orchestrator (hỗ trợ lập kế hoạch, điều phối) | Đang tạm nghỉ do hết usage từ 25/11 |
| Codex (`GPT Sol 6.2`, `xhigh`) | Lead Engineer (kiến trúc, AI pipeline, evals, review) | — |
| Antigravity (`Gemini 4 Neon`, `xhigh`) | Lead Developer & Acting Orchestrator | Khởi tạo workspace & phân tích đề 25/11 |
| Gemini 4 Hydrogen (`xhigh`) | Code Worker & Researcher | Nghiên cứu & viết code theo spec |

### 6.2. Mô hình / Dịch vụ AI lõi trong sản phẩm (Runtime Product AI)
| Mô hình / Dịch vụ AI | Nhà cung cấp | Vai trò trong sản phẩm | Ghi chú tuân thủ |
| :--- | :--- | :--- | :--- |
| *(Cập nhật sau khi chốt ADR-002 & ADR-003)* | — | — | — |

---

## 7. Nguồn dữ liệu, Phạm vi sử dụng & Căn cứ pháp lý (Điều 12.4 Thể lệ & FAQ)

> **Lưu ý tuân thủ:** BTC không cung cấp API/SDK/Sandbox của MoMo. Mọi dữ liệu mô phỏng hoặc dữ liệu công khai phải ghi rõ nguồn, phạm vi sử dụng và căn cứ được phép sử dụng.

| Tên bộ dữ liệu | Nguồn gốc | Phạm vi sử dụng | Căn cứ được phép sử dụng |
| :--- | :--- | :--- | :--- |
| *(Cập nhật ngay khi tạo synthetic dataset hoặc dùng dataset công khai trong Phase 2–3)* | — | — | — |
