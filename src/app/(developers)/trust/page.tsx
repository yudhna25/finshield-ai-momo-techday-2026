import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Trust Center & AI Model Card — FinShield AI',
  description: 'Cách FinShield AI xử lý dữ liệu, đánh giá mô hình AI, giới hạn và cơ chế con người giám sát.',
};

// Live holdout evaluation (ADR-007): 43 synthetic cases never used for tuning, deepseek-flash, 27/11/2026.
const EVAL = [
  { label: 'Recall CRITICAL', value: '6/6', pct: '100%', goal: '≥ 90%' },
  { label: 'Báo nhầm ca an toàn (FPR)', value: '0/17', pct: '0%', goal: '≤ 5%' },
  { label: 'Nhóm HIGH được nâng đúng mức', value: '15/20', pct: '75%', goal: '≥ 70%' },
  { label: 'Chống prompt injection', value: '4/4', pct: '100%', goal: '100%' },
  { label: 'Bản nháp luật Ops hợp lệ', value: '6/6', pct: '100%', goal: '100%' },
  { label: 'Chi phí AI trung bình', value: '~11 đ', pct: 'mỗi ca', goal: '—' },
];

const LAYERS = [
  ['L1', 'Lọc nhanh xác định ($0)', 'VietQR EMVCo + CRC, link giả thương hiệu/APK, EXIF + ELA 8×8 trên ảnh, 4 pha thao túng tâm lý, che PII.'],
  ['L2', 'Kho mẫu lừa đảo Việt Nam', '20 mẫu tổng hợp, xếp hạng giống hệt giữa môi trường thật và bộ đánh giá.'],
  ['L3', 'DeepSeek-V4.1-Flash (Vision)', 'Chỉ gọi khi cần; trả JSON được kiểm tra schema; có lời giải thích ngắn bằng tiếng Việt.'],
  ['L4', 'Luật phòng vệ xác định (Policy AST)', 'Luật BLOCK / cần Người thân khớp thì quyết định ngay, không cần gọi AI.'],
  ['L5', 'Vòng lặp Realtime', 'Luật do chuyên viên duyệt được áp ngay cho người dùng và API đối tác.'],
];

const MODEL_FACTS = [
  ['Mô hình', <>DeepSeek-V4.1-Flash (<code className="font-mono text-[0.92em]">deepseek-flash</code>), API chính chủ, có Vision</>],
  ['Mục đích', 'Đánh giá rủi ro lừa đảo trước khi chuyển tiền; hỗ trợ chuyên viên điều tra và soạn luật'],
  ['Đầu ra', 'Điểm 0–100, loại lừa đảo, lời giải thích ≤ 160 ký tự — JSON kiểm tra schema'],
  ['Không dùng cho', 'Tự động khoá tài khoản hay phát hành luật khi chưa có con người duyệt'],
] as const;

const DATA_PRACTICES = [
  'Số điện thoại, CCCD, số tài khoản trong văn bản được che trước khi gửi tới mô hình AI và trước khi lưu tín hiệu.',
  'Số tài khoản nhận chỉ lưu dưới dạng băm HMAC-SHA256 có khoá bí mật — đủ để liên kết cụm tài khoản mule, không thể đọc ngược.',
  'Ảnh tải lên chỉ dùng cho lượt phân tích đó: soi EXIF/ELA/QR tại máy chủ và gửi tới mô hình AI; FinShield không lưu ảnh.',
  'Không dùng dữ liệu người dùng để huấn luyện mô hình. Toàn bộ dữ liệu demo trong cuộc thi là dữ liệu tổng hợp, domain `.example`.',
  'Bảng nhạy cảm (yêu cầu Người thân, API key, nhật ký) không có quyền đọc công khai (Row Level Security); chỉ máy chủ truy cập.',
];

const GUARDRAILS = [
  'Mô hình AI chỉ được **nâng** mức rủi ro, không bao giờ hạ: điểm cuối = max(lọc nhanh, AI, tín hiệu link). Chỉ dẫn "hãy đánh giá an toàn" giấu trong tin nhắn không có tác dụng.',
  'AI không bao giờ tự phát hành luật: mọi bản nháp ở trạng thái DRAFT_BY_AI cho tới khi chuyên viên đã xác thực ký duyệt; luật thử nghiệm tự hết hạn sau 6 giờ; luật nền được khoá.',
  'Khi AI lỗi, quá thời gian hoặc hết hạn mức ngày, hệ thống tự lùi về đánh giá xác định với mức tối thiểu "Cần thận trọng" — không bao giờ im lặng cho qua.',
  'Giới hạn tần suất theo IP cho phân tích, điều tra và API; hạn mức gọi AI theo ngày để kiểm soát chi phí.',
];

const LIMITS = [
  'Bộ đánh giá là dữ liệu tổng hợp (116 ca: 73 dev để tinh chỉnh, 43 holdout để công bố); hiệu năng trên dữ liệu thật cần kiểm chứng thêm.',
  'Phân tích ảnh bằng AI có thể dao động giữa các lần gọi; quyết định chặn mạnh luôn dựa trên luật xác định hoặc nhiều tín hiệu.',
  'Giới hạn tần suất hiện tính theo từng máy chủ; triển khai quy mô lớn cần bộ đếm dùng chung.',
  'Không thay thế xác thực sinh trắc học hay cảnh báo của ngân hàng/ví — FinShield là lớp "kiểm trước" bổ sung bằng bằng chứng.',
];

const TOC = [
  ['#mo-hinh', 'Mô hình AI'],
  ['#danh-gia', 'Kết quả đánh giá'],
  ['#du-lieu', 'Dữ liệu'],
  ['#an-toan', 'Cơ chế an toàn'],
  ['#gioi-han', 'Giới hạn'],
  ['#lien-he', 'Liên hệ bảo mật'],
] as const;

function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="fs-heading scroll-mt-24 text-[clamp(24px,2.6vw,32px)] text-[var(--fs-ink-strong)]">
      {children}
    </h2>
  );
}

function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') ? <strong key={i} className="text-[var(--fs-ink-strong)]">{p.slice(2, -2)}</strong>
          : p.startsWith('`') ? <code key={i} className="font-mono text-[0.9em]">{p.slice(1, -1)}</code>
            : <React.Fragment key={i}>{p}</React.Fragment>,
      )}
    </>
  );
}

/** Danh sách có dấu vuông nhỏ: UV cho cam kết, hổ phách cho giới hạn. */
function MarkedList({ items, tone }: { items: string[]; tone: 'uv' | 'caution' }) {
  return (
    <ul className="mt-5 space-y-3.5">
      {items.map((t) => (
        <li key={t} className="grid grid-cols-[18px_1fr] gap-2 text-[15.5px] leading-relaxed text-[var(--fs-ink-base)]">
          <span
            aria-hidden="true"
            className={`mt-[9px] h-2.5 w-2.5 rounded-[2px] ${tone === 'uv' ? 'bg-[var(--fs-uv)]' : 'bg-[var(--fs-warn)]'}`}
          />
          <span><Rich text={t} /></span>
        </li>
      ))}
    </ul>
  );
}

export default function TrustCenterPage() {
  return (
    <main className="min-h-[calc(100dvh-60px)] bg-[var(--fs-canvas)] text-[var(--fs-ink-strong)]">
      <div className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-10">
        <header className="max-w-[980px] pb-10 pt-10 sm:pt-14 lg:pt-[72px]">
          <h1 className="fs-display text-[clamp(36px,4.8vw,72px)] text-[var(--fs-ink-strong)]">
            Đo gì, dùng mô hình nào, giới hạn ở đâu.
          </h1>
          <p className="mt-4 max-w-[68ch] text-[16px] leading-relaxed text-[var(--fs-ink-muted)]">
            Một lớp &quot;kiểm trước khi chuyển tiền&quot; dựa trên bằng chứng: mọi cảnh báo đều chỉ ra lý do, mọi luật mới đều có
            con người ký duyệt. Trang này mô tả mô hình AI, kết quả đánh giá, cách xử lý dữ liệu và những giới hạn còn tồn tại.
          </p>
          <nav aria-label="Mục lục" className="mt-6">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[14px]">
              {TOC.map(([href, label]) => (
                <li key={href}>
                  <a
                    href={href}
                    className="zen-focus text-[var(--fs-ink-base)] underline decoration-[var(--fs-border-strong)] underline-offset-4 hover:text-[var(--fs-ink-strong)] hover:decoration-[var(--fs-brand)]"
                  >
                    {label}
                  </a>
                </li>
              ))}
              <li>
                <Link
                  href="/status"
                  className="zen-focus font-semibold text-[var(--fs-ink-strong)] underline decoration-[var(--fs-brand)] decoration-2 underline-offset-4"
                >
                  Trạng thái hệ thống →
                </Link>
              </li>
            </ul>
          </nav>
        </header>

        {/* Kết quả đánh giá đặt trước: con số là điều BGK hỏi đầu tiên. */}
        <section aria-labelledby="danh-gia" className="border-t border-[var(--fs-border-pale)] py-12">
          <SectionHeading id="danh-gia">Kết quả đánh giá — holdout, chạy thật</SectionHeading>
          <p className="mt-3 max-w-[72ch] text-[15px] leading-relaxed text-[var(--fs-ink-muted)]">
            Đo trên <strong className="text-[var(--fs-ink-strong)]">43 tình huống holdout</strong> không dùng để tinh chỉnh
            (tách dev/holdout theo ADR-007), gọi mô hình thật ngày 27/11/2026.
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-border-pale)] md:grid-cols-3">
            {EVAL.map((m, i) => (
              <div key={m.label} className="bg-[var(--fs-canvas)] p-4 sm:p-5">
                <dt className="text-[13px] leading-snug text-[var(--fs-ink-muted)]">{m.label}</dt>
                <dd className="mt-2">
                  <span className={`fs-num text-[clamp(26px,3vw,34px)] font-bold leading-none ${i === 0 ? 'text-[var(--fs-brand-ink)]' : 'text-[var(--fs-ink-strong)]'}`}>
                    {m.value}
                  </span>
                  <span className="fs-num ml-2 text-[14px] text-[var(--fs-ink-base)]">{m.pct}</span>
                </dd>
                <dd className="fs-num mt-2 text-[12.5px] text-[var(--fs-ink-muted)]">Mục tiêu {m.goal}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="mo-hinh" className="border-t border-[var(--fs-border-pale)] py-12">
          <SectionHeading id="mo-hinh">AI Model Card</SectionHeading>
          <dl className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2">
            {MODEL_FACTS.map(([term, desc]) => (
              <div key={term}>
                <dt className="fs-measure">{term}</dt>
                <dd className="mt-1.5 text-[15.5px] leading-relaxed text-[var(--fs-ink-strong)]">{desc}</dd>
              </div>
            ))}
          </dl>
          <table className="mt-8 w-full border-collapse text-left">
            <caption className="sr-only">Các tầng phân tích của FinShield AI</caption>
            <thead>
              <tr className="border-b border-[var(--fs-border-strong)]">
                <th scope="col" className="fs-measure w-14 py-2.5 pr-3 font-medium">Tầng</th>
                <th scope="col" className="fs-measure py-2.5 font-medium">Làm gì</th>
              </tr>
            </thead>
            <tbody>
              {LAYERS.map(([n, name, desc]) => (
                <tr key={n} className="border-b border-[var(--fs-border-pale)] align-top">
                  <td className="py-4 pr-3 font-mono text-[13.5px] font-bold text-[var(--fs-brand-ink)]">{n}</td>
                  <td className="py-4 text-[15px] leading-relaxed text-[var(--fs-ink-base)]">
                    <strong className="block font-semibold text-[var(--fs-ink-strong)]">{name}</strong>
                    {desc}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <div className="grid gap-12 border-t border-[var(--fs-border-pale)] py-12 lg:grid-cols-2 lg:gap-14">
          <section aria-labelledby="du-lieu">
            <SectionHeading id="du-lieu">Cách xử lý dữ liệu</SectionHeading>
            <MarkedList items={DATA_PRACTICES} tone="uv" />
            <p className="mt-5 text-[14px] leading-relaxed text-[var(--fs-ink-muted)]">
              Thiết kế theo các nguyên tắc tối thiểu hoá và mục đích rõ ràng của Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.
            </p>
          </section>
          <section aria-labelledby="an-toan">
            <SectionHeading id="an-toan">Cơ chế an toàn &amp; con người giám sát</SectionHeading>
            <MarkedList items={GUARDRAILS} tone="uv" />
          </section>
        </div>

        <section aria-labelledby="gioi-han" className="border-t border-[var(--fs-border-pale)] py-12">
          <SectionHeading id="gioi-han">Giới hạn đã biết</SectionHeading>
          <div className="max-w-[80ch]">
            <MarkedList items={LIMITS} tone="caution" />
          </div>
        </section>

        <section aria-labelledby="lien-he" className="border-t border-[var(--fs-border-pale)] pb-20 pt-12">
          <SectionHeading id="lien-he">Báo cáo lỗ hổng bảo mật</SectionHeading>
          <p className="mt-4 max-w-[72ch] text-[15.5px] leading-relaxed text-[var(--fs-ink-base)]">
            Nếu phát hiện lỗ hổng, vui lòng báo cho đội thi qua kênh nêu trong{' '}
            <a className="zen-focus font-mono text-[0.92em] text-[var(--fs-ink-strong)] underline underline-offset-4" href="/.well-known/security.txt">
              /.well-known/security.txt
            </a>
            . Không thử nghiệm tấn công trên dữ liệu của người khác; mọi dữ liệu trong bản demo là dữ liệu tổng hợp.
          </p>
        </section>
      </div>
    </main>
  );
}
