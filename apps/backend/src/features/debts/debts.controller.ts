import type { FastifyRequest, FastifyReply } from 'fastify';
import { debtsService } from './debts.service';
import type { CreateDebtInput, UpdateDebtInput } from './debts.schemas';

export async function getDebts(request: FastifyRequest, reply: FastifyReply) {
  const userId = request.auth.userId;
  const debts = await debtsService.getDebts(userId);
  return reply.send({ success: true, data: debts });
}

export async function createDebt(
  request: FastifyRequest<{ Body: CreateDebtInput }>,
  reply: FastifyReply
) {
  const userId = request.auth.userId;
  const ip = request.ip;
  const ua = request.headers['user-agent'];

  const payload = {
    ...request.body,
    amount: String(request.body.amount),
    dueDate: request.body.dueDate ? new Date(request.body.dueDate) : null,
    note: request.body.note ?? null,
  };

  const debt = await debtsService.createDebt(userId, payload, ip, ua);
  return reply.status(201).send({ success: true, data: debt });
}

export async function updateDebt(
  request: FastifyRequest<{ Params: { id: string }; Body: UpdateDebtInput }>,
  reply: FastifyReply
) {
  const userId = request.auth.userId;
  const { id } = request.params;
  const ip = request.ip;
  const ua = request.headers['user-agent'];

  const payload: Record<string, unknown> = { ...request.body };
  if (payload.amount !== undefined) {
    payload.amount = String(payload.amount);
  }
  if (payload.dueDate !== undefined) {
    payload.dueDate = payload.dueDate ? new Date(payload.dueDate as string) : null;
  }
  if (payload.note === undefined && 'note' in payload) {
    payload.note = null;
  }

  const updated = await debtsService.updateDebt(id, userId, payload, ip, ua);
  return reply.send({ success: true, data: updated });
}

export async function deleteDebt(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) {
  const userId = request.auth.userId;
  const { id } = request.params;
  const ip = request.ip;
  const ua = request.headers['user-agent'];

  await debtsService.deleteDebt(id, userId, ip, ua);
  return reply.send({ success: true });
}
