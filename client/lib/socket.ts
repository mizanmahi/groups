import { io, Socket } from 'socket.io-client';

class SocketClient {
  private socket: Socket | null = null;

  connect(token: string) {
    // If already connected with the same socket, return it
    if (this.socket?.connected) {
      console.log('✅ WebSocket already connected');
      return this.socket;
    }

    // Disconnect old socket if exists
    if (this.socket) {
      this.socket.disconnect();
    }

    console.log('🔌 Creating new WebSocket connection...');
    this.socket = io(process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001', {
      auth: { token },
      autoConnect: true,
    });

    this.socket.on('connect', () => {
      console.log('✅ WebSocket connected, ID:', this.socket?.id);
    });

    this.socket.on('disconnect', () => {
      console.log('❌ WebSocket disconnected');
    });

    this.socket.on('error', (error: any) => {
      console.error('WebSocket error:', error);
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  getSocket() {
    return this.socket;
  }

  // Group room management
  joinGroup(groupId: string) {
    if (!this.socket) {
      console.error('❌ Cannot join group: Socket is null');
      return;
    }
    console.log('🚪 Joining group:', groupId);
    this.socket.emit('join-group', groupId);
  }

  leaveGroup(groupId: string) {
    this.socket?.emit('leave-group', groupId);
  }

  // Send message
  sendMessage(groupId: string, content: string) {
    console.log("sending message:", { groupId, content })
    console.log("Socket state:", {
      exists: !!this.socket,
      connected: this.socket?.connected,
      id: this.socket?.id
    });

    if (!this.socket) {
      console.error('❌ Cannot send message: Socket is null');
      return;
    }
    if (!this.socket.connected) {
      console.error('❌ Cannot send message: Socket is not connected');
      return;
    }
    console.log('📤 Sending message via socket:', { groupId, content });
    this.socket.emit('send-message', { groupId, content });
  }

  // Reactions
  addReaction(messageId: string, groupId: string, emoji: string) {
    this.socket?.emit('add-reaction', { messageId, groupId, emoji });
  }

  removeReaction(messageId: string, groupId: string, emoji: string) {
    this.socket?.emit('remove-reaction', { messageId, groupId, emoji });
  }

  // Typing indicator
  setTyping(groupId: string, isTyping: boolean) {
    this.socket?.emit('typing', { groupId, isTyping });
  }

  // Event listeners
  onNewMessage(callback: (message: any) => void) {
    this.socket?.on('new-message', callback);
  }

  onReactionAdded(callback: (data: any) => void) {
    this.socket?.on('reaction-added', callback);
  }

  onReactionRemoved(callback: (data: any) => void) {
    this.socket?.on('reaction-removed', callback);
  }

  onUserTyping(callback: (data: { userId: string; isTyping: boolean }) => void) {
    this.socket?.on('user-typing', callback);
  }

  // Remove listeners
  offNewMessage() {
    this.socket?.off('new-message');
  }

  offReactionAdded() {
    this.socket?.off('reaction-added');
  }

  offReactionRemoved() {
    this.socket?.off('reaction-removed');
  }

  offUserTyping() {
    this.socket?.off('user-typing');
  }
}

export const socketClient = new SocketClient();
