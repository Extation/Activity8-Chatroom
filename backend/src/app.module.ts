import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ChatroomModule } from './chatrooms/chatroom.module';
import { MessageModule } from './messages/message.module';
import { Chatroom } from './chatrooms/chatroom.entity';
import { Message } from './messages/message.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: 'chatroom.db',
      entities: [Chatroom, Message],
      synchronize: true,
      logging: true,
    }),
    ChatroomModule,
    MessageModule,
  ],
})
export class AppModule {}
