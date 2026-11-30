import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isTokenVersionCurrent } from '../../common/guards/jwt-auth.guard';
import { UserStatus } from '../../common/enums';
import { User } from '../m1-account/entities/user.entity';
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

/**
 * Kênh realtime (Socket.IO). Client gửi JWT trong handshake: io({ auth: { token } }).
 * Mỗi người dùng vào phòng "user:<id>"; server đẩy sự kiện tới đúng người:
 *   - notification:new  (thông báo mới)
 *   - message:new       (tin nhắn mới)
 *   - message:read      (đối phương đã đọc)
 */
@WebSocketGateway({ cors: { origin: true, credentials: true } })
export class RealtimeGateway implements OnGatewayConnection {
  private readonly logger = new Logger('Realtime');

  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwt: JwtService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = (client.handshake.auth?.token as string) || '';
      const payload: any = await this.jwt.verifyAsync(token);
      // Cùng luật với JwtAuthGuard: tài khoản còn, không bị khóa, token chưa bị thu hồi do đổi mật khẩu
      const user = await this.users.findOne({ where: { id: Number(payload.sub) }, select: { id: true, status: true, tokenVersion: true } });
      if (!user || user.status === UserStatus.LOCKED || !isTokenVersionCurrent(payload, user)) throw new Error('token bị từ chối');
      client.data.userId = Number(payload.sub);
      await client.join(`user:${payload.sub}`);
    } catch {
      client.disconnect(true);
    }
  }

  emitToUser(userId: number, event: string, data: unknown) {
    if (!this.server) return;
    this.server.to(`user:${userId}`).emit(event, data);
  }
}
