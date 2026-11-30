import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AUTH_RATE_LIMIT, AppThrottlerGuard } from './common/guards/app-throttler.guard';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from './common/common.module';
import { cfg } from './config/configuration';
import { SeedModule } from './database/seed.module';
import { DemoModule } from './modules/demo/demo.module';
import { AccountModule } from './modules/m1-account/account.module';
import { SystemConfigModule } from './modules/m1-account/system-config/system-config.module';
import { TutorModule } from './modules/m2-tutor/tutor.module';
import { BookingModule } from './modules/m3-booking/booking.module';
import { PaymentModule } from './modules/m4-payment/payment.module';
import { NotificationModule } from './modules/m5-communication/notification.module';
import { CommunicationModule } from './modules/m5-communication/communication.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env'] }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'mysql',
        ...cfg().db,
        timezone: 'Z', // lưu DATETIME theo UTC
        charset: 'utf8mb4_unicode_ci',
        autoLoadEntities: true,
        supportBigNumbers: true,
        bigNumberStrings: true,
      }),
    }),
    // Giới hạn số lần gọi API (xem common/guards/app-throttler.guard.ts). Số liệu đọc từ .env lúc khởi động.
    ThrottlerModule.forRootAsync({
      useFactory: () => {
        const r = cfg().rateLimit;
        return {
          throttlers: [
            { name: 'default', ttl: 60_000, limit: r.globalPerMinute },
            {
              name: 'auth',
              ttl: 60_000,
              limit: r.authPerMinute,
              blockDuration: 60_000,
              skipIf: (ctx) => !Reflect.getMetadata(AUTH_RATE_LIMIT, ctx.getHandler()),
            },
          ],
          skipIf: () => !r.enabled,
        };
      },
    }),
    ScheduleModule.forRoot(),
    EventEmitterModule.forRoot(),
    CommonModule,
    SystemConfigModule,
    AccountModule,
    NotificationModule,
    TutorModule,
    PaymentModule,
    BookingModule,
    CommunicationModule,
    DemoModule,
    SeedModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: AppThrottlerGuard }],
})
export class AppModule {}
