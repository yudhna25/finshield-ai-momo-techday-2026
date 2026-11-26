# World-Class UI/UX Redesign Specification — FinShield AI × ZEN Kaiz Architecture

> **Date:** `2026-11-26` | **ADR:** `ADR-006` | **Branch:** `feat/ui-zenkaiz-worldclass`  
> **Scope:** All 4 Surfaces (`/`, `/guardian/[token]`, `/ops`, `/developers`) + Unified Shared Shell (`globals.css`, `layout.tsx`, `Navbar.tsx`, `BrandLogo.tsx`, `surface-theme.ts`)  
> **Design System Reference:** `design-system/finshield-ai/MASTER.md` + `pages/{consumer,guardian,ops,developers}.md`

---

## 1. Summary of Approved Design Decisions (`/grill-me` 7-Branch Alignment)

1. **Full-Product Scope:** Cohesive redesign across all 4 surfaces + Shared Design Tokens & Shell governed by `ADR-006`.
2. **Color & Surface System:** ZEN Kaiz Architectural Neutral-First (`#F7F7F7`/`#FFFFFF` Light default for `/`, `#111111`/`#191919` Carbon Obsidian Dark default for `/ops` & `/developers`) + Surgical MoMo-ZEN Magenta (`#D82D8B` Light / `#F263CA` Dark) & Emerald Shield (`#059669` Light / `#3FAB53` Dark) + Top Bar Light/Dark toggle (permanently locked Light AAA on `/guardian/[token]`).
3. **Adaptive Dual-Geometry & Typography:** Consumer surfaces use `rounded` pills + `comfortable` (`48px` touch targets); Ops & Developer surfaces use `standard` (`8–12px`) precision + `compact` density. Unified **`Inter` (weights `400 / 500 / 600`, tight negative tracking, `tabular-nums`) + `JetBrains Mono`**, paired with ZEN Kaiz `.pressable` spring physics and full `prefers-reduced-motion` compliance.
4. **Consumer `/` & Guardian `/guardian/[token]` Breakthroughs:**
   - **Adaptive Forensic Stage:** Serene single-column Omni-Shield Composer on load -> expands to 12-column Split Forensic Workbench on Desktop when scanning/viewing verdict.
   - **New `ReceiptForensicsOverlay.tsx`:** Visual X-Ray viewport with `zen-scan` animated laser sweep during analysis and interactive `bboxZone` ELA/EXIF bounding boxes + toggle (*"Soi vùng bất thường"* vs *"Ảnh gốc"*) when complete.
   - **Monzo-Style Pattern-Break Cooling-Off 15s:** Interactive 2-question self-check (tap `Có` / `Không` pills dynamically updates guidance) inside a calm radial-countdown sanctuary.
   - **AAA Zero-Emoji `/guardian/[token]`:** Oversized crisp SVG icons, prominent 4-digit verification code pill, sticky glass action dock.
5. **Ops `/ops` & Developers `/developers` Breakthroughs:**
   - **`/ops` Precision Command Center (`max-w-[1440px]`):** 6 ZEN `MetricCard`s with inline SVG sparklines & circular progress rings, **Custom ReactFlow `entityCard` Nodes** (entity icon, type chip, risk pill, dormant-days badge, expand toggle, rich bottom inspector), ZEN `AIThinkingSteps` 3-Agent pipeline, `AIInsightCard` HITL Gatekeeper (`DRAFT_BY_AI` -> `ACTIVE LIVE` with live closed-loop links).
   - **`/developers` Split Workbench:** Left = Presets + Editable JSON + synchronized `cURL/TS/Python` tabs; Right = Dual-Tab Response Inspector (Syntax-Highlighted JSON + *"Xem trước UI Đối tác"* Partner Wallet Risk Gauge Preview).
6. **Brand Mark, Glass Top Bar & 3-Minute Judge Checklist:**
   - Architectural monochrome Shield-Pulse SVG logo (replacing muddy pink-green gradient).
   - Glass Top App Bar (`backdrop-blur-[20px]`) with Segmented Nav, Live Active Policy count pill, Light/Dark switcher, and compact **`? Trải nghiệm 3 phút`** 4-step interactive checklist popover.
   - Subtle contextual cross-surface links after reporting on `/` and approving a policy on `/ops`.
7. **Clean Branch & Compliance:** Implemented on isolated branch `feat/ui-zenkaiz-worldclass` (branched from Lane 2+3 integration commit `ea5bf30`), 100% original code referencing ZEN Kaiz token principles transparently declared in `README.md` Section 4.

---

## 2. Files to Create / Upgrade

### Shared Shell & Design Tokens (`ADR-006`)
- `src/app/globals.css` — Full ZEN Kaiz-inspired semantic Light/Dark CSS variable system, adaptive surface/geometry tokens, shadow elevation stack, `.glass`, `.pressable`, `zen-scan`, `zen-fade-up`, and `prefers-reduced-motion` guards.
- `src/app/layout.tsx` — Switch primary sans font to `Inter` (`400/500/600`, Vietnamese subset) + `JetBrains Mono` (`400/500/600`), wrap body with `<ThemeProvider>` and semantic surface classes.
- `src/components/shared/surface-theme.ts` — Keep `resolveSurfaceTheme(pathname)` 100% backward compatible + add `resolveSurfaceMode(pathname)` (`consumer` | `guardian` | `ops`) & `isThemeToggleAllowed(pathname)`.
- `src/components/shared/ThemeProvider.tsx` *(new)* — Lightweight client context managing route-default theme (`light`/`dark`), user per-route override toggle, and applying `data-theme`, `data-surface`, `data-radius`, `data-density` cleanly onto `document.documentElement`.
- `src/components/shared/BrandLogo.tsx` — Refined architectural Shield-Pulse SVG mark.
- `src/components/shared/JudgeTourPopover.tsx` *(new)* — Subtle `? Trải nghiệm 3 phút` ZEN Glass Popover with interactive 4-step closed-loop progress checklist.
- `src/components/shared/Navbar.tsx` — ZEN Glass Top Bar with Segmented Nav (`aria-label={label}`, `flex-wrap`, zero `xs:inline`), Live Active Rules telemetry pill, Light/Dark toggle, and `JudgeTourPopover`.
- `src/components/shared/ZenPrimitives.tsx` *(new)* — Reusable `MetricCard` (with inline SVG sparkline & progress ring), `RiskRadialGauge` (animated SVG score ring), and `JsonHighlight` (lightweight zero-dependency JSON syntax highlighter).

### Consumer & Guardian Surfaces
- `src/components/shield/ReceiptForensicsOverlay.tsx` *(new)* — `ScannerViewport` with `zen-scan` laser beam + interactive `bboxZone` forensic callout boxes + *"Soi vùng bất thường / Ảnh gốc"* toggle.
- `src/app/(consumer)/page.tsx` — Adaptive Forensic Stage (`max-w-3xl` idle -> `max-w-6xl` 12-col split on scan/result).
- `src/components/consumer/UniversalShieldBox.tsx`, `ImageDropzone.tsx`, `QuickSampleStrip.tsx`, `ShieldStatusChip.tsx`, `RealtimePolicyBanner.tsx` (remove emoji `🛡️`).
- `src/components/shield/AnalysisStreamCard.tsx` (ZEN `AIThinkingSteps`), `VerdictHeroCard.tsx` (Radial Risk Gauge + ZEN `AIInsightCard`), `CognitiveCoolingOffModal.tsx` (Monzo interactive 2-question self-check), `GuardianCoSignDrawer.tsx`, `ReportToOpsButton.tsx` (contextual `/ops` bridge), `GuardianResponsePage.tsx` (AAA zero-emoji, replace `🛑` with crisp SVG).

### Ops & Developers Surfaces
- `src/components/ops/EntityNodeCard.tsx` *(new)* — Custom ReactFlow `entityCard` node component (entity icon, type chip, risk pill, dormant-days badge, semantic glow).
- `src/components/ops/graph-layout.ts` & `EntityMuleGraph.tsx` — Wire `nodeTypes={{ entityCard: EntityNodeCard }}`, expand/fullscreen toggle, polished node forensics bar.
- `src/app/(ops)/ops/page.tsx` — `max-w-[1440px]` Carbon Obsidian layout, 6 ZEN `MetricCard`s with sparklines/rings, polished Analyst Session Gate.
- `src/components/ops/AlertQueuePanel.tsx`, `AgentTraceStream.tsx`, `PolicyApprovalPanel.tsx` (with closed-loop `/` & `/developers` verification links), `ActivePoliciesDrawer.tsx`, `BatchUploadModal.tsx`, `IncidentStressControls.tsx`.
- `src/app/(developers)/developers/page.tsx`, `src/components/developers/ApiKeyCard.tsx`, `LiveApiPlayground.tsx` (Dual-Tab Raw JSON + Partner UI Preview), `CodeSnippetsTabs.tsx`.

### Verification & Governance
- `tests/shared/zen-design-system.test.ts` *(new)* — Verifies theme mode locks (`/guardian` locked light), `ReceiptForensicsOverlay` bbox mapping, zero emoji icons in Guardian/Banner, custom ReactFlow node typing, and design token integrity.
- Run `npm.cmd test`, `npm.cmd run typecheck`, `npm.cmd run build`, plus live Next.js server visual QA via `browser` subagent across `/`, `/guardian/...`, `/ops`, `/developers` (Desktop 1440px + Mobile 390px, Light & Dark).
