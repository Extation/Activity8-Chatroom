import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:3003';

interface UseSocketReturn {
  socket: Socket | null;
  isConnected: boolean;
  joinRoom: (chatroomId: string, userName: string, chatroomName: string) => void;
  leaveRoom: (chatroomId: string) => void;
  sendTyping: (isTyping: boolean) => void;
}

export const useSocket = (): UseSocketReturn => {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Initialize socket connection
    socketRef.current = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    const socket = socketRef.current;

    // Connection event handlers
    socket.on('connect', () => {
      console.log('✅ Connected to WebSocket server');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('❌ Disconnected from WebSocket server');
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('Connection error:', error);
      setIsConnected(false);
    });

    // Cleanup on unmount
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, []);

  const joinRoom = (chatroomId: string, userName: string, chatroomName: string) => {
    if (socketRef.current) {
      socketRef.current.emit('join-room', { chatroomId, userName, chatroomName });
      console.log(`📥 Joined room: ${chatroomId} as ${userName}`);
    }
  };

  const leaveRoom = (chatroomId: string) => {
    if (socketRef.current) {
      socketRef.current.emit('leave-room', { chatroomId });
      console.log(`📤 Left room: ${chatroomId}`);
    }
  };

  const sendTyping = (isTyping: boolean) => {
    if (socketRef.current) {
      socketRef.current.emit('typing', { isTyping });
    }
  };

  return {
    socket: socketRef.current,
    isConnected,
    joinRoom,
    leaveRoom,
    sendTyping,
  };
};
