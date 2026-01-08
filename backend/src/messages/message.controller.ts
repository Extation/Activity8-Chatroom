import { Controller, Get, Post, Body, Param, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { MessageService } from './message.service';
import { SendMessageDto } from '../dto';

@ApiTags('messages')
@Controller('messages')
export class MessageController {
  constructor(private readonly messageService: MessageService) {}

  @Post('chatroom/:chatroomId')
  @ApiOperation({ summary: 'Send a message to a chatroom' })
  create(
    @Param('chatroomId') chatroomId: string,
    @Body() sendMessageDto: SendMessageDto,
  ) {
    return this.messageService.create(chatroomId, sendMessageDto);
  }

  @Get('chatroom/:chatroomId')
  @ApiOperation({ summary: 'Get all messages in a chatroom' })
  findByChatroom(@Param('chatroomId') chatroomId: string) {
    return this.messageService.findByChatroom(chatroomId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get message by ID' })
  findOne(@Param('id') id: string) {
    return this.messageService.findOne(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a message' })
  remove(@Param('id') id: string) {
    return this.messageService.remove(id);
  }
}
