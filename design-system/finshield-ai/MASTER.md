# FinShield AI — World-Class Design System (`MASTER.md`)

> ⚠️ **ĐÃ LỖI THỜI (`28/11/2026`):** tài liệu này mô tả giao diện ZEN Kaiz (`ADR-006`), đã được thay bằng ngôn ngữ *"Bằng chứng nổi khối"* (`ADR-009`). Chuẩn hiện hành: [`DESIGN.md`](../../DESIGN.md). Giữ lại chỉ để tra lịch sử.

> **Version:** `2.0 (ADR-006 — ZEN Kaiz Architecture × International Fintech Benchmark)`  
> **Project:** FinShield AI — MoMo Tech Contest 2026 (*Imagine The Future Workspace: Human Centered. AI Powered*)  
> **Design Intelligence:** Synthesized via **UI/UX Pro Max** + **ZEN Kaiz Design System (`Designathon 2026 · v1.0`)** token architecture + Global Fintech Benchmarks (**Revolut, Monzo, Wise, Mercury, Linear, Stripe Radar, Sardine, Chainalysis, Norton Genie**).  
> **Usage Rule:** Read this `MASTER.md` first, then read `design-system/finshield-ai/pages/<surface>.md` for surface-specific overrides (`consumer.md`, `guardian.md`, `ops.md`, `developers.md`).

---

## 1. Visual Philosophy & Architectural Principles

1. **Architectural Neutral-First, Surgical Brand Voltage:**
   - Kill muddy blue-slate darks (`#0F172A`) and generic Tailwind flat boxes.
   - Anchor surfaces on pure **ZEN Kaiz Architectural Stone Light** (`#F7F7F7` canvas / `#FFFFFF` elevated cards / `#0D0D0D` ink) and **ZEN Kaiz Carbon Obsidian Dark** (`#111111` canvas / `#191919` elevated cards / `#242424e6` glass popovers / `#F5F5F5` ink) separated by razor-thin hairline borders (`rgba(1,1,1,0.08)` light / `rgba(253,253,253,0.10)` dark).
   - Reserve **Surgical Magenta (`#D82D8B` Light / `#F263CA` Dark)** strictly for FinShield × MoMo identity voltage (primary consumer scan CTA, brand pulse, AI focus beams, matched Ops policy highlights). Never flood surfaces with pink/purple gradients — keep strict visual separation from **Vermilion Danger (`#E5532E` / `#FB6743`)**, **Warning Amber (`#D97706` / `#FFC759`)**, and **Emerald Shield (`#059669` / `#3FAB53`)**.
2. **Dual-Surface Defaults + Seamless Light/Dark Token Switching:**
   - Route defaults: `/` (`light`), `/guardian/[token]` (`light` — **permanently locked high-contrast AAA** for elderly/family legibility), `/ops` (`dark`), `/developers` (`dark`).
   - Users & Judges can toggle `data-theme="light" | "dark"` smoothly in the Top Bar on `/`, `/ops`, and `/developers` (persisted per-surface in `sessionStorage` so each surface remembers overrides without breaking defaults).
3. **Adaptive Dual-Geometry (Role-Driven Shape & Density):**
   - **Consumer & Guardian (`data-surface="consumer"`):** `data-radius="rounded"` (`9999px` tactile pills, `20–24px` cards, `28px` modals/sheets) + `data-density="comfortable"` (`>= 48px` primary touch targets, `15–16px` readable Vietnamese copy).
   - **Ops & Developers (`data-surface="ops"`):** `data-radius="standard"` (`8–12px` precision controls, `14–16px` cards) + `data-density="compact"` (`36–40px` operator controls, high scan velocity, `12–14px` crisp telemetry).
4. **ZEN Kaiz Motion Physics ("Không component nào tĩnh", A11y-Safe):**
   - Every interactive control uses `.pressable` (`:active` `scale(0.97, 0.94)` in `120ms`, spring release in `420ms` via CSS `linear()` spring easing).
   - Purposeful motion only: `zen-scan` laser sweep during image forensics, staggered `AIThinkingSteps` reveal, smooth sliding segmented nav indicator, subtle live-shield pulse.
   - **Mandatory `prefers-reduced-motion: reduce`:** instantly disables non-essential keyframes, laser sweeps, and spring overshoot while preserving crisp opacity/color transitions.
5. **Zero Emoji Icons & Strict WCAG Contrast:**
   - Never use raw emoji (`🛑`, `🛡️`, `🚀`) as UI icons — strictly use crisp `lucide-react` vector SVGs (`strokeWidth={1.75}` or `2`) with `aria-hidden="true"` when paired with text.
   - All normal text >= `4.5:1` contrast (Light & Dark independently checked); `/guardian/[token]` targets `>= 7:1` AAA contrast and `>= 18px` body scale.

---

## 2. Semantic Design Token System (`src/app/globals.css`)

Components MUST consume semantic CSS variables (`var(--fs-*)` / Tailwind `@theme` utilities) rather than hardcoded `#0F172A` / `slate-*` values so Light/Dark switching is instant and 100% consistent.

### 2.1. Surfaces, Content & Borders

| Token | Light Mode (`[data-theme="light"]`) | Dark Mode (`[data-theme="dark"]`) | Purpose |
| :--- | :--- | :--- | :--- |
| `--fs-canvas` | `#F7F7F7` | `#111111` | Page backdrop canvas |
| `--fs-surface` | `#FFFFFF` | `#191919` | Primary card / workspace panel |
| `--fs-surface-subtle` | `#F2F2F2` | `#141414` | Recessed input, code, reasoning box |
| `--fs-surface-elevated` | `#FFFFFF` | `#202020` | Hover card, active inspector |
| `--fs-popover` | `rgba(255, 255, 255, 0.90)` | `rgba(28, 28, 28, 0.88)` | Glass navbar, dropdowns, popovers (`blur(20px)`) |
| `--fs-overlay` | `rgba(13, 13, 13, 0.42)` | `rgba(0, 0, 0, 0.72)` | Modal/drawer scrim |
| `--fs-ink-strong` | `#0D0D0D` | `#F5F5F5` | Headings, KPI figures, primary ink |
| `--fs-ink-base` | `rgba(13, 13, 13, 0.76)` | `rgba(255, 255, 255, 0.82)` | Body prose |
| `--fs-ink-muted` | `rgba(13, 13, 13, 0.56)` | `rgba(255, 255, 255, 0.58)` | Secondary labels, captions, telemetry |
| `--fs-border-pale` | `rgba(13, 13, 13, 0.08)` | `rgba(255, 255, 255, 0.09)` | Default card/divider hairline |
| `--fs-border-subtle` | `rgba(13, 13, 13, 0.14)` | `rgba(255, 255, 255, 0.16)` | Interactive input / hover border |
| `--fs-border-active` | `#0D0D0D` | `#F5F5F5` | Active selection ring |

### 2.2. Brand, Neutral Interactive & Semantic Status Tokens

| Token | Light Mode | Dark Mode | Role |
| :--- | :--- | :--- | :--- |
| `--fs-neutral-solid` / `--fs-on-neutral` | `#0D0D0D` / `#FFFFFF` | `#F5F5F5` / `#0D0D0D` | Neutral primary buttons, active nav |
| `--fs-brand` / `--fs-brand-hover` | `#D82D8B` / `#BA2276` | `#F263CA` / `#FF82DC` | FinShield × MoMo focal voltage CTA & pulse |
| `--fs-brand-soft` / `--fs-brand-ink` | `rgba(216, 45, 139, 0.10)` / `#9E1A63` | `rgba(242, 99, 202, 0.14)` / `#FFB3E8` | AI Insight badge, matched Ops policy banner |
| `--fs-safe` / `--fs-safe-soft` / `--fs-safe-ink` | `#059669` / `rgba(5, 150, 105, 0.10)` / `#046C4E` | `#3FAB53` / `rgba(63, 171, 83, 0.14)` / `#86EFAC` | Verified Safe, Active Shield, Human Approve |
| `--fs-warn` / `--fs-warn-soft` / `--fs-warn-ink` | `#C26D00` / `rgba(245, 158, 11, 0.12)` / `#8C4D00` | `#FFC759` / `rgba(255, 199, 89, 0.14)` / `#FFD98A` | Caution, DRAFT_BY_AI HITL gate, Drills |
| `--fs-danger` / `--fs-danger-soft` / `--fs-danger-ink` | `#D9381E` / `rgba(229, 83, 46, 0.10)` / `#9B200B` | `#FB6743` / `rgba(251, 103, 67, 0.14)` / `#FFB4A2` | High/Critical Scam, Mule Account, Stop CTA |
| `--fs-info` / `--fs-info-soft` / `--fs-info-ink` | `#0066CC` / `rgba(10, 133, 255, 0.10)` / `#004C99` | `#499BFF` / `rgba(73, 155, 255, 0.14)` / `#B8D9FF` | Victim node, Forensics Agent, API telemetry |

---

## 3. Typography & Elevation

- **Typefaces:** `Inter` (`subsets: ['latin', 'vietnamese']`, weights `['400', '500', '600']` — strict 3-weight discipline matching ZEN Kaiz) + `JetBrains Mono` (`400`, `500`, `600`).
- **Tracking & Figures:** Headings (`-0.03em` to `-0.02em`), Body (`-0.01em`), ALL numbers, KPIs, VND amounts, latency `ms`, timers MUST use `tabular-nums`.
- **Elevation Scale (ZEN Kaiz Shadow Stack):**
  - `--fs-shadow-1`: crisp resting card depth
  - `--fs-shadow-2`: hover card / dropdown float
  - `--fs-shadow-3`: glass top-bar popovers & menus
  - `--fs-shadow-4`: modals & bottom sheets
  - `--fs-shadow-input`: subtle recessed inner field definition

---

## 4. Shared Primitives & Signature Components

1. **BrandLogo (Architectural Shield-Pulse):** Crisp monochrome shield container (`--fs-neutral-solid`) with razor-sharp SVG pulse line (`--fs-brand` + `--fs-safe` dot) — zero muddy gradient.
2. **Unified Glass Top Bar (`Navbar.tsx`):** Sticky `backdrop-blur-[20px]`, centered ZEN Segmented Nav (`Kiểm tra An toàn`, `Vận hành Ops`, `API Mở`), Live Active Policies Pill, Light/Dark Switcher, and understated `? Trải nghiệm 3 phút` 4-step Judge Interactive Checklist Popover (persisted in `localStorage` so judges see checkmarks light up as they test all 4 steps!).
3. **ZEN `AIThinkingSteps`:** Animated vertical step rail for both Consumer 4-layer streaming (`AnalysisStreamCard`) and Ops 3-Agent telemetry (`AgentTraceStream`).
4. **ZEN `AIInsightCard`:** Transparency-first framing (*"Vì sao FinShield cảnh báo?"* / *"AI chỉ đề xuất — Chờ chuyên viên duyệt"*) with recessed reasoning block and explicit human override controls.
5. **ZEN `MetricCard`:** Crisp `#191919`/`#FFFFFF` card with icon pill, `tabular-nums` KPI, semantic delta chip, and inline SVG sparkline or circular progress ring.
6. **`ReceiptForensicsOverlay` (`ScannerViewport`):** Interactive screenshot/bill/QR inspection surface with `zen-scan` laser beam during analysis and clickable `bboxZone` forensic bounding boxes with *"Vùng nghi vấn / Ảnh gốc"* toggle when complete.

---

## 5. Pre-Delivery Quality Gate

- [ ] Zero raw emojis used as structural icons anywhere across all 4 surfaces.
- [ ] Every clickable control uses `.pressable` / `cursor-pointer` + `focus-visible:ring-2`.
- [ ] Both Light and Dark modes pass `>= 4.5:1` text contrast independently; `/guardian` locked Light AAA.
- [ ] Responsive verification across `390px` (mobile), `768px` (tablet), and `1440px` (desktop) with zero horizontal overflow.
- [ ] `prefers-reduced-motion: reduce` respected on all custom keyframes & transitions.
- [ ] 100% of existing Vitest tests + new UI tests pass, `tsc --noEmit` 0 errors, `next build` succeeds cleanly.
