import { Body, Controller, Get, Headers, HttpCode, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, IsString, IsUrl, MaxLength, ValidateNested } from 'class-validator';
import { AuthUser, CurrentUser, Public } from '../../../common/decorators';
import { PushService } from './push.service';

class PushKeysDto {
  @ApiProperty() @IsString() @MaxLength(200) p256dh: string;
  @ApiProperty() @IsString() @MaxLength(100) auth: string;
}

class SubscribeDto {
  @ApiProperty() @IsUrl({ protocols: ['https', 'http'], require_tld: false }) @MaxLength(500) endpoint: string;
  @ApiProperty({ type: PushKeysDto }) @ValidateNested() @Type(() => PushKeysDto) keys: PushKeysDto;
}

class EndpointDto {
  @ApiProperty() @IsString() @MaxLength(500) endpoint: string;
}

class StatusQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) endpoint?: string;
}

@ApiTags('M5 - Thông báo đẩy')
@ApiBearerAuth()
@Controller('push')
export class PushController {
  constructor(private readonly push: PushService) {}

  /** Khóa công khai VAPID để trình duyệt tạo đăng ký */
  @Public()
  @Get('public-key')
  publicKey() {
    return this.push.getPublicKey();
  }

  @Get('status')
  status(@CurrentUser() u: AuthUser, @Query() q: StatusQueryDto) {
    return this.push.status(u.id, q.endpoint);
  }

  @Post('subscribe')
  @HttpCode(200)
  subscribe(@CurrentUser() u: AuthUser, @Body() dto: SubscribeDto, @Headers('user-agent') ua?: string) {
    return this.push.subscribe(u.id, dto, ua);
  }

  @Post('unsubscribe')
  @HttpCode(200)
  unsubscribe(@CurrentUser() u: AuthUser, @Body() dto: EndpointDto) {
    return this.push.unsubscribe(u.id, dto.endpoint);
  }
}
