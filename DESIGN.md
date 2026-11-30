---
name: FinShield AI
description: "Bằng chứng nổi khối — soi bằng chứng dưới đèn UV trước khi tiền rời ví."
colors:
  carbon: "#0a0a0b"
  carbon-alt: "#0e0e10"
  charcoal-surface: "#141416"
  charcoal-subtle: "#101012"
  charcoal-elevated: "#1c1c1f"
  stage-core: "#15131f"
  bone-ink: "#f2f3ee"
  bone-ink-base: "rgba(242, 243, 238, 0.86)"
  bone-ink-muted: "rgba(242, 243, 238, 0.64)"
  bone-ink-subtle: "rgba(242, 243, 238, 0.52)"
  border-pale: "rgba(242, 243, 238, 0.08)"
  border-subtle: "rgba(242, 243, 238, 0.13)"
  border-strong: "rgba(242, 243, 238, 0.24)"
  lime-glow: "#c6ff3d"
  lime-glow-hover: "#d6ff6e"
  lime-ink: "#d6ff6e"
  on-lime: "#0a0a0b"
  uv-beam: "#7b5cff"
  uv-ink: "#b3a5ff"
  uv-soft: "rgba(123, 92, 255, 0.16)"
  uv-focus: "#a898ff"
  ice-safe: "#9be7ff"
  ice-safe-ink: "#c9f3ff"
  ice-safe-soft: "rgba(155, 231, 255, 0.12)"
  ice-safe-border: "rgba(155, 231, 255, 0.34)"
  amber-warn: "#ffb23f"
  amber-warn-ink: "#ffd69a"
  amber-warn-soft: "rgba(255, 178, 63, 0.13)"
  amber-warn-border: "rgba(255, 178, 63, 0.36)"
  red-danger: "#ff5a5a"
  red-danger-ink: "#ffa8a8"
  red-danger-soft: "rgba(255, 64, 64, 0.14)"
  red-danger-border: "rgba(255, 64, 64, 0.42)"
  porcelain: "#f3f4f1"
  porcelain-surface: "#ffffff"
  porcelain-subtle: "#eeefeb"
  olive-ink: "#3f6b00"
  uv-beam-light: "#5b3fe0"
  ice-safe-light: "#0a6e8f"
  amber-warn-light: "#9a5a00"
  red-danger-light: "#c81e1e"
typography:
  display:
    fontFamily: "Tektur, Be Vietnam Pro, ui-sans-serif, sans-serif"
    fontSize: "clamp(42px, 5.6vw, 84px)"
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 92"
  display-verdict:
    fontFamily: "Tektur, Be Vietnam Pro, ui-sans-serif, sans-serif"
    fontSize: "clamp(48px, 7vw, 108px)"
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 92"
  headline:
    fontFamily: "Tektur, Be Vietnam Pro, ui-sans-serif, sans-serif"
    fontSize: "clamp(30px, 3.4vw, 50px)"
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 92"
  title:
    fontFamily: "Tektur, Be Vietnam Pro, ui-sans-serif, sans-serif"
    fontSize: "21px"
    fontWeight: 650
    lineHeight: 1.12
    letterSpacing: "-0.012em"
    fontVariation: "'wdth' 94"
  title-sm:
    fontFamily: "Tektur, Be Vietnam Pro, ui-sans-serif, sans-serif"
    fontSize: "17px"
    fontWeight: 650
    lineHeight: 1.12
    letterSpacing: "-0.012em"
    fontVariation: "'wdth' 94"
  lead:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "clamp(17px, 1.35vw, 20px)"
    fontWeight: 400
    lineHeight: 1.625
  body:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.625
  body-strong:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "15.5px"
    fontWeight: 600
    lineHeight: 1.375
  button:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1
  label:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.2
  measure:
    fontFamily: "JetBrains Mono, ui-monospace, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.12em"
  data:
    fontFamily: "JetBrains Mono, ui-monospace, Consolas, monospace"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "'tnum' 1"
  numeral:
    fontFamily: "JetBrains Mono, ui-monospace, Consolas, monospace"
    fontSize: "clamp(56px, 6vw, 96px)"
    fontWeight: 700
    lineHeight: 0.9
    fontFeature: "'tnum' 1"
  countdown:
    fontFamily: "JetBrains Mono, ui-monospace, Consolas, monospace"
    fontSize: "112px"
    fontWeight: 700
    lineHeight: 0.9
    fontFeature: "'tnum' 1"
rounded:
  voxel: "2px"
  tag: "6px"
  control: "12px"
  input: "12px"
  card-sm: "12px"
  card: "16px"
  modal: "20px"
  pill: "9999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "20px"
  lg: "24px"
  xl: "40px"
  section: "64px"
  section-lg: "80px"
  gutter-mobile: "16px"
  gutter-tablet: "24px"
  gutter-desktop: "40px"
components:
  button-primary:
    backgroundColor: "{colors.lime-glow}"
    textColor: "{colors.on-lime}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "12px 24px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.lime-glow-hover}"
  button-ghost:
    backgroundColor: "{colors.carbon}"
    textColor: "{colors.bone-ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "52px"
  button-ghost-hover:
    backgroundColor: "{colors.charcoal-surface}"
  button-text:
    textColor: "{colors.bone-ink-muted}"
    padding: "0 12px"
    height: "44px"
  input-composer:
    backgroundColor: "{colors.charcoal-subtle}"
    textColor: "{colors.bone-ink}"
    rounded: "{rounded.input}"
    padding: "14px"
    height: "112px"
  call-switch-row:
    backgroundColor: "{colors.charcoal-surface}"
    textColor: "{colors.bone-ink}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
  chip-risk-danger:
    backgroundColor: "{colors.red-danger-soft}"
    textColor: "{colors.red-danger-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "6px 12px"
  chip-risk-warn:
    backgroundColor: "{colors.amber-warn-soft}"
    textColor: "{colors.amber-warn-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "6px 12px"
  chip-risk-safe:
    backgroundColor: "{colors.ice-safe-soft}"
    textColor: "{colors.ice-safe-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "6px 12px"
  tag-simulated:
    textColor: "{colors.amber-warn-ink}"
    typography: "{typography.measure}"
    rounded: "{rounded.tag}"
    padding: "2px 8px"
  card-aside:
    backgroundColor: "{colors.charcoal-surface}"
    textColor: "{colors.bone-ink-base}"
    rounded: "{rounded.card}"
    padding: "20px"
  evidence-layer-tag:
    backgroundColor: "{colors.charcoal-elevated}"
    textColor: "{colors.bone-ink-base}"
    typography: "{typography.data}"
    rounded: "{rounded.tag}"
    height: "28px"
    width: "44px"
  brake-sheet:
    backgroundColor: "{colors.charcoal-surface}"
    textColor: "{colors.bone-ink}"
    rounded: "{rounded.modal}"
    padding: "28px"
    width: "460px"
  brake-countdown:
    textColor: "{colors.uv-ink}"
    typography: "{typography.countdown}"
  nav-bar:
    backgroundColor: "{colors.carbon}"
    height: "60px"
    padding: "0 24px"
  nav-link:
    textColor: "{colors.bone-ink-muted}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  nav-link-active:
    backgroundColor: "{colors.charcoal-elevated}"
    textColor: "{colors.bone-ink}"
  relief-stage:
    backgroundColor: "{colors.carbon}"
    rounded: "{rounded.card}"
---

# Design System: FinShield AI

## Overview

**Creative North Star: "The UV Evidence Bench"**

Every screen is a forensic bench in a dark room. Evidence (a pasted message, a bill photo, a VietQR string) lies flat on carbon; a violet UV beam sweeps across it, and whatever has been tampered with fluoresces acid lime and rises into isometric voxel columns. The taller the column, the more dangerous the signal. The interface does not ask the user to trust a score: it shows where the evidence lifted, which of the four layers found it, and how long each took.

The surface is dense with instruments rather than decoration: a ruler with real tick marks under the bench, corner brackets on the stage, mono measurements beside every claim, 1px lines instead of shadows. Tektur's chamfered instrument letterforms carry headings and the verdict word; Be Vietnam Pro carries everything a person must read in Vietnamese; JetBrains Mono appears only where something was measured. Lime is spent once per screen, on the action that protects money. Risk colour (ice, amber, red) lives on chips, tags and the verdict word, never on whole panels.

User mode defaults to the light porcelain bench, specialist mode defaults dark (ADR-010). Both themes mirror every token, and `/guardian/*` always renders light so a relative opening a link sees a calm, high-contrast page. An Easy-read mode raises size and contrast globally. The build rejects the industry defaults the direction named: single-column SaaS form, split navy/cobalt hero, glowing-shield hero art, black-box scores, glass blur and gradient text.

**Key Characteristics:**
- Carbon bench, bone ink, violet UV beam, acid-lime fluorescence; risk hues kept separate from brand hues.
- Isometric voxel relief (2D canvas, anime.js) as the signature illustration; static pre-lifted frame under reduced motion.
- Instrument detailing: ruler ticks, stage corner brackets, mono measurements with units (ms, đ, /100).
- Flat surfaces separated by 1px hairlines; shadows only on floating layers.
- One lime primary per screen; human-in-the-loop actions as ghost buttons beside it.
- Three typefaces with strict jobs, all with the Vietnamese subset.

## Colors

A near-black forensic palette lit by two instrument lights (UV violet, lime fluorescence) and a separate three-step risk scale.

### Primary
- **Acid Lime Fluorescence** (`lime-glow`): the one primary action per screen ("Kiểm tra ngay", "Dừng chuyển · cúp máy", the Ops gate submit), the lit cells of the brand mark, text selection, the L1–L4 layer squares, and the "lit" relief cells. Text on lime is always carbon (`on-lime`). On the light bench, lime text becomes **Olive Ink** (`olive-ink`) because lime fails contrast on porcelain; the lime fill itself stays.
- **Lime Ink** (`lime-ink`): inline links and "→" follow-ups on dark ("Soi mẫu →", "Đọc câu chuyện 80 giây →"), and the highlighted half of the hero headline.

### Secondary
- **UV Beam Violet** (`uv-beam`, light `uv-beam-light`): the scanning laser in the relief stage, unconfirmed evidence cells, and the small marker beside "AI giải thích". **UV Ink** (`uv-ink`) is the colour of measured values (layer measures like "< 1 ms · 0đ") and the 15-second brake countdown. **UV Focus** (`uv-focus`) is the focus outline everywhere. **UV Soft** (`uv-soft`) is the hover wash on evidence ledger rows.

### Tertiary (risk scale)
- **Ice Safe** (`ice-safe`, ink `ice-safe-ink`, light `ice-safe-light`): SAFE verdict word, "An toàn" chips, privacy lock icons, a "No" answer in the brake.
- **Amber Caution** (`amber-warn`, ink `amber-warn-ink`, light `amber-warn-light`): CAUTION verdict word, the outline of the suspicious-call switch row at rest, the 30-minute lock card outline and its "Mô phỏng" tag, the "Minh hoạ · hư cấu" stage tag.
- **Red Danger** (`red-danger`, ink `red-danger-ink`, light `red-danger-light`): HIGH and CRITICAL verdict word, danger chips, the switch row once the user says they are on a stranger's call, a "Yes" answer in the brake.

Each risk hue ships as a quartet: solid, `-ink` (text on dark surfaces), `-soft` (chip fill), `-border` (1px outline).

### Neutral
- **Carbon** (`carbon`): page canvas, nav bar, ghost-button fill, and the outer stop of the stage gradient.
- **Charcoal Surface / Subtle / Elevated** (`charcoal-surface`, `charcoal-subtle`, `charcoal-elevated`): cards and sheets; input wells; active nav link, layer tags, and empty relief cells.
- **Stage Core** (`stage-core`): the violet-tinted centre of the bench's radial glow.
- **Bone Ink** (`bone-ink`, `-base`, `-muted`, `-subtle`): headings, body, secondary copy, placeholders.
- **Hairlines** (`border-pale`, `border-subtle`, `border-strong`): panel edges, control outlines, rules and the ruler ticks.
- **Porcelain bench** (`porcelain`, `porcelain-surface`, `porcelain-subtle`): the light theme's canvas, surfaces and wells; ink becomes carbon.

### Named Rules
**The One Lime Rule.** A screen has exactly one lime-filled action. Every other action is a ghost button or a text action. If a second lime fill appears, one of them is wrong.

**The Risk Lives On Labels Rule.** Risk colour goes on chips, tags, the verdict word, icons and the call-switch row's state. Aside panels stay neutral (`charcoal-surface` with a `border-pale` hairline). The only coloured outline on a panel is amber on the 30-minute lock card, because that card is itself a caution device.

**The Lime Is Not Safe Rule.** Lime means "action / exposed evidence", never "safe". Safe is ice blue. Don't put a SAFE verdict in lime.

## Typography

**Display Font:** Tektur (variable width axis), falling back to Be Vietnam Pro
**Body Font:** Be Vietnam Pro (400/500/600/700)
**Label/Mono Font:** JetBrains Mono (400–700), tabular numerals

All three load through `next/font` with the `vietnamese` subset.

**Character:** Tektur's chamfered corners read as an instrument faceplate and give headings a technical voice without going cold; Be Vietnam Pro keeps long Vietnamese sentences with stacked diacritics legible; JetBrains Mono marks a value as measured.

### Hierarchy
- **Display** (700, `wdth` 92, clamp 42–84px, 0.98): the hero line "Chỗ bị sửa sẽ tự nổi lên." and page H1s on /ops, /developers, /trust, /status (36–72px clamps).
- **Display Verdict** (700, clamp 48–108px): the verdict sentence ("Dừng lại.", "Cẩn thận."), coloured by risk level.
- **Headline** (700, clamp 30–50px): section statements on the home page, max ~24ch.
- **Title** (650, `wdth` 94, 17–27px, 1.12): section heads, sheet titles (the brake sheet at clamp 22–26px), aside panel heads at 17px, layer names at 21px.
- **Lead** (400, clamp 17–20px, 1.625): the paragraph under a display line, max 52ch.
- **Body** (400, at least 16px on user screens, 1.625): explanations and evidence, max 46–62ch. User-mode evidence titles and captions also stay at least 16px; Easy-read raises them further.
- **Button** (700, 16–17px): primary and ghost labels.
- **Label** (700, 13px): risk chips.
- **Measure** (JetBrains Mono 500, 12px, 0.12em, uppercase): instrument captions attached to a reading: the stage HUD ("Ví dụ · bill 8,5 triệu"), "Mức nguy hiểm" above the score, table column heads.
- **Numeral / Countdown** (JetBrains Mono 700, 56–96px / 72–112px, 0.9): the risk score "/100" and the brake countdown.

### Named Rules
**The Measured-Only Mono Rule.** JetBrains Mono is for code, data and measurements (ms, đ, /100, STK, countdowns, layer tags). It is never used for a heading or a sentence.

**The Tektur Heads Everything Rule.** Every heading, including sheet titles and aside panel heads, is set in Tektur. Bold Be Vietnam Pro is for emphasis inside a paragraph, not for heads.

**The Caption Belongs To A Reading Rule.** A mono caption may sit above a number or inside the stage HUD because it names the measurement. It is never a kicker or eyebrow above a heading.

## Layout

The page is a 12-column bench inside a 1360px main container (nav bar 1440px), with gutters of 16px on mobile, 24px from `sm`, and 40px from `lg`.

- **Home, desktop:** composer column 5/12 on the left (display line, lead, composer), relief stage 7/12 on the right, sized `min(680px, 100dvh − 140px)`. Below sit the evidence ledger, the four layers on one horizontal rule (4 columns at `lg`, 2 at `sm`), a holdout metrics band between two strong rules (5 columns), and a three-cell human-in-the-loop strip separated by 1px gaps.
- **Result:** verdict header (verdict word and lead on the left, risk stack meter on the right, `lg` only) over a 7/5 split: stage and kill-chain on the left, evidence and human actions on the right. A sticky action bar pins to the bottom of the viewport.
- **Mobile (375):** the composer comes first, then a 400px stage directly under it; the result stacks verdict → stage → evidence. The nav stays a single 60px row with a menu button.
- **Rhythm:** 12px between composer controls, 24px between grid cells, 40px column gap at `lg`, 64px between home sections (80px before the layers section), 20–24px inside cards.

## Elevation & Depth

Depth comes from light, not from shadow. Surfaces sit flat on carbon and are separated by 1px hairlines and a tonal step (canvas → surface → elevated). The bench itself gets depth from a radial glow (a violet-tinted core fading to carbon) and from the isometric voxel relief drawn on canvas, where each column has three shaded faces. The one glow in the system is the UV laser line in the relief, a light source in this world, not decoration.

### Shadow Vocabulary
- **Float low** (`box-shadow: 0 6px 16px -8px rgba(0,0,0,0.6)`): small floating notices.
- **Float high** (`box-shadow: 0 32px 80px -28px rgba(0,0,0,0.85)`): the brake sheet, the tour popover and the guardian nudge, i.e. layers that leave the page plane.
- **Input inset** (`box-shadow: inset 0 1px 3px rgba(0,0,0,0.4)`): composer and field wells.

### Named Rules
**The Flat Bench Rule.** Anything in the page plane (cards, panels, ledger rows, stage) has no drop shadow. Shadows are reserved for layers that float above the page.

## Shapes

Corners are firmly rounded but never pill-shaped for actions: 12px on controls and inputs, 16px on cards and the stage, 20px on the brake sheet (rounded only on its inner edge, top on mobile, left on desktop). Tags and layer badges use 6px; voxel cells and bars use 2px, so the smallest elements read as blocks. Full pills are reserved for risk chips, toggle answers and the switch track. Borders are always 1px (1.5px in Easy-read). The stage carries four 18px corner brackets and a 34px ruler with 12px tick spacing along its bottom edge. The brand mark is "Nếp lật" (30/11/2026): two flat pieces on a 3×3 grid with 45° cuts, touching at one vertex, where the top bar folds down like a flipped page corner and the F appears only on a second look. It is one colour only (black on light, white on dark, X/Grok style; `currentColor` in the app) and is paired with an outlined Manrope Bold "FinShield" wordmark at 22px height in the header. Masters and rules: `deliverables/brand/logo/final/`. A `data-radius="standard"` mode tightens these to 8/10/12/16px.

## Components

### Buttons
Tactile, square-shouldered instrument keys.
- **Shape:** 12px corners (`rounded.control`).
- **Primary:** lime fill, carbon text, 700 weight, 56px tall, full width in the composer. A 10px carbon square glyph leads the label ("Kiểm tra ngay", "Dừng chuyển · cúp máy"), echoing a voxel cell. While loading, a spinner replaces the glyph and the label becomes "Đang soi qua 4 tầng…".
- **Hover / Focus / Active:** hover lightens the lime; focus shows a 2px UV outline 3px off; press moves the key down 1px and scales it to 0.99 in 120ms. Disabled drops to 55% opacity.
- **Ghost:** carbon fill, 1px `border-strong`, bone text, 52px. Used for the human-in-the-loop actions "Nhờ người thân xem giúp" and "Báo cáo lừa đảo".
- **Text action:** muted, underlined with a `border-strong` underline at 4px offset, 44px hit area. "Tiếp tục chuyển" is a text action on purpose, so it reads as the least prominent choice.

### Chips
- **Style:** pill, soft risk fill, risk ink text, 13px/700 ("Nguy hiểm", "Rủi ro cao · …"). Ledger chips are 28px tall.
- **Tags:** 6px corners, 1px risk outline, mono uppercase: "Mô phỏng", "Minh hoạ · hư cấu", "cụm N cảnh báo".

### Cards / Containers
- **Corner Style:** 16px.
- **Background:** `charcoal-surface` on carbon; hover on interactive cards moves to `charcoal-elevated` with a stronger border.
- **Shadow Strategy:** none (see The Flat Bench Rule).
- **Border:** 1px `border-pale`; aside panels never take a risk border.
- **Internal Padding:** 20px (24px on link cells).

### Inputs / Fields
- **Composer:** 112px textarea in a `charcoal-subtle` well with an inset shadow, 12px corners, 15px text. Focus switches the border to bone, lifts the fill to surface and adds a soft 4px ring. Pasting an image routes it to the dropzone.
- **Call switch row:** sits above the composer. It is a full-width 12px row with an amber 1px outline at rest; once switched on, the outline turns red, the fill turns red-soft, and the helper line becomes a red-ink warning. The 48×28 track fills red.
- **Transfer fields:** 42px; amount and account numbers are set in mono tabular figures.

### Navigation
A mobile-first shell (ADR-010) has four labelled user destinations: Trang chủ (`/`, bảng tin), Kiểm tra (`/kiem-tra`), Tự vệ (`/tu-ve`), Tôi (`/toi`), with a central QR camera action. The bottom bar respects the bottom safe area; desktop uses a rail with the same labels. The header keeps the mode switch, Easy-read and theme controls. Specialist mode has Duyệt bài, Cảnh báo, Điều tra, Luật and Thống kê behind the existing passcode session. Guardian links open without this shell. Every navigation action has a target of at least 48px.

### Community, Camera and Assistant (ADR-010)
- User mode defaults to the light porcelain bench; specialist mode defaults dark. The theme toggle remains; guardian always starts light.
- Post cards use neutral surfaces and plain typology labels. Status colour belongs on a chip. Show Chưa xác minh, Đã xác minh and Bài mẫu honestly. Report counts are community signals, never proof of guilt.
- The home composer opens a focus-trapped sheet with a masked preview. Public posts have no images. Pending content is labelled Chờ duyệt for its author.
- Camera and chat sheets load lazily. Both close on Escape, restore focus and respect reduced motion. Camera denial offers image upload and closing stops camera tracks.
- The assistant floats at the bottom right of home above navigation; it is not a tab. At most three six-second nudges appear per session, starting after twenty seconds; dismissal and reduced motion suppress automatic prompts.
- All new consumer text, including badges and summary captions, is at least 16px and grows with Easy-read. Keep 48px actions and wrapping at 375px; do not shrink labels to fit.

### Relief Stage (signature)
The bench: a 16px card with a radial violet-to-carbon glow, corner brackets, a mono HUD across the top and the ruler along the bottom. The 2D canvas draws an isometric voxel field. Cell height and colour follow a ramp (empty → UV → lime → pale lime → red). anime.js drives the sweep, and the sweep's pace carries meaning: 3.4s for SAFE down to 1.8s for CRITICAL. On a real verdict, each signal becomes a cluster whose peak height follows its severity (5/44/72/94). Labels are opaque boxes with 6px corners and a 1.2px tone stroke, with leader lines running to the box edge; they wrap to two lines. The same labels are mirrored in a screen-reader list. During the 15s brake, the field "cools" over 15 000ms and warms back when the brake closes. Under reduced motion, the stage draws one static, already-lifted frame.

### Verdict Header and Risk Stack
The verdict sentence in Display Verdict coloured by risk, a 46ch headline, the advice, and "Khuyến nghị:" with the action in risk ink. On the right is a 20-cell stacked meter (a vertical 44×200px column at `lg`, a horizontal strip on mobile) filled along the same ramp as the stage, with cells staggered in 35ms steps. The score counts up in mono over 1100ms (outExpo), followed by the risk chip.

### Evidence Rows
A 44px mono step badge (1–4) on an elevated fill, the title at 15.5/600, the muted evidence, and the plain source name on the right ("Kiểm tra nhanh", "Vụ lừa đã biết", "AI đọc ảnh", "Quy tắc chặn"), separated by `border-pale` top rules. Titles and evidence always pass through `plainTitle` / `plainEvidence` (`src/components/shared/plain-copy.ts`).

### Evidence Ledger (sample strip)
Numbered rows ("01"–"05", mono) with title and subtitle, eight 12px relief bars (`lg` only), the expected-risk chip and "Thử ngay →" in lime ink. Sample names are shown in plain words (`PLAIN_SAMPLE`). Hover washes the row with UV soft.

### Result Action Bar and 15-Second Brake
- **Action bar:** sticky to the bottom of the result, fading up from carbon (72%) to transparent. It holds the lime "Dừng chuyển · cúp máy", the ghosts "Nhờ người thân xem giúp" and "Báo cáo lừa đảo", and the text action "Tiếp tục chuyển", the only trigger of the brake. On mobile, the primary spans both columns.
- **Brake sheet:** a right-side sheet 460px wide and full height on `lg`, a bottom sheet (max 512px, 88dvh) on smaller screens. The evidence stays visible behind a light 35% scrim. It contains a Tektur title, a huge UV-ink mono countdown (72px, 112px at `lg`) with "giây", two Yes/No self-check questions, a red warning if any answer is Yes, a lime "Dừng chuyển" with autofocus, and a 48px ghost "Tôi vẫn muốn chuyển · mở sau N giây" that unlocks at zero. "Bỏ qua đếm ngược" appears after 3 seconds (owner decision, ADR-007/008).

### Safety Lock Card
A neutral surface card with a 1px amber outline, a Tektur 17px head with an amber lock icon and a mono "Mô phỏng" tag. It shows only for CRITICAL plus a suspicious call. The idle state has an amber-outline 48px action; the active state shows a red mono countdown, a progress bar, three steps and a demo unlock.

### Shield Pulse Status
A compact status chip: a small SVG ring indicator plus a 14px/600 state label. Ring cadence slows when calm and speeds up with risk, and stops under reduced motion. It shows no numeric figure and no sparkline (owner decision, 28/11).

## Do's and Don'ts

### Do:
- **Do** write consumer surfaces (`/`, the result screen, `/guardian`) for students and older people: plain Vietnamese, no ELA, EXIF, HMAC, PII, SHA-256, VietQR/EMVCo, L1–L4, "Vision AI", holdout, prompt injection, Kill-Chain, mã luật BASE-…, or millisecond timings. Route detector/API strings through `src/components/shared/plain-copy.ts` (`plainTitle`, `plainEvidence`, `plainTypology`, `plainPulse`, `plainFreeText`); keep the technical originals for `/ops` and `/developers`. `/story` and `/trust` ("Trang minh bạch") follow the same plain rule: chapter copy goes through `src/components/consumer/story-plain.ts`, and `/trust` keeps technical terms only in its collapsed "Thuật ngữ kỹ thuật" glossary. Diagrams that would shrink below ~12px text on phones become a step list under `md`.
- **Do** keep exactly one lime-filled action per screen; make every other action a ghost (1px `border-strong`, carbon fill) or a text action.
- **Do** put risk colour only on chips, tags, the verdict word, icons and the call-switch state; aside panels use `charcoal-surface` with a 1px `border-pale` hairline.
- **Do** set every heading in Tektur (Display 700 / Title 650), including sheet titles and aside panel heads.
- **Do** use JetBrains Mono only for code, data and measurements, always with a unit (ms, đ, /100, giây).
- **Do** open the 15-second brake only from "Tiếp tục chuyển": a 460px right sheet on `lg`, a bottom sheet on mobile, never covering the evidence, with the relief cooling for 15s and a big UV-ink mono countdown.
- **Do** label anything not live as such: "Mô phỏng" on the 30-minute lock (CRITICAL plus suspicious call only), "Minh hoạ · hư cấu" on sample evidence, SIMO as "định dạng đề xuất, chưa tích hợp".
- **Do** take every published figure from the live holdout and attach the date.
- **Do** render `/guardian/*` on the light porcelain bench, set before first paint.
- **Do** honour Easy-read (114% root size, AAA ink, 46–48px controls, 1.5px borders) and prefers-reduced-motion (a static, already-lifted relief frame, no reveal stagger, no count-up).
- **Do** use the 3×3 voxel mark with Tektur "FinShield AI" as the only brand signature.

### Don't:
- **Don't** place a kicker or eyebrow above a heading; the only small mono caption allowed names a reading or sits in the stage HUD.
- **Don't** fill or outline an aside panel in a risk colour, or add a drop shadow to anything in the page plane.
- **Don't** use lime to mean safe; safe is ice.
- **Don't** set headings in bold Be Vietnam Pro or in mono.
- **Don't** show invented telemetry (a "s/nhịp" figure, sparklines, made-up percentages) on the Shield Pulse or anywhere else.
- **Don't** use MoMo branding, a glowing-shield hero, a split navy/cobalt hero, glass blur or gradient text.
- **Don't** make action buttons pill-shaped; pills are for chips, answer toggles and the switch track.
- **Don't** auto-open the brake when a verdict arrives, or let it cover the evidence.
