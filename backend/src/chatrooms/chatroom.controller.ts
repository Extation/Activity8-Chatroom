import { Controller, Get, Post, Body, Param, Delete, Put } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ChatroomService } from './chatroom.service';
import { CreateChatroomDto } from '../dto';

@ApiTags('chatrooms')
@Controller('chatrooms')
export class ChatroomController {
  constructor(private readonly chatroomService: ChatroomService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new chatroom' })
  create(@Body() createChatroomDto: CreateChatroomDto) {
    return this.chatroomService.create(createChatroomDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all chatrooms' })
  findAll() {
    return this.chatroomService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get chatroom by ID' })
  findOne(@Param('id') id: string) {
    return this.chatroomService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a chatroom' })
  update(
    @Param('id') id: string,
    @Body() updateData: Partial<CreateChatroomDto>,
  ) {
    return this.chatroomService.update(id, updateData);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a chatroom' })
  remove(@Param('id') id: string) {
    return this.chatroomService.remove(id);
  }
}
