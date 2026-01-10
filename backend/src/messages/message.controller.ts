import { Controller, Get, Post, Body, Param, Delete, HttpCode, HttpStatus, UseInterceptors, UploadedFile, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { MessageService } from './message.service';
import { SendMessageDto } from '../dto';

@ApiTags('messages')
@Controller('messages')
export class MessageController {
  constructor(private readonly messageService: MessageService) {}

  @Post('upload/:chatroomId')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, cb) => {
          const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
          cb(null, `${randomName}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        const allowedMimes = [
          'image/jpeg',
          'image/png',
          'image/gif',
          'image/webp',
          'video/mp4',
          'video/webm',
          'video/quicktime',
        ];
        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Invalid file type. Only images and videos are allowed.'), false);
        }
      },
      limits: {
        fileSize: 50 * 1024 * 1024, // 50MB limit
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload image or video file' })
  @ApiResponse({ status: 201, description: 'File uploaded successfully' })
  async uploadFile(
    @Param('chatroomId') chatroomId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('userName') userName: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const fileUrl = `/uploads/${file.filename}`;
    const messageType = file.mimetype.startsWith('image/') ? 'image' : 'video';

    const message = await this.messageService.create(chatroomId, {
      content: file.originalname,
      userName: userName || 'Anonymous',
      messageType,
      fileUrl,
    });

    return {
      ...message,
      fileUrl: `http://localhost:3003${fileUrl}`,
    };
  }

  @Post('chatroom/:chatroomId')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ 
    summary: 'Send a message to a chatroom',
    description: 'Sends a new message to the specified chatroom. The message will be broadcast to all connected users in real-time via WebSocket.'
  })
  @ApiParam({ 
    name: 'chatroomId', 
    description: 'The unique identifier of the chatroom',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Message sent successfully',
    schema: {
      example: {
        id: 'msg-123e4567-e89b-12d3-a456-426614174000',
        content: 'Hello everyone! How are you doing today?',
        userName: 'John Doe',
        chatroomId: '123e4567-e89b-12d3-a456-426614174000',
        createdAt: '2024-01-15T10:35:00.000Z'
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 404, description: 'Chatroom not found' })
  create(
    @Param('chatroomId') chatroomId: string,
    @Body() sendMessageDto: SendMessageDto,
  ) {
    return this.messageService.create(chatroomId, sendMessageDto);
  }

  @Get('chatroom/:chatroomId')
  @ApiOperation({ 
    summary: 'Get all messages in a chatroom',
    description: 'Retrieves all messages from a specific chatroom, ordered by creation time (oldest first).'
  })
  @ApiParam({ 
    name: 'chatroomId', 
    description: 'The unique identifier of the chatroom',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Messages retrieved successfully',
    schema: {
      example: [
        {
          id: 'msg-001',
          content: 'Hello everyone!',
          userName: 'John Doe',
          chatroomId: '123e4567-e89b-12d3-a456-426614174000',
          createdAt: '2024-01-15T10:35:00.000Z'
        },
        {
          id: 'msg-002',
          content: 'Hi John! Welcome to the chat!',
          userName: 'Jane Smith',
          chatroomId: '123e4567-e89b-12d3-a456-426614174000',
          createdAt: '2024-01-15T10:36:00.000Z'
        }
      ]
    }
  })
  @ApiResponse({ status: 404, description: 'Chatroom not found' })
  findByChatroom(@Param('chatroomId') chatroomId: string) {
    return this.messageService.findByChatroom(chatroomId);
  }

  @Get(':id')
  @ApiOperation({ 
    summary: 'Get message by ID',
    description: 'Retrieves a specific message by its unique identifier.'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'The unique identifier of the message',
    example: 'msg-123e4567-e89b-12d3-a456-426614174000'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Message retrieved successfully',
    schema: {
      example: {
        id: 'msg-123e4567-e89b-12d3-a456-426614174000',
        content: 'Hello everyone!',
        userName: 'John Doe',
        chatroomId: '123e4567-e89b-12d3-a456-426614174000',
        createdAt: '2024-01-15T10:35:00.000Z'
      }
    }
  })
  @ApiResponse({ status: 404, description: 'Message not found' })
  findOne(@Param('id') id: string) {
    return this.messageService.findOne(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ 
    summary: 'Delete a message',
    description: 'Permanently deletes a message from the chatroom. The deletion will be broadcast to all connected users in real-time via WebSocket.'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'The unique identifier of the message to delete',
    example: 'msg-123e4567-e89b-12d3-a456-426614174000'
  })
  @ApiResponse({ status: 204, description: 'Message deleted successfully' })
  @ApiResponse({ status: 404, description: 'Message not found' })
  remove(@Param('id') id: string) {
    return this.messageService.remove(id);
  }
}
