import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as webpush from 'web-push';
import { cfg } from '../../../config/configuration';
import { SystemConfigService } from '../../m1-account/system-config/system-config.service';
import { PushSubscription } from '../entities/push-subscription.entity';

const KEY_PUBLIC = 'push.vapidPublicKey';
const KEY_PRIVATE = 'push.vapidPrivateKey';

export interface PushPayload {
  title: string;
  body?: string | null;
  link?: string | null;
  tag?: string;
}

export interface SubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

/**
 * Thông báo đẩy (Web Push, chuẩn VAPID) tới trình duyệt kể cả khi đã đóng tab TutorHub.
 * Khóa VAPID lấy từ biến môi trường; nếu không có thì tự sinh một lần và lưu vào
 * system_configs (khóa ẩn) để các thiết bị đã đăng ký vẫn dùng được sau khi khởi động lại.
 */
@Injectable()
export class PushService implements OnModuleInit {
  private readonly logger = new Logger(PushService.name);
  private publicKey = '';

  constructor(
    @InjectRepository(PushSubscription) private readonly repo: Repository<PushSubscription>,
    private readonly configs: SystemConfigService,
  ) {}

  async onModuleInit() {
    const env = cfg().push;
    let pub = env.publicKey;
    let priv = env.privateKey;
    if (!pub || !priv) {
      pub = this.configs.getRaw(KEY_PUBLIC) ?? '';
      priv = this.configs.getRaw(KEY_PRIVATE) ?? '';
      if (!pub || !priv) {
        ({ publicKey: pub, privateKey: priv } = webpush.generateVAPIDKeys());
        await this.configs.setRaw(KEY_PUBLIC, pub);
        await this.configs.setRaw(KEY_PRIVATE, priv);
        this.logger.log('Đã tự sinh khóa VAPID cho thông báo đẩy (lưu trong system_configs)');
      }
    }
    webpush.setVapidDetails(env.subject, pub, priv);
    this.publicKey = pub;
  }

  getPublicKey() {
    return { publicKey: this.publicKey };
  }

  async subscribe(userId: number, s: SubscriptionInput, userAgent?: string) {
    // Cùng một thiết bị đăng nhập tài khoản khác thì chuyển đăng ký sang tài khoản mới
    const existing = await this.repo.findOneBy({ endpoint: s.endpoint });
    const row = existing ?? this.repo.create({ endpoint: s.endpoint });
    Object.assign(row, { userId, p256dh: s.keys.p256dh, auth: s.keys.auth, userAgent: userAgent?.slice(0, 255) ?? null });
    await this.repo.save(row);
    return { subscribed: true };
  }

  async unsubscribe(userId: number, endpoint: string) {
    await this.repo.delete({ userId, endpoint });
    return { subscribed: false };
  }

  async status(userId: number, endpoint?: string) {
    const devices = await this.repo.countBy({ userId });
    const thisDevice = endpoint ? await this.repo.existsBy({ userId, endpoint }) : false;
    return { devices, thisDevice };
  }

  /** Gửi tới mọi thiết bị của người dùng. Thiết bị đã hủy đăng ký (404/410) bị xóa khỏi DB. Không bao giờ ném lỗi. */
  async sendToUser(userId: number, p: PushPayload) {
    const subs = await this.repo.findBy({ userId });
    const payload = JSON.stringify({ title: p.title, body: p.body ?? '', link: p.link ?? '/app/notifications', tag: p.tag });
    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 24 });
        } catch (e: any) {
          if (e?.statusCode === 404 || e?.statusCode === 410) await this.repo.delete({ id: s.id });
          else this.logger.warn(`Gửi thông báo đẩy thất bại (user ${userId}): ${e?.statusCode ?? ''} ${e?.message}`);
        }
      }),
    );
    return subs.length;
  }
}
