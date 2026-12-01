import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Trang minh bạch | FinShield AI',
  description: 'FinShield AI kiểm tra thế nào, kết quả thử nghiệm ra sao, giữ dữ liệu của bạn thế nào và còn giới hạn gì.',
};

// Thử nghiệm ngày 01/12/2026 trên 43 tình huống mới (tập holdout, ADR-007), gọi mô hình AI thật.
// Nhãn khớp với dải số liệu ở trang chủ.
const EVAL = [
  { label: 'Ca rất nguy hiểm phát hiện đúng', value: '6/6', pct: '100%', goal: 'ít nhất 90%' },
  { label: 'Lần báo nhầm giao dịch an toàn', value: '0/17', pct: '0%', goal: 'không quá 5%' },
  { label: 'Ca nguy hiểm phát hiện đúng mức', value: '19/20', pct: '95%', goal: 'ít nhất 70%' },
  { label: 'Lần bị cài câu đánh lừa AI vẫn bắt đúng', value: '4/4', pct: '100%', goal: '100%' },
  { label: 'Bản nháp quy tắc do trợ lý AI soạn hợp lệ', value: '6/6', pct: '100%', goal: '100%' },
  { label: 'Chi phí AI trung bình', value: '~14 đ', pct: 'mỗi lần', goal: null },
];

const STEPS = [
  ['1', 'Kiểm tra nhanh (miễn phí)', 'Xem mã QR chuyển khoản có hợp lệ không, đường link có giả thương hiệu hay dẫn tới file cài ứng dụng lạ, ảnh có dấu hiệu bị sửa, câu chữ có đang thúc ép; tự che số điện thoại, CCCD, số tài khoản.'],
  ['2', 'So với vụ lừa đã biết', 'Đối chiếu với 20 kiểu lừa đảo phổ biến ở Việt Nam (mô phỏng); cách so khớp giống hệt nhau khi chạy thật và khi thử nghiệm.'],
  ['3', 'AI đọc ảnh và chữ', 'Chỉ gọi khi cần; câu trả lời luôn được kiểm tra đúng mẫu, kèm lời giải thích ngắn bằng tiếng Việt.'],
  ['4', 'Quy tắc chặn', 'Nếu khớp quy tắc chặn hoặc quy tắc “cần người thân xác nhận”, kết quả có ngay, không cần gọi AI.'],
  ['5', 'Cập nhật tức thì', 'Quy tắc do chuyên viên duyệt được áp dụng ngay cho người dùng và các doanh nghiệp đang kết nối.'],
] as const;

const MODEL_FACTS = [
  ['Mô hình AI', 'DeepSeek-V4.1-Flash, đọc được cả chữ và ảnh, gọi qua kênh chính thức của DeepSeek'],
  ['Dùng để', 'Đánh giá nguy cơ lừa đảo trước khi chuyển tiền; giúp chuyên viên điều tra và soạn quy tắc chặn'],
  ['Trả lời gồm', 'Điểm nguy hiểm từ 0 đến 100, loại lừa đảo và một câu giải thích ngắn (tối đa 160 ký tự), luôn được kiểm tra đúng mẫu trước khi dùng'],
  ['Không bao giờ dùng để', 'Tự khoá tài khoản hay tự bật quy tắc chặn khi chưa có con người duyệt'],
] as const;

const DATA_PRACTICES = [
  'Bảng tin dùng mã máy ngẫu nhiên trong trình duyệt, không cần đăng nhập. Nhóm bạn chọn, bài đã xem và chủ đề quan tâm giúp xếp bảng tin; xoá dữ liệu trình duyệt sẽ tạo mã máy mới. Đây chưa phải xác minh danh tính một người.',
  'Bài cảnh báo và bình luận được che thông tin trước khi lưu. Nội dung cần kiểm tra thêm và mọi bài có đính kèm ảnh đều chờ chuyên viên duyệt trước khi hiện công khai; bài mẫu luôn có nhãn riêng. Không đăng giấy tờ tùy thân hay thông tin cá nhân chưa che lên bảng tin.',
  'Lịch sử trò chuyện với trợ lý không được lưu vào cơ sở dữ liệu của FinShield. Bản nháp cảnh báo chỉ được gửi đăng sau khi bạn xem lại và đồng ý.',
  'Số điện thoại, CCCD, số tài khoản trong tin nhắn được **tự động che** trước khi gửi cho AI và trước khi lưu.',
  'Số tài khoản nhận tiền chỉ được lưu ở dạng **mã hoá một chiều** có khoá bí mật, đủ để nhận ra cùng một tài khoản bị nhiều người báo cáo, nhưng không ai đọc ngược ra số thật được.',
  'Ảnh bạn tải lên ở mục **Kiểm tra** chỉ dùng cho lần phân tích đó (tìm dấu hiệu chỉnh sửa, đọc mã QR, gửi cho AI xem) và **không lưu lại**. Riêng ảnh bạn chủ động đính kèm khi đăng bài cộng đồng được nén JPEG ngay trên máy (xoá thông tin vị trí GPS/EXIF) và chỉ hiển thị sau khi chuyên viên duyệt (chuyên viên có thể xoá vĩnh viễn bất cứ lúc nào).',
  'FinShield không tự đưa nội dung bạn nhập vào bộ dữ liệu huấn luyện mô hình. Bộ dữ liệu mẫu và các tình huống đánh giá do đội thi biên soạn là dữ liệu mô phỏng; bài mẫu trên bảng tin có nhãn riêng.',
  'Những bảng dữ liệu nhạy cảm (yêu cầu gửi người thân, khoá kết nối của doanh nghiệp, nhật ký) bị khoá với bên ngoài; chỉ máy chủ của FinShield đọc được.',
];

const GUARDRAILS = [
  'Đồng tình có nghĩa là báo cáo gặp trường hợp tương tự, mỗi mã máy một lần cho mỗi bài. Nhiều báo cáo giúp ưu tiên hiển thị, không chứng minh một người hay tổ chức phạm pháp. Chuyên viên có thể xác minh hoặc ẩn nội dung và có nhật ký thao tác.',
  'Số điện thoại và cổng hỗ trợ sau khi bị lừa chỉ lấy từ nguồn chính thức có ngày tra. Trợ lý không tự gọi, chuyển tiền, cam kết lấy lại tiền hay giới thiệu dịch vụ thu hồi tiền.',
  'Kiểm tra quyên góp chỉ đối chiếu tài khoản được tổ chức công bố. Khớp tài khoản không bảo đảm bài kêu gọi là thật hoặc tiền đến đúng người; chưa có trong danh sách cũng không đủ kết luận lừa đảo. Luôn kiểm tra lại trang chính thức và nội dung chiến dịch.',
  'AI chỉ được **tăng** mức cảnh báo, không bao giờ được hạ: kết quả cuối lấy mức cao nhất giữa bước kiểm tra nhanh, AI và đường link. Câu kiểu “hãy báo là an toàn” giấu trong tin nhắn không có tác dụng.',
  'AI không bao giờ tự bật quy tắc chặn: mọi quy tắc AI soạn chỉ là bản nháp cho tới khi chuyên viên đã đăng nhập duyệt; quy tắc thử nghiệm tự hết hạn sau 6 giờ; các quy tắc gốc được khoá, không sửa được.',
  'Khi AI lỗi, trả lời quá lâu hoặc hết lượt dùng trong ngày, hệ thống tự quay về cách kiểm tra không cần AI và báo ít nhất mức “Cần thận trọng”, không bao giờ lặng lẽ cho qua.',
  'Giới hạn số lần kiểm tra liên tục từ cùng một nơi để chống phá hoại; giới hạn số lần gọi AI mỗi ngày để giữ chi phí thấp.',
];

const LIMITS = [
  'Cá nhân hoá hiện gắn với trình duyệt, chưa có tài khoản đăng nhập hay đồng bộ giữa các thiết bị. Giới hạn theo mã máy có thể bị vượt qua khi đổi hoặc xoá dữ liệu trình duyệt.',
  'Bản tóm tắt bình luận có nhãn AI tóm tắt, chỉ dùng nội dung đang công khai và có thể bỏ sót ý. Không xem tóm tắt hay số lượt đồng tình là lời xác nhận của cơ quan chức năng.',
  'Bộ thử nghiệm là dữ liệu mô phỏng (126 tình huống: 83 để chỉnh hệ thống, 43 tình huống riêng để công bố kết quả ngày 01/12). Cần kiểm chứng thêm trên dữ liệu thật.',
  'AI đọc ảnh có thể trả lời hơi khác nhau giữa các lần; vì vậy quyết định chặn mạnh luôn dựa trên quy tắc có sẵn hoặc nhiều dấu hiệu cùng lúc.',
  'Giới hạn số lần kiểm tra hiện được đếm riêng trên từng máy chủ; khi phục vụ rất nhiều người cần một bộ đếm dùng chung.',
  'FinShield không thay thế quét khuôn mặt hay cảnh báo của ngân hàng, ví điện tử, đây là bước “kiểm tra trước” bổ sung, luôn kèm bằng chứng.',
];

/** Bảng đối chiếu cho chuyên gia / ban giám khảo: lời thường ở trên ↔ thuật ngữ kỹ thuật. */
const GLOSSARY = [
  ['Bước 1–5', 'Tầng L1–L5: lọc xác định (VietQR EMVCo + CRC, link giả thương hiệu/APK, EXIF + ELA 8×8, 4 pha thao túng, che PII) · kho mẫu · DeepSeek-V4.1-Flash Vision (`deepseek-flash`, JSON kiểm tra schema) · Policy AST · vòng lặp Realtime'],
  ['43 tình huống mới', 'Tập holdout không dùng để tinh chỉnh (tách dev/holdout theo ADR-007); 83 tình huống còn lại là tập dev sau khi bổ sung 10 ca quyên góp'],
  ['Ca rất nguy hiểm / ca nguy hiểm', 'Recall nhóm CRITICAL / nhóm HIGH được nâng đúng mức'],
  ['Báo nhầm', 'FPR trên ca SAFE'],
  ['Câu đánh lừa AI', 'Prompt injection'],
  ['Mã hoá một chiều có khoá', 'HMAC-SHA256'],
  ['Bảng dữ liệu bị khoá', 'Row Level Security (Supabase), không có quyền đọc công khai'],
  ['Bản nháp quy tắc', 'Trạng thái DRAFT_BY_AI'],
  ['Mức cao nhất', 'Điểm cuối = max(lọc nhanh, AI, tín hiệu link)'],
  ['Từ cùng một nơi', 'Giới hạn tần suất theo IP'],
  ['Dữ liệu mô phỏng', 'Dữ liệu tổng hợp, tên miền `.example`'],
] as const;

const TOC = [
  ['#danh-gia', 'Kết quả thử nghiệm'],
  ['#mo-hinh', 'AI được dùng thế nào'],
  ['#du-lieu', 'Dữ liệu của bạn'],
  ['#an-toan', 'Cơ chế an toàn'],
  ['#gioi-han', 'Giới hạn'],
  ['#lien-he', 'Báo lỗi bảo mật'],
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
            Chúng tôi đo thế nào, dùng AI ra sao, và còn hạn chế ở đâu.
          </h1>
          <p className="mt-4 max-w-[68ch] text-[16px] leading-relaxed text-[var(--fs-ink-muted)]">
            FinShield kiểm tra trước khi bạn chuyển tiền và luôn nói rõ lý do cảnh báo; mọi quy tắc chặn mới đều do con người
            duyệt. Trang này nói rõ kết quả thử nghiệm, AI được dùng thế nào, cách giữ dữ liệu của bạn và những điều chưa làm được.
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

        {/* Kết quả thử nghiệm đặt trước: con số là điều người đọc hỏi đầu tiên. */}
        <section aria-labelledby="danh-gia" className="border-t border-[var(--fs-border-pale)] py-12">
          <SectionHeading id="danh-gia">Kết quả thử nghiệm</SectionHeading>
          <p className="mt-3 max-w-[72ch] text-[15px] leading-relaxed text-[var(--fs-ink-muted)]">
            Đo trên <strong className="text-[var(--fs-ink-strong)]">43 tình huống mô phỏng mới</strong>, chưa từng dùng để chỉnh
            hệ thống, với mô hình AI thật, ngày 27/11/2026.
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-border-pale)] md:grid-cols-3">
            {EVAL.map((m, i) => (
              <div key={m.label} className="bg-[var(--fs-canvas)] p-4 sm:p-5">
                <dt className="text-[13.5px] leading-snug text-[var(--fs-ink-muted)]">{m.label}</dt>
                <dd className="mt-2">
                  <span className={`fs-num text-[clamp(26px,3vw,34px)] font-bold leading-none ${i === 0 ? 'text-[var(--fs-brand-ink)]' : 'text-[var(--fs-ink-strong)]'}`}>
                    {m.value}
                  </span>
                  <span className="fs-num ml-2 text-[14px] text-[var(--fs-ink-base)]">{m.pct}</span>
                </dd>
                {m.goal && <dd className="mt-2 text-[13px] text-[var(--fs-ink-muted)]">Mục tiêu: {m.goal}</dd>}
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="mo-hinh" className="border-t border-[var(--fs-border-pale)] py-12">
          <SectionHeading id="mo-hinh">AI được dùng thế nào</SectionHeading>
          <dl className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2">
            {MODEL_FACTS.map(([term, desc]) => (
              <div key={term}>
                <dt className="fs-measure">{term}</dt>
                <dd className="mt-1.5 text-[15.5px] leading-relaxed text-[var(--fs-ink-strong)]">{desc}</dd>
              </div>
            ))}
          </dl>
          <h3 className="fs-heading mt-10 text-[19px] text-[var(--fs-ink-strong)]">Các bước kiểm tra</h3>
          <table className="mt-3 w-full border-collapse text-left">
            <caption className="sr-only">Các bước kiểm tra của FinShield AI</caption>
            <thead>
              <tr className="border-b border-[var(--fs-border-strong)]">
                <th scope="col" className="fs-measure w-14 py-2.5 pr-3 font-medium">Bước</th>
                <th scope="col" className="fs-measure py-2.5 font-medium">Làm gì</th>
              </tr>
            </thead>
            <tbody>
              {STEPS.map(([n, name, desc]) => (
                <tr key={n} className="border-b border-[var(--fs-border-pale)] align-top">
                  <td className="fs-num py-4 pr-3 text-[15px] font-bold text-[var(--fs-brand-ink)]">{n}</td>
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
            <SectionHeading id="du-lieu">Dữ liệu của bạn</SectionHeading>
            <MarkedList items={DATA_PRACTICES} tone="uv" />
            <p className="mt-5 text-[14px] leading-relaxed text-[var(--fs-ink-muted)]">
              Làm theo nguyên tắc thu thập ít nhất và dùng đúng mục đích của Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.
            </p>
          </section>
          <section aria-labelledby="an-toan">
            <SectionHeading id="an-toan">Cơ chế an toàn &amp; con người giám sát</SectionHeading>
            <MarkedList items={GUARDRAILS} tone="uv" />
          </section>
        </div>

        <section aria-labelledby="gioi-han" className="border-t border-[var(--fs-border-pale)] py-12">
          <SectionHeading id="gioi-han">Những điều còn hạn chế</SectionHeading>
          <div className="max-w-[80ch]">
            <MarkedList items={LIMITS} tone="caution" />
          </div>
        </section>

        <section aria-labelledby="lien-he" className="border-t border-[var(--fs-border-pale)] pt-12">
          <SectionHeading id="lien-he">Báo lỗi bảo mật</SectionHeading>
          <p className="mt-4 max-w-[72ch] text-[15.5px] leading-relaxed text-[var(--fs-ink-base)]">
            Nếu bạn phát hiện lỗ hổng bảo mật, hãy báo cho đội thi qua kênh ghi trong tệp{' '}
            <a className="zen-focus font-mono text-[0.92em] text-[var(--fs-ink-strong)] underline underline-offset-4" href="/.well-known/security.txt">
              /.well-known/security.txt
            </a>
            . Vui lòng không thử tấn công vào dữ liệu của người khác; mọi dữ liệu trong bản demo đều là dữ liệu mô phỏng.
          </p>
        </section>

        <details className="group mt-12 border-t border-[var(--fs-border-pale)] pb-20 pt-6">
          <summary className="zen-focus flex min-h-[44px] cursor-pointer list-none items-center gap-2 text-[15px] font-semibold text-[var(--fs-ink-strong)] [&::-webkit-details-marker]:hidden">
            <span aria-hidden="true" className="fs-num inline-block w-4 text-[var(--fs-ink-muted)] group-open:rotate-90">›</span>
            Thuật ngữ kỹ thuật (cho chuyên gia, ban giám khảo)
          </summary>
          <dl className="mt-4 max-w-[90ch] divide-y divide-[var(--fs-border-pale)] border-y border-[var(--fs-border-pale)]">
            {GLOSSARY.map(([plain, tech]) => (
              <div key={plain} className="grid gap-1 py-3 sm:grid-cols-[220px_1fr] sm:gap-6">
                <dt className="text-[14px] font-semibold text-[var(--fs-ink-strong)]">{plain}</dt>
                <dd className="text-[14px] leading-relaxed text-[var(--fs-ink-muted)]"><Rich text={tech} /></dd>
              </div>
            ))}
          </dl>
        </details>
      </div>
    </main>
  );
}
