import type { ZodSchema } from 'zod';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { logger } from '../../../common/lib/logger.js';
import {
  getSpendingSummary,
  getSpendingSummarySchema,
} from './spending_summary.js';
import {
  searchTransactions,
  searchTransactionsSchema,
} from './search_transactions.js';
import {
  AI_TOOL_CACHE_TTL_SECONDS,
  aiToolCache,
  type AiToolCache,
} from './cache.js';

export * from './spending_summary.js';
export * from './search_transactions.js';
export * from './cache.js';

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface RegisteredTool<TArgs = unknown> extends ToolDefinition {
  schema: ZodSchema<TArgs>;
  execute: (userId: string, args: TArgs) => Promise<unknown>;
}

export type ToolExecutionResult =
  | { ok: true; data: unknown }
  | {
      ok: false;
      error: {
        code: 'UNKNOWN_TOOL' | 'INVALID_ARGUMENTS' | 'TOOL_EXECUTION_FAILED';
        message: string;
        fields?: Record<string, string>;
      };
    };

function toParametersJsonSchema(schema: ZodSchema, name: string): Record<string, unknown> {
  const jsonSchema = zodToJsonSchema(schema, { target: 'jsonSchema7' }) as Record<string, unknown>;
  delete jsonSchema.$schema;
  if (!jsonSchema.type) {
    jsonSchema.type = 'object';
  }
  if (!jsonSchema.properties) {
    jsonSchema.properties = {};
  }
  void name;
  return jsonSchema;
}

const spendingSummaryTool: RegisteredTool = {
  name: 'get_spending_summary',
  description:
    'Retrieve the authenticated user’s expense total and category breakdown for a timeframe (current_month, last_month, or year_to_date), optionally filtered by category.',
  parameters: toParametersJsonSchema(getSpendingSummarySchema, 'get_spending_summary'),
  schema: getSpendingSummarySchema,
  execute: (userId, args) =>
    getSpendingSummary(userId, args as Parameters<typeof getSpendingSummary>[1]),
};

const searchTransactionsTool: RegisteredTool = {
  name: 'search_transactions',
  description:
    'Search the authenticated user’s transactions by keyword (description, category, or note), transaction type (expense or income), and limit.',
  parameters: toParametersJsonSchema(searchTransactionsSchema, 'search_transactions'),
  schema: searchTransactionsSchema,
  execute: (userId, args) =>
    searchTransactions(userId, args as Parameters<typeof searchTransactions>[1]),
};

export const TOOLS_BY_NAME: Record<string, RegisteredTool> = {
  [spendingSummaryTool.name]: spendingSummaryTool,
  [searchTransactionsTool.name]: searchTransactionsTool,
};

export const TOOL_DEFINITIONS: ToolDefinition[] = Object.values(TOOLS_BY_NAME).map(
  ({ name, description, parameters }) => ({
    name,
    description,
    parameters,
  }),
);

/**
 * Validates and executes a registered tool scoped to the authenticated userId.
 * Never throws: returns a structured result so the model can recover gracefully.
 */
export async function executeToolCall(
  userId: string,
  name: string,
  rawArgs: unknown,
  cache: AiToolCache = aiToolCache,
): Promise<ToolExecutionResult> {
  const tool = TOOLS_BY_NAME[name];
  if (!tool) {
    return {
      ok: false,
      error: {
        code: 'UNKNOWN_TOOL',
        message: `Unknown tool "${name}".`,
      },
    };
  }

  let parsedRawArgs = rawArgs ?? {};
  if (typeof parsedRawArgs === 'string') {
    try {
      parsedRawArgs = parsedRawArgs.trim() ? JSON.parse(parsedRawArgs) : {};
    } catch {
      return {
        ok: false,
        error: {
          code: 'INVALID_ARGUMENTS',
          message: 'Tool arguments must be valid JSON.',
        },
      };
    }
  }

  const validation = tool.schema.safeParse(parsedRawArgs);
  if (!validation.success) {
    const fields: Record<string, string> = {};
    for (const issue of validation.error.issues) {
      const path = issue.path.join('.') || 'arguments';
      if (!fields[path]) {
        fields[path] = issue.message;
      }
    }
    return {
      ok: false,
      error: {
        code: 'INVALID_ARGUMENTS',
        message: 'Invalid tool arguments.',
        fields,
      },
    };
  }

  const ttlSeconds = AI_TOOL_CACHE_TTL_SECONDS[name];
  let pinnedVersion: string | null = null;
  if (ttlSeconds) {
    const lookup = await cache.get(name, userId, validation.data);
    if (lookup.hit) {
      return { ok: true, data: lookup.data };
    }
    pinnedVersion = lookup.version;
  }

  try {
    const data = await tool.execute(userId, validation.data);
    if (ttlSeconds && pinnedVersion !== null) {
      await cache.set(name, userId, validation.data, data, ttlSeconds, pinnedVersion);
    }
    return { ok: true, data };
  } catch (err) {
    logger.error(
      `[ai-tools] Execution failed for "${name}"`,
      err instanceof Error ? err : undefined,
    );
    return {
      ok: false,
      error: {
        code: 'TOOL_EXECUTION_FAILED',
        message: 'Unable to retrieve the requested financial data.',
      },
    };
  }
}
