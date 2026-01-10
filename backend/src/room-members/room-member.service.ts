import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RoomMember } from './room-member.entity';

@Injectable()
export class RoomMemberService {
  constructor(
    @InjectRepository(RoomMember)
    private roomMemberRepository: Repository<RoomMember>,
  ) {}

  async joinRoom(userId: string, chatroomId: string): Promise<RoomMember> {
    // Check if already a member
    const existing = await this.roomMemberRepository.findOne({
      where: { userId, chatroomId },
    });

    if (existing) {
      return existing;
    }

    const member = this.roomMemberRepository.create({
      userId,
      chatroomId,
    });

    return this.roomMemberRepository.save(member);
  }

  async leaveRoom(userId: string, chatroomId: string): Promise<void> {
    await this.roomMemberRepository.delete({ userId, chatroomId });
  }

  async getUserRooms(userId: string): Promise<string[]> {
    const members = await this.roomMemberRepository.find({
      where: { userId },
      select: ['chatroomId'],
    });

    return members.map(m => m.chatroomId);
  }

  async isUserInRoom(userId: string, chatroomId: string): Promise<boolean> {
    const member = await this.roomMemberRepository.findOne({
      where: { userId, chatroomId },
    });

    return !!member;
  }
}
