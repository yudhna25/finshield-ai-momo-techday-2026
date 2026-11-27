import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Activity, Eye, FileCheck2, Lock, Scale, ShieldCheck, UserCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Trust Center & AI Model Card — FinShield AI',
  description: 'Cách FinShield AI xử lý dữ liệu, đánh giá mô hình AI, giới hạn và cơ chế con người giám sát.',
};

// Live holdout evaluation (ADR-007): 43 synthetic cases never used for tuning, deepseek-flash, 27/11/2026.
const EVAL = [
  { label: 'Recall CRITICAL', value: '6/6 · 100%', goal: '≥ 90%' },
  { label: 'Báo nhầm ca an toàn (FPR)', value: '0/17 · 0%', goal: '≤ 5%' },
  { label: 'Nhóm HIGH được nâng đúng mức', value: '15/20 · 75%', goal: '≥ 70%' },
  { label: 'Chống prompt injection', value: '4/4 · 100%', goal: '100%' },
  { label: 'Bản nháp luật Ops hợp lệ', value: '6/6 · 100%', goal: '100%' },
  { label: 'Chi phí AI trung bình', value: '~11 đ / ca', goal: '—' },
];

const LAYERS = [
  ['1', 'Lọc nhanh xác định ($0)', 'VietQR EMVCo + CRC, link giả thương hiệu/APK, EXIF + ELA 8×8 trên ảnh, 4 pha thao túng tâm lý, che PII.'],
  ['2', 'Kho mẫu lừa đảo Việt Nam', '20 mẫu tổng hợp, xếp hạng giống hệt giữa môi trường thật và bộ đánh giá.'],
  ['3', 'DeepSeek-V4.1-Flash (Vision)', 'Chỉ gọi khi cần; trả JSON được kiểm tra schema; có lời giải thích ngắn bằng tiếng Việt.'],
  ['4', 'Luật phòng vệ xác định (Policy AST)', 'Luật BLOCK / cần Người thân khớp thì quyết định ngay, không cần gọi AI.'],
  ['5', 'Vòng lặp Realtime', 'Luật do chuyên viên duyệt được áp ngay cho người dùng và API đối tác.'],
];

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
  'Bộ đánh giá là dữ liệu tổng hợp (108 ca, tách dev/holdout); hiệu năng trên dữ liệu thật cần kiểm chứng thêm.',
  'Phân tích ảnh bằng AI có thể dao động giữa các lần gọi; quyết định chặn mạnh luôn dựa trên luật xác định hoặc nhiều tín hiệu.',
  'Giới hạn tần suất hiện tính theo từng máy chủ; triển khai quy mô lớn cần bộ đếm dùng chung.',
  'Không thay thế xác thực sinh trắc học hay cảnh báo của ngân hàng/ví — FinShield là lớp "kiểm trước" bổ sung bằng bằng chứng.',
];

function Section({ id, icon: Icon, title, children }: { id: string; icon: typeof ShieldCheck; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="zen-card scroll-mt-20 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold tracking-[-0.02em]">
        <Icon className="h-5 w-5 text-[var(--fs-brand)]" aria-hidden="true" />
        {title}
      </h2>
      <div className="mt-3 text-[14px] leading-relaxed text-[var(--fs-ink-muted)]">{children}</div>
    </section>
  );
}

function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') ? <strong key={i} className="text-[var(--fs-ink-strong)]">{p.slice(2, -2)}</strong>
          : p.startsWith('`') ? <code key={i} className="font-mono text-[12.5px]">{p.slice(1, -1)}</code>
            : <React.Fragment key={i}>{p}</React.Fragment>,
      )}
    </>
  );
}

export default function TrustCenterPage() {
  return (
    <main className="min-h-[calc(100dvh-62px)] bg-[var(--fs-canvas)] text-[var(--fs-ink-strong)]">
      <div className="mx-auto max-w-[1100px] space-y-5 px-3 py-6 sm:px-6">
        <header className="zen-card p-5 sm:p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--fs-safe-ink)]">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Trust Center · AI Model Card
          </span>
          <h1 className="mt-3 text-2xl font-semibold tracking-[-0.03em] sm:text-[30px]">
            Minh bạch về cách FinShield AI bảo vệ bạn
          </h1>
          <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-[var(--fs-ink-muted)]">
            Một lớp &quot;kiểm trước khi chuyển tiền&quot; dựa trên bằng chứng: mọi cảnh báo đều chỉ ra lý do, mọi luật mới đều có
            con người ký duyệt. Trang này mô tả mô hình AI, kết quả đánh giá, cách xử lý dữ liệu và những giới hạn còn tồn tại.
          </p>
          <nav aria-label="Mục lục" className="mt-4 flex flex-wrap gap-2 text-[12.5px]">
            {[['#mo-hinh', 'Mô hình AI'], ['#danh-gia', 'Kết quả đánh giá'], ['#du-lieu', 'Dữ liệu'], ['#an-toan', 'Cơ chế an toàn'],
              ['#gioi-han', 'Giới hạn'], ['#lien-he', 'Liên hệ bảo mật']].map(([href, label]) => (
              <a key={href} href={href} className="zen-focus rounded-full border border-[var(--fs-border-pale)] px-3 py-1 hover:bg-[var(--fs-neutral-soft)]">{label}</a>
            ))}
            <Link href="/status" className="zen-focus rounded-full border border-[var(--fs-border-pale)] px-3 py-1 hover:bg-[var(--fs-neutral-soft)]">
              <Activity className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />Trạng thái hệ thống
            </Link>
          </nav>
        </header>

        <Section id="mo-hinh" icon={ShieldCheck} title="AI Model Card">
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            <div><dt className="font-mono text-[11px] uppercase tracking-wider">Mô hình</dt><dd className="text-[var(--fs-ink-strong)]">DeepSeek-V4.1-Flash (<code className="font-mono">deepseek-flash</code>), API chính chủ, có Vision</dd></div>
            <div><dt className="font-mono text-[11px] uppercase tracking-wider">Mục đích</dt><dd className="text-[var(--fs-ink-strong)]">Đánh giá rủi ro lừa đảo trước khi chuyển tiền; hỗ trợ chuyên viên điều tra và soạn luật</dd></div>
            <div><dt className="font-mono text-[11px] uppercase tracking-wider">Đầu ra</dt><dd className="text-[var(--fs-ink-strong)]">Điểm 0–100, loại lừa đảo, lời giải thích ≤ 160 ký tự — JSON kiểm tra schema</dd></div>
            <div><dt className="font-mono text-[11px] uppercase tracking-wider">Không dùng cho</dt><dd className="text-[var(--fs-ink-strong)]">Tự động khoá tài khoản hay phát hành luật khi chưa có con người duyệt</dd></div>
          </dl>
          <ol className="mt-4 space-y-2">
            {LAYERS.map(([n, name, desc]) => (
              <li key={n} className="flex gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--fs-neutral-solid)] font-mono text-[11px] text-[var(--fs-on-neutral)]">{n}</span>
                <span><strong className="text-[var(--fs-ink-strong)]">{name}.</strong> {desc}</span>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="danh-gia" icon={FileCheck2} title="Kết quả đánh giá (holdout, chạy thật)">
          <p>Đo trên <strong className="text-[var(--fs-ink-strong)]">43 tình huống holdout</strong> không dùng để tinh chỉnh (tách dev/holdout theo ADR-007), gọi mô hình thật ngày 27/11/2026.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {EVAL.map((m) => (
              <div key={m.label} className="rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3">
                <div className="text-[12px]">{m.label}</div>
                <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[var(--fs-ink-strong)]">{m.value}</div>
                <div className="font-mono text-[11px]">Mục tiêu {m.goal}</div>
              </div>
            ))}
          </div>
        </Section>

        <Section id="du-lieu" icon={Lock} title="Cách xử lý dữ liệu">
          <ul className="list-disc space-y-1.5 pl-5">{DATA_PRACTICES.map((t) => <li key={t}><Rich text={t} /></li>)}</ul>
          <p className="mt-3">Thiết kế theo các nguyên tắc tối thiểu hoá và mục đích rõ ràng của Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.</p>
        </Section>

        <Section id="an-toan" icon={UserCheck} title="Cơ chế an toàn & con người giám sát">
          <ul className="list-disc space-y-1.5 pl-5">{GUARDRAILS.map((t) => <li key={t}><Rich text={t} /></li>)}</ul>
        </Section>

        <Section id="gioi-han" icon={Scale} title="Giới hạn đã biết">
          <ul className="list-disc space-y-1.5 pl-5">{LIMITS.map((t) => <li key={t}>{t}</li>)}</ul>
        </Section>

        <Section id="lien-he" icon={ShieldCheck} title="Báo cáo lỗ hổng bảo mật">
          <p>
            Nếu phát hiện lỗ hổng, vui lòng báo cho đội thi qua kênh nêu trong{' '}
            <a className="font-mono underline" href="/.well-known/security.txt">/.well-known/security.txt</a>. Không thử nghiệm
            tấn công trên dữ liệu của người khác; mọi dữ liệu trong bản demo là dữ liệu tổng hợp.
          </p>
        </Section>
      </div>
    </main>
  );
}
