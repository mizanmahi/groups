import { z } from 'zod';

export const sendMessageSchema = z.object({
  content: z.string().min(1).max(5000),
  type: z.enum(['TEXT', 'SYSTEM']).optional().default('TEXT'),
});

export const editMessageSchema = z.object({
  content: z.string().min(1).max(5000),
});

export const addReactionSchema = z.object({
  emoji: z.string().min(1).max(10),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type EditMessageInput = z.infer<typeof editMessageSchema>;
export type AddReactionInput = z.infer<typeof addReactionSchema>;
