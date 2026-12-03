/**
 * ai/prompt.ts
 *
 * @deprecated  Import directly from './context/index.js' instead.
 *              This file exists only for backwards compatibility during the migration.
 *
 * The prompt is now assembled in:
 *   ./context/index.ts          ← assembler (buildSystemPrompt)
 *   ./context/persona.ts        ← tone, guardrails, identity
 *   ./context/knowledge/        ← static RAG knowledge base (app features, navigation, how-tos)
 */

export { WAZN_SYSTEM_PROMPT, buildSystemPrompt } from './context/index.js';
