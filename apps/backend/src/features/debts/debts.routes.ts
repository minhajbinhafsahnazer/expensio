import type { FastifyPluginAsync } from 'fastify';
import { authenticate } from '../../common/middleware/authenticate';
import { validate } from '../../common/middleware/validate';
import { createDebtSchema, updateDebtSchema } from './debts.schemas';
import * as controller from './debts.controller';

const debtsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticate);

  fastify.get('/', {
    config: { rateLimit: { max: 100, timeWindow: '1 minute' } },
    handler: controller.getDebts,
  });

  fastify.post('/', {
    config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
    preHandler: [validate(createDebtSchema)],
    handler: controller.createDebt,
  });

  fastify.patch('/:id', {
    config: { rateLimit: { max: 100, timeWindow: '1 minute' } },
    preHandler: [validate(updateDebtSchema)],
    handler: controller.updateDebt,
  });

  fastify.delete('/:id', {
    config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
    handler: controller.deleteDebt,
  });
};

export default debtsRoutes;
