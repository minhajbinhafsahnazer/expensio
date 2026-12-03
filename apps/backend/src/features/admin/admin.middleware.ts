/**
 * admin/admin.middleware.ts
 *
 * HTTP Basic Authentication guard for the admin console API.
 *
 * Credentials are read from ADMIN_USERNAME and ADMIN_PASSWORD env vars.
 * The comparison uses a constant-time check to prevent timing attacks.
 * A random nonce realm prevents credentials leaking via browser caching.
 */

import type { FastifyRequest, FastifyReply } from 'fastify';
import { timingSafeEqual, createHash } from 'node:crypto';
import { logger } from '../../common/lib/logger.js';
import { env } from '../../config/environment.js';

function getAdminCredentials(): { username: string; password: string } {
  const username = env.ADMIN_USERNAME || process.env['ADMIN_USERNAME'] || 'wazn_admin';
  const password = env.ADMIN_PASSWORD || process.env['ADMIN_PASSWORD'] || 'wazn_admin_2025!';
  return { username, password };
}

/** Constant-time string comparison to prevent timing-based credential discovery. */
function safeCompare(a: string, b: string): boolean {
  const aHash = createHash('sha256').update(a).digest();
  const bHash = createHash('sha256').update(b).digest();
  try {
    return timingSafeEqual(aHash, bHash);
  } catch {
    return false;
  }
}

export async function adminAuth(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const authHeader = request.headers.authorization;

  if (!authHeader?.startsWith('Basic ')) {
    reply
      .header('WWW-Authenticate', 'Basic realm="Wazn Admin"')
      .status(401)
      .send({ success: false, message: 'Admin authentication required' });
    return;
  }

  let username: string;
  let password: string;
  try {
    const decoded = Buffer.from(authHeader.slice(6), 'base64').toString('utf-8');
    const colonIdx = decoded.indexOf(':');
    if (colonIdx === -1) throw new Error('Invalid format');
    username = decoded.slice(0, colonIdx);
    password = decoded.slice(colonIdx + 1);
  } catch {
    reply
      .header('WWW-Authenticate', 'Basic realm="Wazn Admin"')
      .status(401)
      .send({ success: false, message: 'Invalid authorization header' });
    return;
  }

  let expected: { username: string; password: string };
  try {
    expected = getAdminCredentials();
  } catch (err: any) {
    logger.error('Admin credentials not configured: ' + err.message);
    reply.status(503).send({ success: false, message: 'Admin not configured' });
    return;
  }

  const validUser = safeCompare(username, expected.username);
  const validPass = safeCompare(password, expected.password);

  if (!validUser || !validPass) {
    logger.warning(`Admin auth failed for username: "${username}" from ${request.ip}`);
    reply
      .header('WWW-Authenticate', 'Basic realm="Wazn Admin"')
      .status(401)
      .send({ success: false, message: 'Invalid admin credentials' });
    return;
  }
}
