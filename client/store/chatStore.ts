import { create } from 'zustand';
import { Message } from '@/lib/api/messages';

interface ChatState {
  messages: Record<string, Message[]>;
  typingUsers: Record<string, Set<string>>;
  addMessage: (groupId: string, message: Message) => void;
  setMessages: (groupId: string, messages: Message[]) => void;
  updateMessage: (groupId: string, messageId: string, updates: Partial<Message>) => void;
  deleteMessage: (groupId: string, messageId: string) => void;
  setTyping: (groupId: string, userId: string, isTyping: boolean) => void;
  clearMessages: (groupId: string) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  messages: {},
  typingUsers: {},

  addMessage: (groupId, message) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [groupId]: [...(state.messages[groupId] || []), message],
      },
    })),

  setMessages: (groupId, messages) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [groupId]: messages,
      },
    })),

  updateMessage: (groupId, messageId, updates) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [groupId]: (state.messages[groupId] || []).map((msg) =>
          msg._id === messageId ? { ...msg, ...updates } : msg
        ),
      },
    })),

  deleteMessage: (groupId, messageId) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [groupId]: (state.messages[groupId] || []).filter(
          (msg) => msg._id !== messageId
        ),
      },
    })),

  setTyping: (groupId, userId, isTyping) =>
    set((state) => {
      const groupTyping = new Set(state.typingUsers[groupId] || []);
      if (isTyping) {
        groupTyping.add(userId);
      } else {
        groupTyping.delete(userId);
      }
      return {
        typingUsers: {
          ...state.typingUsers,
          [groupId]: groupTyping,
        },
      };
    }),

  clearMessages: (groupId) =>
    set((state) => {
      const newMessages = { ...state.messages };
      delete newMessages[groupId];
      return { messages: newMessages };
    }),
}));
