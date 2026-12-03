/**
 * admin/admin.repository.ts
 *
 * Database queries powering the admin console API.
 * Read-only — the admin console never mutates user data.
 */

import { db } from '../../database/client.js';
import {
  users,
  aiConversations,
  aiMessages,
} from '../../database/schema/index.js';
import { sql, count, gte, lte, and, eq } from 'drizzle-orm';

// ─── Dashboard ─────────────────────────────────────────────────────────────────

export async function getDashboardStats() {
  const [userStats] = await db
    .select({
      totalUsers:  count(users.id),
      activeUsers: sql<number>`cast(count(case when ${users.isActive} = true then 1 end) as int)`,
      newToday:    sql<number>`cast(count(case when ${users.createdAt} >= current_date then 1 end) as int)`,
      newThisWeek: sql<number>`cast(count(case when ${users.createdAt} >= current_date - interval '7 days' then 1 end) as int)`,
    })
    .from(users);

  const [aiStats] = await db
    .select({
      totalConversations: count(aiConversations.id),
    })
    .from(aiConversations);

  const [msgStats] = await db
    .select({
      totalMessages: count(aiMessages.id),
    })
    .from(aiMessages);

  return {
    users: {
      total:       Number(userStats?.totalUsers   ?? 0),
      active:      Number(userStats?.activeUsers  ?? 0),
      newToday:    Number(userStats?.newToday     ?? 0),
      newThisWeek: Number(userStats?.newThisWeek  ?? 0),
    },
    ai: {
      totalConversations: Number(aiStats?.totalConversations ?? 0),
      totalMessages:      Number(msgStats?.totalMessages     ?? 0),
    },
  };
}

// ─── AI Governance ────────────────────────────────────────────────────────────

export interface AiGovernanceFilter {
  from: Date;
  to:   Date;
}

export async function getAiGovernanceStats(filter: AiGovernanceFilter) {
  // Per-user message counts in the date range (split by role)
  const perUser = await db
    .select({
      userId:     aiConversations.userId,
      userEmail:  users.email,
      fullName:   users.fullName,
      totalMsgs:  sql<number>`cast(count(${aiMessages.id}) as int)`,
      userMsgs:   sql<number>`cast(count(case when ${aiMessages.role} = 'user' then 1 end) as int)`,
      asstMsgs:   sql<number>`cast(count(case when ${aiMessages.role} = 'assistant' then 1 end) as int)`,
      inputChars:  sql<number>`cast(sum(case when ${aiMessages.role} = 'user' then length(${aiMessages.content}) else 0 end) as int)`,
      outputChars: sql<number>`cast(sum(case when ${aiMessages.role} = 'assistant' then length(${aiMessages.content}) else 0 end) as int)`,
    })
    .from(aiMessages)
    .innerJoin(aiConversations, eq(aiMessages.conversationId, aiConversations.id))
    .innerJoin(users, eq(aiConversations.userId, users.id))
    .where(
      and(
        gte(aiMessages.createdAt, filter.from),
        lte(aiMessages.createdAt, filter.to),
      ),
    )
    .groupBy(aiConversations.userId, users.email, users.fullName)
    .orderBy(sql`count(${aiMessages.id}) desc`);

  // Totals across the date range
  const [totals] = await db
    .select({
      totalRequests:   sql<number>`cast(count(case when ${aiMessages.role} = 'user' then 1 end) as int)`,
      totalInputChars: sql<number>`cast(sum(case when ${aiMessages.role} = 'user' then length(${aiMessages.content}) else 0 end) as int)`,
      totalOutputChars:sql<number>`cast(sum(case when ${aiMessages.role} = 'assistant' then length(${aiMessages.content}) else 0 end) as int)`,
    })
    .from(aiMessages)
    .innerJoin(aiConversations, eq(aiMessages.conversationId, aiConversations.id))
    .where(
      and(
        gte(aiMessages.createdAt, filter.from),
        lte(aiMessages.createdAt, filter.to),
      ),
    );

  return {
    totals: {
      requests:    Number(totals?.totalRequests    ?? 0),
      inputChars:  Number(totals?.totalInputChars  ?? 0),
      outputChars: Number(totals?.totalOutputChars ?? 0),
      // Rough token estimate: 1 token ≈ 4 chars
      estimatedInputTokens:  Math.round(Number(totals?.totalInputChars  ?? 0) / 4),
      estimatedOutputTokens: Math.round(Number(totals?.totalOutputChars ?? 0) / 4),
    },
    perUser: perUser.map((row) => ({
      userId:               row.userId,
      email:                row.userEmail,
      fullName:             row.fullName,
      totalMessages:        Number(row.totalMsgs),
      userMessages:         Number(row.userMsgs),
      assistantMessages:    Number(row.asstMsgs),
      inputChars:           Number(row.inputChars),
      outputChars:          Number(row.outputChars),
      estimatedInputTokens: Math.round(Number(row.inputChars) / 4),
      estimatedOutputTokens:Math.round(Number(row.outputChars) / 4),
    })),
  };
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function getAllUsers(opts?: { limit?: number; offset?: number }) {
  const limit  = opts?.limit  ?? 100;
  const offset = opts?.offset ?? 0;

  const rows = await db
    .select({
      id:          users.id,
      email:       users.email,
      fullName:    users.fullName,
      currency:    users.currency,
      timezone:    users.timezone,
      locale:      users.locale,
      isActive:    users.isActive,
      lastLoginAt: users.lastLoginAt,
      createdAt:   users.createdAt,
    })
    .from(users)
    .orderBy(sql`${users.createdAt} desc`)
    .limit(limit)
    .offset(offset);

  const [{ total }] = await db
    .select({ total: count(users.id) })
    .from(users);

  return {
    users: rows,
    total: Number(total),
    limit,
    offset,
  };
}
