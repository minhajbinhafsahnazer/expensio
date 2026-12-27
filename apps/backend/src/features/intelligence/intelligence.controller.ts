import type { FastifyRequest, FastifyReply } from 'fastify';
import { intelligenceService } from './intelligence.service.js';
import { getCurrentMonthKey } from '../../common/lib/date.js';

export const intelligenceController = {
  /**
   * GET /api/v1/intelligence/summary?month=YYYY-MM&timezone=...
   *
   * Returns a fully computed financial intelligence summary for the requested month.
   * All calculations are deterministic, rule-based logic — no AI or LLM involved.
   */
  async getSummary(
    request: FastifyRequest<{
      Querystring: { month?: string; timezone?: string };
    }>,
    reply: FastifyReply,
  ) {
    const userId = request.auth.userId;
    const monthKey = request.query.month || getCurrentMonthKey();
    const timezone = request.query.timezone || 'UTC';

    const summary = await intelligenceService.getSummary(userId, monthKey, timezone);

    return reply.status(200).send({
      success: true,
      data: summary,
      message: 'Intelligence summary computed successfully',
    });
  },
};
