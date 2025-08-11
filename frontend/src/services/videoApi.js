import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';
const API = `${BACKEND_URL}/api`;

const api = axios.create({
  baseURL: API,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Video API service
export const videoAPI = {
  // Health check
  healthCheck: async () => {
    const response = await api.get('/');
    return response.data;
  },

  // Upload video
  uploadVideo: async (file) => {
    const formData = new FormData();
    formData.append('video', file);
    
    const response = await api.post('/videos/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 300000, // 5 minutes timeout for large files
    });
    return response.data;
  },

  // Process video
  processVideo: async (videoId) => {
    const response = await api.post(`/videos/${videoId}/process`);
    return response.data;
  },

  // Get processing status
  getProcessingStatus: async (videoId) => {
    const response = await api.get(`/videos/${videoId}/status`);
    return response.data;
  },

  // Get video events
  getEvents: async (videoId) => {
    const response = await api.get(`/videos/${videoId}/events`);
    return response.data;
  },

  // Get video summary
  getSummary: async (videoId) => {
    const response = await api.get(`/videos/${videoId}/summary`);
    return response.data;
  },

  // Chat with video context
  chatWithVideo: async (videoId, messages) => {
    const response = await api.post(`/videos/${videoId}/chat`, {
      video_id: videoId,
      messages: messages.map(msg => ({
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp || new Date().toISOString()
      }))
    });
    return response.data;
  },

  // Advanced query endpoint
  queryVideo: async (videoId, query, options = {}) => {
    const response = await api.post('/query', {
      video_id: videoId,
      query: query,
      session_id: options.sessionId,
      filters: options.filters,
      max_results: options.maxResults || 5
    });
    return response.data;
  },

  // Get video details (if needed)
  getVideoDetails: async (videoId) => {
    try {
      const response = await api.get(`/videos/${videoId}`);
      return response.data;
    } catch (error) {
      // Fallback - this endpoint might not exist yet
      console.warn('Video details endpoint not available:', error.message);
      return null;
    }
  },

  // Utility functions
  formatDuration: (seconds) => {
    if (!seconds) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  },

  formatFileSize: (bytes) => {
    if (!bytes) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  },

  formatTimestamp: (timestamp) => {
    if (!timestamp) return '0:00';
    const mins = Math.floor(timestamp / 60);
    const secs = Math.floor(timestamp % 60);
    const ms = Math.floor((timestamp % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  }
};

// Export individual functions for convenience
export const {
  healthCheck,
  uploadVideo,
  processVideo,
  getProcessingStatus,
  getEvents,
  getSummary,
  chatWithVideo,
  queryVideo,
  getVideoDetails,
  formatDuration,
  formatFileSize,
  formatTimestamp
} = videoAPI;

export default videoAPI;
