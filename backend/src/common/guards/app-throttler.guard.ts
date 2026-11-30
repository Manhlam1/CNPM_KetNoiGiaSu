import { ExecutionContext, HttpStatus, Injectable, SetMetadata } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerLimitDetail } from '@nestjs/throttler';
import { AppException } from '../app.exception';

/** Gắn lên endpoint nhạy cảm (đăng nhập, OTP, quên mật khẩu) để áp giới hạn chặt hơn */
export const AUTH_RATE_LIMIT = 'authRateLimit';
export const AuthRateLimit = () => SetMetadata(AUTH_RATE_LIMIT, true);

/**
 * Giới hạn số lần gọi API (chống dò mật khẩu, spam OTP/email).
 * - Throttler "default": mọi API, tính theo IP.
 * - Throttler "auth": chỉ endpoint gắn @AuthRateLimit(), tính theo IP + email trong body,
 *   nên một người gõ sai không làm khóa cả phòng máy dùng chung IP.
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (ctx.getType() !== 'http') return true; // Socket.IO tự xác thực bằng JWT
    return super.canActivate(ctx);
  }

  protected async getTracker(req: Record<string, any>): Promise<string> {
    const ip = req.ips?.length ? req.ips[0] : req.ip;
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    return email ? `${ip}|${email}` : ip;
  }

  protected async throwThrottlingException(_ctx: ExecutionContext, detail: ThrottlerLimitDetail): Promise<void> {
    const wait = Math.max(1, Math.ceil(detail.timeToBlockExpire || detail.timeToExpire || 60));
    throw new AppException(`Bạn thao tác quá nhanh. Vui lòng thử lại sau ${wait} giây.`, 'TOO_MANY_REQUESTS', HttpStatus.TOO_MANY_REQUESTS);
  }
}
