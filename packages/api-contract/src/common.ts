import { z } from 'zod';

/** Standard error envelope for all `/api/*` 4xx and 5xx responses. */
export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    /** Optional machine-readable details. */
    details: z.unknown().optional(),
  }),
  /** Server timestamp at which the error was generated. */
  timestamp: z.number().int().nonnegative(),
});

export type ApiError = z.infer<typeof ApiErrorSchema>;

/** Pagination cursor used by list endpoints. */
export const PaginationSchema = z.object({
  cursor: z.string().optional(),
  limit: z.number().int().positive().max(200).default(50),
});

export type Pagination = z.infer<typeof PaginationSchema>;
