import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOOLS_BY_NAME,
  TOOL_DEFINITIONS,
  executeToolCall,
} from './tools/index.js';
import {
  createChatService,
  MAX_TOOL_ITERATIONS,
  MAX_TOTAL_TOOL_CALLS,
} from './chat.service.js';
import type { ChatMessage, LLMProvider, ToolResponse } from './provider.js';

// ─── 1. Tool Registry & Executor Tests ───────────────────────────────────────

test('TOOL_DEFINITIONS exposes get_spending_summary and search_transactions with JSON schemas', () => {
  const names = TOOL_DEFINITIONS.map((t) => t.name).sort();
  assert.deepEqual(names, ['get_spending_summary', 'search_transactions']);
  for (const def of TOOL_DEFINITIONS) {
    assert.equal(def.parameters.type, 'object');
    assert.ok(def.description.length > 10);
  }
});

test('executeToolCall returns UNKNOWN_TOOL for unregistered tool names', async () => {
  const res = await executeToolCall('user_1', 'delete_all_data', {});
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.error.code, 'UNKNOWN_TOOL');
  }
});

test('executeToolCall returns INVALID_ARGUMENTS for invalid Zod args or malformed JSON', async () => {
  const invalidTimeframe = await executeToolCall('user_1', 'get_spending_summary', {
    timeframe: 'next_decade',
  });
  assert.equal(invalidTimeframe.ok, false);
  if (!invalidTimeframe.ok) {
    assert.equal(invalidTimeframe.error.code, 'INVALID_ARGUMENTS');
    assert.ok(invalidTimeframe.error.fields?.timeframe);
  }

  const badJson = await executeToolCall('user_1', 'search_transactions', '{bad json');
  assert.equal(badJson.ok, false);
  if (!badJson.ok) {
    assert.equal(badJson.error.code, 'INVALID_ARGUMENTS');
  }
});

test('executeToolCall passes authenticated userId (ignoring any model-supplied userId) and catches internal errors safely', async () => {
  const origSummaryExec = TOOLS_BY_NAME.get_spending_summary.execute;
  const origSearchExec = TOOLS_BY_NAME.search_transactions.execute;

  try {
    let capturedSummaryUserId = '';
    let capturedSummaryArgs: unknown = null;
    TOOLS_BY_NAME.get_spending_summary.execute = async (userId, args) => {
      capturedSummaryUserId = userId;
      capturedSummaryArgs = args;
      return { timeframe: 'current_month', totalAmount: 420, currency: 'AED', categoryBreakdown: [] };
    };

    // Model attempts to pass userId: "attacker_other_user" — must be ignored/stripped
    const summaryRes = await executeToolCall('auth_user_123', 'get_spending_summary', {
      timeframe: 'current_month',
      userId: 'other_user_999',
    });
    assert.equal(summaryRes.ok, true);
    assert.equal(capturedSummaryUserId, 'auth_user_123');
    assert.deepEqual(capturedSummaryArgs, { timeframe: 'current_month' });

    // Search transactions
    let capturedSearchUserId = '';
    TOOLS_BY_NAME.search_transactions.execute = async (userId, args) => {
      capturedSearchUserId = userId;
      return { results: [{ id: 'tx_1', description: 'Coffee', amount: 18, args }] };
    };
    const searchRes = await executeToolCall('auth_user_123', 'search_transactions', {
      query: 'Coffee',
      limit: 5,
    });
    assert.equal(searchRes.ok, true);
    assert.equal(capturedSearchUserId, 'auth_user_123');

    // Internal execution failure must not leak raw error message
    TOOLS_BY_NAME.search_transactions.execute = async () => {
      throw new Error('relation "secret_table" does not exist at offset 42');
    };
    const failRes = await executeToolCall('auth_user_123', 'search_transactions', {
      query: 'Coffee',
    });
    assert.equal(failRes.ok, false);
    if (!failRes.ok) {
      assert.equal(failRes.error.code, 'TOOL_EXECUTION_FAILED');
      assert.equal(failRes.error.message.includes('secret_table'), false);
    }
  } finally {
    TOOLS_BY_NAME.get_spending_summary.execute = origSummaryExec;
    TOOLS_BY_NAME.search_transactions.execute = origSearchExec;
  }
});

// ─── 2. chatService Tool Loop & Isolation Tests ──────────────────────────────

function makeStubPersistence() {
  const saved: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  return {
    saved,
    getOrInitConversation: async () => 'convo_test_1',
    loadHistory: async () => [] as ChatMessage[],
    saveMessage: async (_convoId: string, role: 'user' | 'assistant', content: string) => {
      saved.push({ role, content });
    },
  };
}

test('chatService executes multiple tool calls with matched IDs and persists only final user/assistant messages', async () => {
  const persistence = makeStubPersistence();
  const capturedTurns: ChatMessage[][] = [];
  const executedCalls: Array<{ userId: string; name: string }> = [];
  let turnIndex = 0;

  const mockProvider: LLMProvider = {
    async chat() {
      throw new Error('Should not use fallback chat() when model returns text');
    },
    async chatWithTools(messages): Promise<ToolResponse> {
      capturedTurns.push(messages.map((m) => ({ ...m })));
      if (turnIndex++ === 0) {
        return {
          type: 'tool_calls',
          calls: [
            { id: 'call_sum_1', name: 'get_spending_summary', arguments: { timeframe: 'current_month' } },
            { id: 'call_srch_2', name: 'search_transactions', arguments: { query: 'uber', limit: 5 } },
          ],
        };
      }
      return { type: 'text', content: 'You spent AED 500 this month, including AED 45 on Uber.' };
    },
  };

  const service = createChatService({
    ...persistence,
    determineIntent: async () => 'FINANCIAL_ANALYSIS',
    createLLMProvider: () => mockProvider,
    executeToolCall: async (userId, name) => {
      executedCalls.push({ userId, name });
      if (name === 'get_spending_summary') {
        return { ok: true, data: { totalAmount: 500, currency: 'AED' } };
      }
      return { ok: true, data: { results: [{ description: 'Uber', amount: 45 }] } };
    },
  });

  const res = await service.chat({
    userId: 'user_abc',
    messages: [{ role: 'user', content: 'How much did I spend this month and on Uber?' }],
  });

  assert.equal(res.message, 'You spent AED 500 this month, including AED 45 on Uber.');
  assert.deepEqual(executedCalls, [
    { userId: 'user_abc', name: 'get_spending_summary' },
    { userId: 'user_abc', name: 'search_transactions' },
  ]);

  // Verify second turn received assistant toolCalls + matching tool results in order
  assert.equal(capturedTurns.length, 2);
  const secondTurn = capturedTurns[1];
  const toolMsgs = secondTurn.filter((m) => m.role === 'tool');
  assert.equal(toolMsgs.length, 2);
  assert.equal(toolMsgs[0].toolCallId, 'call_sum_1');
  assert.equal(toolMsgs[0].toolName, 'get_spending_summary');
  assert.equal(toolMsgs[1].toolCallId, 'call_srch_2');
  assert.equal(toolMsgs[1].toolName, 'search_transactions');

  // Only final user + assistant messages persisted
  assert.deepEqual(persistence.saved, [
    { role: 'user', content: 'How much did I spend this month and on Uber?' },
    { role: 'assistant', content: 'You spent AED 500 this month, including AED 45 on Uber.' },
  ]);
});

test('chatService enforces MAX_TOOL_ITERATIONS and MAX_TOTAL_TOOL_CALLS and falls back to grounded text', async () => {
  const persistence = makeStubPersistence();
  let toolExecCount = 0;
  let fallbackCalled = false;

  const mockProvider: LLMProvider = {
    async chat(messages) {
      fallbackCalled = true;
      const last = messages.at(-1)?.content ?? '';
      assert.ok(last.includes('Tool execution limit reached'));
      return 'I retrieved partial data, and hit the lookup limit before completing all queries.';
    },
    async chatWithTools(): Promise<ToolResponse> {
      // Request 3 tool calls every iteration; with MAX_TOTAL_TOOL_CALLS=6, stops at 6 calls
      return {
        type: 'tool_calls',
        calls: [
          { id: 'c1', name: 'get_spending_summary', arguments: { timeframe: 'current_month' } },
          { id: 'c2', name: 'get_spending_summary', arguments: { timeframe: 'last_month' } },
          { id: 'c3', name: 'search_transactions', arguments: { query: 'food' } },
        ],
      };
    },
  };

  const service = createChatService({
    ...persistence,
    determineIntent: async () => 'FINANCIAL_ANALYSIS',
    createLLMProvider: () => mockProvider,
    executeToolCall: async () => {
      toolExecCount += 1;
      return { ok: true, data: { totalAmount: 100 } };
    },
  });

  const res = await service.chat({
    userId: 'user_limit',
    messages: [{ role: 'user', content: 'Analyze everything infinitely' }],
  });

  assert.equal(fallbackCalled, true);
  assert.ok(toolExecCount <= MAX_TOTAL_TOOL_CALLS);
  assert.equal(toolExecCount, MAX_TOTAL_TOOL_CALLS);
  assert.ok(MAX_TOOL_ITERATIONS === 3);
  assert.ok(res.message.includes('partial data'));
});

test('chatService keeps BASIC_CHAT and APP_NAVIGATION on the non-tool path', async () => {
  for (const intent of ['BASIC_CHAT', 'APP_NAVIGATION'] as const) {
    const persistence = makeStubPersistence();
    let toolCallsExecuted = 0;
    let chatWithToolsCalled = false;

    const mockProvider: LLMProvider = {
      async chat() {
        return `Direct response for ${intent}`;
      },
      async chatWithTools() {
        chatWithToolsCalled = true;
        return { type: 'text', content: 'Unexpected' };
      },
    };

    const service = createChatService({
      ...persistence,
      determineIntent: async () => intent,
      createLLMProvider: () => mockProvider,
      executeToolCall: async () => {
        toolCallsExecuted += 1;
        return { ok: true, data: {} };
      },
    });

    const res = await service.chat({
      userId: 'user_nav',
      messages: [{ role: 'user', content: intent === 'BASIC_CHAT' ? 'Hi!' : 'Where is dark mode?' }],
    });

    assert.equal(chatWithToolsCalled, false);
    assert.equal(toolCallsExecuted, 0);
    assert.equal(res.message, `Direct response for ${intent}`);
  }
});
