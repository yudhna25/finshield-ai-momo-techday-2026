# TEAM_WORKFLOW.md — Quy trình Phối hợp 3 Thành viên × 4 AI Agents (Zero-Collision)

> **Mục tiêu:** Bảo đảm **3 thành viên (M1, M2, M3)** và **4 AI Agents (Claude, Codex, Antigravity, Gemini 4 Hydrogen)** làm việc song song liên tục từ `25/11` đến `03/12/2026` trên cùng một **Private GitHub Repository** mà **KHÔNG đè file, KHÔNG xung đột Git, KHÔNG giẫm chân lên nhau**.

---

## 1. Nguyên tắc Vàng: Contract-First + 3 Swimlanes Độc lập

Toàn bộ codebase và tài liệu được chia thành **1 Tầng Hợp đồng Dùng chung (`Shared Contract`)** và **3 Đường bơi Độc lập (`Swimlanes`)**.

| Thành phần | Người sở hữu chính | AI Agent khuyến nghị | Thư mục / File độc quyền chỉnh sửa (Exclusive Write Scope) | Nhánh Git (`Branch`) |
| :--- | :--- | :--- | :--- | :--- |
| **Shared Contract** | Cả đội chốt trước; **M1** hoặc **Acting Orch** merge | `Codex` / `Antigravity` | `src/shared/`, `supabase/migrations/`, `package.json`, `tsconfig.json`, `vercel.json` | `feat/shared-*` *(Khóa sớm trước khi code song song)* |
| **Lane 1: AI & Security Core** | **Thành viên 1 (M1)** | `Codex` (`Lead Eng`) + `Hydrogen` (`Worker/Researcher`) | `src/lib/ai/`, `src/lib/detectors/`, `src/lib/policy/`, `src/lib/graph/`, `data/`, `tests/evals/`, `docs/research/R01*`, `docs/research/R02*` | `feat/core-*` |
| **Lane 2: Consumer Shield (Hướng A)** | **Thành viên 2 (M2)** | `Antigravity` (`Lead Dev`) + `Hydrogen` (`Worker`) | `src/app/(consumer)/`, `src/components/consumer/`, `src/components/shield/`, `src/app/api/shield/`, `deliverables/product-guide/` | `feat/consumer-*` |
| **Lane 3: Ops Workspace & Storytelling (Hướng B)** | **Thành viên 3 (M3)** | `Antigravity` / `Codex` + `Hydrogen` (`Worker`) | `src/app/(workspace)/`, `src/components/workspace/`, `src/components/simulator/`, `src/app/api/workspace/`, `src/lib/db/`, `deliverables/pitch-deck/`, `deliverables/demo-video/` | `feat/workspace-*` |

> **Quy tắc bất di bất dịch:**
> - Thành viên thuộc **Lane X** tuyệt đối **không sửa trực tiếp** file nằm trong phạm vi độc quyền của **Lane Y**.
> - Trong thời gian Lane 1 chưa hoàn tất LLM Engine, **Lane 2 và Lane 3 import dữ liệu giả lập chuẩn xác từ `src/shared/mocks.ts`** (cùng kiểu dữ liệu với `src/shared/types.ts`). Khi Lane 1 xong, chỉ cần bật flag chuyển từ Mock sang Live API — **0 dòng UI phải viết lại!**

---

## 2. Phân chia công việc song song ngay từ Bước Chuẩn bị (25/11 – 26/11)

Thay vì cả 3 người cùng đọc/sửa 1 file spec chung, công việc chuẩn bị (Nghiên cứu, Spec, Plan, Setup) được tách làm 3 phần song song hoàn toàn:

| Giai đoạn chuẩn bị | Thành viên 1 (Lane 1 — Core AI & Security) | Thành viên 2 (Lane 2 — Consumer Shield) | Thành viên 3 (Lane 3 — Ops Workspace & Infra) |
| :--- | :--- | :--- | :--- |
| **1. Nghiên cứu (Research)** | Rà soát `R01` & `R02`: chuẩn hóa 6 kịch bản lừa đảo VN, rule VietQR/URL/bill forensics, ngưỡng đánh giá (Recall/FPR/Latency). | Nghiên cứu UX "Human Centered": luồng Cooling-Off 15s, lời thoại cảnh báo dễ hiểu cho người lớn tuổi/sinh viên, UX Guardian Co-Sign 1-tap. | Nghiên cứu UX Ops Workspace: bố cục bảng cảnh báo, sơ đồ đồ thị dòng tiền (Mule Graph), nút duyệt Policy Rule (Human-in-the-Loop) & 4 kịch bản demo. |
| **2. Viết Spec & Schema** | Soạn `src/shared/types.ts` + Zod schemas + thiết kế tập `60–100` mẫu test (`data/`). | Soạn đặc tả màn hình Consumer (`/` hoặc `/shield`) & luồng API `/api/shield/*`, chuẩn bị ảnh mẫu test (bill giả, đoạn chat). | Soạn đặc tả màn hình Ops (`/workspace`) + luồng API `/api/workspace/*` + 7 bảng Supabase SQL. |
| **3. Hạ tầng & Setup** | Cấu hình Gemini API key (Google AI Studio) & test script chạy eval local. | Chuẩn bị wireframe/copy tiếng Việt cho Giao diện + khung `Product Guide` (1 trang A4). | Tạo **Private GitHub Repo**, kết nối **Vercel** + **Supabase**, cấu hình biến môi trường `.env` trên Vercel. |

---

## 3. Quy trình Làm việc trên Private GitHub (Chống xung đột 100%)

1. **Bảo mật Repo (Điều 28.6 & 31.3 Thể lệ):**
   - Repo trên GitHub/GitLab **BẮT BUỘC đặt chế độ `Private`** từ lúc tạo đến hết ngày `11/12/2026`.
   - Tuyệt đối không commit `.env`, API key Gemini/OpenAI, hay Supabase Service Role Key. Mỗi người copy `.env.example` -> `.env.local` trên máy mình.
2. **Nhánh làm việc & PR nhỏ gọn:**
   - Sau khi khung `src/` được dựng lên `main`, **không push trực tiếp lên `main`**.
   - Mỗi người làm trên nhánh của lane mình (ví dụ: `feat/core-vietqr-parser`, `feat/consumer-upload-ui`, `feat/workspace-graph`).
   - Mỗi PR nên gọn (`< 400` dòng thay đổi), test local pass (`npm run typecheck` / `npm run lint`), rồi merge vào `main` ít nhất `1–2` lần/ngày để không bị lệch nhánh quá xa.
   - Trước khi mở PR, luôn chạy: `git pull --rebase origin main`.
3. **Thay đổi `src/shared/` hoặc `package.json`:**
   - Nếu cần cài thêm thư viện npm hoặc thêm field trong `src/shared/types.ts`, nhắn nhanh cho 2 người còn lại + người phụ trách `Shared Contract` merge PR đó vào `main` trước, sau đó cả 3 pull về.
   - **Nhớ cập nhật ngay mục 5 & mục 6 trong `README.md`** nếu thêm thư viện mã nguồn mở mới hoặc mô hình AI mới!

---

## 4. Phối hợp `.ai/` khi 3 Người cùng dùng nhiều AI Agents Song song

Để 3 máy chạy AI khác nhau (hoặc các phiên nối tiếp nhau) **không bị conflict trên các file điều phối `.ai/`**:

1. **Tách bảng trạng thái theo Lane (`.ai/lanes/`):**
   - Thành viên 1 & AI của họ chỉ cập nhật `.ai/lanes/lane-1-core.md`.
   - Thành viên 2 & AI của họ chỉ cập nhật `.ai/lanes/lane-2-consumer.md`.
   - Thành viên 3 & AI của họ chỉ cập nhật `.ai/lanes/lane-3-workspace.md`.
   - Chỉ `Orchestrator` (hoặc người merge cuối ngày) cập nhật `.ai/STATE.md` tổng hợp từ 3 file lane này.
2. **Đặt tên Handoff & Report chống trùng tên (`YYYYMMDD-HHMM_<lane>_<slug>.md`):**
   - Từ phiên #002 trở đi, **KHÔNG dùng số thứ tự `002`, `003`...** nữa vì 2 thành viên làm song song sẽ đụng số!
   - Dùng chuẩn:
     - `.ai/handoffs/YYYYMMDD-HHMM_<lane>_<slug>.md` (ví dụ: `20261126-1430_core_policy-engine.md`)
     - `.ai/reports/YYYYMMDD-HHMM_<lane>_<slug>.md`
   - Trong phần `From:` của Handoff/Report luôn ghi rõ cả **Human Owner** và **AI Agent**, ví dụ: `M1 + Codex (GPT Sol 6.2)`.
3. **Prompt khởi động nhanh cho AI Agent ở mỗi máy thành viên:**
   > *"Đọc `AGENTS.md`, `docs/architecture/TEAM_WORKFLOW.md`, `.ai/lanes/lane-<X>-*.md`, `.ai/DECISIONS.md` và handoff mới nhất của lane mình. Chỉ sửa các file thuộc quyền sở hữu của Lane `<X>`. Sau khi xong, cập nhật `.ai/lanes/lane-<X>-*.md` và viết Handoff + Report theo định dạng `YYYYMMDD-HHMM_<lane>_<slug>.md`."*
