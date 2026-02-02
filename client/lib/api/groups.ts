import apiClient from './client';

export interface Group {
  id: string;
  name: string;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
  userRole?: string;
  memberCount?: number;
}

export const groupsApi = {
  async createGroup(data: { name: string }) {
    const response = await apiClient.post<{ data: Group }>('/groups', data);
    return response.data.data;
  },

  async getUserGroups() {
    const response = await apiClient.get<{ data: Group[] }>('/groups');
    return response.data.data;
  },

  async getGroup(groupId: string) {
    const response = await apiClient.get<{ data: Group }>(`/groups/${groupId}`);
    return response.data.data;
  },

  async updateGroup(groupId: string, data: { name: string }) {
    const response = await apiClient.patch<{ data: Group }>(`/groups/${groupId}`, data);
    return response.data.data;
  },

  async deleteGroup(groupId: string) {
    await apiClient.delete(`/groups/${groupId}`);
  },
};
