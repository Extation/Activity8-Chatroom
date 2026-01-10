import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Chatroom } from '../chatrooms/chatroom.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  username: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @OneToMany(() => Chatroom, (chatroom) => chatroom.creator)
  chatrooms: Chatroom[];

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;
}
