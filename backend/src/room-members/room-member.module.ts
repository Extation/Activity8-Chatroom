import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoomMember } from './room-member.entity';
import { RoomMemberService } from './room-member.service';
import { RoomMemberController } from './room-member.controller';
import { MessageModule } from '../messages/message.module';
import { ChatroomModule } from '../chatrooms/chatroom.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([RoomMember]),
    forwardRef(() => MessageModule),
    forwardRef(() => ChatroomModule),
  ],
  controllers: [RoomMemberController],
  providers: [RoomMemberService],
  exports: [RoomMemberService],
})
export class RoomMemberModule {}
