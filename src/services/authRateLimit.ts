/**
 * OLTREX — Authentication Rate Limit Detection Helper
 *
 * Distinguishes Supabase email-sending rate limits (e.g. over_email_send_rate_limit, HTTP 429)
 * from duplicate-account errors, validation errors, and invalid credentials.
 */

export function isEmailRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const errorObj = err as { code?: string; message?: string; status?: number; error?: string }
  return (
    errorObj.code === 'over_email_send_rate_limit' ||
    errorObj.status === 429 ||
    /email rate limit|over_email_send_rate_limit|rate limit exceeded|too many requests/i.test(
      errorObj.message || errorObj.error || ''
    )
  )
}

export const EMAIL_RATE_LIMIT_MESSAGE =
  "The project's email-sending rate limit has been reached. Please wait a few minutes before requesting another confirmation email or trying again."
