/**
 * Detects whether an error returned by Supabase during PKCE code exchange is due
 * specifically to a missing PKCE code verifier (e.g. confirmation link opened
 * on a secondary browser/device where the original verifier is absent).
 */
export const isPKCEVerifierMissingError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false

  const err = error as { name?: string; code?: string; message?: string; error_description?: string }
  if (err.name === 'AuthPKCECodeVerifierMissingError') return true
  if (err.code === 'pkce_code_verifier_not_found') return true

  const text = `${err.name || ''} ${err.code || ''} ${err.message || ''} ${err.error_description || ''}`.toLowerCase()
  return (
    text.includes('pkcecodeverifiermissing') ||
    text.includes('code_verifier_not_found') ||
    text.includes('code verifier not found') ||
    text.includes('pkce code verifier') ||
    (text.includes('code_verifier') && text.includes('missing')) ||
    (text.includes('code verifier') && text.includes('missing')) ||
    text.includes('both auth code and code verifier should be non-empty')
  )
}
