'use client';

import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { plainTypology } from '@/components/shared/plain-copy';
import { RISK_LEVEL_LABELS_VI, SCAM_TYPOLOGY_LABELS_VI } from '@/shared/constants';
import type { ScamAlertRecord } from '@/shared/types';
import { formatRelativeTime, severityStyle } from './AlertQueuePanel';

const STATUS_VI: Record<ScamAlertRecord['status'], string> = {
  NEW: 'Chưa điều tra', INVESTIGATING: 'Đang điều tra', CONTAINED: 'Đã chặn',
};
const SOURCE_VI: Record<ScamAlertRecord['source'], string> = {
  USER_REPORT: 'Người dùng báo cáo', AUTO_SIGNAL: 'Hệ thống tự phát hiện', BATCH_IMPORT: 'File CSV', SIMULATED_DRILL: 'Diễn tập',
};
const vnd = (n?: number) => (n ? `${n.toLocaleString('vi-VN')} đ` : '—');

/** Bước 1 + 2 của trang Điều tra: chọn hồ sơ trong danh sách, rồi xem tóm tắt hồ sơ đang chọn. */
export function CasePicker({ alerts, selected, onSelect }: {
  alerts: ScamAlertRecord[];
  selected: ScamAlertRecord | null;
  onSelect: (alert: ScamAlertRecord) => void;
}) {
  const [query, setQuery] = useState('');
  // Chưa điều tra lên trước, rồi điểm rủi ro cao trước.
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...alerts]
      .sort((a, b) => Number(a.status !== 'NEW') - Number(b.status !== 'NEW') || b.riskScore - a.riskScore)
      .filter((a) => !q || `${a.id} ${SCAM_TYPOLOGY_LABELS_VI[a.typology]} ${a.maskedAccount ?? ''} ${a.domainNormalized ?? ''} ${a.piiRedactedPreview ?? ''}`.toLowerCase().includes(q))
      .slice(0, 40);
  }, [alerts, query]);

  return (
    <div className="space-y-4">
      <section aria-labelledby="case-pick" className="zen-card p-4">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="case-pick" className="fs-heading text-[1.125rem]">1. Chọn hồ sơ cần điều tra</h2>
            <p className="text-[0.875rem] text-[var(--fs-ink-muted)]">Hồ sơ chưa điều tra và rủi ro cao xếp trước. Bấm một dòng để chọn.</p>
          </div>
          <label className="relative w-full max-w-[280px]">
            <span className="sr-only">Tìm hồ sơ</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fs-ink-muted)]" aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm mã, kiểu lừa, tài khoản…"
              className="zen-focus min-h-10 w-full rounded-[var(--fs-radius-input)] border-2 border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] pl-9 pr-3 text-[0.9375rem] hover:border-[var(--fs-border-strong)]" />
          </label>
        </div>
        {alerts.length === 0 ? (
          <p className="rounded-[var(--fs-radius-card-sm)] border border-dashed border-[var(--fs-border-subtle)] p-4 text-[var(--fs-ink-muted)]">Chưa có hồ sơ cảnh báo nào. Hồ sơ xuất hiện khi người dùng kiểm tra, đăng bài, hoặc khi tải file CSV ở mục Cảnh báo.</p>
        ) : (
          <div className="max-h-[340px] overflow-auto rounded-[var(--fs-radius-card-sm)] border border-[var(--fs-border-pale)]">
            <table className="w-full min-w-[640px] border-collapse text-left text-[0.875rem]">
              <thead className="sticky top-0 bg-[var(--fs-surface)] text-[0.75rem] uppercase tracking-wide text-[var(--fs-ink-muted)]">
                <tr>
                  <th scope="col" className="px-3 py-2">Kiểu lừa đảo</th>
                  <th scope="col" className="px-3 py-2">Rủi ro</th>
                  <th scope="col" className="px-3 py-2 text-right">Số tiền</th>
                  <th scope="col" className="px-3 py-2">Tài khoản / trang web</th>
                  <th scope="col" className="px-3 py-2">Trạng thái</th>
                  <th scope="col" className="px-3 py-2">Lúc</th>
                </tr>
              </thead>
              <tbody>
                {list.map((alert) => {
                  const active = selected?.id === alert.id;
                  return (
                    <tr key={alert.id} onClick={() => onSelect(alert)} aria-selected={active}
                      className={`cursor-pointer border-t border-[var(--fs-border-pale)] transition-colors ${active ? 'bg-[var(--fs-ink-strong)] text-[var(--fs-canvas)]' : 'hover:bg-[var(--fs-neutral-soft-hover)]'}`}>
                      <th scope="row" className="px-3 py-2.5 font-semibold">
                        <button type="button" onClick={(e) => { e.stopPropagation(); onSelect(alert); }} className="zen-focus text-left">
                          {plainTypology(SCAM_TYPOLOGY_LABELS_VI[alert.typology])}
                        </button>
                        <span className={`block font-mono text-[0.75rem] font-normal ${active ? 'opacity-80' : 'text-[var(--fs-ink-muted)]'}`}>{alert.id}</span>
                      </th>
                      <td className="px-3 py-2.5">
                        <span className={`inline-block rounded-md border px-2 py-0.5 font-mono text-[0.75rem] font-semibold ${severityStyle(alert.riskScore).badge}`}>{alert.riskScore}/100</span>
                      </td>
                      <td className="fs-num whitespace-nowrap px-3 py-2.5 text-right">{vnd(alert.amountVnd)}</td>
                      <td className="px-3 py-2.5 font-mono text-[0.8125rem]">{alert.maskedAccount ?? alert.domainNormalized ?? '—'}</td>
                      <td className="px-3 py-2.5">{STATUS_VI[alert.status]}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">{formatRelativeTime(alert.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <section aria-labelledby="case-summary" className="zen-card border-l-4 p-4" style={{ borderLeftColor: selected.riskScore >= 85 ? 'var(--fs-danger)' : selected.riskScore >= 60 ? 'var(--fs-warn-solid)' : 'var(--fs-border-strong)' }}>
          <h2 id="case-summary" className="fs-heading text-[1.125rem]">2. Hồ sơ đang điều tra: {plainTypology(SCAM_TYPOLOGY_LABELS_VI[selected.typology])}</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-[0.9375rem] sm:grid-cols-2 lg:grid-cols-3">
            {([
              ['Mã hồ sơ', <span key="id" className="font-mono">{selected.id}</span>],
              ['Mức rủi ro', `${RISK_LEVEL_LABELS_VI[selected.riskLevel]} · ${selected.riskScore}/100`],
              ['Số tiền định chuyển', vnd(selected.amountVnd)],
              ['Tài khoản nhận', selected.maskedAccount ?? '—'],
              ['Trang web', selected.domainNormalized ?? '—'],
              ['Tuổi tài khoản nhận', selected.accountAgeDays !== undefined ? `${selected.accountAgeDays} ngày` : '—'],
              ['Nguồn', SOURCE_VI[selected.source] ?? selected.source],
              ['Trạng thái', STATUS_VI[selected.status]],
              ['Gửi lúc', new Date(selected.createdAt).toLocaleString('vi-VN')],
            ] as const).map(([k, v]) => (
              <div key={k}><dt className="text-[0.8125rem] text-[var(--fs-ink-muted)]">{k}</dt><dd className="font-semibold">{v}</dd></div>
            ))}
          </dl>
          {selected.piiRedactedPreview && (
            <p className="mt-3 rounded-[var(--fs-radius-card-sm)] bg-[var(--fs-surface-subtle)] p-3 text-[0.9375rem] leading-relaxed">
              <span className="block text-[0.8125rem] text-[var(--fs-ink-muted)]">Nội dung (đã che thông tin cá nhân)</span>
              {selected.piiRedactedPreview}
            </p>
          )}
          {selected.signals.length > 0 && (
            <ul className="mt-3 grid gap-1.5 text-[0.9375rem]">
              <li className="text-[0.8125rem] text-[var(--fs-ink-muted)]">Dấu hiệu hệ thống đã phát hiện</li>
              {selected.signals
                .filter((s, idx, arr) => arr.findIndex((x) => x.title === s.title && x.evidence === s.evidence) === idx)
                .slice(0, 6)
                .map((s) => (
                <li key={s.id} className="flex gap-2"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${severityStyle(s.severity === 'CRITICAL' ? 90 : s.severity === 'HIGH' ? 70 : 30).rail}`} aria-hidden="true" />
                  <span><strong>{s.title}.</strong> {s.evidence}</span></li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[0.875rem] text-[var(--fs-ink-muted)]">Bước 3: bấm “Điều tra bằng 3 AI Agents” bên dưới. Kết quả gồm lời phân tích của từng AI và bản đồ liên kết ở cuối trang.</p>
        </section>
      )}
    </div>
  );
}

/** Giải thích bản đồ liên kết bằng lời thường, đặt ngay dưới bản đồ. */
export function GraphGuide() {
  const dot = (color: string) => <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full" style={{ background: color }} aria-hidden="true" />;
  return (
    <section aria-labelledby="graph-guide" className="zen-card p-4 text-[0.9375rem]">
      <h2 id="graph-guide" className="fs-heading text-[1.0625rem]">Cách đọc bản đồ liên kết</h2>
      <p className="mt-1 text-[var(--fs-ink-muted)]">Bản đồ cho biết hồ sơ này có dính tới những ca lừa khác không. Mỗi ô là một đối tượng, mỗi đường nối là hai đối tượng từng xuất hiện cùng nhau (cùng nhận tiền, cùng thiết bị, cùng đường link).</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        <li className="flex gap-2">{dot('var(--fs-danger)')}<span><strong>Tài khoản nhận tiền.</strong> Nối với nhiều nạn nhân thì nhiều khả năng là tài khoản “mule” nhận tiền cho cả đường dây.</span></li>
        <li className="flex gap-2">{dot('var(--fs-info)')}<span><strong>Nạn nhân / lượt cảnh báo.</strong> Mỗi người đã gặp chiêu lừa này.</span></li>
        <li className="flex gap-2">{dot('var(--fs-warn-solid)')}<span><strong>Trang web lừa đảo.</strong> Đường link hoặc mã QR dẫn tới trang giả.</span></li>
        <li className="flex gap-2">{dot('#F263CA')}<span><strong>Thiết bị dùng chung / chiến dịch.</strong> Nhiều tài khoản cùng một máy hoặc cùng một đợt lừa.</span></li>
      </ul>
      <p className="mt-3"><strong>Nên làm gì:</strong> nhiều đường nối dồn vào một tài khoản hoặc trang web thì đó là đầu mối, nên duyệt luật chặn ở mục Luật. Chỉ có một ô đứng riêng nghĩa là ca đơn lẻ, chưa thấy đường dây. Bấm vào từng ô để xem điểm rủi ro và chi tiết.</p>
    </section>
  );
}
