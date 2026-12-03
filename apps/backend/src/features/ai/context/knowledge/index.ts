/**
 * ai/context/knowledge/index.ts
 *
 * Aggregates all knowledge base documents into a single string.
 *
 * Migration path:
 *   Phase 1 (current) — exported as a combined string, injected into the system prompt.
 *   Phase 2           — each document becomes a chunk in a vector DB. This file becomes
 *                       a list of chunk embeddings to upsert on startup.
 */

import { APP_OVERVIEW_KNOWLEDGE } from './app-overview.js';

/**
 * All knowledge base chunks, in injection order.
 * Add new knowledge documents here as Wazn grows.
 *
 * Future RAG migration: each entry here will map to one or more vector DB chunks,
 * tagged with metadata like { source, topic, version }.
 */
const KNOWLEDGE_CHUNKS = [
  APP_OVERVIEW_KNOWLEDGE,
  // future: PRICING_KNOWLEDGE
  // future: TROUBLESHOOTING_KNOWLEDGE
  // future: TRANSACTION_RULES_KNOWLEDGE
] as const;

/**
 * The full static knowledge base as a single injected string.
 * Used in Phase 1 (system prompt injection).
 */
export const WAZN_KNOWLEDGE_BASE: string = KNOWLEDGE_CHUNKS.join('\n\n---\n\n');
