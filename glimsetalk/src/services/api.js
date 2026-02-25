import axios from 'axios';

// Create axios instance with base configuration
const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token management
export const TokenManager = {
  getToken: () => localStorage.getItem('glimtalk_token'),
  setToken: (token) => localStorage.setItem('glimtalk_token', token),
  removeToken: () => localStorage.removeItem('glimtalk_token'),
  getRefreshToken: () => localStorage.getItem('glimtalk_refresh_token'),
  setRefreshToken: (token) => localStorage.setItem('glimtalk_refresh_token', token),
  removeRefreshToken: () => localStorage.removeItem('glimtalk_refresh_token'),
};

// Request interceptor to add auth token
API.interceptors.request.use(
  (config) => {
    const token = TokenManager.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for handling token refresh and errors
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const refreshToken = TokenManager.getRefreshToken();
        if (refreshToken) {
          const response = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/refresh`, {
            refresh_token: refreshToken
          });
          
          const { token } = response.data;
          TokenManager.setToken(token);
          originalRequest.headers.Authorization = `Bearer ${token}`;
          
          return API(originalRequest);
        }
      } catch (refreshError) {
        TokenManager.removeToken();
        TokenManager.removeRefreshToken();
        // Redirect to login page
        window.location.href = '/';
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);

// Authentication API calls
export const authAPI = {
  login: async (credentials) => {
    try {
      const response = await API.post('/auth/login', credentials);
      const { token, refresh_token, user } = response.data;
      
      TokenManager.setToken(token);
      TokenManager.setRefreshToken(refresh_token);
      
      return { success: true, data: { user, token } };
    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Login failed'
      };
    }
  },

  register: async (userData) => {
    try {
      const response = await API.post('/auth/register', userData);
      const { token, refresh_token, user } = response.data;
      
      TokenManager.setToken(token);
      TokenManager.setRefreshToken(refresh_token);
      
      return { success: true, data: { user, token } };
    } catch (error) {
      console.error('Registration error:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Registration failed'
      };
    }
  },

  socialLogin: async (provider, socialData) => {
    try {
      const response = await API.post(`/auth/social/${provider}`, {
        provider,
        social_data: socialData
      });
      
      const { token, refresh_token, user } = response.data;
      
      TokenManager.setToken(token);
      TokenManager.setRefreshToken(refresh_token);
      
      return { success: true, data: { user, token } };
    } catch (error) {
      console.error('Social login error:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Social login failed'
      };
    }
  },

  logout: async () => {
    try {
      await API.post('/auth/logout');
      TokenManager.removeToken();
      TokenManager.removeRefreshToken();
      return { success: true };
    } catch (error) {
      // Clear tokens even if API call fails
      TokenManager.removeToken();
      TokenManager.removeRefreshToken();
      return { success: true };
    }
  },

  getCurrentUser: async () => {
    try {
      const response = await API.get('/auth/me');
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get current user error:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to get user data'
      };
    }
  },

  validateToken: async () => {
    try {
      const response = await API.get('/auth/validate');
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: 'Invalid token' };
    }
  }
};

// Chat API calls
export const chatAPI = {
  getChatHistory: async () => {
    try {
      const response = await API.get('/chats');
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get chat history error:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to get chat history'
      };
    }
  },

  getChatMessages: async (chatId) => {
    try {
      const response = await API.get(`/chats/${chatId}/messages`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get chat messages error:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to get chat messages'
      };
    }
  },

  createChat: async (title = 'New Chat') => {
    try {
      const response = await API.post('/chats', { title });
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Create chat error:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to create chat'
      };
    }
  },

  sendMessage: async (chatId, message) => {
    try {
      const response = await API.post(`/chats/${chatId}/messages`, {
        message,
        timestamp: new Date().toISOString()
      });
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Send message error:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to send message'
      };
    }
  },

  deleteChat: async (chatId) => {
    try {
      await API.delete(`/chats/${chatId}`);
      return { success: true };
    } catch (error) {
      console.error('Delete chat error:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to delete chat'
      };
    }
  },

  updateChat: async (chatId, updates) => {
    try {
      const response = await API.put(`/chats/${chatId}`, updates);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Update chat error:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to update chat'
      };
    }
  }
};

// User API calls
export const userAPI = {
  updateProfile: async (userData) => {
    try {
      const response = await API.put('/user/profile', userData);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Update profile error:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to update profile'
      };
    }
  },

  changePassword: async (passwordData) => {
    try {
      const response = await API.put('/user/password', passwordData);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Change password error:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to change password'
      };
    }
  },

  deleteAccount: async () => {
    try {
      await API.delete('/user/account');
      TokenManager.removeToken();
      TokenManager.removeRefreshToken();
      return { success: true };
    } catch (error) {
      console.error('Delete account error:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to delete account'
      };
    }
  }
};

// Export the axios instance for custom requests
export default API;
