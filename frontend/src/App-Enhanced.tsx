import React, { useState, useEffect, useRef } from 'react';
import { chatroomAPI, messageAPI } from './api';
import { useSocket } from './hooks/useSocket';
import './App-Enhanced.css';
import { FaPlus, FaPaperPlane, FaTrash, FaComments, FaCircle, FaUsers } from 'react-icons/fa';

interface Chatroom {
  id: string;
  name: string;
  description: string;
  memberCount: number;
}

interface Message {
  id: string;
  content: string;
  userName: string;
  createdAt: string;
  chatroomId: string;
  isSystemMessage?: boolean;
}

function App() {
  const [chatrooms, setChatrooms] = useState<Chatroom[]>([]);
  const [selectedChatroom, setSelectedChatroom] = useState<Chatroom | null>(null);
  const [pendingJoinRoom, setPendingJoinRoom] = useState<Chatroom | null>(null);
  const [joinedRooms, setJoinedRooms] = useState<Set<string>>(new Set());
  const [messages, setMessages] = useState<Message[]>([]);
  const [newChatroom, setNewChatroom] = useState({ name: '', description: '' });
  const [newMessage, setNewMessage] = useState({ content: '', userName: '' });
  const [showChatroomForm, setShowChatroomForm] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const currentRoomRef = useRef<string | null>(null);

  const { socket, isConnected, joinRoom, leaveRoom, sendTyping } = useSocket();

  // Load username and joined rooms from localStorage
  useEffect(() => {
    const savedUserName = localStorage.getItem('chatUsername');
    if (savedUserName) {
      setNewMessage(prev => ({ ...prev, userName: savedUserName }));
      
      // Only load joined rooms if there's a saved username
      const savedJoinedRooms = localStorage.getItem('joinedRooms');
      if (savedJoinedRooms) {
        try {
          const roomIds = JSON.parse(savedJoinedRooms);
          setJoinedRooms(new Set(roomIds));
        } catch (error) {
          console.error('Error loading joined rooms:', error);
        }
      }
    } else {
      // No username saved, clear joined rooms
      localStorage.removeItem('joinedRooms');
      setJoinedRooms(new Set());
    }
  }, []);

  // Save username to localStorage
  useEffect(() => {
    if (newMessage.userName) {
      localStorage.setItem('chatUsername', newMessage.userName);
    }
  }, [newMessage.userName]);

  // Save joined rooms to localStorage
  useEffect(() => {
    if (joinedRooms.size > 0) {
      localStorage.setItem('joinedRooms', JSON.stringify(Array.from(joinedRooms)));
    }
  }, [joinedRooms]);

  const loadChatrooms = async () => {
    try {
      const res = await chatroomAPI.getAll();
      setChatrooms(res.data);
    } catch (error) {
      console.error('Error loading chatrooms:', error);
    }
  };

  useEffect(() => {
    loadChatrooms();
  }, []);

  // WebSocket event listeners
  useEffect(() => {
    if (!socket) return;

    // Listen for new messages
    socket.on('new-message', (message: Message) => {
      setMessages(prev => {
        // Avoid duplicates
        if (prev.some(m => m.id === message.id)) return prev;
        return [...prev, message];
      });
    });

    // Listen for message deletions
    socket.on('message-deleted', ({ messageId }: { messageId: string }) => {
      setMessages(prev => prev.filter(m => m.id !== messageId));
    });

    // Listen for user joined
    socket.on('user-joined', ({ userName, chatroomName }: { userName: string; chatroomName: string }) => {
      console.log(`${userName} joined ${chatroomName}`);
      
      // Add system message
      const systemMessage: Message = {
        id: `system-${Date.now()}-${Math.random()}`,
        content: `${userName} joined ${chatroomName}`,
        userName: 'System',
        createdAt: new Date().toISOString(),
        chatroomId: selectedChatroom?.id || '',
        isSystemMessage: true,
      };
      
      setMessages(prev => [...prev, systemMessage]);
    });

    // Listen for user left
    socket.on('user-left', ({ userName }: { userName: string }) => {
      console.log(`${userName} left the room`);
    });

    // Listen for online users update
    socket.on('online-users', ({ users }: { users: string[] }) => {
      setOnlineUsers(prev => {
        // Only update if the list actually changed
        if (JSON.stringify(prev.sort()) === JSON.stringify(users.sort())) {
          return prev;
        }
        return users;
      });
    });

    // Listen for typing indicators
    socket.on('user-typing', ({ userName, isTyping }: { userName: string; isTyping: boolean }) => {
      setTypingUsers(prev => {
        const newSet = new Set(prev);
        if (isTyping) {
          newSet.add(userName);
        } else {
          newSet.delete(userName);
        }
        return newSet;
      });
    });

    return () => {
      socket.off('new-message');
      socket.off('message-deleted');
      socket.off('user-joined');
      socket.off('user-left');
      socket.off('online-users');
      socket.off('user-typing');
    };
  }, [socket, selectedChatroom]);

  // Handle joining a room explicitly
  const handleJoinRoom = () => {
    if (!pendingJoinRoom) {
      return;
    }

    if (!newMessage.userName.trim()) {
      alert('Please enter your name before joining a room.');
      return;
    }

    if (!isConnected) {
      alert('Not connected to server. Please wait...');
      return;
    }

    // Join the room via WebSocket
    joinRoom(pendingJoinRoom.id, newMessage.userName.trim(), pendingJoinRoom.name);
    
    // Update state and persist to localStorage
    const newJoinedRooms = new Set(joinedRooms).add(pendingJoinRoom.id);
    setJoinedRooms(newJoinedRooms);
    localStorage.setItem('joinedRooms', JSON.stringify(Array.from(newJoinedRooms)));
    
    setSelectedChatroom(pendingJoinRoom);
    setPendingJoinRoom(null);
    
    // Load messages for the room
    loadMessagesForRoom(pendingJoinRoom.id);
  };

  // Handle room selection (not joining yet)
  const handleRoomSelect = (room: Chatroom) => {
    if (joinedRooms.has(room.id)) {
      // Already joined, just switch to it (don't trigger join event again)
      setSelectedChatroom(room);
      loadMessagesForRoom(room.id);
    } else {
      // Not joined yet, show join prompt
      setPendingJoinRoom(room);
      setSelectedChatroom(null);
    }
  };

  // Rejoin WebSocket room when switching to an already-joined room
  useEffect(() => {
    if (selectedChatroom && joinedRooms.has(selectedChatroom.id) && newMessage.userName && isConnected && socket) {
      // Only join if we're switching to a different room
      if (currentRoomRef.current !== selectedChatroom.id) {
        // Don't emit join event for already joined rooms (prevents duplicate join messages)
        socket.emit('rejoin-room', { 
          chatroomId: selectedChatroom.id, 
          userName: newMessage.userName 
        });
        currentRoomRef.current = selectedChatroom.id;
      }
    }

    return () => {
      if (selectedChatroom && currentRoomRef.current) {
        leaveRoom(selectedChatroom.id);
        currentRoomRef.current = null;
      }
    };
  }, [selectedChatroom, joinedRooms, newMessage.userName, isConnected, socket, leaveRoom]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadMessagesForRoom = async (chatroomId: string) => {
    try {
      const res = await messageAPI.getMessages(chatroomId);
      setMessages(res.data);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const handleCreateChatroom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await chatroomAPI.create(newChatroom);
      setNewChatroom({ name: '', description: '' });
      setShowChatroomForm(false);
      loadChatrooms();
    } catch (error) {
      console.error('Error creating chatroom:', error);
      alert('Failed to create chatroom. Name might already exist.');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChatroom || !newMessage.content || !newMessage.userName) return;

    try {
      await messageAPI.sendMessage(selectedChatroom.id, newMessage);
      setNewMessage({ content: '', userName: newMessage.userName });
      
      // Stop typing indicator
      sendTyping(false);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      await messageAPI.deleteMessage(messageId);
    } catch (error) {
      console.error('Error deleting message:', error);
    }
  };

  const handleDeleteChatroom = async (chatroomId: string) => {
    if (!window.confirm('Are you sure you want to delete this chatroom?')) return;
    
    try {
      await chatroomAPI.delete(chatroomId);
      setSelectedChatroom(null);
      loadChatrooms();
    } catch (error) {
      console.error('Error deleting chatroom:', error);
    }
  };

  const handleMessageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage({ ...newMessage, content: e.target.value });

    // Send typing indicator
    sendTyping(true);

    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Stop typing after 2 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(false);
    }, 2000);
  };

  const getTypingText = () => {
    const users = Array.from(typingUsers);
    if (users.length === 0) return '';
    if (users.length === 1) return `${users[0]} is typing...`;
    if (users.length === 2) return `${users[0]} and ${users[1]} are typing...`;
    return `${users.length} people are typing...`;
  };

  return (
    <div className="chat-app">
      <header className="chat-header">
        <h1>
          <FaComments /> Chat Application
        </h1>
        <div className="header-actions">
          <div className="connection-status">
            <FaCircle className={isConnected ? 'status-online' : 'status-offline'} />
            <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
          </div>
          <button className="btn-new-room" onClick={() => setShowChatroomForm(!showChatroomForm)}>
            <FaPlus /> New Room
          </button>
        </div>
      </header>

      {showChatroomForm && (
        <form onSubmit={handleCreateChatroom} className="form-new-room">
          <input
            type="text"
            placeholder="Room Name"
            value={newChatroom.name}
            onChange={(e) => setNewChatroom({ ...newChatroom, name: e.target.value })}
            required
          />
          <input
            type="text"
            placeholder="Description"
            value={newChatroom.description}
            onChange={(e) => setNewChatroom({ ...newChatroom, description: e.target.value })}
            required
          />
          <button type="submit" className="btn-submit">
            Create Room
          </button>
          <button type="button" className="btn-cancel" onClick={() => setShowChatroomForm(false)}>
            Cancel
          </button>
        </form>
      )}

      <div className="chat-container">
        <aside className="rooms-sidebar">
          <h2>Rooms</h2>
          <div className="rooms-list">
            {chatrooms.map((room) => (
              <div
                key={room.id}
                className={`room-item ${
                  selectedChatroom?.id === room.id ? 'active' : 
                  pendingJoinRoom?.id === room.id ? 'pending' : ''
                } ${joinedRooms.has(room.id) ? 'joined' : ''}`}
                onClick={() => handleRoomSelect(room)}
              >
                <div className="room-info">
                  <h3>{room.name}</h3>
                  <p>{room.description}</p>
                  <span className="member-count">👥 {room.memberCount}</span>
                  {joinedRooms.has(room.id) && (
                    <span className="joined-badge">✓ Joined</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {pendingJoinRoom ? (
          <div className="join-room-prompt">
            <div className="join-room-card">
              <FaComments className="join-icon" />
              <h2>Join {pendingJoinRoom.name}?</h2>
              <p className="join-description">{pendingJoinRoom.description}</p>
              
              <div className="join-step-indicator">
                <span className="step-number">1</span>
                <span className="step-text">Enter your name to continue</span>
              </div>
              
              <div className="join-name-input">
                <label htmlFor="join-name-input" className="name-input-label">
                  Your Name <span className="required-star">*</span>
                </label>
                <input
                  id="join-name-input"
                  type="text"
                  placeholder="Enter your name (required)"
                  value={newMessage.userName}
                  onChange={(e) => setNewMessage({ ...newMessage, userName: e.target.value })}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && newMessage.userName.trim() && isConnected) {
                      handleJoinRoom();
                    }
                  }}
                  className="name-input-large"
                  autoFocus
                  required
                />
                {newMessage.userName.trim() && (
                  <p className="name-preview">
                    You'll join as: <strong>{newMessage.userName.trim()}</strong>
                  </p>
                )}
              </div>
              
              <div className="join-info-box">
                <p className="join-info">
                  💬 Once you join, other members will see "{newMessage.userName.trim() || 'Your Name'} joined {pendingJoinRoom.name}"
                </p>
              </div>
              
              <div className="join-actions">
                <button 
                  className="btn-join-room" 
                  onClick={handleJoinRoom}
                  disabled={!newMessage.userName.trim() || !isConnected}
                >
                  <FaUsers /> Join Room
                </button>
                <button 
                  className="btn-cancel-join" 
                  onClick={() => setPendingJoinRoom(null)}
                >
                  Cancel
                </button>
              </div>
              
              {!isConnected && (
                <p className="warning">⚠️ Connecting to server...</p>
              )}
              
              {!newMessage.userName.trim() && (
                <p className="hint-text">👆 Please enter your name above to join</p>
              )}
            </div>
          </div>
        ) : selectedChatroom ? (
          <main className="chat-main">
            <div className="room-header">
              <div>
                <h2>{selectedChatroom.name}</h2>
                <p>{selectedChatroom.description}</p>
              </div>
              <div className="room-header-actions">
                <div className="online-users">
                  <FaUsers />
                  <span>{onlineUsers.length} online</span>
                  {onlineUsers.length > 0 && (
                    <div className="online-users-list">
                      {onlineUsers.map((user, idx) => (
                        <span key={idx} className="online-user">
                          <FaCircle className="status-online" /> {user}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  className="btn-delete-room"
                  onClick={() => handleDeleteChatroom(selectedChatroom.id)}
                >
                  <FaTrash /> Delete Room
                </button>
              </div>
            </div>

            <div className="messages-container">
              {messages.map((msg) => (
                <div 
                  key={msg.id} 
                  className={`message-item ${
                    msg.isSystemMessage ? 'system-message' : 
                    msg.userName === newMessage.userName ? 'own-message' : ''
                  }`}
                >
                  {msg.isSystemMessage ? (
                    <div className="system-message-content">
                      <span className="system-icon">ℹ️</span>
                      {msg.content}
                    </div>
                  ) : (
                    <>
                      <div className="message-header">
                        <span className="message-user">{msg.userName}</span>
                        <span className="message-time">
                          {new Date(msg.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="message-content">{msg.content}</div>
                      {msg.userName === newMessage.userName && (
                        <button
                          className="btn-delete-msg"
                          onClick={() => handleDeleteMessage(msg.id)}
                          title="Delete message"
                        >
                          <FaTrash />
                        </button>
                      )}
                    </>
                  )}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {typingUsers.size > 0 && (
              <div className="typing-indicator">
                <span className="typing-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </span>
                <span className="typing-text">{getTypingText()}</span>
              </div>
            )}

            <form onSubmit={handleSendMessage} className="message-input-form">
              <input
                type="text"
                placeholder="Your Name"
                value={newMessage.userName}
                onChange={(e) => setNewMessage({ ...newMessage, userName: e.target.value })}
                className="name-input"
                required
              />
              <input
                type="text"
                placeholder="Type a message..."
                value={newMessage.content}
                onChange={handleMessageChange}
                className="message-input"
                required
              />
              <button type="submit" className="btn-send" disabled={!isConnected}>
                <FaPaperPlane /> Send
              </button>
            </form>
          </main>
        ) : (
          <div className="empty-state">
            <FaComments className="empty-icon" />
            <h2>No Room Selected</h2>
            <p>Select a room to start chatting or create a new one</p>
            {!isConnected && (
              <p className="warning">⚠️ Connecting to server...</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
