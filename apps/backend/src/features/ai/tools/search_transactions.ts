import { z } from 'zod';
import { db } from '../../../database/client.js';
import { transactions } from '../../../database/schema/transactions.js';
import { eq, and, isNull, desc, gte, lt, sql } from 'drizzle-orm';
import { findUserById } from '../../auth/auth.repository.js';

export const searchTransactionsSchema = z.object({
  query: z.string().optional().describe('A text query to search in transaction descriptions, categories, or notes.'),
  limit: z.number().min(1).max(50).default(10).describe('Maximum number of transactions to return (max 50).'),
  type: z.enum(['expense', 'income']).optional().describe('Filter by expense or income.'),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('Optional start date filter (YYYY-MM-DD, inclusive).'),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('Optional end date filter (YYYY-MM-DD, inclusive).'),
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

  if (args.fromDate) {
    filters.push(gte(transactions.spentAt, new Date(`${args.fromDate}T00:00:00`)));
  }

  if (args.toDate) {
    const end = new Date(`${args.toDate}T00:00:00`);
    end.setDate(end.getDate() + 1);
    filters.push(lt(transactions.spentAt, end));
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
