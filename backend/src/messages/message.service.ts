import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from './message.entity';
import { SendMessageDto } from '../dto';
import { ChatGateway } from '../chat/chat.gateway';

@Injectable()
export class MessageService {
  constructor(
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
    @Inject(forwardRef(() => ChatGateway))
    private chatGateway: ChatGateway,
  ) {}

  async create(chatroomId: string, sendMessageDto: SendMessageDto): Promise<Message> {
    const message = this.messageRepository.create({
      ...sendMessageDto,
      chatroomId,
      messageType: sendMessageDto.messageType || 'text',
      isSystemMessage: sendMessageDto.isSystemMessage || false,
    });
    const savedMessage = await this.messageRepository.save(message);
    
    // Emit the new message via WebSocket
    this.chatGateway.emitNewMessage(chatroomId, savedMessage);
    
    return savedMessage;
  }

  async createSystemMessage(chatroomId: string, content: string, userName: string = 'System'): Promise<Message> {
    const message = this.messageRepository.create({
      content,
      userName,
      chatroomId,
      messageType: 'system',
      isSystemMessage: true,
    });
    const savedMessage = await this.messageRepository.save(message);
    
    // Emit the system message via WebSocket
    this.chatGateway.emitNewMessage(chatroomId, savedMessage);
    
    return savedMessage;
  }

  async findByChatroom(chatroomId: string, limit: number = 100): Promise<Message[]> {
    const messages = await this.messageRepository.find({
      where: { chatroomId },
      order: { createdAt: 'ASC' },
      take: limit,
    });

    // Convert relative file URLs to absolute URLs
    return messages.map(message => {
      if (message.fileUrl && message.fileUrl.startsWith('/uploads/')) {
        return {
          ...message,
          fileUrl: `http://localhost:3003${message.fileUrl}`,
        };
      }
      return message;
    });
  }

  async findOne(id: string): Promise<Message> {
    return this.messageRepository.findOne({ where: { id } });
  }

  async remove(id: string): Promise<void> {
    const message = await this.findOne(id);
    if (message) {
      await this.messageRepository.delete(id);
      
      // Emit message deletion via WebSocket
      this.chatGateway.emitMessageDeleted(message.chatroomId, id);
    }
  }
}
