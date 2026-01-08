import React, { useState, useEffect, useRef } from 'react';
import { chatroomAPI, messageAPI } from './api';
import './App.css';
import { FaPlus, FaPaperPlane, FaTrash, FaComments } from 'react-icons/fa';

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
}

function App() {
  const [chatrooms, setChatrooms] = useState<Chatroom[]>([]);
  const [selectedChatroom, setSelectedChatroom] = useState<Chatroom | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newChatroom, setNewChatroom] = useState({ name: '', description: '' });
  const [newMessage, setNewMessage] = useState({ content: '', userName: '' });
  const [showChatroomForm, setShowChatroomForm] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadChatrooms();
  }, []);

  useEffect(() => {
    if (selectedChatroom) {
      loadMessages();
      const interval = setInterval(loadMessages, 2000);
      return () => clearInterval(interval);
    }
  }, [selectedChatroom]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadChatrooms = async () => {
    try {
      const res = await chatroomAPI.getAll();
      setChatrooms(res.data);
    } catch (error) {
      console.error('Error loading chatrooms:', error);
    }
  };

  const loadMessages = async () => {
    if (!selectedChatroom) return;
    try {
      const res = await messageAPI.getMessages(selectedChatroom.id);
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
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChatroom || !newMessage.content || !newMessage.userName) return;

    try {
      await messageAPI.sendMessage(selectedChatroom.id, newMessage);
      setNewMessage({ content: '', userName: newMessage.userName });
      loadMessages();
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      await messageAPI.deleteMessage(messageId);
      loadMessages();
    } catch (error) {
      console.error('Error deleting message:', error);
    }
  };

  const handleDeleteChatroom = async (chatroomId: string) => {
    try {
      await chatroomAPI.delete(chatroomId);
      setSelectedChatroom(null);
      loadChatrooms();
    } catch (error) {
      console.error('Error deleting chatroom:', error);
    }
  };

  return (
    <div className="chat-app">
      <header className="chat-header">
        <h1>
          <FaComments /> Chat Application
        </h1>
        <button className="btn-new-room" onClick={() => setShowChatroomForm(!showChatroomForm)}>
          <FaPlus /> New Room
        </button>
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
                className={`room-item ${selectedChatroom?.id === room.id ? 'active' : ''}`}
                onClick={() => setSelectedChatroom(room)}
              >
                <div className="room-info">
                  <h3>{room.name}</h3>
                  <p>{room.description}</p>
                  <span className="member-count">👥 {room.memberCount}</span>
                </div>
              </div>
            ))}
          </div>
        </aside>

        {selectedChatroom ? (
          <main className="chat-main">
            <div className="room-header">
              <div>
                <h2>{selectedChatroom.name}</h2>
                <p>{selectedChatroom.description}</p>
              </div>
              <button
                className="btn-delete-room"
                onClick={() => handleDeleteChatroom(selectedChatroom.id)}
              >
                <FaTrash /> Delete Room
              </button>
            </div>

            <div className="messages-container">
              {messages.map((msg) => (
                <div key={msg.id} className="message-item">
                  <div className="message-header">
                    <span className="message-user">{msg.userName}</span>
                    <span className="message-time">
                      {new Date(msg.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="message-content">{msg.content}</div>
                  <button
                    className="btn-delete-msg"
                    onClick={() => handleDeleteMessage(msg.id)}
                  >
                    <FaTrash />
                  </button>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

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
                onChange={(e) => setNewMessage({ ...newMessage, content: e.target.value })}
                className="message-input"
                required
              />
              <button type="submit" className="btn-send">
                <FaPaperPlane /> Send
              </button>
            </form>
          </main>
        ) : (
          <div className="empty-state">
            <FaComments className="empty-icon" />
            <h2>No Room Selected</h2>
            <p>Select a room to start chatting or create a new one</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
