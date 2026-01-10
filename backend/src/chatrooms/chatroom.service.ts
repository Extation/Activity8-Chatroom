import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Chatroom } from './chatroom.entity';
import { CreateChatroomDto } from '../dto';

@Injectable()
export class ChatroomService {
  constructor(
    @InjectRepository(Chatroom)
    private chatroomRepository: Repository<Chatroom>,
  ) {}

  async create(createChatroomDto: CreateChatroomDto, userId: string): Promise<Chatroom> {
    const chatroom = this.chatroomRepository.create({
      ...createChatroomDto,
      creatorId: userId,
    });
    return this.chatroomRepository.save(chatroom);
  }

  async findAll(): Promise<Chatroom[]> {
    return this.chatroomRepository.find({
      relations: ['messages', 'creator'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Chatroom> {
    return this.chatroomRepository.findOne({
      where: { id },
      relations: ['messages'],
    });
  }

  async update(id: string, updateData: Partial<CreateChatroomDto>): Promise<Chatroom> {
    await this.chatroomRepository.update(id, updateData);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.chatroomRepository.delete(id);
  }
}
