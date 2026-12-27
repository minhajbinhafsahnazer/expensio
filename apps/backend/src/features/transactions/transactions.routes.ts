import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { authenticate } from '../../common/middleware/authenticate.js';
import { validate } from '../../common/middleware/validate.js';
import * as controller from './transactions.controller.js';

const bulkMappingsBodySchema = z.object({
  mappings: z.array(
    z.object({
      normalizedTerm: z.string().min(1),
      category: z.string().min(1),
      ignored: z.boolean().optional(),
    })
  ),
});

const transactionsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticate);

  fastify.get('/', {
    config: {
      rateLimit: { max: 100, timeWindow: '1 minute' },
    },
    handler: controller.getTransactions,
  });

  fastify.get('/monthly-summary', {
    config: {
      rateLimit: { max: 100, timeWindow: '1 minute' },
    },
    handler: controller.getMonthlySummary,
  });

  fastify.get('/needs-review', {
    config: {
      rateLimit: { max: 100, timeWindow: '1 minute' },
    },
    handler: controller.getNeedsReviewTransactions,
  });

  fastify.post('/mappings/bulk', {
    config: {
      rateLimit: { max: 20, timeWindow: '1 minute' },
    },
    preHandler: [validate(bulkMappingsBodySchema)],
    handler: controller.createBulkMappings,
  });

  fastify.put('/:id', {
    config: {
      rateLimit: { max: 100, timeWindow: '1 minute' },
    },
    handler: controller.updateTransaction,
  });

  fastify.delete('/:id', {
    config: {
      rateLimit: { max: 100, timeWindow: '1 minute' },
    },
    handler: controller.deleteTransaction,
  });
};

export default transactionsRoutes;
