'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import type { EvalRunSummary } from '@/shared/types';

export interface MetricsTableProps {
  alertCount: number;
  criticalCount: number;
  activePolicies: number;
  stopRate: { value: string; unit?: string; delta: string };
  latestEval: EvalRunSummary | null;
  /** null khi chưa tải xong số liệu cộng đồng. */
  community: { pending: number; flagged: number; visible: number } | null;
  onOpenEval: () => void;
}

interface Row {
  group: string;
  label: string;
  value: string;
  note: string;
  meaning: string;
  /** Đường dẫn tới nơi xem chi tiết, hoặc 'eval' để mở ngăn Luật & Eval. */
  to: string;
  alert?: boolean;
}

/** Bảng chỉ số: mỗi dòng bấm được, dẫn tới đúng nơi xem chi tiết của chỉ số đó. */
export function MetricsTable(props: MetricsTableProps) {
  const router = useRouter();
  const { latestEval: ev, community } = props;
  const pct = (x: number) => `${Math.round(x * 1000) / 10}%`;
  const rows: Row[] = [
    { group: 'Cộng đồng', label: 'Bài chờ duyệt', value: community ? String(community.pending) : '…', note: 'chỉ người đăng thấy', meaning: 'Bài AI gắn cờ, bài có ảnh hoặc bài tự tạm ẩn vì đủ 5 báo cáo.', to: '/ops?tab=cho-duyet', alert: (community?.pending ?? 0) > 0 },
    { group: 'Cộng đồng', label: 'Bài bị báo cáo', value: community ? String(community.flagged) : '…', note: 'người dùng báo vi phạm', meaning: 'Bài có ít nhất một báo cáo vi phạm chưa được xử lý.', to: '/ops?tab=bi-bao-cao', alert: (community?.flagged ?? 0) > 0 },
    { group: 'Cộng đồng', label: 'Bài đang hiển thị', value: community ? String(community.visible) : '…', note: 'trên bảng tin', meaning: 'Bài chưa xác minh và đã xác minh mà mọi người đang thấy.', to: '/ops?tab=dang-hien' },
    { group: 'Cảnh báo', label: 'Hồ sơ cảnh báo', value: String(props.alertCount), note: `${props.criticalCount} rất nguy hiểm`, meaning: 'Hồ sơ gửi về từ lượt kiểm tra, bài đăng và file CSV, chờ chuyên viên xử lý.', to: '/ops/canh-bao' },
    { group: 'Cảnh báo', label: 'Hồ sơ rất nguy hiểm', value: String(props.criticalCount), note: 'điểm rủi ro cao nhất', meaning: 'Nên mở điều tra trước: có dấu hiệu đường dây hoặc số tiền lớn.', to: '/ops/dieu-tra', alert: props.criticalCount > 0 },
    { group: 'Bảo vệ', label: 'Luật đang hiệu lực', value: String(props.activePolicies), note: 'đang chặn trực tiếp', meaning: 'Luật do chuyên viên ký duyệt, áp dụng ngay cho mọi lượt kiểm tra.', to: '/ops/luat' },
    { group: 'Bảo vệ', label: 'Tỉ lệ dừng lại', value: props.stopRate.value + (props.stopRate.unit ?? ''), note: props.stopRate.delta, meaning: 'Trong các lượt được cảnh báo, bao nhiêu người chọn dừng hoặc hỏi người thân thay vì chuyển tiền.', to: '/ops/canh-bao' },
    { group: 'Chất lượng AI', label: 'Bắt đúng ca rất nguy hiểm', value: ev ? pct(ev.recallCritical) : '-', note: 'Recall, càng cao càng tốt', meaning: 'Trong bộ đề thử, AI nhận ra bao nhiêu phần trăm ca lừa đảo nghiêm trọng.', to: 'eval' },
    { group: 'Chất lượng AI', label: 'Chặn nhầm', value: ev ? pct(ev.fprLegit) : '-', note: 'mục tiêu ≤ 5%', meaning: 'Tỉ lệ giao dịch bình thường bị cảnh báo sai.', to: 'eval' },
    { group: 'Chất lượng AI', label: 'Độ trễ tầng nhanh', value: ev ? `${ev.p95FastMs} ms` : '-', note: 'p95', meaning: '95% lượt kiểm tra có kết quả sơ bộ trong khoảng thời gian này.', to: 'eval' },
    { group: 'Chất lượng AI', label: 'Chi phí trung bình mỗi ca AI', value: ev ? `${ev.avgCostVnd < 1 ? '< 1' : `~${Math.round(ev.avgCostVnd).toLocaleString('vi-VN')}`} đ` : '-', note: 'DeepSeek', meaning: 'Chi phí gọi AI cho một lượt phân tích sâu.', to: 'eval' },
  ];
  const open = (to: string) => (to === 'eval' ? props.onOpenEval() : router.push(to));

  return (
    <div className="zen-card overflow-x-auto p-0">
      <table className="w-full min-w-[720px] border-collapse text-left text-[0.9375rem]">
        <caption className="px-4 pb-2 pt-4 text-left text-[var(--fs-ink-muted)]">
          Bấm vào một dòng để mở nơi xem chi tiết của chỉ số đó.
          {ev && <> Số liệu chất lượng AI lấy từ lượt đánh giá <strong className="font-mono font-medium text-[var(--fs-ink-strong)]">{ev.runName}</strong>.</>}
        </caption>
        <thead>
          <tr className="border-y border-[var(--fs-border-pale)] text-[0.8125rem] uppercase tracking-wide text-[var(--fs-ink-muted)]">
            <th scope="col" className="px-4 py-2.5 font-semibold">Nhóm</th>
            <th scope="col" className="px-4 py-2.5 font-semibold">Chỉ số</th>
            <th scope="col" className="whitespace-nowrap px-4 py-2.5 text-right font-semibold">Giá trị</th>
            <th scope="col" className="px-4 py-2.5 font-semibold">Ý nghĩa</th>
            <th scope="col" className="w-10 px-2 py-2.5"><span className="sr-only">Mở</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.label} onClick={() => open(row.to)}
              className="group cursor-pointer border-b border-[var(--fs-border-pale)] transition-colors hover:bg-[var(--fs-neutral-soft-hover)]">
              <td className="px-4 py-3 align-top text-[var(--fs-ink-muted)]">{rows[i - 1]?.group === row.group ? '' : row.group}</td>
              <th scope="row" className="px-4 py-3 align-top font-semibold">
                {row.to === 'eval'
                  ? <button type="button" onClick={(e) => { e.stopPropagation(); open(row.to); }} className="zen-focus text-left underline-offset-4 group-hover:underline">{row.label}</button>
                  : <Link href={row.to} onClick={(e) => e.stopPropagation()} className="zen-focus underline-offset-4 group-hover:underline">{row.label}</Link>}
                <span className="block text-[0.8125rem] font-normal text-[var(--fs-ink-muted)]">{row.note}</span>
              </th>
              <td className={`fs-num px-4 py-3 text-right align-top text-[1.125rem] font-bold ${row.alert ? 'text-[var(--fs-warn-ink)]' : ''}`}>{row.value}</td>
              <td className="px-4 py-3 align-top text-[var(--fs-ink-base)]">{row.meaning}</td>
              <td className="px-2 py-3 align-top text-[var(--fs-ink-muted)]">
                <ChevronRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--fs-ink-strong)]" aria-hidden="true" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
