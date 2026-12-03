/**
 * admin/admin.routes.ts
 *
 * Admin REST API — protected by HTTP Basic Auth (adminAuth middleware).
 *
 * Routes:
 *   GET /api/admin/dashboard         – app health + user counts
 *   GET /api/admin/ai-governance     – AI usage analytics (with date filter)
 *   GET /api/admin/users             – paginated user list
 */

import type { FastifyPluginAsync } from 'fastify';
import { adminAuth } from './admin.middleware.js';
import * as repo from './admin.repository.js';

const adminRoutes: FastifyPluginAsync = async (fastify) => {
  // ── Apply admin auth to every route in this plugin ──────────────────────────
  fastify.addHook('preHandler', adminAuth);

  // ── GET /api/admin/dashboard ─────────────────────────────────────────────────
  fastify.get('/dashboard', async (_request, reply) => {
    const stats = await repo.getDashboardStats();
    return reply.send({
      success: true,
      data: stats,
    });
  });

  // ── GET /api/admin/ai-governance ─────────────────────────────────────────────
  // Query params: from (ISO date), to (ISO date)
  // Defaults: last 7 days
  fastify.get('/ai-governance', async (request, reply) => {
    const query = request.query as { from?: string; to?: string };

    const to   = query.to   ? new Date(query.to)   : new Date();
    const from = query.from ? new Date(query.from)  : (() => {
      const d = new Date(to);
      d.setDate(d.getDate() - 7);
      return d;
    })();

    // Validate dates
    if (isNaN(from.getTime()) || isNaN(to.getTime())) {
      return reply.status(400).send({
        success: false,
        message: 'Invalid date format. Use ISO 8601 (e.g. 2025-01-01).',
      });
    }

    // Ensure `to` covers the full day
    to.setHours(23, 59, 59, 999);

    const data = await repo.getAiGovernanceStats({ from, to });
    return reply.send({
      success: true,
      data,
      meta: { from: from.toISOString(), to: to.toISOString() },
    });
  });

  // ── GET /api/admin/users ──────────────────────────────────────────────────────
  // Query params: limit, offset
  fastify.get('/users', async (request, reply) => {
    const query  = request.query as { limit?: string; offset?: string };
    const limit  = Math.min(Number(query.limit  ?? 50), 200);
    const offset = Number(query.offset ?? 0);

    const data = await repo.getAllUsers({ limit, offset });
    return reply.send({
      success: true,
      data,
    });
  });
};

export default adminRoutes;
