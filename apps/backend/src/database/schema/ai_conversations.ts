import {
  pgTable,
  text,
  varchar,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';
import { users } from './users';

/**
 * ai_conversations
 *
 * Represents a single chat session between a user and Wazn AI.
 *
 * Design decisions:
 * - ULID primary key: sortable, URL-safe.
 * - userId FK with CASCADE: conversations disappear when the user is deleted.
 * - title: short label derived from the first message, set by the backend.
 *   Never set by the client directly.
 * - Indexed on (userId, createdAt) for fast "list my conversations" queries.
 */
export const aiConversations = pgTable(
  'ai_conversations',
  {
    id: text('id').primaryKey(), // ULID

    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    // Short label shown in conversation list. Set by the backend from the first message.
    title: varchar('title', { length: 120 }).notNull().default('New conversation'),

    // Audit
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    // Primary access pattern: list conversations for a user, newest first.
    userCreatedAtIdx: index('ai_conversations_user_created_at_idx').on(
      table.userId,
      table.createdAt,
    ),
  }),
);
