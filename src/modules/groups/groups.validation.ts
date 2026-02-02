import { z } from 'zod';

export const createGroupSchema = z.object({
  name: z.string().min(2, 'Group name must be at least 2 characters').max(100),
});

export const updateGroupSchema = z.object({
  name: z.string().min(2, 'Group name must be at least 2 characters').max(100),
});

export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type UpdateGroupInput = z.infer<typeof updateGroupSchema>;
