import { z } from 'zod';

export const banUserSchema = z.object({
  reason: z.string().optional(),
  bannedUntilHours: z.number().min(1).optional(), // If not provided, permanent ban
});

export type BanUserInput = z.infer<typeof banUserSchema>;
