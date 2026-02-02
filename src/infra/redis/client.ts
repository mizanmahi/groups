import Redis from 'ioredis';

const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});

redis.on('connect', () => {
  console.log('✅ Redis connected successfully');
});

redis.on('error', (err) => {
  console.error('❌ Redis connection error:', err);
});

// Cache helper functions
export const cacheHelpers = {
  // Group membership cache
  async cacheGroupMembers(groupId: string, members: any[], ttl: number = 300) {
    const key = `group:${groupId}:members`;
    await redis.setex(key, ttl, JSON.stringify(members));
  },

  async getGroupMembers(groupId: string): Promise<any[] | null> {
    const key = `group:${groupId}:members`;
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  },

  async invalidateGroupMembers(groupId: string) {
    const key = `group:${groupId}:members`;
    await redis.del(key);
  },

  // User role cache
  async cacheUserRole(groupId: string, userId: string, role: string, ttl: number = 300) {
    const key = `group:${groupId}:user:${userId}:role`;
    await redis.setex(key, ttl, role);
  },

  async getUserRole(groupId: string, userId: string): Promise<string | null> {
    const key = `group:${groupId}:user:${userId}:role`;
    return await redis.get(key);
  },

  async invalidateUserRole(groupId: string, userId: string) {
    const key = `group:${groupId}:user:${userId}:role`;
    await redis.del(key);
  },

  // Ban cache
  async cacheUserBan(groupId: string, userId: string, ttl: number = 600) {
    const key = `group:${groupId}:ban:${userId}`;
    await redis.setex(key, ttl, '1');
  },

  async isUserBanned(groupId: string, userId: string): Promise<boolean> {
    const key = `group:${groupId}:ban:${userId}`;
    const result = await redis.get(key);
    return result === '1';
  },

  async invalidateUserBan(groupId: string, userId: string) {
    const key = `group:${groupId}:ban:${userId}`;
    await redis.del(key);
  },

  // Invalidate all group-related caches
  async invalidateAllGroupCaches(groupId: string) {
    const pattern = `group:${groupId}:*`;
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  },
};

export default redis;
