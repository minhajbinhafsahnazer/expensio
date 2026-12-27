import type { FastifyRequest, FastifyReply } from 'fastify';
import type { ZodSchema } from 'zod';

export interface ValidateSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

function isZodSchema(value: ZodSchema | ValidateSchemas): value is ZodSchema {
  return typeof (value as ZodSchema).safeParse === 'function';
}

/**
 * Generic Zod validation middleware factory for body, query, and params.
 *
 * Usage in route definitions:
 *   preHandler: [validate(RegisterBodySchema)]
 *   preHandler: [validate({ query: SummaryQuerySchema })]
 *   preHandler: [validate({ params: IdParamsSchema, body: UpdateBodySchema })]
 *
 * On success: replaces each validated request part with the parsed/coerced Zod output.
 * On failure: short-circuits with 400 + field-level error map.
 */
export function validate(schemaOrMap: ZodSchema | ValidateSchemas) {
  const schemas: ValidateSchemas = isZodSchema(schemaOrMap)
    ? { body: schemaOrMap }
    : schemaOrMap;

  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const fields: Record<string, string> = {};

    const targets: Array<{ key: keyof ValidateSchemas; value: unknown; prefix: string }> = [
      { key: 'params', value: request.params, prefix: 'params' },
      { key: 'query', value: request.query, prefix: 'query' },
      { key: 'body', value: request.body, prefix: '' },
    ];

    for (const target of targets) {
      const schema = schemas[target.key];
      if (!schema) continue;

      const result = schema.safeParse(target.value);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const issuePath = issue.path.join('.');
          const fieldKey = target.prefix
            ? (issuePath ? `${target.prefix}.${issuePath}` : target.prefix)
            : issuePath;
          if (!fields[fieldKey]) {
            fields[fieldKey] = issue.message;
          }
        }
      } else {
        (request as unknown as Record<string, unknown>)[target.key] = result.data;
      }
    }

    if (Object.keys(fields).length > 0) {
      void reply.status(400).send({
        success: false,
        message: 'Validation failed',
        error: { code: 'VALIDATION_ERROR', fields },
        meta: {
          requestId: request.id,
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }
  };
}
