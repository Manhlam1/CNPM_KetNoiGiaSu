import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { Timestamped } from '../../../common/timestamped';

/** Đăng ký nhận thông báo đẩy (Web Push) của một trình duyệt/thiết bị. Một người có thể có nhiều thiết bị. */
@Entity('push_subscriptions')
export class PushSubscription extends Timestamped {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  userId: number;

  /** URL dịch vụ đẩy của trình duyệt (FCM, Mozilla, Apple...) — duy nhất cho mỗi thiết bị */
  @Index({ unique: true })
  @Column({ length: 500 })
  endpoint: string;

  @Column({ length: 200 })
  p256dh: string;

  @Column({ length: 100 })
  auth: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  userAgent: string | null;
}
