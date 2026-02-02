import apiClient from './client';

export interface Message {
  _id: string;
  groupId: string;
  senderId: string;
  content: string;
  type: 'TEXT' | 'SYSTEM' | 'FILE';
  edited: boolean;
  fileMetadata?: {
    fileName: string;
    fileSize: number;
    mimeType: string;
    storageKey: string;
    thumbnailKey?: string;
  };
  reactions?: Record<string, string[]>;
  createdAt: string;
  updatedAt: string;
}

export const messagesApi = {
  async getMessages(groupId: string, limit = 50, beforeId?: string) {
    const params: any = { limit };
    if (beforeId) params.beforeId = beforeId;
    
    const response = await apiClient.get<{ data: Message[] }>(
      `messages/groups/${groupId}/messages`,
      { params }
    );
    return response.data.data;
  },

  async editMessage(messageId: string, content: string) {
    const response = await apiClient.patch<{ data: Message }>(
      `/messages/${messageId}`,
      { content }
    );
    return response.data.data;
  },

  async deleteMessage(messageId: string, groupId: string) {
    await apiClient.delete(`/messages/${messageId}`, {
      params: { groupId },
    });
  },

  async addReaction(messageId: string, emoji: string) {
    const response = await apiClient.post<{ data: Message }>(
      `/messages/${messageId}/reactions`,
      { emoji }
    );
    return response.data.data;
  },

  async removeReaction(messageId: string, emoji: string) {
    await apiClient.delete(`/messages/${messageId}/reactions/${emoji}`);
  },

  async pinMessage(groupId: string, messageId: string) {
    await apiClient.post(`/messages/groups/${groupId}/pin/${messageId}`);
  },

  async unpinMessage(groupId: string) {
    await apiClient.delete(`/messages/groups/${groupId}/pin`);
  },
};
