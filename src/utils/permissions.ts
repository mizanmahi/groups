import prisma from '../infra/db/prisma';
import { cacheHelpers } from '../infra/redis/client';
import { Role } from '@prisma/client';

export class PermissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PermissionError';
  }
}

export const permissions = {
  // Check if user is a member of the group
  async isMember(groupId: string, userId: string): Promise<boolean> {
    // Try cache first
    const cachedMembers = await cacheHelpers.getGroupMembers(groupId);
    if (cachedMembers) {
      return cachedMembers.some((m: any) => m.userId === userId);
    }

    // Fallback to database
    const member = await prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId, userId },
      },
    });

    return !!member;
  },

  // Get user's role in a group
  async getUserRole(groupId: string, userId: string): Promise<Role | null> {
    // Try cache first
    const cachedRole = await cacheHelpers.getUserRole(groupId, userId);
    if (cachedRole) {
      return cachedRole as Role;
    }

    // Fallback to database
    const member = await prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId, userId },
      },
      select: { role: true },
    });

    if (member) {
      // Cache the role
      await cacheHelpers.cacheUserRole(groupId, userId, member.role);
      return member.role;
    }

    return null;
  },

  // Check if user is banned
  async isBanned(groupId: string, userId: string): Promise<boolean> {
    // Try cache first
    const cachedBan = await cacheHelpers.isUserBanned(groupId, userId);
    if (cachedBan) {
      return true;
    }

    // Fallback to database
    const ban = await prisma.ban.findUnique({
      where: {
        groupId_userId: { groupId, userId },
      },
    });

    if (!ban) return false;

    // Check if ban is still active
    if (ban.bannedUntil && ban.bannedUntil < new Date()) {
      // Ban expired, remove it
      await prisma.ban.delete({
        where: { id: ban.id },
      });
      return false;
    }

    // Cache the ban
    await cacheHelpers.cacheUserBan(groupId, userId);
    return true;
  },

  // Check if user is owner
  async isOwner(groupId: string, userId: string): Promise<boolean> {
    const role = await this.getUserRole(groupId, userId);
    return role === Role.OWNER;
  },

  // Check if user is admin or owner
  async isAdminOrOwner(groupId: string, userId: string): Promise<boolean> {
    const role = await this.getUserRole(groupId, userId);
    return role === Role.ADMIN || role === Role.OWNER;
  },

  // Require member access
  async requireMember(groupId: string, userId: string): Promise<void> {
    const isBanned = await this.isBanned(groupId, userId);
    if (isBanned) {
      throw new PermissionError('You are banned from this group');
    }

    const isMember = await this.isMember(groupId, userId);
    if (!isMember) {
      throw new PermissionError('You are not a member of this group');
    }
  },

  // Require admin access
  async requireAdmin(groupId: string, userId: string): Promise<void> {
    await this.requireMember(groupId, userId);
    
    const isAdmin = await this.isAdminOrOwner(groupId, userId);
    if (!isAdmin) {
      throw new PermissionError('Admin privileges required');
    }
  },

  // Require owner access
  async requireOwner(groupId: string, userId: string): Promise<void> {
    await this.requireMember(groupId, userId);
    
    const isOwner = await this.isOwner(groupId, userId);
    if (!isOwner) {
      throw new PermissionError('Owner privileges required');
    }
  },
};
