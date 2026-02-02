'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { membersApi } from '@/lib/api/members';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

export default function AcceptInvitePage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;
  const { isAuthenticated } = useAuthStore();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [groupName, setGroupName] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      // Redirect to login with return URL
      router.push(`/login?redirect=/invite/${token}`);
      return;
    }

    const acceptInvite = async () => {
      try {
        const member = await membersApi.acceptInvite(token);
        setGroupName(member.group?.name || 'the group');
        setStatus('success');
        
        // Redirect to group after 2 seconds
        setTimeout(() => {
          router.push(`/groups/${member.groupId}`);
        }, 2000);
      } catch (error: any) {
        setStatus('error');
        setErrorMessage(
          error.response?.data?.error || 
          'Failed to accept invite. The link may be invalid or expired.'
        );
      }
    };

    acceptInvite();
  }, [isAuthenticated, token, router]);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="glass-dark rounded-xl p-8 max-w-md w-full border border-white/10 text-center">
        {status === 'loading' && (
          <>
            <Loader2 className="w-16 h-16 text-primary-500 animate-spin mx-auto mb-4" />
            <h1 className="text-2xl font-semibold text-white mb-2">Accepting Invite...</h1>
            <p className="text-gray-400">Please wait while we add you to the group.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h1 className="text-2xl font-semibold text-white mb-2">Welcome!</h1>
            <p className="text-gray-400 mb-4">
              You've successfully joined <span className="text-primary-500 font-semibold">{groupName}</span>
            </p>
            <p className="text-sm text-gray-500">Redirecting you to the group...</p>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h1 className="text-2xl font-semibold text-white mb-2">Invite Failed</h1>
            <p className="text-gray-400 mb-6">{errorMessage}</p>
            <button
              onClick={() => router.push('/groups')}
              className="px-6 py-3 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-primary-500/50 smooth-transition"
            >
              Go to Groups
            </button>
          </>
        )}
      </div>
    </div>
  );
}
