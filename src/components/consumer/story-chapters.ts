export interface StoryMetric {
  value: string;
  label: string;
  source: string;
}

export interface StoryChapter {
  id: string;
  number: string;
  kicker: string;
  title: string;
  readSeconds: number;
  summary: string;
  points: string[];
  metrics: StoryMetric[];
  tone: 'danger' | 'brand' | 'safe' | 'info' | 'neutral';
}

/**
 * B1 — Scrollytelling 5 chương (60–90 giây đọc) cho BGK & Video Demo.
 * Mọi con số đều có nguồn công khai (NCA 2024, BioCatch, QĐ 2345/QĐ-NHNN, Nghị định 340/2025/NĐ-CP)
 * hoặc số đo Holdout Live thực tế của FinShield AI ngày 27/11/2026 (khớp /trust).
 * Không dùng thương hiệu MoMo; không bịa số liệu.
 */
export const STORY_CHAPTERS: readonly StoryChapter[] = [
  {
    id: 'van-de',
    number: '01',
    kicker: 'Chương 1 · Vấn đề cốt lõi',
    title: 'Sinh trắc học chặn kẻ trộm mật khẩu — nhưng không ngăn được nạn nhân tự chuyển tiền khi bị thao túng.',
    readSeconds: 15,
    summary:
      'Xác thực sinh trắc học theo Quyết định 2345/QĐ-NHNN giúp giảm mạnh chiếm đoạt tài khoản, nhưng kẻ gian đã chuyển sang tấn công tâm lý: giữ máy điện thoại, tạo hoảng loạn và cô lập để chính nạn nhân tự quét mặt xác nhận giao dịch.',
    points: [
      'Cảnh báo tài khoản nghi vấn là tuyến phòng thủ cần thiết, nhưng vẫn còn khoảng trống lớn ở tầng nội dung: ảnh biên lai bị chỉnh sửa, đoạn chat giả danh, mã QR cài APK hay cuộc gọi đang diễn ra.',
      'Phần lớn nạn nhân chỉ kể với người thân sau khi tiền đã rời ví, còn hơn một nửa vụ việc không được trình báo — khiến đội phòng chống gian lận bị chậm nhịp trước chiến dịch mới.',
    ],
    metrics: [
      {
        value: '~18.900 tỷ đ',
        label: 'Ước tính thiệt hại lừa đảo trực tuyến năm 2024 (~1/220 người dùng smartphone là nạn nhân)',
        source: 'Hiệp hội An ninh mạng Quốc gia (NCA), 2024',
      },
      {
        value: '~89%',
        label: 'Nạn nhân có chia sẻ với người thân, bạn bè — nhưng thường sau khi đã mất tiền',
        source: 'Báo cáo NCA 2024',
      },
      {
        value: '~45,69%',
        label: 'Tỉ lệ nạn nhân trình báo cơ quan chức năng (>54% vụ việc nằm ngoài tầm quan sát)',
        source: 'Báo cáo NCA 2024',
      },
      {
        value: '> 1/4 ca · ~30×',
        label: 'Phiên lừa đảo diễn ra trong lúc nghe điện thoại, phổ biến gấp ~30 lần phiên hợp lệ',
        source: 'BioCatch',
      },
    ],
    tone: 'danger',
  },
  {
    id: 'bang-chung',
    number: '02',
    kicker: 'Chương 2 · Bằng chứng minh bạch',
    title: 'Soi X-Ray từng điểm ảnh biên lai và bóc tách chuỗi thao túng 4 pha trong vài giây.',
    readSeconds: 18,
    summary:
      'Thay vì hộp đen chỉ báo "Nguy hiểm", FinShield AI đặt bằng chứng làm nhân vật chính: kiểm định đa tầng từ bộ lọc xác định 0 đồng đến Vision AI, chỉ ra chính xác lý do ngay trước khi người dùng xác nhận chuyển tiền.',
    points: [
      'Hỏi tín hiệu mạnh nhất ngay đầu màn hình: "Bạn có đang nghe điện thoại hoặc chia sẻ màn hình với người lạ?" và hiển thị trực quan Chuỗi lừa đảo 4 pha (Mồi nhử → Cô lập → Hối thúc → Chiếm quyền).',
      'Kính hiển vi X-Ray biên lai: đọc EXIF phần mềm chỉnh sửa kết hợp Heatmap ELA (tái nén JPEG Q≈90 theo 192 ô phía client & 8×8 phía server) khoanh trúng vùng số tiền bị cắt ghép.',
      'An toàn chi phí & chống prompt injection: giao dịch sạch đi qua tầng lọc nhanh L1 < 200ms (0đ); mô hình DeepSeek-V4.1-Flash Vision chỉ gọi khi cần và chỉ được nâng rủi ro, không bao giờ tự hạ mức cảnh báo.',
    ],
    metrics: [
      {
        value: '< 50 ms',
        label: 'p95 tầng lọc xác định L1 (VietQR EMVCo/CRC, link APK/giả mạo, EXIF/ELA, tâm lý)',
        source: 'Holdout deterministic 27/11/2026 (43 ca, gồm ảnh biên lai)',
      },
      {
        value: '4 pha',
        label: 'Chuỗi thao túng tâm lý trực quan: Mồi nhử → Cô lập → Hối thúc → Chiếm quyền',
        source: 'Kiến trúc Consumer Shield',
      },
      {
        value: '192 ô ELA',
        label: 'Bản đồ nhiệt sai khác nén ảnh hiển thị ngay trên trình duyệt, không lưu ảnh người dùng',
        source: 'ReceiptForensicsOverlay',
      },
    ],
    tone: 'brand',
  },
  {
    id: 'gia-dinh',
    number: '03',
    kicker: 'Chương 3 · Mạng an toàn gia đình',
    title: 'Đưa người thân từ "hậu kiểm hối tiếc" lên "tiền kiểm hai chìa khoá" trước khi tiền rời ví.',
    readSeconds: 16,
    summary:
      'Khi nạn nhân đang hoảng loạn trên cuộc gọi lạ, một dòng cảnh báo nhỏ rất dễ bị bỏ qua. FinShield AI thiết kế các lớp phanh lấy con người làm trung tâm — đặc biệt thân thiện với người lớn tuổi.',
    points: [
      'Phanh nhận thức 15 giây: chỉ kích hoạt đúng lúc người dùng bấm "Tiếp tục chuyển" trên giao dịch rủi ro, đưa 2 câu hỏi tỉnh táo phá vỡ áp lực gấp gáp.',
      'Khoá an toàn 30 phút (mô phỏng): khi cảnh báo CRITICAL xảy ra giữa cuộc gọi lạ, một chạm tạo khoảng nghỉ 30 phút kèm hướng dẫn cúp máy và gọi người thân/ngân hàng.',
      'Người thân đồng duyệt (Two-Key Guardian): gửi link kèm mã đối chiếu 4 số để kiểm chứng người gọi, mở trang sáng chuẩn tương phản AAA chữ lớn + 4 lời nhắn nhanh và chế độ Dễ đọc trên toàn ứng dụng.',
    ],
    metrics: [
      {
        value: '15 giây',
        label: 'Phanh nhận thức bật đúng thời điểm định chuyển tiền (không che bằng chứng trước đó)',
        source: 'ADR-007 §3',
      },
      {
        value: '2 chìa khoá',
        label: 'Người gửi + Người thân xác nhận Realtime qua kênh riêng kèm mã đối chiếu 4 số',
        source: 'Family Guardian Co-Sign',
      },
      {
        value: 'Tương phản cao',
        label: 'Giao diện Người thân khoá nền sáng tương phản cao + nút "Dễ đọc" chữ lớn toàn hệ thống',
        source: 'ADR-006 & ADR-008 A6',
      },
    ],
    tone: 'safe',
  },
  {
    id: 'ops-agentic',
    number: '04',
    kicker: 'Chương 4 · Vòng lặp Agentic Ops',
    title: '3 AI Agent điều tra cụm tài khoản mule trong vài giây — Con người giữ quyền ký duyệt duy nhất.',
    readSeconds: 16,
    summary:
      'Mỗi cảnh báo từ người dùng được che sạch PII và băm số tài khoản bằng HMAC-SHA256. Đội Fraud Ops nhìn thấy ngay bức tranh cụm chiến dịch và phát hành luật phòng vệ ngược về toàn mạng lưới.',
    points: [
      'Trí tuệ cộng đồng giữ riêng tư: cảnh báo ngay khi tài khoản nhận nằm trong cụm N cảnh báo ẩn danh theo mã băm HMAC mà không bao giờ lộ số tài khoản gốc.',
      'Pipeline 3 Agent (Forensics → Mule Graph → Policy Drafter): tự gom bằng chứng, vẽ đồ thị cụm tài khoản thuê/mượn (phù hợp định hướng siết tài khoản mule theo Nghị định 340/2025/NĐ-CP) và soạn luật nháp DRAFT_BY_AI.',
      'Human-in-the-Loop tuyệt đối: AI không bao giờ tự khoá tài khoản hay tự phát hành luật. Chuyên viên duyệt 1 chạm đẩy luật Realtime về `/` và API `/api/v1/shield/check`; luật thử nghiệm tự hết hạn sau 6 giờ.',
    ],
    metrics: [
      {
        value: '3 Agents',
        label: 'Forensics → Mule Graph → Policy Drafter, mỗi bước có fallback xác định riêng',
        source: 'Kiến trúc Ops Workspace',
      },
      {
        value: '0% tự chặn',
        label: '100% luật mới ở trạng thái DRAFT_BY_AI cho tới khi chuyên viên xác thực ký duyệt',
        source: 'ADR-003 Guardrails',
      },
      {
        value: 'HMAC-SHA256',
        label: 'Liên kết cụm tài khoản nhận & tên miền phishing mà không lưu hay chia sẻ STK dạng rõ',
        source: 'Nghị định 13/2023/NĐ-CP',
      },
    ],
    tone: 'info',
  },
  {
    id: 'tac-dong-trust',
    number: '05',
    kicker: 'Chương 5 · Tác động đo được & Minh bạch AI',
    title: 'Đo trên tập holdout độc lập, công khai giới hạn và sẵn sàng tích hợp qua một REST Call.',
    readSeconds: 15,
    summary:
      'Mọi con số hiệu năng được đo trên 43 tình huống holdout tổng hợp tách biệt (chưa từng dùng để tinh chỉnh), chạy mô hình DeepSeek-V4.1-Flash thật ngày 27/11/2026 — cùng cam kết minh bạch đầy đủ tại Trust Center.',
    points: [
      'Đo tác động hướng hành vi: theo dõi trực tiếp Tỉ lệ dừng lại sau cảnh báo (Stop Rate) trên cổng Ops để đánh giá hiệu quả bảo vệ người dùng.',
      'Chi phí vận hành thực tế: ~11 đồng/ca trung bình trên tập holdout, 0 đồng với giao dịch sạch hoặc ca bị chặn ngay tại tầng luật xác định.',
      'Khả năng mở rộng: Public API POST /api/v1/shield/check trả tín hiệu cấu trúc, kèm định dạng đề xuất chia sẻ cảnh báo liên ngân hàng (SIMO-ready, chưa tích hợp trực tiếp).',
    ],
    metrics: [
      {
        value: '6/6 · 100%',
        label: 'Recall nhóm CRITICAL & 4/4 (100%) chống Prompt Injection',
        source: 'Live Holdout Eval, 27/11/2026 (43 ca tổng hợp)',
      },
      {
        value: '0/17 · 0%',
        label: 'Tỉ lệ báo nhầm trên giao dịch an toàn (FPR, mục tiêu ≤ 5%)',
        source: 'Live Holdout Eval, 27/11/2026',
      },
      {
        value: '14/20 · 70%',
        label: 'Nhóm HIGH được nâng đúng mức & 6/6 bản nháp luật Ops hợp lệ',
        source: 'Live Holdout Eval, 27/11/2026',
      },
      {
        value: '~11 đ / ca',
        label: 'Chi phí AI ước tính trung bình mỗi lượt kiểm tra trên tập holdout',
        source: 'Live Holdout Eval, 27/11/2026',
      },
    ],
    tone: 'neutral',
  },
];

export const STORY_TOTAL_READ_SECONDS = STORY_CHAPTERS.reduce((sum, ch) => sum + ch.readSeconds, 0);
