import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Chatroom } from '../chatrooms/chatroom.entity';

@Entity('messages')
export class Message {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'varchar', length: 255 })
  userName: string;

  @Column({ type: 'varchar', nullable: true })
  messageType: string; // 'text', 'system', 'image', 'video'

  @Column({ type: 'text', nullable: true })
  fileUrl: string; // URL for uploaded files

  @Column({ type: 'boolean', default: false })
  isSystemMessage: boolean;

  @ManyToOne(() => Chatroom, (chatroom) => chatroom.messages, { onDelete: 'CASCADE' })
  chatroom: Chatroom;

  @Column()
  chatroomId: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;
}
