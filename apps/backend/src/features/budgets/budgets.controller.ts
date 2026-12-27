import type { FastifyRequest, FastifyReply } from 'fastify';
import { budgetsService } from './budgets.service';
import { analyticsService } from '../analytics/analytics.service';
import { getMonthDateStrings } from '../../common/lib/date';

export const budgetsController = {
  async setBudget(
    request: FastifyRequest<{ Body: { monthKey: string; amount: number } }>,
    reply: FastifyReply
  ) {
    const userId = request.auth.userId;
    const { monthKey, amount } = request.body;

    const budget = await budgetsService.setBudget(userId, monthKey, amount);

    return reply.status(200).send({
      success: true,
      data: budget,
      message: 'Budget set successfully',
    });
  },

  async getBudgetSummary(
    request: FastifyRequest<{ Querystring: { month: string; timezone?: string } }>,
    reply: FastifyReply
  ) {
    const userId = request.auth.userId;
    const { month, timezone } = request.query;
    const tz = timezone || 'UTC';

    const budget = await budgetsService.getBudget(userId, month);
    const monthlyLimit = budget ? parseFloat(budget.amount.toString()) : null;

    const { from, to } = getMonthDateStrings(month);
    const analytics = await analyticsService.getAnalyticsRange(userId, from, to, tz);
    const spent = analytics.totalSpent;

    const remaining = monthlyLimit !== null ? monthlyLimit - spent : null;

    return reply.status(200).send({
      success: true,
      data: {
        monthKey: month,
        limit: monthlyLimit,
        spent,
        remaining,
      },
      message: 'Budget summary retrieved successfully',
    });
  },
};
