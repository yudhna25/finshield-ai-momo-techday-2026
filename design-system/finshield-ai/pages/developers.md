# Page Override — Public Shield API Portal (`/developers`)

- **Default Theme:** `dark` (ZEN Kaiz Carbon Obsidian `#111111` / `#191919`; toggleable in Top Bar).
- **Geometry:** `standard` (`8–12px` controls, `14–16px` panels) + `compact` density.
- **Layout Architecture — Stripe Docs × Resend × Linear Split Workbench (`max-w-[1440px]`):**
  - **Tight Precision Header:** Endpoint pill (`POST /api/v1/shield/check`), Layer 1 SLA badge (`< 200ms`), Zero-PII badge, concise 1-sentence value proposition.
  - **Compact Inline Sandbox Key Strip (`ApiKeyCard`):** Monospace key + 1-click Copy with spring check animation + Rate-Limit meter (`20 req/phút`) + Live Request Counter.
  - **2-Column Interactive Split Workbench (`LiveApiPlayground` + `CodeSnippetsTabs` integrated):**
    - *Left Pane:* 3 Quick Payload Presets (Quishing, Shipper VietQR, Clean Transfer) + Editable JSON Request terminal + Primary `.pressable` `"Gửi Request Thật"` CTA + Synchronized **`cURL / TypeScript / Python`** copy-ready snippet tabs directly linked to the live JSON body!
    - *Right Pane:* **Dual-Tab Live Response Inspector** with ZEN Kaiz sliding tab switch:
      1. **`JSON Phản hồi`:** Syntax-highlighted JSON tree/code block + HTTP status pill (`200 OK`) + `X-FinShield-Latency-Ms` SLA badge + Copy JSON button.
      2. **`Xem trước UI Đối tác`:** Live visual preview showing how a partner wallet (e.g., MoMo / digital bank) renders the exact API response before biometric/OTP confirmation (Risk Score gauge, Action badge, Matched Ops Policy IDs, Signals list)!
  - **Compact `ApiCheckResponse` Contract Table:** Crisp hairline divider table with monospace types and scannable partner guidance.
