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
import {
  BedrockRuntimeClient,
  ConverseCommand,
  type ConverseCommandOutput,
  type ContentBlock,
  type Message as BedrockMessage,
  type Tool as BedrockTool,
} from '@aws-sdk/client-bedrock-runtime';
import type { ToolDefinition } from './tools/index.js';

export type ToolCall = {
  id: string;
  name: string;
  arguments: unknown;
};

export type ToolResponse =
  | { type: 'text'; content: string }
  | { type: 'tool_calls'; calls: ToolCall[]; providerMeta?: unknown };

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCalls?: ToolCall[];
  toolCallId?: string;
  toolName?: string;
  providerMeta?: unknown;
}

export interface LLMProvider {
  chat(messages: ChatMessage[]): Promise<string>;
  chatWithTools(messages: ChatMessage[], tools: ToolDefinition[]): Promise<ToolResponse>;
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

function safeJsonObject(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return { result: parsed };
  } catch {
    return { result: raw };
  }
}

function safeParseToolArgs(raw: unknown): unknown {
  if (typeof raw !== 'string') return raw ?? {};
  const trimmed = raw.trim();
  if (!trimmed) return {};
  try {
    return JSON.parse(trimmed);
  } catch {
    return raw; // Pass raw string to executeToolCall so Zod validation returns structured error
  }
}

/** Shared OpenAI /chat/completions tool-calling adapter for OpenAIProvider and IFMProvider. */
async function openAICompatibleChatWithTools(params: {
  baseUrl: string;
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  tools: ToolDefinition[];
  timeoutMs: number;
  providerLabel: string;
}): Promise<ToolResponse> {
  const formattedMessages = params.messages.map((msg) => {
    if (msg.role === 'assistant' && msg.toolCalls?.length) {
      return {
        role: 'assistant',
        content: msg.content || null,
        tool_calls: msg.toolCalls.map((tc) => ({
          id: tc.id,
          type: 'function',
          function: {
            name: tc.name,
            arguments:
              typeof tc.arguments === 'string'
                ? tc.arguments
                : JSON.stringify(tc.arguments ?? {}),
          },
        })),
      };
    }
    if (msg.role === 'tool') {
      return {
        role: 'tool',
        tool_call_id: msg.toolCallId,
        content: msg.content,
      };
    }
    return { role: msg.role, content: msg.content };
  });

  const formattedTools = params.tools.map((t) => ({
    type: 'function',
    function: {
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    },
  }));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), params.timeoutMs);
  let response: Response;
  try {
    response = await fetch(`${params.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.apiKey}`,
      },
      body: JSON.stringify({
        model: params.model,
        messages: formattedMessages,
        tools: formattedTools,
        tool_choice: 'auto',
        max_tokens: 2048,
        temperature: 0.3,
      }),
      signal: controller.signal,
    });
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('AI provider request timed out');
    }
    throw new Error(`Failed to reach AI provider (${params.providerLabel})`);
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    logger.error(`${params.providerLabel} API error: ` + response.status + ' ' + body);
    if (response.status === 429) throw new Error('AI provider rate limit reached. Please try again.');
    if (response.status === 401) throw new Error(`${params.providerLabel} API key is invalid or unauthorised.`);
    throw new Error(`AI provider error (${response.status})`);
  }

  let data: {
    choices?: {
      finish_reason?: string;
      message?: {
        content?: string | null;
        reasoning_content?: string | null;
        tool_calls?: { id?: string; function?: { name?: string; arguments?: string } }[];
      };
    }[];
  };
  try {
    data = await response.json();
  } catch {
    throw new Error('AI provider returned invalid JSON');
  }

  const choice = data?.choices?.[0];
  const message = choice?.message;
  if (message?.tool_calls && message.tool_calls.length > 0) {
    const calls: ToolCall[] = message.tool_calls.map((tc, idx) => ({
      id: tc.id || `call_${idx}_${Date.now()}`,
      name: tc.function?.name || '',
      arguments: safeParseToolArgs(tc.function?.arguments),
    }));
    return { type: 'tool_calls', calls };
  }

  const text = message?.content?.trim();
  if (!text) {
    logger.warning(
      `${params.providerLabel} empty content (finish_reason=${choice?.finish_reason ?? 'unknown'}, has_reasoning=${Boolean(message?.reasoning_content)})`
    );
    throw new Error(`${params.providerLabel} provider returned an empty response`);
  }
  return { type: 'text', content: text };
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

  async chatWithTools(messages: ChatMessage[], tools: ToolDefinition[]): Promise<ToolResponse> {
    const systemMsg = messages.find((m) => m.role === 'system');
    const convoMsgs = messages.filter((m) => m.role !== 'system');

    const contents: { role: 'user' | 'model'; parts: Record<string, unknown>[] }[] = [];

    if (systemMsg) {
      contents.push({ role: 'user', parts: [{ text: systemMsg.content }] });
      contents.push({ role: 'model', parts: [{ text: 'Understood.' }] });
    }

    for (let i = 0; i < convoMsgs.length; i++) {
      const msg = convoMsgs[i];
      if (msg.role === 'assistant' && msg.toolCalls?.length) {
        const parts = Array.isArray(msg.providerMeta)
          ? (msg.providerMeta as Record<string, unknown>[])
          : msg.toolCalls.map((tc) => ({
              functionCall: {
                name: tc.name,
                args: safeParseToolArgs(tc.arguments),
              },
            }));
        contents.push({ role: 'model', parts });
      } else if (msg.role === 'tool') {
        const parts: Record<string, unknown>[] = [];
        while (i < convoMsgs.length && convoMsgs[i].role === 'tool') {
          const toolMsg = convoMsgs[i];
          parts.push({
            functionResponse: {
              name: toolMsg.toolName || 'tool',
              response: safeJsonObject(toolMsg.content),
            },
          });
          i++;
        }
        i--; // Adjust for outer loop increment
        contents.push({ role: 'user', parts });
      } else {
        contents.push({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }],
        });
      }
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
          tools: [
            {
              functionDeclarations: tools.map((t) => ({
                name: t.name,
                description: t.description,
                parameters: t.parameters,
              })),
            },
          ],
          generationConfig: { maxOutputTokens: 1024, temperature: 0.3 },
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
      throw new Error(`AI provider error (${response.status})`);
    }

    let data: {
      candidates?: {
        content?: {
          parts?: { text?: string; functionCall?: { name?: string; args?: unknown } }[];
        };
      }[];
    };
    try {
      data = await response.json();
    } catch {
      throw new Error('AI provider returned invalid JSON');
    }

    const parts = data?.candidates?.[0]?.content?.parts ?? [];
    const fnParts = parts.filter((p) => p.functionCall);
    if (fnParts.length > 0) {
      const calls: ToolCall[] = fnParts.map((p, idx) => ({
        id: `gemini_call_${idx}_${Date.now()}`,
        name: p.functionCall?.name || '',
        arguments: p.functionCall?.args ?? {},
      }));
      return { type: 'tool_calls', calls, providerMeta: parts };
    }

    const text = parts
      .map((p) => p.text ?? '')
      .join('')
      .trim();
    if (!text) throw new Error('AI provider returned an empty response');
    return { type: 'text', content: text };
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

  async chatWithTools(messages: ChatMessage[], tools: ToolDefinition[]): Promise<ToolResponse> {
    return openAICompatibleChatWithTools({
      baseUrl: this.baseUrl,
      apiKey: this.apiKey,
      model: this.model,
      messages,
      tools,
      timeoutMs: 30_000,
      providerLabel: 'OpenAI',
    });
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
          max_tokens: 2048,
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

  async chatWithTools(messages: ChatMessage[], tools: ToolDefinition[]): Promise<ToolResponse> {
    return openAICompatibleChatWithTools({
      baseUrl: this.baseUrl,
      apiKey: this.apiKey,
      model: this.model,
      messages,
      tools,
      timeoutMs: 60_000,
      providerLabel: 'IFM',
    });
  }
}

// ─── AWS Bedrock Implementation ────────────────────────────────────────────────

class BedrockProvider implements LLMProvider {
  private readonly client: BedrockRuntimeClient & {
    send(command: ConverseCommand): Promise<ConverseCommandOutput>;
  };
  private readonly modelId: string;

  constructor(modelOverride?: string) {
    this.modelId = modelOverride ?? readEnv('AI_MODEL', 'BEDROCK_MODEL_ID') ?? 'google.gemma-3-4b-it';
    // The SDK automatically picks up AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY from env
    this.client = new BedrockRuntimeClient({
      region: readEnv('AWS_REGION') ?? 'us-east-1'
    }) as BedrockRuntimeClient & {
      send(command: ConverseCommand): Promise<ConverseCommandOutput>;
    };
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

  async chatWithTools(messages: ChatMessage[], tools: ToolDefinition[]): Promise<ToolResponse> {
    let systemText = '';
    const formattedMessages: BedrockMessage[] = [];

    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      if (msg.role === 'system') {
        systemText += msg.content + '\n';
      } else if (msg.role === 'assistant' && msg.toolCalls?.length) {
        const content: ContentBlock[] = msg.toolCalls.map((tc) => ({
          toolUse: {
            toolUseId: tc.id,
            name: tc.name,
            input: (tc.arguments && typeof tc.arguments === 'object' && !Array.isArray(tc.arguments)
              ? tc.arguments
              : {}) as Record<string, any>,
          },
        }));
        formattedMessages.push({ role: 'assistant', content });
      } else if (msg.role === 'tool') {
        const content: ContentBlock[] = [];
        while (i < messages.length && messages[i].role === 'tool') {
          const toolMsg = messages[i];
          content.push({
            toolResult: {
              toolUseId: toolMsg.toolCallId || '',
              content: [{ json: safeJsonObject(toolMsg.content) as any }],
            },
          });
          i++;
        }
        i--;
        formattedMessages.push({ role: 'user', content });
      } else {
        formattedMessages.push({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: [{ text: msg.content }],
        });
      }
    }

    const bedrockTools: BedrockTool[] = tools.map((t) => ({
      toolSpec: {
        name: t.name,
        description: t.description,
        inputSchema: { json: t.parameters as any },
      },
    }));

    try {
      const command = new ConverseCommand({
        modelId: this.modelId,
        messages: formattedMessages,
        system: systemText.trim() ? [{ text: systemText.trim() }] : undefined,
        toolConfig: { tools: bedrockTools },
        inferenceConfig: { maxTokens: 1024, temperature: 0.3 },
      });

      const response = await this.client.send(command);
      const contentBlocks = response.output?.message?.content ?? [];
      const toolUseBlocks = contentBlocks.filter((b) => b.toolUse);

      if (toolUseBlocks.length > 0) {
        const calls: ToolCall[] = toolUseBlocks.map((b, idx) => ({
          id: b.toolUse?.toolUseId || `bedrock_call_${idx}_${Date.now()}`,
          name: b.toolUse?.name || '',
          arguments: b.toolUse?.input ?? {},
        }));
        return { type: 'tool_calls', calls };
      }

      const text = contentBlocks
        .map((b) => b.text ?? '')
        .join('')
        .trim();
      if (!text) throw new Error('Bedrock provider returned an empty response');
      return { type: 'text', content: text };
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



