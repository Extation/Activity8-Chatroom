import { Entity, PrimaryGeneratedColumn, Column, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { Message } from '../messages/message.entity';
import { User } from '../users/user.entity';

@Entity('chatrooms')
export class Chatroom {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'int', default: 100 })
  memberCount: number;

  @ManyToOne(() => User, (user) => user.chatrooms, { nullable: true, eager: true })
  @JoinColumn({ name: 'creatorId' })
  creator: User;

  @Column({ type: 'varchar', nullable: true })
  creatorId: string;

  @OneToMany(() => Message, (message) => message.chatroom, { cascade: true })
  messages: Message[];

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;
}
