---
name: FinShield AI
description: "Tờ giấy lật: đen trắng như mực in, mọi chuyển động là lật và gập giấy; chỉ rủi ro mới có màu."
colors:
  ink-black: "#0a0a0a"
  pure-black: "#000000"
  night-surface: "#141414"
  night-elevated: "#1c1c1c"
  paper-white: "#f5f5f5"
  sheet-white: "#ffffff"
  day-surface-subtle: "#f5f5f5"
  safe-ice: "#9be7ff"
  safe-ice-day: "#0a6e8f"
  caution-amber: "#ffb23f"
  caution-amber-day: "#9a5a00"
  danger-red: "#ff5a5a"
  danger-red-day: "#c81e1e"
typography:
  display:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(34px, 5vw, 60px)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 700
    lineHeight: 1.25
  title:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.3
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, Consolas, monospace"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  tag: "6px"
  control: "12px"
  input: "12px"
  card-sm: "12px"
  card: "16px"
  modal: "20px"
  nav-tile: "13px"
  pill: "9999px"
spacing:
  hairline: "1px"
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  touch: "48px"
components:
  button-primary:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.ink-black}"
    rounded: "{rounded.control}"
    height: "52px"
    padding: "0 20px"
  button-ghost:
    backgroundColor: "{colors.ink-black}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.control}"
    height: "48px"
  post-action:
    textColor: "{colors.paper-white}"
    rounded: "{rounded.pill}"
    height: "44px"
    padding: "0 10px"
  nav-tile:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.ink-black}"
    rounded: "{rounded.nav-tile}"
    width: "54px"
    height: "44px"
  nav-camera:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.ink-black}"
    rounded: "{rounded.pill}"
    size: "50px"
  input-field:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.input}"
    height: "48px"
  card:
    backgroundColor: "{colors.night-surface}"
    rounded: "{rounded.card}"
    padding: "20px"
  chip-risk-danger:
    textColor: "{colors.danger-red}"
    rounded: "{rounded.pill}"
---

# Design System: FinShield AI

## Overview

**Creative North Star: "Tờ giấy lật" (The Folded Page)**

FinShield AI looks like a page printed in black ink: white type on near-black by default, a white sheet on light. Colour is withheld from everything except risk, so when red, amber or ice appears it means something about money. The brand mark "Nếp lật" is a sheet with its top-right corner folded down, and that one gesture is the whole motion language: tabs turn over like pages, the mode switch peels the screen from that corner, the logo's flap folds while content loads. Nothing glows for decoration and nothing is tinted for mood.

The layout follows Threads: a single 640px reading column for the feed, hairline separators instead of boxed cards, a docked black bottom bar, a drawer that pushes the whole app aside. Calm at rest, emphatic on touch: controls stay flat and quiet until pressed, then answer with a clear press, a spring, a haptic tick and a short animation that names what happened (a hand that waves for Đồng tình, a sheet that flips for Đăng lại, a shutter for the camera).

Specialist mode is the same system turned towards work, the way Claude Code relates to Claude chat: pure black canvas, a faint dot grid with grain, cards whose borders draw themselves in and follow the cursor, headings that decode like a terminal, a scan line on each page change. Guardian links stay on the white sheet with high contrast for older readers.

**Key Characteristics:**
- Black and white only; colour is reserved for the three risk levels.
- One reading column, hairlines over boxes, generous touch targets (48px).
- The fold is the signature: logo flap, nav page-turn, mode-switch peel.
- Flat at rest, strong feedback on touch (press, spring, haptic, named micro-animation).
- Specialist mode = pure black, terminal details, cursor-aware cards.

## Colors

A two-ink palette (black and white with alpha greys) plus a three-step risk scale; every value lives in `--fs-*` custom properties switched by `data-theme` and `data-surface` on `<html>`.

### Primary
- **Paper White** (#f5f5f5 on dark; Ink Black #0a0a0a on light): the "brand" colour. Primary buttons, the active nav tile, the camera button, selected chips, the logo. It is always the inverse of the canvas.

### Tertiary (risk scale)
- **Safe Ice** (#9be7ff dark / #0a6e8f light): safe verdicts and "Đã xác nhận" states only.
- **Caution Amber** (#ffb23f dark / #9a5a00 light): caution verdicts, the call-switch outline at rest, the 30-minute lock card outline.
- **Danger Red** (#ff5a5a dark / #c81e1e light): danger and critical verdicts, the call switch when on, error messages, the highest relief columns.

### Neutral
- **Ink Black** (#0a0a0a): user-mode dark canvas and light-mode text.
- **Pure Black** (#000000): specialist (`/ops`, `/developers`) dark canvas.
- **Night Surface** (#141414) / **Night Elevated** (#1c1c1c): cards, sheets, avatars and inputs on dark; specialist surfaces sit closer to the canvas (#0a0a0a / #121212).
- **Sheet White** (#ffffff) / **Day Surface Subtle** (#f5f5f5): light canvas and wells.
- **Alpha greys**: text steps strong / base 86% / muted 62% / subtle 50% and borders pale 8% / subtle 13% / strong 24% of the ink colour, so greys always sit on the current canvas.

### Named Rules
**The Colour Means Money Rule.** Only risk is coloured. If a red, amber or ice element is not telling the user something about the safety of a transfer, it is wrong.

**The Inverse Primary Rule.** The primary action is the inverse of the canvas (white on black, black on white). There is one filled primary per screen; everything else is a ghost, a hairline or text.

## Typography

**Display / Body Font:** Be Vietnam Pro (fallback ui-sans-serif, system-ui)
**Mono Font:** JetBrains Mono

**Character:** One sans family carries everything, from the 60px page title to the 13px meta line, so the page reads like print set in one face. Mono only appears where a number or code is being read.

### Hierarchy
- **Display** (700, clamp(34px, 5vw, 60px), 1.05): one per page, the page's promise ("Kiểm tra trước khi chuyển tiền.").
- **Headline** (700, 21px, 1.25): sheet titles and section heads.
- **Title** (600, 16px, 1.35): post titles, card heads, author names (700).
- **Body** (400, 15–16px, 1.6): post bodies and explanations, max ~52ch in heroes.
- **Label** (600, 13px): meta lines, timestamps, typology, in the subtle grey.
- **Mono** (500, 14px): counts, amounts, account numbers, countdowns, code.

### Named Rules
**The Readable Floor Rule.** Consumer text is at least 15px (13px only for meta lines) and is set in rem so Dễ đọc (114% root) grows it; never shrink a label to fit a 375px row, wrap it.

**The Mono Measures Rule.** Mono is for numbers with a unit, codes and account numbers, never for a heading or a sentence.

## Layout

- **Shell:** mobile first. Below `lg`, a 56px top bar (☰ · logo · Trợ lý AI, hides on scroll down) and a 60px docked bottom bar with safe-area padding; the drawer pushes the app right by min(82vw, 340px) and scales it to 0.92 with 28px corners. From `lg`, a fixed 264px left rail replaces both bars.
- **Feed and post pages:** one 640px column, hairline-separated rows, 16px side padding; from `lg` the column gets hairline side borders.
- **Kiểm tra:** a 720px single column for the composer; results use the 12-column grid inside a 1360px container (7/5 split on `lg`).
- **Specialist:** full-width workspace on a 22px dot grid.
- **Rhythm:** 12px between composer controls, 16px row padding in the feed, 24px between grid cells, 20px inside cards. Every interactive target is at least 48px below `lg` (44px allowed for inline post actions).

## Elevation & Depth

Flat by default: surfaces separate by a 1px hairline and a tonal step (canvas → surface → elevated). Shadows appear only on things that float: sheets, the toast, the active nav tile and the raised camera button.

### Shadow Vocabulary
- **Float low** (`0 6px 16px -8px rgba(0,0,0,.6)` dark): toasts and small popovers.
- **Float high** (`0 32px 80px -28px rgba(0,0,0,.85)` dark): sheets and dialogs.
- **Nav lift** (`0 10px 24px -12px` of the ink colour): the active nav tile; the camera button adds a 5px canvas ring to cut itself out of the bar.

### Named Rules
**The Flat Page Rule.** Anything in the page plane (feed rows, cards, panels) has no drop shadow. Only layers that leave the page cast one.

## Shapes

Firm rounded corners, never pill-shaped for primary actions: 12px on controls and inputs, 16px on cards, 20px on sheets (top corners on mobile), 6px on tags. Pills are reserved for avatars, risk chips, post actions, the camera button and toggles. The fold motif is a 10px diagonal cut on the top-right corner (the nav tile, the logo), with a triangular flap in a mid grey. Borders are 1px (1.5px in Dễ đọc).

## Components

### Buttons
Quiet at rest, decisive when pressed.
- **Primary:** inverse fill (white on dark), 700 weight, 48–56px tall, 12px corners, full width in forms.
- **Ghost:** canvas fill with a 1px strong border; used for secondary actions such as "Nhờ người thân xem giúp".
- **Text action:** underlined at 4px offset; "Tiếp tục chuyển" is a text action on purpose.
- **Press:** every `.pressable` scales to 0.92 and drops 1px in 120ms, then springs back (`cubic-bezier(0.34, 1.4, 0.64, 1)`), with a short haptic tick where supported.

### Post Card (signature)
Threads-style row: 40px avatar (filled white "F" for seed posts), bold author, ✓ verified badge, relative time, a subtle meta line, title, body, optional hairline box for masked account/domain. The action row is Đồng tình (hand, toggles, count) · Bình luận · Đăng lại (counts as the same single agree; shows "Bạn đã đăng lại") · Chia sẻ · Lưu. Each action has its own micro-animation: wave + ripple + burst, sheet spin, send/check, bookmark drop.

### Comment thread
Rounded bubble per comment with a 36px avatar disc (28px for replies) coloured from the author's pseudonym, so one person reads the same colour across a thread. Replies sit one level deep behind a 2px hairline rail. Under each bubble: reaction pills (emoji + count, the viewer's own reactions use the strong border), a smile-plus button and Trả lời.
- **Reactions:** the picker springs up from the button and its six emoji pop in one after another; hovering an emoji lifts and enlarges it with its label. Choosing one floats a large copy of the emoji up out of the bubble, pops the pill, bursts particles and flips the count; double-tapping a bubble sends ❤️. Light haptic tick on Android.
- **Reply:** the composer opens under the thread with "Trả lời Ẩn danh #XXXX"; Ctrl/⌘+Enter sends, Escape cancels; the new reply flashes once when it lands. While the AI check runs the button reads "AI đang kiểm tra…".

### Navigation (signature)
- **Bottom bar:** docked, canvas-coloured, icon-only (labels appear in Dễ đọc). The active tab sits on a white tile with the folded corner. Changing tab lifts a two-sided sheet that arcs to the new tab while turning 360°, icons on the way flip like dominoes, the tile lands with a squash and its flap folds down. Re-tapping the active tab flutters the flap and scrolls to top.
- **Camera (centre):** a raised 50px white disc ringed by the canvas, with four viewfinder brackets that breathe. Tapping locks the brackets, blinks a six-blade shutter inside the disc, flashes, then a full-screen shutter grows from the button and opens only once the scanner sheet is ready.
- **Rail / drawer:** Đăng, Dễ đọc and Sáng/Tối squares, feed filters (user) or ops tabs (specialist), the specialist live status, the mode switch.

### Inputs / Fields
- **Style:** 12px corners, 1px border on a surface well, 16px text, 48px min height.
- **Focus:** border becomes the active ink and a 4px soft ring appears; pasting flashes the field.
- **Call switch:** amber outline at rest, red fill and warning text when on.

### Sheets and Toasts
Sheets slide up with a spring (460ms) over a fading scrim and trap focus; toasts rise from the bottom with a blur-in and stay 2.4s.

### Verdict and Relief Stage
The verdict word is coloured by risk; evidence rows are plain-language and numbered. The relief stage draws grey columns that turn red only at the danger level. The 15-second brake opens only from "Tiếp tục chuyển" and never covers the evidence.

### Specialist Effects
Dot grid + grain on pure black, card borders that draw in, a cursor-following glow and border light, a 3D tilt on hover (cards under 480px tall), a page scan line with a top-down content reveal, headings that decode, count-up numbers, a live dot with a typed status line.

## Do's and Don'ts

### Do:
- **Do** keep colour for risk only; everything else is ink and paper.
- **Do** make the primary action the inverse of the canvas and keep one per screen.
- **Do** give every tap a named response (press, spring, haptic, micro-animation) and keep animations under ~650ms except deliberate sequences (nav page-turn, camera shutter).
- **Do** write consumer text in plain Vietnamese, short sentences, no em dashes; route detector strings through `src/components/shared/plain-copy.ts`.
- **Do** keep 48px touch targets below `lg` and wrap labels at 375px instead of shrinking them.
- **Do** render `/guardian/*` on the light sheet, set before first paint.
- **Do** honour Dễ đọc (114% root, 1.5px borders, visible nav labels) and `prefers-reduced-motion` (static states, no flips, the camera opens the scanner directly).
- **Do** label anything not live: "Mô phỏng" on the 30-minute lock, "Bài mẫu" on seed posts, SIMO as "định dạng đề xuất, chưa tích hợp".

### Don't:
- **Don't** reintroduce lime, violet "UV" tints, Tektur or any decorative accent colour.
- **Don't** add drop shadows to anything in the page plane, or glass blur and gradient text for decoration.
- **Don't** make primary action buttons pill-shaped.
- **Don't** auto-open the brake when a verdict arrives, or let it cover the evidence.
- **Don't** use MoMo branding or claim integrations that do not exist.
- **Don't** invent telemetry or figures; published numbers come only from the dated live holdout.
