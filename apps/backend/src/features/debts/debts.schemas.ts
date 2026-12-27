import { z } from 'zod';

export const createDebtSchema = z.object({
  name: z.string().min(1),
  amount: z.number().positive(),
  type: z.enum(['lent', 'borrowed']),
  note: z.string().nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  isSettled: z.boolean().optional(),
  hasReminder: z.boolean().optional(),
});

export const updateDebtSchema = createDebtSchema.partial();

export type CreateDebtInput = z.infer<typeof createDebtSchema>;
export type UpdateDebtInput = z.infer<typeof updateDebtSchema>;
