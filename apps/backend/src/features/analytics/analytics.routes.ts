import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { authenticate } from '../../common/middleware/authenticate.js';
import { validate } from '../../common/middleware/validate.js';
import { analyticsController } from './analytics.controller.js';

const analyticsQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}(T.*)?$/, 'Invalid from date format'),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}(T.*)?$/, 'Invalid to date format'),
  timezone: z.string().optional(),
});

export const analyticsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticate);

  fastify.get('/', {
    config: { rateLimit: { max: 100, timeWindow: '1 minute' } },
    preHandler: [validate({ query: analyticsQuerySchema })],
    schema: {
      querystring: {
        type: 'object',
        required: ['from', 'to'],
        properties: {
          from: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}(T.*)?$' },
          to: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}(T.*)?$' },
          timezone: { type: 'string' },
        },
      },
    },
    handler: analyticsController.getAnalytics,
  });
};
