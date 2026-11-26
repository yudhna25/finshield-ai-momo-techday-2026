export interface GuardianMessageInput {
  guardianName: string;
  senderAlias: string;
  amountVnd: number;
  verificationCode: string;
  url: string;
}

/**
 * Tin nhắn gửi kèm link, viết như người thật nói và đặt việc GỌI ĐIỆN lên trước:
 * tin nhắn mang thương hiệu + link lạ trông rất giống chính trò lừa đảo.
 */
export function buildGuardianMessage(link: GuardianMessageInput): string {
  const amount = link.amountVnd > 0 ? `${link.amountVnd.toLocaleString('vi-VN')}đ` : 'tiền';
  return (
    `${link.guardianName} ơi, ${link.senderAlias} sắp chuyển ${amount} mà thấy nghi bị lừa, ` +
    `gọi cho ${link.senderAlias} ngay nhé. Mã đối chiếu: ${link.verificationCode}. Chi tiết ở đây: ${link.url}`
  );
}
