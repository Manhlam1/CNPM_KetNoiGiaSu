import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../m1-account/entities/user.entity';
import { Message } from './entities/message.entity';
import { Notification } from './entities/notification.entity';
import { PushSubscription } from './entities/push-subscription.entity';
import { PushController } from './push/push.controller';
import { PushService } from './push/push.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { RealtimeGateway } from './realtime.gateway';

/** M5 (lõi) - Thông báo + kênh realtime + thông báo đẩy (Web Push), dùng chung cho mọi module nên để Global */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Notification, User, Message, PushSubscription])],
  controllers: [NotificationsController, PushController],
  providers: [NotificationsService, RealtimeGateway, PushService],
  exports: [NotificationsService, RealtimeGateway, PushService],
})
export class NotificationModule {}
