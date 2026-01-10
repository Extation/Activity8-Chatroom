import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

interface UserInfo {
  socketId: string;
  userName: string;
  chatroomId: string;
}

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private logger = new Logger('ChatGateway');
  private users: Map<string, UserInfo> = new Map();

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    const user = this.users.get(client.id);
    if (user) {
      this.logger.log(`Client disconnected: ${client.id} (${user.userName})`);
      
      // Notify room that user left
      this.server.to(user.chatroomId).emit('user-left', {
        userName: user.userName,
        timestamp: new Date().toISOString(),
      });

      // Update online users count
      this.users.delete(client.id);
      this.emitOnlineUsers(user.chatroomId);
    }
  }

  @SubscribeMessage('join-room')
  handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { chatroomId: string; userName: string; chatroomName: string },
  ) {
    const { chatroomId, userName, chatroomName } = data;

    // Leave previous room if any
    const previousUser = this.users.get(client.id);
    if (previousUser) {
      client.leave(previousUser.chatroomId);
      this.emitOnlineUsers(previousUser.chatroomId);
    }

    // Join new room
    client.join(chatroomId);
    this.users.set(client.id, {
      socketId: client.id,
      userName,
      chatroomId,
    });

    this.logger.log(`${userName} joined room: ${chatroomId}`);

    // Notify room that user joined with chatroom name
    this.server.to(chatroomId).emit('user-joined', {
      userName,
      chatroomName,
      timestamp: new Date().toISOString(),
    });

    // Send updated online users list
    this.emitOnlineUsers(chatroomId);

    return { success: true, message: 'Joined room successfully' };
  }

  @SubscribeMessage('rejoin-room')
  handleRejoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { chatroomId: string; userName: string },
  ) {
    const { chatroomId, userName } = data;

    // Leave previous room if any
    const previousUser = this.users.get(client.id);
    if (previousUser && previousUser.chatroomId !== chatroomId) {
      client.leave(previousUser.chatroomId);
      this.emitOnlineUsers(previousUser.chatroomId);
    }

    // Join the room silently (no join notification)
    client.join(chatroomId);
    this.users.set(client.id, {
      socketId: client.id,
      userName,
      chatroomId,
    });

    this.logger.log(`${userName} rejoined room: ${chatroomId} (silent)`);

    // Send updated online users list
    this.emitOnlineUsers(chatroomId);

    return { success: true, message: 'Rejoined room successfully' };
  }

  @SubscribeMessage('leave-room')
  handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { chatroomId: string },
  ) {
    const user = this.users.get(client.id);
    if (user) {
      client.leave(data.chatroomId);
      
      this.server.to(data.chatroomId).emit('user-left', {
        userName: user.userName,
        timestamp: new Date().toISOString(),
      });

      this.users.delete(client.id);
      this.emitOnlineUsers(data.chatroomId);
    }

    return { success: true, message: 'Left room successfully' };
  }

  @SubscribeMessage('send-message')
  handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: any,
  ) {
    const user = this.users.get(client.id);
    if (user) {
      // Broadcast message to all users in the room
      this.server.to(user.chatroomId).emit('new-message', data);
      this.logger.log(`Message sent in room ${user.chatroomId} by ${user.userName}`);
    }
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { isTyping: boolean },
  ) {
    const user = this.users.get(client.id);
    if (user) {
      // Broadcast typing status to others in the room (except sender)
      client.to(user.chatroomId).emit('user-typing', {
        userName: user.userName,
        isTyping: data.isTyping,
      });
    }
  }

  @SubscribeMessage('message-deleted')
  handleMessageDeleted(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string; chatroomId: string },
  ) {
    // Broadcast message deletion to all users in the room
    this.server.to(data.chatroomId).emit('message-deleted', {
      messageId: data.messageId,
    });
  }

  // Helper method to emit online users (deduplicated by username)
  private emitOnlineUsers(chatroomId: string) {
    const usersInRoom = Array.from(this.users.values())
      .filter((user) => user.chatroomId === chatroomId);
    
    // Deduplicate by username - only show unique usernames
    const uniqueUserNames = [...new Set(usersInRoom.map((user) => user.userName))];

    this.server.to(chatroomId).emit('online-users', {
      users: uniqueUserNames,
      count: uniqueUserNames.length,
    });
  }

  // Method to be called from message service when a new message is created
  emitNewMessage(chatroomId: string, message: any) {
    // Convert relative file URLs to absolute URLs for WebSocket emission
    const messageToEmit = { ...message };
    if (messageToEmit.fileUrl && messageToEmit.fileUrl.startsWith('/uploads/')) {
      messageToEmit.fileUrl = `http://localhost:3003${messageToEmit.fileUrl}`;
    }
    this.server.to(chatroomId).emit('new-message', messageToEmit);
  }

  // Method to be called when a message is deleted
  emitMessageDeleted(chatroomId: string, messageId: string) {
    this.server.to(chatroomId).emit('message-deleted', { messageId });
  }
}
