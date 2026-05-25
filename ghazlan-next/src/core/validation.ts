import { z } from 'zod';

export { z };

export function validateInput<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const firstError = result.error.issues[0];
    throw new Error(`${firstError?.path.join('.')}: ${firstError?.message}`);
  }
  return result.data;
}

export function createApiResponse<T>(success: boolean, data?: T, error?: string) {
  return { success, data, error };
}

// Common schemas
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type PaginationInput = z.infer<typeof paginationSchema>;
