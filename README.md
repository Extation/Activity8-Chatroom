# Activity 8: Chatroom REST API + UI

## Description
A real-time chatroom application where users can create and join chat rooms to exchange messages. Features REST API with polling for message updates and WebSocket support ready for real-time capabilities.

## Features
- ✅ Create and join chatrooms
- ✅ Send and delete messages
- ✅ Real-time message updates (polling)
- ✅ User-friendly chat interface
- ✅ Multiple chatroom support
- ✅ Message history

## Tech Stack
- **Backend**: NestJS + TypeScript + WebSocket
- **Frontend**: ReactJS
- **Database**: SQLite
- **API Documentation**: Swagger/OpenAPI

## API Endpoints

### Chatrooms
- `GET /chatrooms` - Get all chatrooms
- `POST /chatrooms` - Create new chatroom
- `GET /chatrooms/:id` - Get chatroom with messages
- `PUT /chatrooms/:id` - Update chatroom
- `DELETE /chatrooms/:id` - Delete chatroom

### Messages
- `POST /messages/chatroom/:chatroomId` - Send message
- `GET /messages/chatroom/:chatroomId` - Get all messages in chatroom
- `GET /messages/:id` - Get specific message
- `DELETE /messages/:id` - Delete message

## Installation & Setup

### Backend
```bash
cd backend
npm install
npm run dev
```
API: `http://localhost:3003`
Swagger: `http://localhost:3003/api/docs`

### Frontend
```bash
cd frontend
npm install
npm start
```
App: `http://localhost:3000`

## Usage
1. Start the backend server
2. Start the frontend application
3. Create a new chatroom
4. Select a chatroom to view messages
5. Enter your name and send messages
6. Messages are updated every 2 seconds (polling)
