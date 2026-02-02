import { z } from 'zod';

export const createInviteSchema = z.object({
  expiresInHours: z.number().min(1).max(168).optional().default(24),
});

export const acceptInviteSchema = z.object({
  token: z.string().min(1),
});

export const updateRoleSchema = z.object({
  role: z.enum(['ADMIN', 'MEMBER']),
});

export type CreateInviteInput = z.infer<typeof createInviteSchema>;
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
