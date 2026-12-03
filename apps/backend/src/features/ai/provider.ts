/**
 * ai/provider.ts
 *
 * LLM provider abstraction.
 *
 * Active provider is selected by AI_PROVIDER env var:
 *   "gemini"   → Google Gemini REST API
 *   "openai"   → OpenAI-compatible API
 *   "bedrock"  → AWS Bedrock (Converse API)
 *   "ifm"      → IFM UAE K2 (OpenAI-compatible, default)
 *
 * Supported env vars:
 *   IFM_API_KEY   – IFM platform API key
 *   IFM_BASE_URL  – defaults to https://api.ifm.ai/v1
 *   IFM_MODEL     – defaults to IFM/K2-Horizon-375B-A23B
 *   GEMINI_API_KEY  or  AI_API_KEY  (Gemini)
 *   GEMINI_MODEL    or  AI_MODEL    (Gemini)
 *   AI_PROVIDER
 *   AI_BASE_URL     (OpenAI only)
 */

import { logger } from '../../common/lib/logger.js';
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMProvider {
  chat(messages: ChatMessage[]): Promise<string>;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Read a key from multiple possible env var names, first match wins. */
function readEnv(...names: string[]): string | undefined {
  for (const name of names) {
    const v = process.env[name];
    if (v && v.trim()) return v.trim();
  }
  return undefined;
}

/** Map user-supplied model names to known-valid Gemini model identifiers. */
const GEMINI_MODEL_ALIASES: Record<string, string> = {
  'gemini-flash-latest': 'gemini-1.5-flash',
  'gemini-3.8-flash': 'gemini-flash-latest',
  'gemini-3.0-flash': 'gemini-1.5-flash',
  'gemini-2.0-flash': 'gemini-2.0-flash-exp',

};

// ─── Gemini Implementation ────────────────────────────────────────────────────

class GeminiProvider implements LLMProvider {
  private readonly apiKey: string;
  private readonly model: string;

  constructor(modelOverride?: string) {
    const key = readEnv('GEMINI_API_KEY', 'AI_API_KEY');
    if (!key) throw new Error('No Gemini API key found. Set GEMINI_API_KEY or AI_API_KEY in .env');
    this.apiKey = key;

    const requested = modelOverride ?? readEnv('GEMINI_MODEL', 'AI_MODEL') ?? 'gemini-1.5-flash';
    this.model = GEMINI_MODEL_ALIASES[requested] ?? requested;
    logger.info('GeminiProvider initialised');
  }

  async chat(messages: ChatMessage[]): Promise<string> {
    const systemMsg = messages.find((m) => m.role === 'system');
    const convoMsgs = messages.filter((m) => m.role !== 'system');

    const contents: { role: string; parts: { text: string }[] }[] = [];

    if (systemMsg) {
      contents.push({ role: 'user', parts: [{ text: systemMsg.content }] });
      contents.push({ role: 'model', parts: [{ text: 'Understood.' }] });
    }

    for (const msg of convoMsgs) {
      contents.push({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.apiKey },
        body: JSON.stringify({
          contents,
          generationConfig: { maxOutputTokens: 1024, temperature: 0.5 },
        }),
        signal: controller.signal,
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') throw new Error('AI provider request timed out');
      throw new Error('Failed to reach AI provider');
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      logger.error('Gemini API error: ' + response.status + ' ' + body);
      if (response.status === 429) throw new Error('AI provider rate limit reached. Please try again.');
      if (response.status === 400) throw new Error(`Gemini rejected the request (400): ${body.slice(0, 200)}`);
      if (response.status === 404) throw new Error(`Gemini model not found: ${this.model}`);
      throw new Error(`AI provider error (${response.status})`);
    }

    let data: { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    try { data = await response.json(); } catch { throw new Error('AI provider returned invalid JSON'); }

    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) throw new Error('AI provider returned an empty response');
    return text;
  }
}

// ─── OpenAI-compatible Implementation ────────────────────────────────────────

class OpenAIProvider implements LLMProvider {
  private readonly apiKey: string;
  private readonly model: string;
  private readonly baseUrl: string;

  constructor(modelOverride?: string) {
    const key = readEnv('AI_API_KEY');
    if (!key) throw new Error('AI_API_KEY is not configured.');
    this.apiKey = key;
    this.model = modelOverride ?? readEnv('AI_MODEL') ?? 'gpt-4o-mini';
    this.baseUrl = readEnv('AI_BASE_URL') ?? 'https://api.openai.com/v1';
  }

  async chat(messages: ChatMessage[]): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${this.apiKey}` },
        body: JSON.stringify({ model: this.model, messages, max_tokens: 1024, temperature: 0.5 }),
        signal: controller.signal,
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') throw new Error('AI provider request timed out');
      throw new Error('Failed to reach AI provider');
    } finally {
      clearTimeout(timeout);
    }
    if (!response.ok) {
      const body = await response.text().catch(() => '');
      logger.error('OpenAI API error: ' + response.status + ' ' + body);
      if (response.status === 429) throw new Error('AI provider rate limit reached. Please try again.');
      throw new Error(`AI provider error (${response.status})`);
    }
    let data: { choices?: { message?: { content?: string } }[] };
    try { data = await response.json(); } catch { throw new Error('AI provider returned invalid JSON'); }
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('AI provider returned an empty response');
    return text;
  }
}

// ─── IFM UAE K2 Implementation ────────────────────────────────────────────────

class IFMProvider implements LLMProvider {
  private readonly apiKey: string;
  private readonly model: string;
  private readonly baseUrl: string;

  constructor(modelOverride?: string) {
    const key = readEnv('IFM_API_KEY');
    if (!key) throw new Error('IFM_API_KEY is not configured. Set it in your .env file.');
    this.apiKey = key;
    this.model = modelOverride ?? readEnv('IFM_MODEL') ?? 'IFM/K2-Horizon-375B-A23B';
    this.baseUrl = readEnv('IFM_BASE_URL') ?? 'https://api.ifm.ai/v1';
    logger.info(`IFMProvider initialised with model: ${this.model}`);
  }

  async chat(messages: ChatMessage[]): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60_000); // K2 is a large model, allow more time
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          max_tokens: 1024,
          temperature: 0.5,
        }),
        signal: controller.signal,
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') throw new Error('AI provider request timed out');
      throw new Error('Failed to reach AI provider (IFM)');
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      logger.error('IFM API error: ' + response.status + ' ' + body);
      if (response.status === 429) throw new Error('AI provider rate limit reached. Please try again.');
      if (response.status === 401) throw new Error('IFM API key is invalid or unauthorised.');
      throw new Error(`AI provider error (${response.status})`);
    }

    let data: { choices?: { message?: { content?: string } }[] };
    try { data = await response.json(); } catch { throw new Error('AI provider returned invalid JSON'); }
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('IFM provider returned an empty response');
    return text;
  }
}

// ─── AWS Bedrock Implementation ────────────────────────────────────────────────

class BedrockProvider implements LLMProvider {
  private readonly client: BedrockRuntimeClient;
  private readonly modelId: string;

  constructor(modelOverride?: string) {
    this.modelId = modelOverride ?? readEnv('AI_MODEL', 'BEDROCK_MODEL_ID') ?? 'google.gemma-3-4b-it';
    // The SDK automatically picks up AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY from env
    this.client = new BedrockRuntimeClient({
      region: readEnv('AWS_REGION') ?? 'us-east-1'
    });
    logger.info(`BedrockProvider initialised with model: ${this.modelId}`);
  }

  async chat(messages: ChatMessage[]): Promise<string> {
    let systemText = '';
    const formattedMessages: { role: 'user' | 'assistant'; content: { text: string }[] }[] = [];

    for (const msg of messages) {
      if (msg.role === 'system') {
        systemText += msg.content + '\n';
      } else {
        formattedMessages.push({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: [{ text: msg.content }]
        });
      }
    }

    try {
      const command = new ConverseCommand({
        modelId: this.modelId,
        messages: formattedMessages,
        system: systemText.trim() ? [{ text: systemText.trim() }] : undefined,
        inferenceConfig: {
          maxTokens: 1024,
          temperature: 0.5
        }
      });

      const response = await this.client.send(command);
      const text = response.output?.message?.content?.[0]?.text;

      if (!text) throw new Error('Bedrock provider returned an empty response');
      return text;
    } catch (error: any) {
      logger.error('Bedrock API error: ' + error.message);
      throw new Error('Failed to reach AI provider (Bedrock)');
    }
  }
}

// ─── Factory ──────────────────────────────────────────────────────────────────

export function createLLMProvider(tier: 'fast' | 'smart' = 'smart'): LLMProvider {
  const provider = (readEnv('AI_PROVIDER') ?? 'ifm').toLowerCase();

  if (provider === 'ifm') {
    return new IFMProvider();
  }
  if (provider === 'openai') {
    return new OpenAIProvider(tier === 'fast' ? 'gpt-4o-mini' : 'gpt-4o');
  }
  if (provider === 'bedrock') {
    return new BedrockProvider();
  }
  return new GeminiProvider(tier === 'fast' ? 'gemini-1.5-flash' : 'gemini-1.5-pro');
}



