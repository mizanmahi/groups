import apiClient from './client';

export interface Invite {
    id: string;
    groupId: string;
    token: string;
    createdBy: string;
    expiresAt: string;
    usedAt?: string;
    usedBy?: string;
    createdAt: string;
    group: {
        id: string;
        name: string;
    };
}

export interface Member {
    id: string;
    groupId: string;
    userId: string;
    role: 'OWNER' | 'ADMIN' | 'MEMBER';
    joinedAt: string;
    user: {
        id: string;
        name: string;
        email: string;
    };
    group?: {
        id: string;
        name: string;
        description?: string;
    };
}

export const membersApi = {
    // Create invite for a group
    createInvite: async (groupId: string, expiresInHours: number = 24): Promise<Invite> => {
        const response = await apiClient.post(`/members/groups/${groupId}/invites`, {
            expiresInHours,
        });
        return response.data.data;
    },

    // Accept invite with token
    acceptInvite: async (token: string): Promise<Member> => {
        const response = await apiClient.post('/members/invites/accept', {
            token,
        });
        return response.data.data;
    },

    // Get group members
    getMembers: async (groupId: string): Promise<Member[]> => {
        const response = await apiClient.get(`/members/groups/${groupId}/members`);
        return response.data.data;
    },

    // Update member role
    updateMemberRole: async (
        groupId: string,
        userId: string,
        role: 'ADMIN' | 'MEMBER'
    ): Promise<Member> => {
        const response = await apiClient.patch(`/members/groups/${groupId}/members/${userId}/role`, {
            role,
        });
        return response.data.data;
    },

    // Remove member
    removeMember: async (groupId: string, userId: string): Promise<void> => {
        await apiClient.delete(`/members/groups/${groupId}/members/${userId}`);
    },
};
