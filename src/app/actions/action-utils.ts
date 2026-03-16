/**
 * action-utils.ts
 *
 * Shared utilities for all Server Action files.
 * Centralises error serialisation, Zod formatting, and UUID validation so
 * each action file stays focused on business logic.
 */

import { ZodError } from 'zod'

// ---------------------------------------------------------------------------
// Error helpers
// ---------------------------------------------------------------------------

/** Serialises any caught value to a human-readable string. */
export function toErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  return 'An unexpected error occurred.'
}

/** Formats a ZodError into a single human-readable string. */
export function formatZodError(err: ZodError): string {
  return err.issues.map((i) => i.message).join('; ')
}

// ---------------------------------------------------------------------------
// UUID validation
// ---------------------------------------------------------------------------

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Returns an error result if the value is not a valid UUID, otherwise null.
 * Import ActionResult from the action file that declares it
 * (transaction-actions.ts) or from a common type file if one is introduced.
 */
export function isValidUuid(id: string): boolean {
  return Boolean(id && UUID_RE.test(id.trim()))
}
