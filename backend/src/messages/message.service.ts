import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from './message.entity';
import { SendMessageDto } from '../dto';

@Injectable()
export class MessageService {
  constructor(
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
  ) {}

  async create(chatroomId: string, sendMessageDto: SendMessageDto): Promise<Message> {
    const message = this.messageRepository.create({
      ...sendMessageDto,
      chatroomId,
    });
    return this.messageRepository.save(message);
  }

  async findByChatroom(chatroomId: string, limit: number = 50): Promise<Message[]> {
    return this.messageRepository.find({
      where: { chatroomId },
      order: { createdAt: 'ASC' },
      take: limit,
      skip: 0,
    });
  }

  async findOne(id: string): Promise<Message> {
    return this.messageRepository.findOne({ where: { id } });
  }

  async remove(id: string): Promise<void> {
    await this.messageRepository.delete(id);
  }
}
