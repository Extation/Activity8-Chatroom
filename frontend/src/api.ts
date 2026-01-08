import axios from 'axios';

const API_BASE = 'http://localhost:3003';

export const chatroomAPI = {
  getAll: () => axios.get(`${API_BASE}/chatrooms`),
  getOne: (id: string) => axios.get(`${API_BASE}/chatrooms/${id}`),
  create: (data: any) => axios.post(`${API_BASE}/chatrooms`, data),
  update: (id: string, data: any) => axios.put(`${API_BASE}/chatrooms/${id}`, data),
  delete: (id: string) => axios.delete(`${API_BASE}/chatrooms/${id}`),
};

export const messageAPI = {
  getMessages: (chatroomId: string) => axios.get(`${API_BASE}/messages/chatroom/${chatroomId}`),
  sendMessage: (chatroomId: string, data: any) =>
    axios.post(`${API_BASE}/messages/chatroom/${chatroomId}`, data),
  deleteMessage: (id: string) => axios.delete(`${API_BASE}/messages/${id}`),
};
