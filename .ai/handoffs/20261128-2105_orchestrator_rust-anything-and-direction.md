# Handoff — T-045 Thử rust-anything + tư vấn hướng đi (`28/11 21:05`)

- **Từ:** Claude (Opus 5.5) — Orchestrator · **Nhánh:** `main` (chỉ docs) + `exp/rust-anything @ d111427` (worktree `.worktrees/rust-anything`, chưa merge, chưa push).
- **Production:** không đổi — `dpl_ByagQuCzxx5tqmx2W7ec7W5EhrLk` @ `d03af16`.
- **Report:** [rust-anything-and-direction](../reports/20261128-2105_orchestrator_rust-anything-and-direction.md) · thay cho [plain-story-trust](./20261128-2015_orchestrator_plain-story-trust.md).

## 1. Trạng thái
- `decodeQrFromImageBase64` đã port sang Rust bằng rust-anything: **gate PASS, 229/229 ca, 1,8× nhanh hơn**. **Chưa `enable`** — code TS vẫn là bản chạy; không đưa vào bản nộp.
- Đề thi đọc lại `28/11`: `exam.json` không đổi; BGK trên web **11 người**; trọng số tiêu chí **không công bố**. Đã sửa `docs/contest/OFFICIAL_BRIEF.md` §6, `docs/contest/TOPIC_DEEP_ANALYSIS.md`, `PRODUCT.md`, lưu bản `content.vi.json` mới.
- Tư vấn (report §3): giữ sản phẩm, thêm **quét QR bằng camera** + **trợ lý "Tôi vừa bị lừa"**, tối đa 1 cảnh 3D ở `/story`, ưu tiên video/slide. Chờ Team Lead quyết.

## 2. Việc tiếp theo
1. **Team Lead:** chọn hướng (report §3). Nếu đồng ý: mở `T-046` (quét QR camera) và `T-047` (trợ lý sau khi bị lừa) — xong trước `30/11`, rồi `T-016` smoke + Freeze `01/12`.
2. Các việc cũ không đổi: tour `/ops`, `T-016`, `T-021`, `T-017`..`T-019`, `T-022`, `T-023`.
3. Nhánh `exp/rust-anything`: giữ nguyên, **không merge trước `03/12`**. Muốn bật sau cuộc thi: `rust-anything fuzz`, build Linux (CI do `rust-anything package` tạo), rồi `rust-anything enable`.

## 3. Lưu ý — build Rust trên máy này
- Máy có VS 18 Community + MSVC nhưng **thiếu Windows SDK** → toolchain MSVC không link được (`kernel32.lib`). Cách bền: cài "Windows 11 SDK" trong Visual Studio Installer (cần admin).
- Cách đang dùng (GNU), chạy trong Git Bash từ thư mục crate:
  ```sh
  export RUSTUP_TOOLCHAIN=stable-x86_64-pc-windows-gnu
  export LIBNODE_PATH=<thư mục có libnode.dll + libnode.dll.a>   # libnode.dll = bản sao node.exe; libnode.dll.a = import lib các hàm napi_* trỏ tới node.exe
  export PATH="<thư mục có dlltool.exe = bản sao llvm-ar.exe>:$HOME/.cargo/bin:$HOME/.rustup/toolchains/stable-x86_64-pc-windows-gnu/lib/rustlib/x86_64-pc-windows-gnu/bin/self-contained:$PATH"
  rust-anything build . && rust-anything gate .
  ```
  Tạo import lib: `llvm-readobj --coff-exports node.exe` → lọc `napi_*`/`node_api_*` → file `.def` (`LIBRARY node.exe`) → `dlltool -d node.def -D node.exe -l libnode.dll.a -m i386:x86-64`. Các file tạm này nằm trong scratchpad phiên, có thể đã bị xoá.
- `Cargo.toml` của crate tắt `dyn-symbols` của napi (`default-features = false, features = ["napi4", "async"]`) để link thẳng vào node.exe trên GNU.
- `record`/`bench` cần `--node-arg=--import=<file URL tới node_modules/tsx/dist/loader.mjs>` và `TSX_TSCONFIG_PATH=<worktree>/tsconfig.json` (alias `@/` và import JSON).
- `npm run eval` ghi đè `docs/research/EVAL_RESULTS.md`; trong worktree đã khôi phục bản commit.
