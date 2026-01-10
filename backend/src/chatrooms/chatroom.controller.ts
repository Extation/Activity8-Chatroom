import { Controller, Get, Post, Body, Param, Delete, Put, HttpCode, HttpStatus, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { ChatroomService } from './chatroom.service';
import { CreateChatroomDto } from '../dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('chatrooms')
@Controller('chatrooms')
export class ChatroomController {
  constructor(private readonly chatroomService: ChatroomService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ 
    summary: 'Create a new chatroom (Protected)',
    description: 'Creates a new chatroom with the provided name and description. Requires authentication. The chatroom name must be unique.'
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Chatroom created successfully',
    schema: {
      example: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'General Discussion',
        description: 'A place for general discussions',
        memberCount: 100,
        createdAt: '2024-01-15T10:30:00.000Z',
        creator: {
          id: 'user-123',
          username: 'john_doe',
          email: 'john@example.com'
        }
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized - JWT token required' })
  @ApiResponse({ status: 409, description: 'Chatroom with this name already exists' })
  create(@Body() createChatroomDto: CreateChatroomDto, @Request() req: any) {
    return this.chatroomService.create(createChatroomDto, req.user.id);
  }

  @Get()
  @ApiOperation({ 
    summary: 'Get all chatrooms',
    description: 'Retrieves a list of all available chatrooms with their basic information.'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'List of chatrooms retrieved successfully',
    schema: {
      example: [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'General Discussion',
          description: 'A place for general discussions',
          memberCount: 100,
          createdAt: '2024-01-15T10:30:00.000Z'
        },
        {
          id: '223e4567-e89b-12d3-a456-426614174001',
          name: 'Tech Talk',
          description: 'Discuss technology and programming',
          memberCount: 50,
          createdAt: '2024-01-15T11:00:00.000Z'
        }
      ]
    }
  })
  findAll() {
    return this.chatroomService.findAll();
  }

  @Get(':id')
  @ApiOperation({ 
    summary: 'Get chatroom by ID',
    description: 'Retrieves detailed information about a specific chatroom including its messages.'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'The unique identifier of the chatroom',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Chatroom details retrieved successfully',
    schema: {
      example: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'General Discussion',
        description: 'A place for general discussions',
        memberCount: 100,
        createdAt: '2024-01-15T10:30:00.000Z',
        messages: [
          {
            id: 'msg-001',
            content: 'Hello everyone!',
            userName: 'John Doe',
            createdAt: '2024-01-15T10:35:00.000Z'
          }
        ]
      }
    }
  })
  @ApiResponse({ status: 404, description: 'Chatroom not found' })
  findOne(@Param('id') id: string) {
    return this.chatroomService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ 
    summary: 'Update a chatroom',
    description: 'Updates the name and/or description of an existing chatroom.'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'The unique identifier of the chatroom to update',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @ApiBody({
    schema: {
      example: {
        name: 'Updated Room Name',
        description: 'Updated description'
      }
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Chatroom updated successfully',
    schema: {
      example: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Updated Room Name',
        description: 'Updated description',
        memberCount: 100,
        createdAt: '2024-01-15T10:30:00.000Z'
      }
    }
  })
  @ApiResponse({ status: 404, description: 'Chatroom not found' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  update(
    @Param('id') id: string,
    @Body() updateData: Partial<CreateChatroomDto>,
  ) {
    return this.chatroomService.update(id, updateData);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ 
    summary: 'Delete a chatroom',
    description: 'Permanently deletes a chatroom and all its associated messages.'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'The unique identifier of the chatroom to delete',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @ApiResponse({ status: 204, description: 'Chatroom deleted successfully' })
  @ApiResponse({ status: 404, description: 'Chatroom not found' })
  remove(@Param('id') id: string) {
    return this.chatroomService.remove(id);
  }
}
