# Page Override — Family Guardian Co-Sign (`/guardian/[token]`)

- **Theme Lock:** **ALWAYS `light`** (AAA high contrast, never inverted to dark mode, theme toggle hidden on `/guardian/*`).
- **Geometry:** `rounded` + `comfortable` + `base-16` (`18px` body prose, `>= 56px` primary thumb button, generous `20px` card padding).
- **Human-Centered Elder Craft:**
  - Zero raw emoji (`🛑` replaced with oversized crisp `OctagonAlert` SVG icon).
  - Calm top safety guarantee banner (*"Trang này KHÔNG BAO GIỜ hỏi mật khẩu, OTP, số tài khoản..."*) styled as a clean verified-shield notice card.
  - High-legibility **4-Digit Verification Code Card** (`font-mono text-4xl tracking-[0.32em] tabular-nums`) in a calm emerald/teal trust container so relatives verify authenticity by voice call.
  - Clear visual risk summary card (big tabular VND amount, bold risk meter badge, crisp icon-led evidence bullets).
  - Sticky bottom frosted-glass action dock (`backdrop-blur-[20px]`, safe-area inset aware) with asymmetric `.pressable` pill buttons: oversized Danger Solid `"Khuyên [Tên] DỪNG giao dịch ngay"` primary CTA + subordinate Neutral outline `"Tôi đã gọi nói chuyện với [Tên]"`.
