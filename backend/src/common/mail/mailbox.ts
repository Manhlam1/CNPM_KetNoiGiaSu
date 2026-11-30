import { JwtService } from '@nestjs/jwt';
import { cfg } from '../../config/configuration';

/**
 * Hộp thư demo (/dev/mailbox) chỉ hoạt động khi DEMO_MODE=true và MAIL_TRANSPORT=console
 * (email không gửi thật, được lưu lại để xem mã OTP).
 */
export function mailboxEnabled(): boolean {
  const c = cfg();
  return c.demoMode && c.mail.transport === 'console';
}

/** Vé xem hộp thư hết hạn sau 30 phút (OTP đăng ký sống 10 phút) */
export const MAILBOX_TICKET_TTL_SECONDS = 30 * 60;

/** Khóa riêng cho vé, để vé không bao giờ dùng được như token đăng nhập và ngược lại */
const ticketSecret = () => `${cfg().jwt.secret}:mailbox-ticket`;

/**
 * Vé cho người vừa đăng ký: chỉ xem được thư mã OTP đăng ký gửi tới đúng email đó.
 * Phát trong response của đăng ký / gửi lại mã, không bao giờ phát cho quên mật khẩu.
 */
export function issueMailboxTicket(jwt: JwtService, email: string): string {
  return jwt.sign({ purpose: 'mailbox', email }, { secret: ticketSecret(), expiresIn: MAILBOX_TICKET_TTL_SECONDS });
}

/** Trả về email trong vé, hoặc null nếu vé sai/hết hạn */
export async function readMailboxTicket(jwt: JwtService, ticket: string): Promise<string | null> {
  try {
    const p: any = await jwt.verifyAsync(ticket, { secret: ticketSecret() });
    return p?.purpose === 'mailbox' && typeof p.email === 'string' ? p.email : null;
  } catch {
    return null;
  }
}
