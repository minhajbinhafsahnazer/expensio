/**
 * ai/context/index.ts
 * to build the system prompt for the AI Copilot
 * System prompt assembler.
 *
 * Composes the full system prompt from modular sections:
 *   1. Persona         — who the AI is, tone, guardrails
 *   2. Knowledge Base  — static RAG: app features, navigation, how-tos
 *
 * Migration path:
 *   Phase 1 (current):  Knowledge base is injected as plain text into the system prompt.
 *   Phase 2 (future):   Knowledge base chunks are retrieved from a vector DB at request time.
 *                       This function will accept a `query` string, fetch relevant chunks via
 *                       similarity search, and inject only those chunks — reducing token usage.
 *
 *   The interface of this function stays the same across phases; only the internals change.
 */

import { WAZN_PERSONA } from './persona.js';
import { WAZN_KNOWLEDGE_BASE } from './knowledge/index.js';

const SECTION_DIVIDER = '\n\n' + '═'.repeat(60) + '\n\n';

/**
 * Builds the complete system prompt for a Wazn Copilot session.
 *
 * @param _query  Reserved for Phase 2 RAG: the user's current message, used to retrieve
 *                relevant knowledge chunks from a vector DB. Currently unused.
 */
export function buildSystemPrompt(_query?: string): string {
  // Phase 1: inject the full knowledge base unconditionally.
  // Phase 2: replace WAZN_KNOWLEDGE_BASE with await retrieveChunks(_query)
  return [
    WAZN_PERSONA,
    SECTION_DIVIDER,
    '## WAZN APP KNOWLEDGE BASE\n' +
    'The following is your knowledge base about the Wazn app. ' +
    'Use it to answer questions about features, navigation, and how-tos.\n\n' +
    WAZN_KNOWLEDGE_BASE,
  ].join('');
}

/** Pre-built static prompt (used when there is no per-request query optimisation needed). */
export const WAZN_SYSTEM_PROMPT: string = buildSystemPrompt();
