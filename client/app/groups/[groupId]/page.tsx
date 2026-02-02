'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useChatStore } from '@/store/chatStore';
import { messagesApi } from '@/lib/api/messages';
import { socketClient } from '@/lib/socket';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Send, Paperclip, ArrowLeft, Users, Smile, Loader2, UserPlus, Copy, Check } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { membersApi } from '@/lib/api/members';

export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.groupId as string;
  const { isAuthenticated, user } = useAuthStore();
  const { messages, addMessage, setMessages } = useChatStore();
  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [inviteToken, setInviteToken] = useState('');
  const [copied, setCopied] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const groupMessages = messages[groupId] || [];

  // Fetch message history
  const { isLoading, data: fetchedMessages } = useQuery({
    queryKey: ['messages', groupId],
    queryFn: () => messagesApi.getMessages(groupId),
    enabled: isAuthenticated && !!groupId,
  });

  // Set messages when data is fetched
  useEffect(() => {
    if (fetchedMessages) {
      setMessages(groupId, fetchedMessages);
    }
  }, [fetchedMessages, groupId, setMessages]);

  // WebSocket setup
  useEffect(() => {
    if (!isAuthenticated || !groupId) return;

    const socket = socketClient.getSocket();
    if (!socket) return;

    // Join group room
    socketClient.joinGroup(groupId);

    // Listen for new messages
    socketClient.onNewMessage((message) => {
      if (message.groupId === groupId) {
        addMessage(groupId, message);
      }
    });

    return () => {
      socketClient.leaveGroup(groupId);
      socketClient.offNewMessage();
    };
  }, [isAuthenticated, groupId, addMessage]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [groupMessages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || sending) return;
    
    setSending(true);
    const content = messageInput;
    setMessageInput('');
    
    try {
      console.log('Sending message:', {messageInput});
      socketClient.sendMessage(groupId, content);
    } catch (error) {
      console.error('Failed to send message:', error);
      setMessageInput(content);
    } finally {
      setSending(false);
    }
  };

  const handleReaction = async (messageId: string, emoji: string) => {
    try {
      socketClient.addReaction(messageId, groupId, emoji);
    } catch (error) {
      console.error('Failed to add reaction:', error);
    }
  };

  // Create invite mutation
  const createInviteMutation = useMutation({
    mutationFn: () => membersApi.createInvite(groupId, 24),
    onSuccess: (data) => {
      setInviteToken(data.token);
      setShowInviteDialog(true);
    },
    onError: (error: any) => {
      console.error('Failed to create invite:', error);
      alert(error.response?.data?.error || 'Failed to create invite');
    },
  });

  const handleCreateInvite = () => {
    createInviteMutation.mutate();
  };

  const copyInviteLink = () => {
    const inviteUrl = `${window.location.origin}/invite/${inviteToken}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="glass-dark border-b border-white/10 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/groups')}
              className="p-2 hover:bg-white/10 rounded-lg smooth-transition"
            >
              <ArrowLeft className="w-5 h-5 text-gray-300" />
            </button>
            <div>
              <h1 className="text-xl font-semibold text-white">Group Chat</h1>
              <p className="text-sm text-gray-400">Active now</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCreateInvite}
              disabled={createInviteMutation.isPending}
              className="p-2 hover:bg-white/10 rounded-lg smooth-transition disabled:opacity-50"
              title="Create invite link"
            >
              <UserPlus className="w-5 h-5 text-gray-300" />
            </button>
            <button className="p-2 hover:bg-white/10 rounded-lg smooth-transition">
              <Users className="w-5 h-5 text-gray-300" />
            </button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
          </div>
        ) : groupMessages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <p className="text-gray-400 text-lg mb-2">No messages yet</p>
              <p className="text-gray-500 text-sm">Start the conversation!</p>
            </div>
          </div>
        ) : (
          groupMessages.map((message) => {
            const isOwn = message.senderId === user?.id;
            const reactions = message.reactions
              ? Object.entries(message.reactions).filter(([_, users]) => users.length > 0)
              : [];

            return (
              <div
                key={message._id}
                className={`flex ${isOwn ? 'justify-end' : 'justify-start'} animate-slide-up`}
              >
                <div className={`max-w-md ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
                  <div
                    className={`px-4 py-3 rounded-2xl ${
                      isOwn
                        ? 'bg-gradient-to-r from-primary-500 to-secondary-500 text-white'
                        : 'glass-dark text-gray-100'
                    }`}
                  >
                    <p className="break-words">{message.content}</p>
                  </div>
                  
                  {/* Reactions */}
                  {reactions.length > 0 && (
                    <div className="flex gap-1 mt-1 flex-wrap">
                      {reactions.map(([emoji, users]) => (
                        <button
                          key={emoji}
                          onClick={() => handleReaction(message._id, emoji)}
                          className="px-2 py-1 bg-white/10 hover:bg-white/20 rounded-full text-xs smooth-transition flex items-center gap-1"
                        >
                          <span>{emoji}</span>
                          <span className="text-gray-400">{users.length}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Quick reaction button */}
                  <div className="flex items-center gap-2 mt-1">
                    <button
                      onClick={() => handleReaction(message._id, '👍')}
                      className="opacity-0 hover:opacity-100 p-1 hover:bg-white/10 rounded smooth-transition"
                    >
                      <Smile className="w-4 h-4 text-gray-400" />
                    </button>
                    <span className="text-xs text-gray-500">
                      {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="glass-dark border-t border-white/10 p-4">
        <form onSubmit={handleSendMessage} className="flex items-center gap-3">
          <button
            type="button"
            className="p-3 hover:bg-white/10 rounded-lg smooth-transition"
          >
            <Paperclip className="w-5 h-5 text-gray-400" />
          </button>
          <input
            type="text"
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 smooth-transition"
          />
          <button
            type="submit"
            disabled={!messageInput.trim() || sending}
            className="p-3 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-lg hover:shadow-lg hover:shadow-primary-500/50 smooth-transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-5 h-5 text-white" />
          </button>
        </form>
      </div>

      {/* Invite Dialog */}
      {showInviteDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="glass-dark rounded-xl p-6 max-w-md w-full border border-white/10">
            <h2 className="text-xl font-semibold text-white mb-4">Invite People</h2>
            <p className="text-gray-400 text-sm mb-4">
              Share this link to invite people to the group. Link expires in 24 hours.
            </p>
            <div className="flex items-center gap-2 mb-4">
              <input
                type="text"
                readOnly
                value={`${window.location.origin}/invite/${inviteToken}`}
                className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
              />
              <button
                onClick={copyInviteLink}
                className="p-3 bg-primary-500 hover:bg-primary-600 rounded-lg smooth-transition"
              >
                {copied ? <Check className="w-5 h-5 text-white" /> : <Copy className="w-5 h-5 text-white" />}
              </button>
            </div>
            <button
              onClick={() => {
                setShowInviteDialog(false);
                setInviteToken('');
                setCopied(false);
              }}
              className="w-full px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white smooth-transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
