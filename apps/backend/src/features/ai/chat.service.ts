/**
 * ai/chat.service.ts
 *
 * Responsibilities:
 *   1. Validate incoming messages.
 *   2. Load or create conversation persistence.
 *   3. Prepend the Wazn system prompt.
 *   4. (Later) Orchestrate tool execution.
 *   5. Call the LLM provider.
 *   6. Persist and return the assistant's response.
 */

import { eq, and, desc } from 'drizzle-orm';
import { db } from '../../database/client.js';
import { aiConversations } from '../../database/schema/ai_conversations.js';
import { aiMessages } from '../../database/schema/ai_messages.js';
import { buildSystemPrompt } from './context/index.js';
import { determineIntent } from './router.js';
import { createLLMProvider, type ChatMessage } from './provider.js';
import { BadRequestError, NotFoundError } from '../../common/errors/index.js';
import { generateId } from '../../common/lib/ulid.js';

// ─ Types ───────────────────────────────────────────────────────────────────

export interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  userId: string;
  conversationId?: string;
  messages: IncomingMessage[];
}

export interface ChatResponse {
  message: string;
  conversationId: string;
}

// ─ Helpers ─────────────────────────────────────────────────────────────────

async function getOrInitConversation(userId: string, conversationId?: string, firstUserMsgContent?: string): Promise<string> {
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

  // Create new
  const id = generateId();
  // Provide a short fallback title based on the first message
  const title = (firstUserMsgContent ?? 'New conversation').slice(0, 110) + (firstUserMsgContent?.length && firstUserMsgContent.length > 110 ? '...' : '');

  await db.insert(aiConversations).values({
    id,
    userId,
    title,
  });

  return id;
}

// ─ Service ─────────────────────────────────────────────────────────────────

export const chatService = {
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
    
    // We only need the last user message to append, as the rest is already stored 
    // or sent in full. For now, the client sends the *entire* history, which is inefficient
    // once we have persistence. As a first step, we just persist what the user *just* sent 
    // and what the assistant is *about* to say.
    
    const convoId = await getOrInitConversation(userId, req.conversationId, messages[0]?.content);

    // Save the new incoming user message to the DB if we are appending to an existing convo
    // If it's a completely new convo, we should save all messages the client just sent
    // To simplify: we assume the client only sends what they know, but let's just 
    // grab the DB history for actual context to avoid trusting the client completely.

    // 2. Load True History from DB (trust DB > client)
    const dbHistoryRaw = await db
      .select()
      .from(aiMessages)
      .where(eq(aiMessages.conversationId, convoId))
      .orderBy(aiMessages.createdAt);

    let dbHistory: ChatMessage[] = dbHistoryRaw.map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content
    }));

    // If client provided messages that aren't in the DB yet (e.g. the very last user message),
    // we append the new user message to the DB.
    // For safety, let's just assume the LAST message in `req.messages` is the new one from the user
    // to be persisted.
    
    const newUserMsgContent = lastMessage.content.trim();
    await db.insert(aiMessages).values({
      id: generateId(),
      conversationId: convoId,
      role: 'user',
      content: newUserMsgContent,
    });
    
    dbHistory.push({ role: 'user', content: newUserMsgContent });

    // 3. Assemble Context — system prompt built per-request.
    // Phase 2: buildSystemPrompt will accept the user query and retrieve relevant
    // knowledge chunks from a vector DB instead of injecting the full knowledge base.
    const fullMessages: ChatMessage[] = [
      { role: 'system', content: buildSystemPrompt(newUserMsgContent) },
      ...dbHistory,
    ];

    // 4. Determine Intent & Select Provider
    const intent = await determineIntent(newUserMsgContent);
    const tier = (intent === 'APP_NAVIGATION' || intent === 'BASIC_CHAT') ? 'fast' : 'smart';
    const provider = createLLMProvider(tier);
    
    // Log the routing decision for observability
    import('../../common/lib/logger.js').then(m => m.logger.info(`Routed message to [${tier}] tier (Intent: ${intent})`));

    const assistantText = await provider.chat(fullMessages);

    // 5. Persist Assistant Response
    await db.insert(aiMessages).values({
      id: generateId(),
      conversationId: convoId,
      role: 'assistant',
      content: assistantText,
    });

    return {
      message: assistantText,
      conversationId: convoId,
    };
  },
};
