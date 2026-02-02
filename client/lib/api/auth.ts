import apiClient from './client';

export interface User {
  id: string;
  email: string;
  name: string;
  tenantId: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export const authApi = {
  async register(data: { email: string; password: string; name: string }) {
    const response = await apiClient.post<{ data: AuthResponse }>('/auth/register', data);
    return response.data.data;
  },

  async login(data: { email: string; password: string }) {
    const response = await apiClient.post<{ data: AuthResponse }>('/auth/login', data);
    return response.data.data;
  },

  async getCurrentUser() {
    const response = await apiClient.get<{ data: User }>('/auth/me');
    return response.data.data;
  },

  async logout(refreshToken: string) {
    await apiClient.post('/auth/logout', { refreshToken });
  },
};
