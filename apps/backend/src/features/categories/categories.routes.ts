import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { authenticate } from '../../common/middleware/authenticate.js';
import { validate } from '../../common/middleware/validate.js';
import { categoriesController } from './categories.controller.js';

const createCategoryBodySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required'),
});

export const categoriesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticate);

  fastify.get('/', {
    config: {
      rateLimit: { max: 100, timeWindow: '1 minute' },
    },
    handler: categoriesController.getCategories,
  });

  fastify.post('/', {
    config: {
      rateLimit: { max: 50, timeWindow: '1 minute' },
    },
    preHandler: [validate(createCategoryBodySchema)],
    handler: categoriesController.createCategory,
  });
};
