import { z } from 'zod';
import { db } from '../../../database/client.js';
import { transactions } from '../../../database/schema/transactions.js';
import { eq, and, isNull, desc, ilike, sql } from 'drizzle-orm';
import { findUserById } from '../../auth/auth.repository.js';

export const searchTransactionsSchema = z.object({
  query: z.string().optional().describe('A text query to search in transaction descriptions, categories, or notes.'),
  limit: z.number().min(1).max(50).default(10).describe('Maximum number of transactions to return (max 50).'),
  type: z.enum(['expense', 'income']).optional().describe('Filter by expense or income.'),
});

export type SearchTransactionsArgs = z.infer<typeof searchTransactionsSchema>;

export async function searchTransactions(userId: string, args: SearchTransactionsArgs) {
  const user = await findUserById(userId);
  if (!user) throw new Error('User not found');

  let filters = [
    eq(transactions.userId, userId),
    isNull(transactions.deletedAt)
  ];

  if (args.type) {
    filters.push(eq(transactions.type, args.type));
  }

  if (args.query) {
    const term = `%${args.query}%`;
    filters.push(
      sql`(${transactions.description} ILIKE ${term} OR ${transactions.category} ILIKE ${term} OR ${transactions.note} ILIKE ${term})`
    );
  }

  const results = await db
    .select({
      id: transactions.id,
      amount: transactions.amount,
      currency: transactions.currency,
      type: transactions.type,
      description: transactions.description,
      category: transactions.category,
      spentAt: transactions.spentAt,
    })
    .from(transactions)
    .where(and(...filters))
    .orderBy(desc(transactions.spentAt))
    .limit(args.limit);

  return {
    results: results.map(r => ({
      ...r,
      amount: parseFloat(r.amount.toString()),
    }))
  };
}
