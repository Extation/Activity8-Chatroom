import { Controller, Post, Delete, Get, UseGuards, Request, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { RoomMemberService } from './room-member.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MessageService } from '../messages/message.service';
import { ChatroomService } from '../chatrooms/chatroom.service';

@ApiTags('room-members')
@Controller('room-members')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RoomMemberController {
  constructor(
    private readonly roomMemberService: RoomMemberService,
    private readonly messageService: MessageService,
    private readonly chatroomService: ChatroomService,
  ) {}

  @Post('join/:chatroomId')
  @ApiOperation({ summary: 'Join a chatroom' })
  @ApiResponse({ status: 201, description: 'Successfully joined the room' })
  async joinRoom(@Param('chatroomId') chatroomId: string, @Request() req: any) {
    const result = await this.roomMemberService.joinRoom(req.user.id, chatroomId);
    
    // Get chatroom name
    const chatroom = await this.chatroomService.findOne(chatroomId);
    
    // Create system message for join
    await this.messageService.createSystemMessage(
      chatroomId,
      `${req.user.username} joined ${chatroom.name}`,
      'System'
    );
    
    return result;
  }

  @Delete('leave/:chatroomId')
  @ApiOperation({ summary: 'Leave a chatroom' })
  @ApiResponse({ status: 200, description: 'Successfully left the room' })
  async leaveRoom(@Param('chatroomId') chatroomId: string, @Request() req: any) {
    await this.roomMemberService.leaveRoom(req.user.id, chatroomId);
    return { message: 'Successfully left the room' };
  }

  @Get('my-rooms')
  @ApiOperation({ summary: 'Get user joined rooms' })
  @ApiResponse({ status: 200, description: 'Returns list of room IDs user has joined' })
  async getMyRooms(@Request() req: any) {
    return this.roomMemberService.getUserRooms(req.user.id);
  }
}
