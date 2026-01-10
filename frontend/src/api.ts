import axios from 'axios';

const API_BASE = 'http://localhost:3003';

// Create axios instance with interceptor for auth token
const api = axios.create({
  baseURL: API_BASE,
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear auth data on unauthorized
      localStorage.removeItem('authToken');
      localStorage.removeItem('currentUser');
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data: { username: string; email: string; password: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
};

export const chatroomAPI = {
  getAll: () => api.get('/chatrooms'),
  getOne: (id: string) => api.get(`/chatrooms/${id}`),
  create: (data: any) => api.post('/chatrooms', data),
  update: (id: string, data: any) => api.put(`/chatrooms/${id}`, data),
  delete: (id: string) => api.delete(`/chatrooms/${id}`),
};

export const messageAPI = {
  getMessages: (chatroomId: string) => api.get(`/messages/chatroom/${chatroomId}`),
  sendMessage: (chatroomId: string, data: any) =>
    api.post(`/messages/chatroom/${chatroomId}`, data),
  deleteMessage: (id: string) => api.delete(`/messages/${id}`),
  uploadFile: (chatroomId: string, file: File, userName: string) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('userName', userName);
    return api.post(`/messages/upload/${chatroomId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const roomMemberAPI = {
  joinRoom: (chatroomId: string) => api.post(`/room-members/join/${chatroomId}`),
  leaveRoom: (chatroomId: string) => api.delete(`/room-members/leave/${chatroomId}`),
  getMyRooms: () => api.get('/room-members/my-rooms'),
};
