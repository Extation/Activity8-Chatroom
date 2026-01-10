import React, { useState, useEffect, useRef } from 'react';
import { authAPI, chatroomAPI, messageAPI, roomMemberAPI } from './api';
import { useSocket } from './hooks/useSocket';
import './App-Enhanced.css';
import './MediaUpload.css';
import { CustomDialog } from './components/CustomDialog';
import { FaPlus, FaPaperPlane, FaTrash, FaComments, FaCircle, FaUsers, FaSignOutAlt, FaUser, FaPaperclip, FaImage, FaVideo } from 'react-icons/fa';

interface User {
  id: string;
  username: string;
  email: string;
}

interface Chatroom {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  creator?: User;
}

interface Message {
  id: string;
  content: string;
  userName: string;
  createdAt: string;
  chatroomId: string;
  isSystemMessage?: boolean;
  messageType?: string;
  fileUrl?: string;
}

function App() {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({
    username: '',
    email: '',
    password: '',
  });
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Chat state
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
  
  // File upload state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  
  // Custom dialog state
  const [dialog, setDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'alert' | 'confirm';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'alert',
    onConfirm: () => {},
  });

  const { socket, isConnected, joinRoom, leaveRoom, sendTyping } = useSocket();

  // Check for existing auth on mount
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const userStr = localStorage.getItem('currentUser');
    
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        setCurrentUser(user);
        setIsAuthenticated(true);
        setNewMessage(prev => ({ ...prev, userName: user.username }));
        
        // Load joined rooms
        const savedJoinedRooms = localStorage.getItem('joinedRooms');
        if (savedJoinedRooms) {
          setJoinedRooms(new Set(JSON.parse(savedJoinedRooms)));
        }
      } catch (error) {
        console.error('Error loading auth:', error);
        handleLogout();
      }
    }
  }, []);

  // Load chatrooms and joined rooms when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadChatrooms();
      loadJoinedRooms();
    }
  }, [isAuthenticated]);

  const loadJoinedRooms = async () => {
    try {
      const response = await roomMemberAPI.getMyRooms();
      const roomIds = response.data;
      setJoinedRooms(new Set(roomIds));
      localStorage.setItem('joinedRooms', JSON.stringify(roomIds));
    } catch (error) {
      console.error('Error loading joined rooms:', error);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      const response = await authAPI.login({
        email: authForm.email,
        password: authForm.password,
      });

      const { user, token } = response.data;
      
      // Save to localStorage
      localStorage.setItem('authToken', token);
      localStorage.setItem('currentUser', JSON.stringify(user));
      
      // Update state
      setCurrentUser(user);
      setIsAuthenticated(true);
      setNewMessage(prev => ({ ...prev, userName: user.username }));
      setAuthForm({ username: '', email: '', password: '' });
    } catch (error: any) {
      setAuthError(error.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      const response = await authAPI.register({
        username: authForm.username,
        email: authForm.email,
        password: authForm.password,
      });

      const { user, token } = response.data;
      
      // Save to localStorage
      localStorage.setItem('authToken', token);
      localStorage.setItem('currentUser', JSON.stringify(user));
      
      // Update state
      setCurrentUser(user);
      setIsAuthenticated(true);
      setNewMessage(prev => ({ ...prev, userName: user.username }));
      setAuthForm({ username: '', email: '', password: '' });
    } catch (error: any) {
      setAuthError(error.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    localStorage.removeItem('joinedRooms');
    setCurrentUser(null);
    setIsAuthenticated(false);
    setJoinedRooms(new Set());
    setSelectedChatroom(null);
    setMessages([]);
  };

  const loadChatrooms = async () => {
    try {
      const res = await chatroomAPI.getAll();
      setChatrooms(res.data);
    } catch (error) {
      console.error('Error loading chatrooms:', error);
    }
  };

  // WebSocket event listeners
  useEffect(() => {
    if (!socket) return;

    socket.on('new-message', (message: Message) => {
      setMessages(prev => {
        if (prev.some(m => m.id === message.id)) return prev;
        return [...prev, message];
      });
    });

    socket.on('message-deleted', ({ messageId }: { messageId: string }) => {
      setMessages(prev => prev.filter(m => m.id !== messageId));
    });

    // Removed user-joined handler since join messages now come from backend

    socket.on('user-left', ({ userName }: { userName: string }) => {
      console.log(`${userName} left the room`);
    });

    socket.on('online-users', ({ users }: { users: string[] }) => {
      setOnlineUsers(prev => {
        if (JSON.stringify(prev.sort()) === JSON.stringify(users.sort())) {
          return prev;
        }
        return users;
      });
    });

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

  const handleJoinRoom = async () => {
    if (!pendingJoinRoom || !currentUser) return;

    if (!isConnected) {
      alert('Not connected to server. Please wait...');
      return;
    }

    try {
      // Save to backend (this will create the system message)
      await roomMemberAPI.joinRoom(pendingJoinRoom.id);
      
      // Join WebSocket room
      joinRoom(pendingJoinRoom.id, currentUser.username, pendingJoinRoom.name);
      
      // Update local state
      const newJoinedRooms = new Set(joinedRooms).add(pendingJoinRoom.id);
      setJoinedRooms(newJoinedRooms);
      localStorage.setItem('joinedRooms', JSON.stringify(Array.from(newJoinedRooms)));
      
      setSelectedChatroom(pendingJoinRoom);
      setPendingJoinRoom(null);
      
      // Load messages (including the new join message)
      await loadMessagesForRoom(pendingJoinRoom.id);
    } catch (error) {
      console.error('Error joining room:', error);
      alert('Failed to join room. Please try again.');
    }
  };

  const handleRoomSelect = (room: Chatroom) => {
    if (joinedRooms.has(room.id)) {
      setSelectedChatroom(room);
      loadMessagesForRoom(room.id);
    } else {
      setPendingJoinRoom(room);
      setSelectedChatroom(null);
    }
  };

  useEffect(() => {
    if (selectedChatroom && joinedRooms.has(selectedChatroom.id) && currentUser && isConnected && socket) {
      if (currentRoomRef.current !== selectedChatroom.id) {
        socket.emit('rejoin-room', { 
          chatroomId: selectedChatroom.id, 
          userName: currentUser.username 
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
  }, [selectedChatroom, joinedRooms, currentUser, isConnected, socket, leaveRoom]);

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
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to create chatroom');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChatroom || !newMessage.content || !currentUser) return;

    try {
      await messageAPI.sendMessage(selectedChatroom.id, {
        content: newMessage.content,
        userName: currentUser.username,
      });
      setNewMessage({ content: '', userName: currentUser.username });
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
    setDialog({
      isOpen: true,
      title: 'Delete Chatroom',
      message: 'Are you sure you want to delete this chatroom? This action cannot be undone.',
      type: 'confirm',
      onConfirm: async () => {
        setDialog({ ...dialog, isOpen: false });
        try {
          await chatroomAPI.delete(chatroomId);
          setSelectedChatroom(null);
          loadChatrooms();
        } catch (error) {
          console.error('Error deleting chatroom:', error);
        }
      },
    });
  };

  const handleMessageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage({ ...newMessage, content: e.target.value });
    sendTyping(true);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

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

  // File upload handler
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedChatroom || !currentUser) return;

    // Validate file type
    const validImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const validVideoTypes = ['video/mp4', 'video/webm', 'video/quicktime'];
    
    if (![...validImageTypes, ...validVideoTypes].includes(file.type)) {
      setDialog({
        isOpen: true,
        title: 'Invalid File Type',
        message: 'Please select an image (JPG, PNG, GIF, WEBP) or video (MP4, WEBM, MOV).',
        type: 'alert',
        onConfirm: () => setDialog({ ...dialog, isOpen: false }),
      });
      return;
    }

    // Validate file size (50MB)
    if (file.size > 50 * 1024 * 1024) {
      setDialog({
        isOpen: true,
        title: 'File Too Large',
        message: 'File size must be less than 50MB',
        type: 'alert',
        onConfirm: () => setDialog({ ...dialog, isOpen: false }),
      });
      return;
    }

    setIsUploading(true);
    try {
      await messageAPI.uploadFile(selectedChatroom.id, file, currentUser.username);
      
      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      // Reload messages to show the uploaded file
      await loadMessagesForRoom(selectedChatroom.id);
    } catch (error: any) {
      console.error('Error uploading file:', error);
      setDialog({
        isOpen: true,
        title: 'Upload Failed',
        message: error.response?.data?.message || 'Failed to upload file. Please try again.',
        type: 'alert',
        onConfirm: () => setDialog({ ...dialog, isOpen: false }),
      });
    } finally {
      setIsUploading(false);
    }
  };

  // Render authentication screen
  if (!isAuthenticated) {
    return (
      <div className="chat-app">
        <header className="chat-header">
          <h1>
            <FaComments /> Chat Application
          </h1>
        </header>

        <div className="auth-container">
          <div className="auth-card">
            <div className="auth-tabs">
              <button
                className={`auth-tab ${authView === 'login' ? 'active' : ''}`}
                onClick={() => {
                  setAuthView('login');
                  setAuthError('');
                }}
              >
                Login
              </button>
              <button
                className={`auth-tab ${authView === 'register' ? 'active' : ''}`}
                onClick={() => {
                  setAuthView('register');
                  setAuthError('');
                }}
              >
                Register
              </button>
            </div>

            {authView === 'login' ? (
              <form onSubmit={handleLogin} className="auth-form">
                <h2>Welcome Back!</h2>
                <p className="auth-subtitle">Login to start chatting</p>

                {authError && <div className="auth-error">{authError}</div>}

                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={authForm.email}
                    onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                    placeholder="Enter your email"
                    required
                    disabled={authLoading}
                  />
                </div>

                <div className="form-group">
                  <label>Password</label>
                  <input
                    type="password"
                    value={authForm.password}
                    onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                    placeholder="Enter your password"
                    required
                    disabled={authLoading}
                  />
                </div>

                <button type="submit" className="btn-auth" disabled={authLoading}>
                  {authLoading ? 'Logging in...' : 'Login'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="auth-form">
                <h2>Create Account</h2>
                <p className="auth-subtitle">Register to join the conversation</p>

                {authError && <div className="auth-error">{authError}</div>}

                <div className="form-group">
                  <label>Username</label>
                  <input
                    type="text"
                    value={authForm.username}
                    onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                    placeholder="Choose a username"
                    required
                    disabled={authLoading}
                  />
                </div>

                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={authForm.email}
                    onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                    placeholder="Enter your email"
                    required
                    disabled={authLoading}
                  />
                </div>

                <div className="form-group">
                  <label>Password</label>
                  <input
                    type="password"
                    value={authForm.password}
                    onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                    placeholder="Create a password"
                    required
                    disabled={authLoading}
                    minLength={6}
                  />
                </div>

                <button type="submit" className="btn-auth" disabled={authLoading}>
                  {authLoading ? 'Creating account...' : 'Register'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Render main chat interface
  return (
    <div className="chat-app">
      <header className="chat-header">
        <h1>
          <FaComments /> Chat Application
        </h1>
        <div className="header-actions">
          <div className="user-info">
            <FaUser />
            <span>{currentUser?.username}</span>
          </div>
          <div className="connection-status">
            <FaCircle className={isConnected ? 'status-online' : 'status-offline'} />
            <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
          </div>
          <button className="btn-new-room" onClick={() => setShowChatroomForm(!showChatroomForm)}>
            <FaPlus /> New Room
          </button>
          <button className="btn-logout" onClick={handleLogout} title="Logout">
            <FaSignOutAlt /> Logout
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
                  {room.creator && (
                    <span className="room-creator">Created by: {room.creator.username}</span>
                  )}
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
              
              {pendingJoinRoom.creator && (
                <p className="join-creator">Created by: <strong>{pendingJoinRoom.creator.username}</strong></p>
              )}
              
              <div className="join-info-box">
                <p className="join-info">
                  💬 You'll join as: <strong>{currentUser?.username}</strong>
                </p>
              </div>
              
              <div className="join-actions">
                <button 
                  className="btn-join-room" 
                  onClick={handleJoinRoom}
                  disabled={!isConnected}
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
            </div>
          </div>
        ) : selectedChatroom ? (
          <main className="chat-main">
            <div className="room-header">
              <div>
                <h2>{selectedChatroom.name}</h2>
                <p>{selectedChatroom.description}</p>
                {selectedChatroom.creator && (
                  <span className="room-creator-badge">
                    Created by: {selectedChatroom.creator.username}
                  </span>
                )}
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
                {selectedChatroom.creator?.id === currentUser?.id && (
                  <button
                    className="btn-delete-room"
                    onClick={() => handleDeleteChatroom(selectedChatroom.id)}
                  >
                    <FaTrash /> Delete Room
                  </button>
                )}
              </div>
            </div>

            <div className="messages-container">
              {messages.map((msg) => (
                <div 
                  key={msg.id} 
                  className={`message-item ${
                    msg.isSystemMessage ? 'system-message' : 
                    msg.userName === currentUser?.username ? 'own-message' : ''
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
                      
                      {msg.messageType === 'image' && msg.fileUrl && (
                        <div className="message-media">
                          <img 
                            src={msg.fileUrl} 
                            alt={msg.content}
                            style={{ maxWidth: '300px', borderRadius: '8px', marginTop: '8px', cursor: 'pointer' }}
                          />
                          <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                            <FaImage /> {msg.content}
                          </div>
                        </div>
                      )}
                      
                      {msg.messageType === 'video' && msg.fileUrl && (
                        <div className="message-media">
                          <video 
                            controls 
                            preload="metadata"
                            style={{ maxWidth: '400px', borderRadius: '8px', marginTop: '8px', backgroundColor: '#000' }}
                            onError={(e) => {
                              console.error('Video load error:', e);
                              const target = e.target as HTMLVideoElement;
                              target.style.display = 'none';
                            }}
                          >
                            <source src={msg.fileUrl} type="video/mp4" />
                            <source src={msg.fileUrl} type="video/webm" />
                            <source src={msg.fileUrl} type="video/quicktime" />
                            Your browser does not support the video tag.
                          </video>
                          <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                            <FaVideo /> {msg.content}
                          </div>
                        </div>
                      )}
                      
                      {(!msg.messageType || msg.messageType === 'text') && (
                        <div className="message-content">{msg.content}</div>
                      )}
                      
                      {msg.userName === currentUser?.username && (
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
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept="image/*,video/*"
                style={{ display: 'none' }}
              />
              
              <button
                type="button"
                className="btn-attachment"
                onClick={() => fileInputRef.current?.click()}
                title="Upload image or video"
                disabled={!isConnected || isUploading}
              >
                <FaPaperclip />
              </button>
              
              <input
                type="text"
                placeholder={isUploading ? "Uploading..." : "Type a message..."}
                value={newMessage.content}
                onChange={handleMessageChange}
                className="message-input"
                required
                disabled={isUploading}
              />
              <button type="submit" className="btn-send" disabled={!isConnected || isUploading}>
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

      {/* Custom Dialog */}
      <CustomDialog
        isOpen={dialog.isOpen}
        title={dialog.title}
        message={dialog.message}
        type={dialog.type}
        onConfirm={dialog.onConfirm}
        onCancel={() => setDialog({ ...dialog, isOpen: false })}
      />
    </div>
  );
}

export default App;
