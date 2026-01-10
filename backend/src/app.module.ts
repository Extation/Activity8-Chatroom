import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ChatroomModule } from './chatrooms/chatroom.module';
import { MessageModule } from './messages/message.module';
import { ChatModule } from './chat/chat.module';
import { UserModule } from './users/user.module';
import { AuthModule } from './auth/auth.module';
import { RoomMemberModule } from './room-members/room-member.module';
import { Chatroom } from './chatrooms/chatroom.entity';
import { Message } from './messages/message.entity';
import { User } from './users/user.entity';
import { RoomMember } from './room-members/room-member.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: 'chatroom.db',
      entities: [Chatroom, Message, User, RoomMember],
      synchronize: true,
      logging: true,
    }),
    UserModule,
    AuthModule,
    RoomMemberModule,
    ChatroomModule,
    MessageModule,
    ChatModule,
  ],
})
export class AppModule {}
