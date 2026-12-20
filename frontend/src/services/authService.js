import api from './api';

export const authService = {
  // Register a new account
  register: async ({ username, email, password }) => {
    return await api.post('/auth/register', { username, email, password });
  },

  // Login with username/email and password
  login: async ({ username, email, password }) => {
    return await api.post('/auth/login', { username, email, password });
  },

  // Get current user profile (using HTTP-only cookie)
  getMe: async () => {
    return await api.get('/auth/me');
  },

  // Update persisted user profile (display_name, role, avatar_url)
  updateProfile: async ({ name, role, avatar }) => {
    return await api.patch('/auth/me', {
      display_name: name,
      role,
      avatar_url: avatar,
    });
  },

  // Logout (clears HTTP-only cookie on server)
  logout: async () => {
    return await api.post('/auth/logout');
  },

  // Delete all datasets, trained models, jobs, and predictions for current user
  clearWorkspaceData: async () => {
    return await api.delete('/auth/workspace');
  },

  // Permanently delete current user account and all cloud artifacts
  deleteAccount: async () => {
    return await api.delete('/auth/me');
  },
};

export default authService;
