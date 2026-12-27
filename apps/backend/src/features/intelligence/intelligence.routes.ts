import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { authenticate } from '../../common/middleware/authenticate.js';
import { validate } from '../../common/middleware/validate.js';
import { monthKeySchema } from '../../common/lib/date.js';
import { intelligenceController } from './intelligence.controller.js';

const intelligenceSummaryQuerySchema = z.object({
  month: monthKeySchema.optional(),
  timezone: z.string().optional(),
});

export const intelligenceRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticate);

  fastify.get('/summary', {
    config: { rateLimit: { max: 60, timeWindow: '1 minute' } },
    preHandler: [validate({ query: intelligenceSummaryQuerySchema })],
    schema: {
      querystring: {
        type: 'object',
        properties: {
          month: { type: 'string', pattern: '^\\d{4}-\\d{2}$' },
          timezone: { type: 'string' },
        },
      },
    },
    handler: intelligenceController.getSummary,
  });
};
