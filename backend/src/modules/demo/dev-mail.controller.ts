import { Controller, Get, Query } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { forbidden, unauthorized } from '../../common/app.exception';
import { AuthUser, CurrentUser, Public } from '../../common/decorators';
import { OtpPurpose, Role } from '../../common/enums';
import { DevMail } from '../../common/mail/dev-mail.entity';
import { MAILBOX_TICKET_TTL_SECONDS, mailboxEnabled, readMailboxTicket } from '../../common/mail/mailbox';
import { MailService } from '../../common/mail/mail.service';
import { cfg } from '../../config/configuration';

/**
 * Hộp thư demo: chỉ bật khi DEMO_MODE=true và MAIL_TRANSPORT=console.
 * Ai xem được gì:
 *   - quản trị viên đã đăng nhập: mọi thư (để demo quên mật khẩu, email thông báo)
 *   - người đã đăng nhập: thư gửi tới email của chính mình
 *   - chưa đăng nhập: phải có vé (mailboxTicket) nhận được khi đăng ký / gửi lại mã,
 *     và chỉ thấy thư mã OTP đăng ký của đúng email đó trong 30 phút gần nhất
 * Không ai chưa đăng nhập xem được mã đặt lại mật khẩu, nên không thể chiếm tài khoản qua hộp thư.
 */
@ApiTags('Demo')
@Controller('dev')
export class DevMailController {
  constructor(
    private readonly mail: MailService,
    private readonly jwt: JwtService,
  ) {}

  @Public()
  @Get('mails')
  @ApiQuery({ name: 'ticket', required: false, description: 'Vé hộp thư nhận được khi đăng ký (chưa đăng nhập)' })
  async mails(@CurrentUser() user: AuthUser | undefined, @Query('ticket') ticket?: string) {
    if (!mailboxEnabled()) throw forbidden('Hộp thư demo chỉ bật khi DEMO_MODE=true và MAIL_TRANSPORT=console', 'MAILBOX_DISABLED');
    if (user?.role === Role.ADMIN) {
      return { scope: 'ALL', email: null, items: (await this.mail.latest({ limit: 50 })).map(toDto) };
    }
    if (user) {
      return { scope: 'OWN', email: user.email, items: (await this.mail.latest({ toEmail: user.email })).map(toDto) };
    }
    const email = ticket ? await readMailboxTicket(this.jwt, ticket) : null;
    if (!email) {
      throw unauthorized('Hãy đăng nhập, hoặc mở hộp thư từ trang nhập mã sau khi đăng ký', 'MAILBOX_TICKET_REQUIRED');
    }
    const since = new Date(Date.now() - MAILBOX_TICKET_TTL_SECONDS * 1000);
    const items = await this.mail.latest({ toEmail: email, purpose: OtpPurpose.REGISTER, since, limit: 5 });
    return { scope: 'TICKET', email, items: items.map(toDto) };
  }

  @Public()
  @Get('info')
  info() {
    const c = cfg();
    return { demoMode: c.demoMode, mailTransport: c.mail.transport, paymentProvider: c.payment.provider, mailboxEnabled: mailboxEnabled() };
  }
}

const toDto = (m: DevMail) => ({ id: m.id, to: m.toEmail, subject: m.subject, body: m.body, purpose: m.purpose, createdAt: m.createdAt });
