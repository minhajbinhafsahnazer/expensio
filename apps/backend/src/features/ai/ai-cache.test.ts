import test from 'node:test';
import assert from 'node:assert/strict';
import type { RedisClient } from '../../common/lib/redis.js';
import {
  TOOLS_BY_NAME,
  executeToolCall,
  createAiToolCache,
  buildToolCacheKey,
  AI_TOOL_CACHE_TTL_SECONDS,
} from './tools/index.js';

function createInMemoryRedis(nowFn: () => number = () => Date.now()): RedisClient & {
  lastSetTtl: number | null;
  store: Map<string, { value: string; expiresAt: number | null }>;
} {
  const store = new Map<string, { value: string; expiresAt: number | null }>();
  const client: RedisClient & {
    lastSetTtl: number | null;
    store: Map<string, { value: string; expiresAt: number | null }>;
  } = {
    lastSetTtl: null,
    store,
    async get(key) {
      const entry = store.get(key);
      if (!entry) return null;
      if (entry.expiresAt !== null && nowFn() >= entry.expiresAt) {
        store.delete(key);
        return null;
      }
      return entry.value;
    },
    async set(key, value, ttlSeconds) {
      client.lastSetTtl = ttlSeconds;
      store.set(key, {
        value,
        expiresAt: nowFn() + ttlSeconds * 1000,
      });
    },
    async incr(key) {
      const current = Number((await client.get(key)) ?? '1');
      const next = current + 1;
      store.set(key, { value: String(next), expiresAt: null });
      return next;
    },
  };
  return client;
}

test('buildToolCacheKey isolates users and produces deterministic hashes for equivalent vs different args', () => {
  const k1 = buildToolCacheKey('search_transactions', 'user_a', { query: 'coffee', limit: 10 });
  const k2 = buildToolCacheKey('search_transactions', 'user_a', { limit: 10, query: 'coffee' });
  const kOtherUser = buildToolCacheKey('search_transactions', 'user_b', { query: 'coffee', limit: 10 });
  const kDiffDate = buildToolCacheKey('search_transactions', 'user_a', {
    query: 'coffee',
    limit: 10,
    fromDate: '2026-12-01',
  });
  const kDiffTimeframe = buildToolCacheKey('get_spending_summary', 'user_a', {
    timeframe: 'last_month',
  });
  const kCurTimeframe = buildToolCacheKey('get_spending_summary', 'user_a', {
    timeframe: 'current_month',
  });

  assert.equal(k1, k2);
  assert.notEqual(k1, kOtherUser);
  assert.notEqual(k1, kDiffDate);
  assert.notEqual(kDiffTimeframe, kCurTimeframe);
  assert.equal(AI_TOOL_CACHE_TTL_SECONDS.get_spending_summary, 60);
  assert.equal(AI_TOOL_CACHE_TTL_SECONDS.search_transactions, 30);
});

test('Cache MISS executes tool and caches with TTL; Cache HIT avoids DB execution; different users stay isolated', async () => {
  const origSummaryExec = TOOLS_BY_NAME.get_spending_summary.execute;
  const origSearchExec = TOOLS_BY_NAME.search_transactions.execute;
  const redis = createInMemoryRedis();
  const cache = createAiToolCache(redis);

  let summaryCalls = 0;
  let searchCalls = 0;

  try {
    TOOLS_BY_NAME.get_spending_summary.execute = async (userId) => {
      summaryCalls += 1;
      return { userId, totalAmount: userId === 'user_1' ? 500 : 900 };
    };
    TOOLS_BY_NAME.search_transactions.execute = async (userId) => {
      searchCalls += 1;
      return { results: [{ userId, amount: 25 }] };
    };

    // 1. MISS -> executes tool and caches with 60s TTL
    const r1 = await executeToolCall('user_1', 'get_spending_summary', { timeframe: 'current_month' }, cache);
    assert.equal(r1.ok, true);
    assert.equal(summaryCalls, 1);
    assert.equal(redis.lastSetTtl, 60);

    // 2. HIT -> does NOT execute tool again
    const r2 = await executeToolCall('user_1', 'get_spending_summary', { timeframe: 'current_month' }, cache);
    assert.equal(r2.ok, true);
    assert.equal(summaryCalls, 1);
    if (r2.ok) {
      assert.deepEqual(r2.data, { userId: 'user_1', totalAmount: 500 });
    }

    // 3. Different user -> MISS, isolated entry
    const rOther = await executeToolCall('user_2', 'get_spending_summary', { timeframe: 'current_month' }, cache);
    assert.equal(rOther.ok, true);
    assert.equal(summaryCalls, 2);
    if (rOther.ok) {
      assert.deepEqual(rOther.data, { userId: 'user_2', totalAmount: 900 });
    }

    // 4. search_transactions uses 30s TTL
    await executeToolCall('user_1', 'search_transactions', { query: 'coffee', limit: 5 }, cache);
    assert.equal(searchCalls, 1);
    assert.equal(redis.lastSetTtl, 30);
    await executeToolCall('user_1', 'search_transactions', { query: 'coffee', limit: 5 }, cache);
    assert.equal(searchCalls, 1);
  } finally {
    TOOLS_BY_NAME.get_spending_summary.execute = origSummaryExec;
    TOOLS_BY_NAME.search_transactions.execute = origSearchExec;
  }
});

test('Expired entries trigger fresh execution and transaction invalidation clears only the affected user', async () => {
  const origSummaryExec = TOOLS_BY_NAME.get_spending_summary.execute;
  let now = 1_000_000;
  const redis = createInMemoryRedis(() => now);
  const cache = createAiToolCache(redis);

  let execCountUser1 = 0;
  let execCountUser2 = 0;

  try {
    TOOLS_BY_NAME.get_spending_summary.execute = async (userId) => {
      if (userId === 'user_1') {
        execCountUser1 += 1;
        return { totalAmount: execCountUser1 * 100 };
      }
      execCountUser2 += 1;
      return { totalAmount: execCountUser2 * 200 };
    };

    // Populate both users
    await executeToolCall('user_1', 'get_spending_summary', { timeframe: 'current_month' }, cache);
    await executeToolCall('user_2', 'get_spending_summary', { timeframe: 'current_month' }, cache);
    assert.equal(execCountUser1, 1);
    assert.equal(execCountUser2, 1);

    // Advance 61s -> expired -> fresh execution
    now += 61_000;
    const afterExpiry = await executeToolCall('user_1', 'get_spending_summary', { timeframe: 'current_month' }, cache);
    assert.equal(execCountUser1, 2);
    if (afterExpiry.ok) {
      assert.deepEqual(afterExpiry.data, { totalAmount: 200 });
    }

    // Repopulate user_2
    await executeToolCall('user_2', 'get_spending_summary', { timeframe: 'current_month' }, cache);
    assert.equal(execCountUser2, 2);

    // Invalidate user_1 only -> user_1 misses, user_2 still hits
    await cache.invalidateUser('user_1');
    await executeToolCall('user_1', 'get_spending_summary', { timeframe: 'current_month' }, cache);
    await executeToolCall('user_2', 'get_spending_summary', { timeframe: 'current_month' }, cache);
    assert.equal(execCountUser1, 3);
    assert.equal(execCountUser2, 2);
  } finally {
    TOOLS_BY_NAME.get_spending_summary.execute = origSummaryExec;
  }
});

test('Redis GET/SET failures fall back gracefully and failed tool executions are never cached', async () => {
  const origSummaryExec = TOOLS_BY_NAME.get_spending_summary.execute;

  const failingRedis: RedisClient = {
    async get() {
      throw new Error('ECONNREFUSED');
    },
    async set() {
      throw new Error('READONLY');
    },
    async incr() {
      throw new Error('ECONNREFUSED');
    },
  };
  const failingCache = createAiToolCache(failingRedis);

  const goodRedis = createInMemoryRedis();
  const goodCache = createAiToolCache(goodRedis);

  let execCalls = 0;

  try {
    // 1. Redis GET/SET failures fall back to DB execution cleanly
    TOOLS_BY_NAME.get_spending_summary.execute = async () => {
      execCalls += 1;
      return { totalAmount: 777 };
    };
    const fallbackRes = await executeToolCall(
      'user_1',
      'get_spending_summary',
      { timeframe: 'current_month' },
      failingCache,
    );
    assert.equal(fallbackRes.ok, true);
    assert.equal(execCalls, 1);
    if (fallbackRes.ok) {
      assert.deepEqual(fallbackRes.data, { totalAmount: 777 });
    }

    // 2. Failed tool executions are never cached
    TOOLS_BY_NAME.get_spending_summary.execute = async () => {
      throw new Error('DB connection lost');
    };
    const errRes = await executeToolCall(
      'user_1',
      'get_spending_summary',
      { timeframe: 'current_month' },
      goodCache,
    );
    assert.equal(errRes.ok, false);
    assert.equal(goodRedis.store.size, 0);
  } finally {
    TOOLS_BY_NAME.get_spending_summary.execute = origSummaryExec;
  }
});

test('Concurrent invalidation during in-flight DB query prevents stale write into new generation', async () => {
  const origSummaryExec = TOOLS_BY_NAME.get_spending_summary.execute;
  const redis = createInMemoryRedis();
  const cache = createAiToolCache(redis);

  let callCount = 0;

  try {
    TOOLS_BY_NAME.get_spending_summary.execute = async () => {
      callCount += 1;
      if (callCount === 1) {
        // Simulate a concurrent transaction mutation invalidating the user's cache while DB query is in flight
        await cache.invalidateUser('user_race');
        return { totalAmount: 100 }; // stale pre-mutation snapshot
      }
      return { totalAmount: 250 }; // fresh post-mutation snapshot
    };

    const first = await executeToolCall('user_race', 'get_spending_summary', { timeframe: 'current_month' }, cache);
    assert.equal(first.ok, true);

    // Subsequent call must NOT hit the stale 100 value; it must execute fresh and return 250
    const second = await executeToolCall('user_race', 'get_spending_summary', { timeframe: 'current_month' }, cache);
    assert.equal(second.ok, true);
    assert.equal(callCount, 2);
    if (second.ok) {
      assert.deepEqual(second.data, { totalAmount: 250 });
    }
  } finally {
    TOOLS_BY_NAME.get_spending_summary.execute = origSummaryExec;
  }
});
