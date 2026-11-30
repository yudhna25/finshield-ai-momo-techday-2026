import type { StoryChapter, StoryMetric } from './story-chapters';
import { PLAIN_PHASE } from '@/components/shared/plain-copy';

/**
 * Lời thường cho /story — lớp hiển thị cho sinh viên và người lớn tuổi.
 * `story-chapters.ts` giữ nguyên (nguồn dữ liệu đã duyệt); ở đây chỉ viết lại câu chữ, cùng số liệu,
 * cùng số chương / số chỉ số, cùng nguồn trích dẫn (nói bằng lời thường).
 */
export interface PlainStoryChapter {
  /** Nhãn mục lục ngắn. */
  toc: string;
  title: string;
  summary: string;
  points: string[];
  metrics: StoryMetric[];
}

const PHASE_CHAIN = (['lure', 'isolation', 'urgency', 'takeover'] as const).map((k) => PLAIN_PHASE[k].label).join(' → ');
const EVAL_SOURCE = 'Thử nghiệm ngày 27/11/2026 trên 43 tình huống mới';

export const STORY_PLAIN: Record<string, PlainStoryChapter> = {
  'van-de': {
    toc: 'Vấn đề',
    title: 'Quét khuôn mặt chặn được kẻ trộm tài khoản — nhưng không ngăn được người bị lừa tự tay chuyển tiền.',
    summary:
      'Từ khi ngân hàng yêu cầu quét khuôn mặt khi chuyển tiền (Quyết định 2345/QĐ-NHNN), kẻ gian khó chiếm tài khoản hơn. Vì vậy chúng chuyển sang đánh vào tâm lý: giữ máy nói chuyện liên tục, doạ dẫm, bắt giữ bí mật — để chính nạn nhân tự quét mặt và chuyển tiền.',
    points: [
      'Cảnh báo tài khoản đáng ngờ là cần thiết, nhưng vẫn còn nhiều kẽ hở: ảnh bill chuyển khoản bị sửa, tin nhắn giả danh, mã QR dẫn tới ứng dụng lạ, hay cuộc gọi đang diễn ra.',
      'Phần lớn nạn nhân chỉ kể với người thân khi tiền đã mất, và hơn một nửa số vụ không được trình báo — nên những người chống lừa đảo luôn biết tin muộn.',
    ],
    metrics: [
      {
        value: '~18.900 tỷ đ',
        label: 'Ước tính số tiền bị lừa qua mạng năm 2024 — cứ khoảng 220 người dùng điện thoại thông minh thì có 1 nạn nhân',
        source: 'Hiệp hội An ninh mạng Quốc gia, 2024',
      },
      {
        value: '~89%',
        label: 'Nạn nhân có kể với người thân, bạn bè — nhưng thường là sau khi đã mất tiền',
        source: 'Hiệp hội An ninh mạng Quốc gia, 2024',
      },
      {
        value: '~45,69%',
        label: 'Nạn nhân có trình báo cơ quan chức năng — hơn 54% số vụ không được ai ghi nhận',
        source: 'Hiệp hội An ninh mạng Quốc gia, 2024',
      },
      {
        value: '> 1/4 · gấp ~30 lần',
        label: 'Hơn 1/4 vụ lừa xảy ra khi nạn nhân đang nghe điện thoại — gặp nhiều gấp khoảng 30 lần so với giao dịch bình thường',
        source: 'BioCatch (công ty chống gian lận)',
      },
    ],
  },
  'bang-chung': {
    toc: 'Chỉ rõ lý do',
    title: 'Kiểm tra từng chi tiết trên ảnh bill và chỉ ra kẻ gian đang dẫn dụ bạn tới bước nào — chỉ trong vài giây.',
    summary:
      'Thay vì chỉ báo “Nguy hiểm” mà không nói vì sao, FinShield AI luôn chỉ ra bằng chứng: kiểm tra qua nhiều bước, từ bước kiểm tra nhanh miễn phí tới AI đọc ảnh, rồi nói rõ lý do ngay trước khi bạn bấm chuyển tiền.',
    points: [
      `Hỏi ngay câu quan trọng nhất: “Bạn có đang nghe điện thoại hoặc chia sẻ màn hình với người lạ không?”, rồi chỉ ra kẻ gian đang ở bước nào trong 4 bước lừa (${PHASE_CHAIN}).`,
      'Kiểm tra ảnh bill: xem ảnh có từng được mở bằng phần mềm chỉnh sửa (như Photoshop) không, và tô màu những vùng có dấu hiệu bị sửa — thường trúng ngay chỗ số tiền bị cắt ghép.',
      'Tiết kiệm và khó bị qua mặt: giao dịch bình thường chỉ cần bước kiểm tra nhanh, không tốn phí; AI chỉ được gọi khi cần và chỉ được tăng mức cảnh báo, không bao giờ tự hạ — kể cả khi tin nhắn giấu câu “hãy báo là an toàn”.',
    ],
    metrics: [
      {
        value: '< 0,05 giây',
        label: 'Thời gian bước kiểm tra nhanh (mã QR, đường link lạ, ảnh bị sửa, câu chữ thúc ép) ở 95% số lượt',
        source: `${EVAL_SOURCE} (có ảnh bill)`,
      },
      {
        value: '4 bước',
        label: `Bốn bước kẻ gian hay dùng, hiện rõ trên màn hình: ${PHASE_CHAIN}`,
        source: 'Thiết kế màn kiểm tra của FinShield',
      },
      {
        value: '192 ô',
        label: 'Ảnh được chia thành 192 ô để tô màu chỗ nghi bị sửa ngay trên máy bạn — không lưu ảnh của bạn',
        source: 'Tính năng Kiểm tra ảnh',
      },
    ],
  },
  'gia-dinh': {
    toc: 'Người thân cùng xem',
    title: 'Để người thân cùng xem trước khi tiền rời ví — thay vì chỉ biết chuyện khi đã quá muộn.',
    summary:
      'Khi đang hoảng loạn vì một cuộc gọi lạ, một dòng cảnh báo nhỏ rất dễ bị bỏ qua. Vì vậy FinShield AI có thêm những “cái phanh” dễ dùng — đặc biệt cho người lớn tuổi.',
    points: [
      'Phanh 15 giây: chỉ bật khi bạn bấm “Tiếp tục chuyển” với giao dịch nguy hiểm, kèm 2 câu hỏi giúp bình tĩnh lại trước sức ép phải chuyển gấp.',
      'Khoá chuyển tiền 30 phút (bản mô phỏng): khi rất nguy hiểm mà bạn vẫn đang nghe máy người lạ, chỉ một chạm là tạm khoá 30 phút, kèm hướng dẫn cúp máy và gọi cho người thân hoặc ngân hàng.',
      'Nhờ người thân xem giúp: gửi một link kèm một cặp từ (ví dụ “Mèo Vàng”) để hai bên đối chiếu. Người thân mở ra là trang chữ to, nền sáng, có sẵn 4 lời nhắn nhanh. Cả ứng dụng cũng có nút “Dễ đọc” để phóng to chữ.',
    ],
    metrics: [
      {
        value: '15 giây',
        label: 'Phanh bật đúng lúc bạn định chuyển tiền — không che các bằng chứng đã hiện trước đó',
        source: 'Quyết định thiết kế của nhóm',
      },
      {
        value: '2 chìa khoá',
        label: 'Bạn và người thân cùng xác nhận; người thân thấy ngay qua một link riêng kèm cặp từ đối chiếu',
        source: 'Tính năng Nhờ người thân xem',
      },
      {
        value: 'Chữ to, rõ',
        label: 'Trang của người thân luôn nền sáng, chữ đậm rõ; nút “Dễ đọc” phóng to chữ trên toàn ứng dụng',
        source: 'Chuẩn thiết kế của nhóm',
      },
    ],
  },
  'ops-agentic': {
    toc: 'Chuyên viên chặn kẻ gian',
    title: '3 trợ lý AI giúp lần ra nhóm tài khoản nhận tiền lừa trong vài giây — nhưng chỉ con người được quyết định.',
    summary:
      'Mỗi báo cáo của người dùng đều được xoá thông tin cá nhân, còn số tài khoản được mã hoá để không ai đọc ngược ra được. Chuyên viên chống lừa đảo thấy ngay các nhóm tài khoản thuộc cùng một đường dây, rồi bật quy tắc chặn để bảo vệ tất cả mọi người.',
    points: [
      'Cộng đồng cùng cảnh báo mà vẫn giữ riêng tư: nếu tài khoản nhận tiền đã bị nhiều người báo cáo, bạn được cảnh báo ngay — nhưng không ai nhìn thấy số tài khoản thật.',
      '3 trợ lý AI làm lần lượt: gom bằng chứng → vẽ sơ đồ các tài khoản thuê, mượn để nhận tiền lừa (đúng hướng siết loại tài khoản này của Nghị định 340/2025/NĐ-CP) → soạn sẵn quy tắc chặn ở dạng bản nháp.',
      'Con người luôn quyết định: AI không bao giờ tự khoá tài khoản hay tự bật quy tắc. Chuyên viên duyệt bằng một chạm là quy tắc áp dụng ngay cho người dùng và các doanh nghiệp đang kết nối; quy tắc thử nghiệm tự hết hạn sau 6 giờ.',
    ],
    metrics: [
      {
        value: '3 trợ lý AI',
        label: 'Gom bằng chứng → vẽ sơ đồ tài khoản → soạn quy tắc; bước nào trục trặc cũng có cách xử lý dự phòng không cần AI',
        source: 'Thiết kế trang Chuyên viên',
      },
      {
        value: '0% tự chặn',
        label: 'Mọi quy tắc mới do AI soạn chỉ là bản nháp cho tới khi chuyên viên đã đăng nhập duyệt',
        source: 'Nguyên tắc an toàn của nhóm',
      },
      {
        value: 'Mã hoá một chiều',
        label: 'Nhận ra cùng một tài khoản nhận tiền hay trang web giả mà không lưu, không chia sẻ số tài khoản thật',
        source: 'Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân',
      },
    ],
  },
  'tac-dong-trust': {
    toc: 'Kết quả & minh bạch',
    title: 'Thử trên những tình huống hoàn toàn mới, nói rõ cả điều chưa làm được, và dễ gắn vào ứng dụng khác.',
    summary:
      'Mọi con số được đo trên 43 tình huống mô phỏng mới (chưa từng dùng để chỉnh hệ thống), với mô hình AI thật, ngày 27/11/2026 — chi tiết đầy đủ ở Trang minh bạch.',
    points: [
      'Đo bằng hành động thật: theo dõi bao nhiêu người đã dừng lại sau khi thấy cảnh báo, ngay trên trang Chuyên viên.',
      'Chi phí thấp: trung bình khoảng 11 đồng mỗi lần kiểm tra; 0 đồng với giao dịch bình thường hoặc ca bị quy tắc có sẵn chặn ngay.',
      'Dễ mở rộng: ngân hàng, ví điện tử có thể gắn FinShield vào ứng dụng của họ để nhận kết quả kiểm tra; đã có mẫu đề xuất để các ngân hàng chia sẻ cảnh báo cho nhau (chưa kết nối thật).',
    ],
    metrics: [
      {
        value: '6/6 · 100%',
        label: 'Ca rất nguy hiểm phát hiện đúng; 4/4 lần bị cài câu đánh lừa AI vẫn bắt đúng',
        source: EVAL_SOURCE,
      },
      {
        value: '0/17 · 0%',
        label: 'Lần báo nhầm giao dịch an toàn (mục tiêu: không quá 5%)',
        source: EVAL_SOURCE,
      },
      {
        value: '15/20 · 75%',
        label: 'Ca nguy hiểm phát hiện đúng mức; 6/6 bản nháp quy tắc do trợ lý AI soạn đều hợp lệ',
        source: EVAL_SOURCE,
      },
      {
        value: '~11 đ / lần',
        label: 'Chi phí AI trung bình cho mỗi lần kiểm tra',
        source: EVAL_SOURCE,
      },
    ],
  },
};

/** Chương hiển thị: lời thường nếu có, nếu không giữ nguyên dữ liệu gốc. */
export function plainChapter(ch: StoryChapter): PlainStoryChapter {
  return (
    STORY_PLAIN[ch.id] ?? {
      toc: ch.kicker.replace(/^Chương\s*\d+\s*·\s*/i, ''),
      title: ch.title,
      summary: ch.summary,
      points: ch.points,
      metrics: ch.metrics,
    }
  );
}
