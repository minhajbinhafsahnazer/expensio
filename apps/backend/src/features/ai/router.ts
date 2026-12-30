// intent determinator

import { createLLMProvider, type ChatMessage } from './provider.js';
import { logger } from '../../common/lib/logger.js';

export type Intent = 'APP_NAVIGATION' | 'BASIC_CHAT' | 'FINANCIAL_ANALYSIS';

const INTENT_SYSTEM_PROMPT = `You are an intent classification router for a personal finance app.
Classify the user's latest message into one of three categories:

1. APP_NAVIGATION: Questions about how to use the app, where settings are, how to change currency, add goals, etc.
2. BASIC_CHAT: Greetings ("hi", "who are you"), thanks, or small talk.
3. FINANCIAL_ANALYSIS: Questions about spending, budget, "am I on track", "how much did I spend", or analyzing transactions.

Rules:
- Respond with exactly ONE WORD from the list above. No punctuation, no markdown, no explanation.
- If unsure, default to FINANCIAL_ANALYSIS.`;

/**
 * Determines the intent of a user message using a fast/cheap LLM (e.g., Haiku or Flash).
 */
export async function determineIntent(userMessage: string): Promise<Intent> {
  const provider = createLLMProvider('fast');
  
  const messages: ChatMessage[] = [
    { role: 'system', content: INTENT_SYSTEM_PROMPT },
    { role: 'user', content: userMessage }
  ];

  try {
    const rawResponse = await provider.chat(messages);
    const intent = rawResponse.trim().toUpperCase() as Intent;
    
    if (['APP_NAVIGATION', 'BASIC_CHAT', 'FINANCIAL_ANALYSIS'].includes(intent)) {
      return intent;
    }
    
    logger.warning(`Unexpected intent returned from router: ${intent}`);
    return 'FINANCIAL_ANALYSIS'; // safe default
  } catch (error: any) {
    logger.error(`Intent routing failed: ${error.message}`);
    return 'FINANCIAL_ANALYSIS'; // fallback
  }
}
