import crypto from 'node:crypto';
import { redisClient, type RedisClient } from '../../../common/lib/redis.js';
import { logger } from '../../../common/lib/logger.js';

export const AI_TOOL_CACHE_TTL_SECONDS: Record<string, number> = {
  get_spending_summary: 60,
  search_transactions: 30,
};

/**
 * Produces a canonical JSON string with sorted object keys so equivalent
 * validated arguments always produce the exact same hash.
 */
export function stableSerialize(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableSerialize).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableSerialize(obj[k])}`).join(',')}}`;
}

export function hashToolArgs(args: unknown): string {
  return crypto
    .createHash('sha256')
    .update(stableSerialize(args))
    .digest('hex')
    .slice(0, 16);
}

export function getUserVersionKey(userId: string): string {
  return `ai:tool:ver:${userId}`;
}

export function buildToolCacheKey(
  toolName: string,
  userId: string,
  validatedArgs: unknown,
  version: string = '1',
): string {
  const paramsHash = hashToolArgs(validatedArgs);
  return `ai:tool:${toolName}:${userId}:v${version}:${paramsHash}`;
}

export type CacheLookupResult =
  | { hit: true; data: unknown }
  | { hit: false; version: string | null };

export interface AiToolCache {
  get(toolName: string, userId: string, validatedArgs: unknown): Promise<CacheLookupResult>;
  set(
    toolName: string,
    userId: string,
    validatedArgs: unknown,
    data: unknown,
    ttlSeconds: number,
    version?: string | null,
  ): Promise<void>;
  invalidateUser(userId: string): Promise<void>;
}

export function createAiToolCache(client: RedisClient | null): AiToolCache {
  async function readUserVersion(userId: string): Promise<string> {
    if (!client) return '1';
    const v = await client.get(getUserVersionKey(userId));
    return v && v.trim() ? v.trim() : '1';
  }

  return {
    async get(toolName, userId, validatedArgs) {
      if (!client) return { hit: false, version: null };
      try {
        const version = await readUserVersion(userId);
        const key = buildToolCacheKey(toolName, userId, validatedArgs, version);
        const raw = await client.get(key);
        if (!raw) return { hit: false, version };
        return { hit: true, data: JSON.parse(raw) as unknown };
      } catch (err) {
        logger.warning(
          `[ai-cache] Redis GET failed for ${toolName}: ${err instanceof Error ? err.message : 'unknown error'}`,
        );
        return { hit: false, version: null };
      }
    },

    async set(toolName, userId, validatedArgs, data, ttlSeconds, versionOverride) {
      if (!client) return;
      try {
        const version = versionOverride ?? (await readUserVersion(userId));
        const key = buildToolCacheKey(toolName, userId, validatedArgs, version);
        await client.set(key, JSON.stringify(data), ttlSeconds);
      } catch (err) {
        logger.warning(
          `[ai-cache] Redis SET failed for ${toolName}: ${err instanceof Error ? err.message : 'unknown error'}`,
        );
      }
    },

    async invalidateUser(userId) {
      if (!client) return;
      try {
        await client.incr(getUserVersionKey(userId));
      } catch (err) {
        logger.warning(
          `[ai-cache] Redis invalidation failed for user ${userId}: ${err instanceof Error ? err.message : 'unknown error'}`,
        );
      }
    },
  };
}

export const aiToolCache = createAiToolCache(redisClient);
