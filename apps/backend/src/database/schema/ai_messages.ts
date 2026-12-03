import {
  pgTable,
  text,
  varchar,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';
import { aiConversations } from './ai_conversations';

/**
 * ai_messages
 *
 * Stores individual messages within a conversation.
 *
 * Design decisions:
 * - role: strictly 'user' | 'assistant'. System messages are NEVER stored —
 *   they are injected at runtime by the backend and must remain confidential.
 * - conversationId FK CASCADE: messages are deleted with the conversation.
 * - No userId column: ownership is established via conversation JOIN.
 *   This prevents direct per-message IDOR queries bypassing conversation auth.
 */
export const aiMessages = pgTable(
  'ai_messages',
  {
    id: text('id').primaryKey(), // ULID

    conversationId: text('conversation_id')
      .notNull()
      .references(() => aiConversations.id, { onDelete: 'cascade' }),

    // 'user' or 'assistant'. System messages are never stored.
    role: varchar('role', { length: 20 }).notNull(),

    content: text('content').notNull(),

    // Audit (no updatedAt — messages are immutable once written)
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    // Primary read pattern: load history in chronological order.
    convoCreatedAtIdx: index('ai_messages_convo_created_at_idx').on(
      table.conversationId,
      table.createdAt,
    ),
  }),
);
