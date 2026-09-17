import axios from 'axios';

const rawBaseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const baseURL = (typeof rawBaseURL === 'string' ? rawBaseURL : '').trim().replace(/[\r\n]/g, '');

const API = axios.create({
  baseURL,
  timeout: 60000,
});

// Request interceptor — attach JWT token
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle auth errors
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
  getMe: () => API.get('/auth/me'),
};

// Resume
export const resumeAPI = {
  upload: (formData) => API.post('/resume/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getAll: () => API.get('/resume'),
  getById: (id) => API.get(`/resume/${id}`),
  delete: (id) => API.delete(`/resume/${id}`),
};

// AI
export const aiAPI = {
  analyze: (resumeId) => API.post('/ai/analyze', { resumeId }),
  matchJobs: (resumeId) => API.post('/ai/match-jobs', { resumeId }),
};

// Interview
export const interviewAPI = {
  start: (data) => API.post('/interview/start', data),
  answer: (data) => API.post('/interview/answer', data),
  getSessions: () => API.get('/interview/sessions'),
  getSession: (id) => API.get(`/interview/sessions/${id}`),
};

// Jobs
export const jobsAPI = {
  getAll: (params) => API.get('/jobs', { params }),
  create: (data) => API.post('/jobs', data),
  seed: () => API.post('/jobs/seed'),
};

export default API;
