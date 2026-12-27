import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { authenticate } from '../../common/middleware/authenticate';
import { validate } from '../../common/middleware/validate';
import { monthKeySchema } from '../../common/lib/date';
import { budgetsController } from './budgets.controller';

const setBudgetBodySchema = z.object({
  monthKey: monthKeySchema,
  amount: z.number().min(0, 'Invalid amount. Must be a positive number.'),
});

const budgetSummaryQuerySchema = z.object({
  month: monthKeySchema,
  timezone: z.string().optional(),
});

export const budgetsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticate);

  fastify.post('/', {
    config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
    preHandler: [validate(setBudgetBodySchema)],
    schema: {
      body: {
        type: 'object',
        required: ['monthKey', 'amount'],
        properties: {
          monthKey: { type: 'string', pattern: '^\\d{4}-\\d{2}$' },
          amount: { type: 'number' },
        },
      },
    },
    handler: budgetsController.setBudget,
  });

  fastify.get('/summary', {
    config: { rateLimit: { max: 100, timeWindow: '1 minute' } },
    preHandler: [validate({ query: budgetSummaryQuerySchema })],
    schema: {
      querystring: {
        type: 'object',
        required: ['month'],
        properties: {
          month: { type: 'string', pattern: '^\\d{4}-\\d{2}$' },
          timezone: { type: 'string' },
        },
      },
    },
    handler: budgetsController.getBudgetSummary,
  });
};
