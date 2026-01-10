import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateChatroomDto {
  @ApiProperty({
    description: 'The name of the chatroom',
    example: 'General Discussion',
    minLength: 1,
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'A brief description of the chatroom',
    example: 'A place for general discussions and announcements',
  })
  @IsString()
  @IsNotEmpty()
  description: string;
}

export class SendMessageDto {
  @ApiProperty({
    description: 'The content of the message',
    example: 'Hello everyone! How are you doing today?',
  })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({
    description: 'The name of the user sending the message',
    example: 'John Doe',
    minLength: 1,
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  userName: string;

  @ApiProperty({
    description: 'Type of message',
    example: 'text',
    required: false,
  })
  @IsOptional()
  @IsString()
  messageType?: string;

  @ApiProperty({
    description: 'URL of uploaded file',
    example: 'http://localhost:3003/uploads/image.jpg',
    required: false,
  })
  @IsOptional()
  @IsString()
  fileUrl?: string;

  @ApiProperty({
    description: 'Whether this is a system message',
    example: false,
    required: false,
  })
  @IsOptional()
  isSystemMessage?: boolean;
}
