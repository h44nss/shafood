import { z } from 'zod';
import { apiError } from '@/lib/api-response';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export async function validateBody<Output, Input = unknown>(
  schema: z.ZodType<Output, z.ZodTypeDef, Input>,
  request: Request
): Promise<{ success: true; data: Output } | { success: false; response: Response }> {
  try {
    const json = await request.json();
    const result = schema.safeParse(json);

    if (!result.success) {
      const details = result.error.errors.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }));
      return {
        success: false,
        response: apiError('VALIDATION_ERROR', 'Request validation failed', 422, details),
      };
    }

    return { success: true, data: result.data };
  } catch {
    return {
      success: false,
      response: apiError('VALIDATION_ERROR', 'Malformed JSON in request body', 400),
    };
  }
}
