import { z } from 'zod';
import { db } from '../../../database/client.js';
import { transactions } from '../../../database/schema/transactions.js';
import { eq, and, isNull, gte, lt, sql } from 'drizzle-orm';
import { getAnalyticsCategoryKey } from '../../analytics/analytics.service.js';
import { findUserById } from '../../auth/auth.repository.js';
import { GLOBAL_CATEGORY_RULES } from '../../transactions/classification.service.js';
import { userCategories } from '../../../database/schema/user_categories.js';

export const getSpendingSummarySchema = z.object({
  timeframe: z
    .enum(['last_7_days', 'last_week', 'current_month', 'last_month', 'year_to_date'])
    .describe('The timeframe to summarize spending for.'),
  category: z.string().optional().describe('Optional category name to filter spending (e.g. "Food", "Transport and Vehicle", etc). Use exact names where possible.'),
});

export type GetSpendingSummaryArgs = z.infer<typeof getSpendingSummarySchema>;

export async function getSpendingSummary(userId: string, args: GetSpendingSummaryArgs) {
  const user = await findUserById(userId);
  if (!user) throw new Error('User not found');
  
  const isSuperiorCategoriesEnabled = user.superiorCategoriesEnabled;

  const now = new Date();
  let startDate: Date;
  let endDate: Date;

  if (args.timeframe === 'last_7_days') {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  } else if (args.timeframe === 'last_week') {
    // Previous Monday-to-Sunday calendar week
    const dayOfWeek = (now.getDay() + 6) % 7; // 0 = Monday .. 6 = Sunday
    const startOfThisWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek);
    startDate = new Date(startOfThisWeek.getFullYear(), startOfThisWeek.getMonth(), startOfThisWeek.getDate() - 7);
    endDate = startOfThisWeek;
  } else if (args.timeframe === 'current_month') {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  } else if (args.timeframe === 'last_month') {
    startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    endDate = new Date(now.getFullYear(), now.getMonth(), 1);
  } else { // year_to_date
    startDate = new Date(now.getFullYear(), 0, 1);
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  }

  // Fetch transactions for the requested range
  const txs = await db
    .select()
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        eq(transactions.type, 'expense'),
        isNull(transactions.deletedAt),
        gte(transactions.spentAt, startDate),
        lt(transactions.spentAt, endDate)
      )
    );

  // Fetch custom categories to validate analytics groupings
  const customCats = await db.select({ name: userCategories.name }).from(userCategories).where(eq(userCategories.userId, userId));
  const validCategorySet = new Set([
    ...Object.keys(GLOBAL_CATEGORY_RULES).map(k => k.toLowerCase()),
    ...customCats.map(c => c.name.toLowerCase()),
    'uncategorized'
  ]);

  let totalAmount = 0;
  const categoriesMap: Record<string, number> = {};

  for (const tx of txs) {
    const amount = parseFloat(tx.amount.toString());
    let catKey = getAnalyticsCategoryKey(tx, isSuperiorCategoriesEnabled);
    if (!validCategorySet.has(catKey.toLowerCase())) {
      catKey = 'Uncategorized';
    }

    if (args.category && catKey.toLowerCase() !== args.category.toLowerCase()) {
      continue;
    }

    totalAmount += amount;
    if (!categoriesMap[catKey]) {
      categoriesMap[catKey] = 0;
    }
    categoriesMap[catKey] += amount;
  }

  const categoryBreakdown = Object.entries(categoriesMap).map(([name, amount]) => ({
    category: name,
    totalAmount: amount,
    currency: user.currency,
  })).sort((a, b) => b.totalAmount - a.totalAmount);

  return {
    timeframe: args.timeframe,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    totalAmount,
    currency: user.currency,
    categoryBreakdown,
  };
}
