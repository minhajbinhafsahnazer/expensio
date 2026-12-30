/**
 * ai/chat.service.ts
 *
 * Responsibilities:
 * orchestrates the entire chat flow.
 *   1. Validate incoming messages.
 *   2. Load or create conversation persistence.
 *   3. Prepend the Wazn system prompt.
 *   4. Route intent and orchestrate bounded tool calling for FINANCIAL_ANALYSIS.
 *   5. Call the LLM provider.
 *   6. Persist only the final user and assistant messages.
 */

import { eq, and } from 'drizzle-orm';
import { db } from '../../database/client.js';
import { aiConversations } from '../../database/schema/ai_conversations.js';
import { aiMessages } from '../../database/schema/ai_messages.js';
import { buildSystemPrompt } from './context/index.js';
import { determineIntent, type Intent } from './router.js';
import { createLLMProvider, type ChatMessage, type LLMProvider } from './provider.js';
import { TOOL_DEFINITIONS, executeToolCall, type ToolExecutionResult } from './tools/index.js';
import { BadRequestError, NotFoundError } from '../../common/errors/index.js';
import { generateId } from '../../common/lib/ulid.js';
import { logger } from '../../common/lib/logger.js';

export const MAX_TOOL_ITERATIONS = 3;
export const MAX_TOTAL_TOOL_CALLS = 6;

// ─ Types ───────────────────────────────────────────────────────────────────

export interface IncomingMessage { //represents the individual messages in the payload.
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {  // represents the overall request from the client
  userId: string;
  conversationId?: string;
  messages: IncomingMessage[];
}

export interface ChatResponse {
  message: string;
  conversationId: string;
}

export interface ChatServiceDeps {  //all the ops 
  getOrInitConversation: (
    userId: string,
    conversationId?: string,
    firstUserMsgContent?: string,
  ) => Promise<string>;
  loadHistory: (conversationId: string) => Promise<ChatMessage[]>;
  saveMessage: (
    conversationId: string,
    role: 'user' | 'assistant',
    content: string,
  ) => Promise<void>;
  determineIntent: (userMessage: string) => Promise<Intent>;
  createLLMProvider: (tier: 'fast' | 'smart') => LLMProvider;
  executeToolCall: (
    userId: string,
    name: string,
    rawArgs: unknown,
  ) => Promise<ToolExecutionResult>;
}

// ─ Default Persistence Helpers ───────  db  ──────────────────────────────────────

async function defaultGetOrInitConversation(  
  userId: string,
  conversationId?: string,
  firstUserMsgContent?: string,
): Promise<string> {
  if (conversationId) {
    const [convo] = await db
      .select({ id: aiConversations.id })
      .from(aiConversations)
      .where(and(eq(aiConversations.id, conversationId), eq(aiConversations.userId, userId)))
      .limit(1);

    if (!convo) {
      throw new NotFoundError('Conversation not found');
    }
    return convo.id;
  }

  const id = generateId();
  const title =
    (firstUserMsgContent ?? 'New conversation').slice(0, 110) +
    (firstUserMsgContent?.length && firstUserMsgContent.length > 110 ? '...' : '');

  await db.insert(aiConversations).values({
    id,
    userId,
    title,
  });

  return id;
}

async function defaultLoadHistory(conversationId: string): Promise<ChatMessage[]> {
  const rows = await db
    .select()
    .from(aiMessages)
    .where(eq(aiMessages.conversationId, conversationId))
    .orderBy(aiMessages.createdAt);

  return rows.map((m) => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }));
}

async function defaultSaveMessage(
  conversationId: string,
  role: 'user' | 'assistant',
  content: string,
): Promise<void> {
  await db.insert(aiMessages).values({
    id: generateId(),
    conversationId,
    role,
    content,
  });
}

function buildLimitFallbackMessages(
  baseMessages: ChatMessage[],
  toolTranscript: Array<{ name: string; result: ToolExecutionResult }>,
): ChatMessage[] {
  const summaryLines = toolTranscript.map((entry, idx) => {
    const payload = JSON.stringify(entry.result);
    return `${idx + 1}. ${entry.name}: ${payload}`;
  });

  const groundingNote = [
    'Tool execution limit reached. Do not request any more tools.',
    'Answer the user using ONLY the successful tool results below.',
    'If a tool failed or the needed data was not retrieved, clearly explain that the requested information could not be retrieved.',
    'Never invent balances, transactions, or financial figures.',
    '',
    'Retrieved tool outputs:',
    ...summaryLines,
  ].join('\n');

  const messages = [...baseMessages];
  const lastIdx = messages.length - 1;
  if (lastIdx >= 0 && messages[lastIdx].role === 'user') {
    messages[lastIdx] = {
      ...messages[lastIdx],
      content: `${messages[lastIdx].content}\n\n[System Note]\n${groundingNote}`,
    };
  } else {
    messages.push({ role: 'user', content: groundingNote });
  }
  return messages;
}

// ─ Service Factory ─────────────────────────────────────────────────────────

export function createChatService(overrides: Partial<ChatServiceDeps> = {}) {
  const deps: ChatServiceDeps = {
    getOrInitConversation: defaultGetOrInitConversation,
    loadHistory: defaultLoadHistory,
    saveMessage: defaultSaveMessage,
    determineIntent,
    createLLMProvider,
    executeToolCall,
    ...overrides,
  };

  return {
    async chat(req: ChatRequest): Promise<ChatResponse> {
      const { userId, messages } = req;

      // 1. Validation
      for (const msg of messages) {
        if ((msg.role as string) === 'system') {
          throw new BadRequestError('System messages are not accepted from the client.');
        }
      }

      const lastMessage = messages.at(-1);
      if (!lastMessage || !lastMessage.content.trim()) {
        throw new BadRequestError('Message content cannot be empty.');
      }

      const convoId = await deps.getOrInitConversation(
        userId,
        req.conversationId,
        messages[0]?.content,
      );

      // 2. Load True History from DB and persist incoming user message
      const dbHistory = await deps.loadHistory(convoId);
      const newUserMsgContent = lastMessage.content.trim();

      await deps.saveMessage(convoId, 'user', newUserMsgContent);
      dbHistory.push({ role: 'user', content: newUserMsgContent });

      // 3. Assemble Context — system prompt built per-request
      const baseMessages: ChatMessage[] = [
        { role: 'system', content: buildSystemPrompt(newUserMsgContent) },
        ...dbHistory,
      ];

      // 4. Determine Intent & Select Provider
      const intent = await deps.determineIntent(newUserMsgContent);
      const tier = intent === 'APP_NAVIGATION' || intent === 'BASIC_CHAT' ? 'fast' : 'smart';
      const provider = deps.createLLMProvider(tier);

      logger.info(`Routed message to [${tier}] tier (Intent: ${intent})`);

      let assistantText: string | null = null;

      if (intent !== 'FINANCIAL_ANALYSIS') {
        // Keep BASIC_CHAT and APP_NAVIGATION on the existing non-tool path
        assistantText = await provider.chat(baseMessages);
      } else {
        const workingMessages: ChatMessage[] = [...baseMessages];
        const toolTranscript: Array<{ name: string; result: ToolExecutionResult }> = [];
        let totalToolCalls = 0;

        for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration++) {
          let response;
          try {
            response = await provider.chatWithTools(workingMessages, TOOL_DEFINITIONS);
          } catch (err) {
            // If the provider returns an empty response on a tool-enabled turn,
            // fall back once to a plain non-tool completion with whatever data was retrieved.
            if (err instanceof Error && err.message.includes('empty response')) {
              logger.warning('Provider returned empty response in tool mode; falling back to non-tool completion');
              break;
            }
            throw err;
          }

          if (response.type === 'text') {
            assistantText = response.content;
            break;
          }

          const remainingBudget = MAX_TOTAL_TOOL_CALLS - totalToolCalls;
          if (remainingBudget <= 0) {
            break;
          }

          const callsToRun = response.calls.slice(0, remainingBudget);
          const wasTruncated = callsToRun.length < response.calls.length;

          logger.info(
            `[ai-tools] Iteration ${iteration + 1}: executing ${callsToRun.map((c) => c.name).join(', ')}`,
          );

          workingMessages.push({
            role: 'assistant',
            content: '',
            toolCalls: callsToRun,
            providerMeta: wasTruncated ? undefined : response.providerMeta,
          });

          for (const call of callsToRun) {
            const result = await deps.executeToolCall(userId, call.name, call.arguments);
            totalToolCalls += 1;
            toolTranscript.push({ name: call.name, result });

            workingMessages.push({
              role: 'tool',
              toolCallId: call.id,
              toolName: call.name,
              content: JSON.stringify(result),
            });
          }

          if (totalToolCalls >= MAX_TOTAL_TOOL_CALLS) {
            break;
          }
        }

        if (assistantText === null) {
          logger.warning(
            `AI tool loop reached limit (calls=${totalToolCalls}); generating final grounded response`,
          );
          const fallbackMessages = buildLimitFallbackMessages(baseMessages, toolTranscript);
          assistantText = await provider.chat(fallbackMessages);
        }
      }

      // 5. Persist Final Assistant Response Only
      await deps.saveMessage(convoId, 'assistant', assistantText);

      return {
        message: assistantText,
        conversationId: convoId,
      };
    },
  };
}

export const chatService = createChatService();
