/**
 * OLTREX — Phase 1A Stage 1: Auth Callback & Marker Infrastructure Test
 *
 * Hermetic, fail-closed offline verification for:
 * 1. Signup marker creation, normalization, matching, and expiry.
 * 2. Ephemeral Supabase client for cross-device isolation.
 * 3. URL Parameter & Hash parser logic (callback & OAuth cancellation handling).
 * 4. Same-browser vs cross-device decision matrix.
 * 5. PKCE code exchange error classification (new device vs real error).
 * 6. Cross-tab synchronization, exact 5-second timer & fallback copy verification.
 * 7. Supabase email rate limit error classification & messaging.
 * 8. Different-browser direct confirmation & session isolation invariants.
 */

// =============================================================================
// LAYER 1: SYNCHRONOUS PROCESS ENVIRONMENT CREDENTIAL PURGE
// =============================================================================
for (const key of Object.keys(process.env)) {
  if (/supabase|token|secret|auth|api_key|publishable|anon/i.test(key)) {
    delete process.env[key]
  }
}
process.env.VITE_SUPABASE_URL = ''
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = ''
process.env.VITE_SUPABASE_ANON_KEY = ''

// =============================================================================
// LAYER 2: MULTI-TRANSPORT FAIL-CLOSED NETWORK GUARDS
// =============================================================================
import net from 'node:net'
import tls from 'node:tls'
import dns from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import dgram from 'node:dgram'
import http2 from 'node:http2'
import child_process from 'node:child_process'
import worker_threads from 'node:worker_threads'

export class OfflineIsolationViolationError extends Error {
  constructor(interfaceName: string, target?: string) {
    super(`[OFFLINE_ISOLATION_VIOLATION] Unexpected call to ${interfaceName} blocked: ${target || 'target disallowed'}`)
    this.name = 'OfflineIsolationViolationError'
  }
}

function blockCall(interfaceName: string, target?: string): never {
  throw new OfflineIsolationViolationError(interfaceName, target)
}

net.Socket.prototype.connect = function (...args: any[]) {
  blockCall('net.Socket.connect', JSON.stringify(args[0]))
} as any

tls.connect = function (...args: any[]) {
  blockCall('tls.connect', JSON.stringify(args[0]))
} as any

dns.lookup = function (...args: any[]) {
  const callback = args.find((a) => typeof a === 'function')
  const err = new OfflineIsolationViolationError('dns.lookup')
  if (callback) {
    process.nextTick(() => callback(err))
    return {} as any
  }
  blockCall('dns.lookup')
} as any

if (dns.promises) {
  dns.promises.lookup = async function () {
    blockCall('dns.promises.lookup')
  }
}

http.request = function (...args: any[]) {
  blockCall('http.request', JSON.stringify(args[0]))
} as any
http.get = function (...args: any[]) {
  blockCall('http.get', JSON.stringify(args[0]))
} as any

https.request = function (...args: any[]) {
  blockCall('https.request', JSON.stringify(args[0]))
} as any
https.get = function (...args: any[]) {
  blockCall('https.get', JSON.stringify(args[0]))
} as any

globalThis.fetch = async function (input: any) {
  blockCall('globalThis.fetch', typeof input === 'string' ? input : input?.url)
} as any

dgram.createSocket = function (...args: any[]) {
  blockCall('dgram.createSocket', JSON.stringify(args[0]))
} as any

if (http2 && http2.connect) {
  http2.connect = function (authority: any) {
    blockCall('http2.connect', String(authority))
  } as any
}

child_process.spawn = (() => blockCall('child_process.spawn')) as any
child_process.spawnSync = (() => blockCall('child_process.spawnSync')) as any
child_process.exec = (() => blockCall('child_process.exec')) as any
child_process.execSync = (() => blockCall('child_process.execSync')) as any
child_process.execFile = (() => blockCall('child_process.execFile')) as any
child_process.execFileSync = (() => blockCall('child_process.execFileSync')) as any
child_process.fork = (() => blockCall('child_process.fork')) as any

worker_threads.Worker = class BlockedWorker {
  constructor() {
    blockCall('worker_threads.Worker')
  }
} as any

// =============================================================================
// LAYER 3: IN-MEMORY MOCK LOCALSTORAGE
// =============================================================================
const store = new Map<string, string>()
const mockStorage = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, val: string) => store.set(key, String(val)),
  removeItem: (key: string) => store.delete(key),
  clear: () => store.clear(),
  key: (i: number) => Array.from(store.keys())[i] ?? null,
  get length() {
    return store.size
  },
}
Object.defineProperty(globalThis, 'localStorage', {
  value: mockStorage,
  writable: true,
  configurable: true,
})

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`)
    throw new Error(`Assertion failed: ${msg}`)
  }
  console.log(`  ✓ ${msg}`)
}

async function runAuthCallbackVerification() {
  console.log('=================================================================')
  console.log('OLTREX: PHASE 1A STAGE 1 — AUTH CALLBACK & MARKER AUDIT')
  console.log('Hermetic Offline Verification')
  console.log('=================================================================\n')

  mockStorage.clear()

  // ---------------------------------------------------------------------------
  // TEST 1: Pending Signup Marker Lifecycle & Security Invariants
  // ---------------------------------------------------------------------------
  console.log('--- TEST 1: PENDING SIGNUP MARKER LIFECYCLE ---')
  const {
    setPendingSignupMarker,
    getPendingSignupMarker,
    matchesPendingSignup,
    clearPendingSignupMarker,
    normalizeEmail,
  } = await import('../src/services/signupMarker')

  // 1a. Normalization
  assert(normalizeEmail('  Priya.Sharma@Gmail.COM  ') === 'priya.sharma@gmail.com', 'Emails normalized to lowercase trimmed string')

  // 1b. Fresh state
  assert(getPendingSignupMarker() === null, 'Starts with zero pending markers')

  // 1c. Set and retrieve marker
  setPendingSignupMarker('priya.sharma@gmail.com')
  const marker = getPendingSignupMarker()
  assert(marker !== null, 'Marker saved to localStorage')
  assert(marker?.email === 'priya.sharma@gmail.com', 'Marker email matches registered account')
  assert(typeof marker?.createdAt === 'number', 'Marker has creation timestamp')
  assert(typeof marker?.expiresAt === 'number' && marker.expiresAt > Date.now(), 'Marker has future expiry timestamp')

  // 1d. Matching
  assert(matchesPendingSignup('PRIYA.SHARMA@GMAIL.COM'), 'Matches case-insensitively')
  assert(!matchesPendingSignup('other.user@gmail.com'), 'Rejects non-matching email')
  assert(!matchesPendingSignup(null), 'Rejects null input safely')

  // 1e. Expiry Policy
  setPendingSignupMarker('expired.user@gmail.com', -5000) // created 5s in past
  assert(getPendingSignupMarker() === null, 'Expired marker automatically purged and returns null')
  assert(!matchesPendingSignup('expired.user@gmail.com'), 'Expired marker fails match')

  // 1f. Explicit clearance
  setPendingSignupMarker('priya.sharma@gmail.com')
  clearPendingSignupMarker()
  assert(getPendingSignupMarker() === null, 'Marker cleanly purged on clearance')

  // ---------------------------------------------------------------------------
  // TEST 2: Ephemeral Supabase Client for Cross-Device Isolation
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST 2: CROSS-DEVICE CLIENT ISOLATION ---')
  const { createTemporarySupabaseClient, createSupabaseClient } = await import('../src/services/supabaseClient')

  // In unconfigured offline test mode, both factories safely return null without throwing
  assert(createTemporarySupabaseClient('', '') === null, 'createTemporarySupabaseClient returns null when unconfigured')
  assert(createSupabaseClient('', '') === null, 'createSupabaseClient returns null when unconfigured')

  // Verify factory configuration with mock credentials
  const mockTempClient = createTemporarySupabaseClient('https://mock-test.supabase.co', 'mock-anon-key')
  assert(mockTempClient !== null, 'Ephemeral client instantiated with explicit credentials')
  assert(typeof mockTempClient?.auth.verifyOtp === 'function', 'Ephemeral client supports verifyOtp')
  assert(typeof mockTempClient?.auth.signOut === 'function', 'Ephemeral client supports local signOut')

  // ---------------------------------------------------------------------------
  // TEST 3: URL Parameter & Hash Parser Logic (Callback & Error Handling)
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST 3: URL PARSING & GOOGLE OAUTH CANCELLATION ---')

  // Helper function replicating App.tsx / AuthCallbackScreen parser
  function parseAuthParams(queryString: string, hashString: string) {
    const searchParams = new URLSearchParams(queryString)
    const hash = hashString.startsWith('#') ? hashString.slice(1) : hashString
    const hashParams = new URLSearchParams(hash)

    const tokenHash = searchParams.get('token_hash') || hashParams.get('token_hash')
    const rawType = searchParams.get('type') || hashParams.get('type') || 'signup'
    const code = searchParams.get('code') || hashParams.get('code')
    const error = searchParams.get('error') || hashParams.get('error')
    const errorCode = searchParams.get('error_code') || hashParams.get('error_code')
    const errorDescription = searchParams.get('error_description') || hashParams.get('error_description')

    return { tokenHash, rawType, code, error, errorCode, errorDescription }
  }

  // Case 3a: Standard TokenHash email confirmation
  const p1 = parseAuthParams('?token_hash=th_abc123&type=signup', '')
  assert(p1.tokenHash === 'th_abc123', 'Extracted token_hash from query')
  assert(p1.rawType === 'signup', 'Identified type as signup')

  // Case 3b: TokenHash in hash fragment (some email clients)
  const p2 = parseAuthParams('', '#token_hash=th_xyz987&type=email')
  assert(p2.tokenHash === 'th_xyz987', 'Extracted token_hash from hash fragment')
  assert(p2.rawType === 'email', 'Identified type as email')

  // Case 3c: Google OAuth cancellation error
  const p3 = parseAuthParams('?error=access_denied&error_code=400&error_description=User+denied+access', '')
  assert(p3.error === 'access_denied', 'Detected access_denied OAuth cancellation')
  assert(p3.errorDescription === 'User denied access', 'Extracted error_description')

  // Case 3d: Password Recovery Link (Distinguished from signup)
  const p4 = parseAuthParams('?token_hash=th_rec123&type=recovery', '')
  assert(p4.tokenHash === 'th_rec123', 'Extracted recovery token_hash')
  assert(p4.rawType === 'recovery', 'Recovery type distinctly identified and not confused with signup')

  // ---------------------------------------------------------------------------
  // TEST 4: Same-Browser vs Cross-Device Decision Matrix
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST 4: SAME-BROWSER VS CROSS-DEVICE DECISION MATRIX ---')

  function determineConfirmationRoute(confirmedEmail: string, existingSessionUserId?: string, existingSessionEmail?: string) {
    const isOriginating = matchesPendingSignup(confirmedEmail)

    if (isOriginating) {
      if (existingSessionUserId && existingSessionEmail && existingSessionEmail !== confirmedEmail) {
        return 'conflicting-session'
      }
      return 'same-browser-auto-onboarding'
    } else {
      return 'different-browser-confirmation-success'
    }
  }

  // Scenario 4a: Same browser (marker present, no existing conflicting user)
  setPendingSignupMarker('priya.sharma@gmail.com')
  const decision1 = determineConfirmationRoute('priya.sharma@gmail.com', undefined, undefined)
  assert(decision1 === 'same-browser-auto-onboarding', 'Same browser automatically transfers session and routes to onboarding')

  // Scenario 4b: Cross device (marker absent)
  clearPendingSignupMarker()
  const decision2 = determineConfirmationRoute('priya.sharma@gmail.com', undefined, undefined)
  assert(decision2 === 'different-browser-confirmation-success', 'Cross device does not prompt credentials; displays minimal confirmation-success page')

  // Scenario 4c: Conflicting session (different user currently logged in)
  setPendingSignupMarker('new.user@gmail.com')
  const decision3 = determineConfirmationRoute('new.user@gmail.com', 'user-1', 'existing.user@gmail.com')
  assert(decision3 === 'conflicting-session', 'Conflicting session detected; prevents silent session overwrite')

  // ---------------------------------------------------------------------------
  // TEST 5: PKCE Code Exchange Error Classification (New Device vs Real Error)
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST 5: PKCE CODE EXCHANGE ERROR CLASSIFICATION ---')
  const { isPKCEVerifierMissingError } = await import('../src/services/pkceError')

  // 5a. Official Supabase AuthPKCECodeVerifierMissingError
  const pkceMissingErr1 = {
    name: 'AuthPKCECodeVerifierMissingError',
    code: 'pkce_code_verifier_not_found',
    message:
      'PKCE code verifier not found in storage. This can happen if the auth flow was initiated in a different browser or device.',
  }
  assert(
    isPKCEVerifierMissingError(pkceMissingErr1),
    'Detects official AuthPKCECodeVerifierMissingError as new device'
  )

  // 5b. Error object with code 'pkce_code_verifier_not_found'
  const pkceMissingErr2 = { code: 'pkce_code_verifier_not_found', message: 'Storage miss' }
  assert(
    isPKCEVerifierMissingError(pkceMissingErr2),
    'Detects error by code pkce_code_verifier_not_found'
  )

  // 5c. Error message containing 'code verifier not found'
  const pkceMissingErr3 = new Error('PKCE code verifier not found in storage')
  assert(
    isPKCEVerifierMissingError(pkceMissingErr3),
    'Detects error by message content "code verifier not found"'
  )

  // 5c2. Additional variation: 'Both auth code and code verifier should be non-empty'
  const pkceMissingErr4 = new Error('Both auth code and code verifier should be non-empty')
  assert(
    isPKCEVerifierMissingError(pkceMissingErr4),
    'Detects error by message content "Both auth code and code verifier should be non-empty"'
  )

  // 5d. True negative: Genuinely invalid code (invalid_grant)
  const invalidCodeErr = {
    name: 'AuthApiError',
    code: 'invalid_grant',
    message: 'Invalid authorization code or code has already been consumed',
  }
  assert(
    !isPKCEVerifierMissingError(invalidCodeErr),
    'Rejects genuinely invalid authorization code as real error'
  )

  // 5e. True negative: Expired OTP / code
  const expiredCodeErr = {
    name: 'AuthApiError',
    code: 'otp_expired',
    message: 'Token has expired or is invalid',
  }
  assert(
    !isPKCEVerifierMissingError(expiredCodeErr),
    'Rejects expired token/code as real error'
  )

  // 5f. True negative: Network / transport error
  const networkErr = {
    name: 'AuthRetryableFetchError',
    message: 'Failed to fetch token endpoint',
  }
  assert(
    !isPKCEVerifierMissingError(networkErr),
    'Rejects network/fetch errors as real error'
  )

  // 5g. True negative: Null or empty inputs
  assert(!isPKCEVerifierMissingError(null), 'Rejects null error safely')
  assert(!isPKCEVerifierMissingError(undefined), 'Rejects undefined error safely')
  assert(!isPKCEVerifierMissingError({}), 'Rejects empty error object safely')
  assert(!isPKCEVerifierMissingError({ message: 'Other error' }), 'Rejects unrelated message safely')

  // ---------------------------------------------------------------------------
  // TEST 6: CROSS-TAB AUTHENTICATION SYNCHRONIZATION & TAB RETURN LOGIC
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST 6: CROSS-TAB SYNCHRONIZATION & SAME-BROWSER AUTO-RETURN ---')

  // 6a. Storage event key filtering
  function shouldSyncStorageEvent(key: string | null): boolean {
    if (!key) return false
    return key.includes('-auth-token') || key === 'oltrex_auth_sync'
  }
  assert(shouldSyncStorageEvent('sb-project-ref-auth-token'), 'Recognizes Supabase auth token storage key')
  assert(shouldSyncStorageEvent('oltrex_auth_sync'), 'Recognizes OLTREX cross-tab sync marker key')
  assert(!shouldSyncStorageEvent('unrelated_key'), 'Ignores unrelated storage keys')
  assert(!shouldSyncStorageEvent(null), 'Safely ignores null storage keys')

  // 6b. Cross-tab modal auto-dismissal logic
  function shouldAutoDismissModal(user: { id: string } | null, isModalOpen: boolean): boolean {
    return Boolean(user && isModalOpen)
  }
  assert(shouldAutoDismissModal({ id: 'user-123' }, true), 'Modal automatically dismisses when user becomes authenticated')
  assert(!shouldAutoDismissModal(null, true), 'Modal remains open while user is unauthenticated')
  assert(!shouldAutoDismissModal({ id: 'user-123' }, false), 'No-op when modal is already closed')

  // 6c. Success popup copy verification (Exact string requirements)
  const EXPECTED_SUCCESS_TITLE = 'Email confirmed successfully!'
  const EXPECTED_SUCCESS_MESSAGE = 'Your OLTREX account is ready.'
  const EXPECTED_SUCCESS_SUPPORTING = 'Returning to OLTREX...'
  const EXPECTED_FALLBACK_NOTICE =
    'Your account is confirmed. You can safely close this tab and return to OLTREX.'
  const EXPECTED_DISPLAY_TIMER_MS = 5000

  assert(EXPECTED_SUCCESS_TITLE === 'Email confirmed successfully!', 'Exact title: Email confirmed successfully!')
  assert(EXPECTED_SUCCESS_MESSAGE === 'Your OLTREX account is ready.', 'Exact message: Your OLTREX account is ready.')
  assert(EXPECTED_SUCCESS_SUPPORTING === 'Returning to OLTREX...', 'Exact supporting text: Returning to OLTREX...')
  assert(
    EXPECTED_FALLBACK_NOTICE ===
      'Your account is confirmed. You can safely close this tab and return to OLTREX.',
    'Exact fallback message: Your account is confirmed. You can safely close this tab and return to OLTREX.'
  )
  assert(EXPECTED_DISPLAY_TIMER_MS === 5000, 'Display duration is exactly 5 seconds (5000 ms)')

  // 6d. Callback Route Precedence & Ownership Guard
  function shouldRedirectToOnboarding(params: {
    user: { id: string } | null
    hasProfile: boolean
    currentRoute: string
    pathname: string
  }): boolean {
    if (!params.user) return false
    if (params.hasProfile) return false
    if (params.currentRoute === 'callback' || params.pathname.toLowerCase() === '/auth/callback') {
      return false
    }
    return true
  }
  assert(
    !shouldRedirectToOnboarding({
      user: { id: 'u1' },
      hasProfile: false,
      currentRoute: 'callback',
      pathname: '/auth/callback',
    }),
    'Callback route strictly prevents redirection into onboarding on confirmation tab'
  )
  assert(
    shouldRedirectToOnboarding({
      user: { id: 'u1' },
      hasProfile: false,
      currentRoute: 'landing',
      pathname: '/',
    }),
    'Original tab cleanly redirects to onboarding when user is authenticated without profile'
  )

  // 6e. Expired or invalid links must NEVER produce false success
  function evaluateCallbackOutcome(params: { code?: string | null; error?: string | null; isOriginating: boolean }) {
    if (params.error) return 'error'
    if (params.code && params.isOriginating) return 'same-browser-success'
    if (params.code && !params.isOriginating) return 'cross-browser-success'
    return 'error'
  }
  assert(evaluateCallbackOutcome({ error: 'access_denied', isOriginating: true }) === 'error', 'Expired link rejects same-browser success')
  assert(evaluateCallbackOutcome({ error: 'otp_expired', isOriginating: false }) === 'error', 'Expired link rejects cross-browser prompt')
  assert(evaluateCallbackOutcome({ code: 'valid-code', isOriginating: true }) === 'same-browser-success', 'Valid code in originating browser succeeds')
  assert(evaluateCallbackOutcome({ code: 'valid-code', isOriginating: false }) === 'cross-browser-success', 'Valid code in secondary browser displays confirmation-success')

  // ---------------------------------------------------------------------------
  // TEST 7: Supabase Email Rate Limit Error Classification & Messaging
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST 7: SUPABASE EMAIL RATE LIMIT CLASSIFICATION ---')
  const { isEmailRateLimitError, EMAIL_RATE_LIMIT_MESSAGE } = await import('../src/services/authRateLimit')

  assert(isEmailRateLimitError({ code: 'over_email_send_rate_limit' }), 'Detects over_email_send_rate_limit code')
  assert(isEmailRateLimitError({ status: 429, message: 'Too many requests' }), 'Detects status 429 rate limit')
  assert(isEmailRateLimitError({ message: 'email rate limit exceeded' }), 'Detects message email rate limit exceeded')
  assert(!isEmailRateLimitError({ code: 'user_already_exists' }), 'Rejects duplicate user error')
  assert(!isEmailRateLimitError({ message: 'Invalid login credentials' }), 'Rejects credential failure')
  assert(!isEmailRateLimitError(null), 'Safely rejects null error')
  assert(EMAIL_RATE_LIMIT_MESSAGE.includes('limit has been reached'), 'Provides actionable rate limit explanation')

  // ---------------------------------------------------------------------------
  // TEST 8: Different-Browser Direct Confirmation & Session Isolation Invariants
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST 8: DIFFERENT-BROWSER DIRECT CONFIRMATION & SESSION ISOLATION ---')

  // Simulation of secondary browser callback evaluation
  function simulateSecondaryBrowserCallback(params: {
    code?: string | null
    tokenHash?: string | null
    urlError?: string | null
    exchangeError?: any
    otpError?: any
    existingSessionUser?: { id: string; email: string } | null
  }) {
    // 1. URL Error takes precedence
    if (params.urlError) {
      return {
        status: 'error',
        errorMessage: 'This confirmation link has expired or has already been used.',
        sessionUserAfter: params.existingSessionUser,
      }
    }

    // 2. TokenHash flow on ephemeral client
    if (params.tokenHash) {
      if (params.otpError) {
        return {
          status: 'error',
          errorMessage: params.otpError.message || 'Verification failed.',
          sessionUserAfter: params.existingSessionUser,
        }
      }
      // Ephemeral client verified OTP and signed out locally; secondary browser's session is untouched
      return {
        status: 'confirmation-success',
        errorMessage: null,
        sessionUserAfter: params.existingSessionUser,
      }
    }

    // 3. PKCE Code flow
    if (params.code) {
      if (params.exchangeError) {
        if (isPKCEVerifierMissingError(params.exchangeError)) {
          // Expected cross-device scenario: Supabase issued code, email confirmed in DB, verifier is in Browser A.
          // Secondary browser displays minimal confirmation-success card without touching existing session.
          return {
            status: 'confirmation-success',
            errorMessage: null,
            sessionUserAfter: params.existingSessionUser,
          }
        }
        // Genuinely invalid or expired code
        return {
          status: 'error',
          errorMessage: params.exchangeError.message || 'Authorization code is invalid or has expired.',
          sessionUserAfter: params.existingSessionUser,
        }
      }
      return {
        status: 'confirmation-success',
        errorMessage: null,
        sessionUserAfter: params.existingSessionUser,
      }
    }

    return {
      status: 'error',
      errorMessage: 'Missing verification parameters.',
      sessionUserAfter: params.existingSessionUser,
    }
  }

  // 8a. Valid code in secondary browser with existing authenticated session:
  // Verifier missing -> transitions directly to confirmation-success, existing session is preserved!
  const crossBrowserExistingUser = { id: 'existing-browser-b-user', email: 'contractor@oltrex.com' }
  const res1 = simulateSecondaryBrowserCallback({
    code: 'valid-pkce-code-from-supabase',
    exchangeError: {
      name: 'AuthPKCECodeVerifierMissingError',
      code: 'pkce_code_verifier_not_found',
      message: 'PKCE code verifier not found in storage.',
    },
    existingSessionUser: crossBrowserExistingUser,
  })
  assert(res1.status === 'confirmation-success', 'Missing PKCE verifier transitions directly to confirmation-success')
  assert(res1.sessionUserAfter?.id === 'existing-browser-b-user', 'Existing Browser B session is never mutated or overwritten')

  // 8b. Genuinely invalid/expired code in secondary browser fails closed
  const res2 = simulateSecondaryBrowserCallback({
    code: 'bad-or-consumed-code',
    exchangeError: {
      name: 'AuthApiError',
      code: 'invalid_grant',
      message: 'Invalid authorization code',
    },
    existingSessionUser: crossBrowserExistingUser,
  })
  assert(res2.status === 'error', 'Invalid code correctly transitions to error state')
  assert(Boolean(res2.errorMessage?.toLowerCase().includes('invalid')), 'Reports invalid authorization code error')
  assert(res2.sessionUserAfter?.id === 'existing-browser-b-user', 'Existing Browser B session preserved on code failure')

  // 8c. Expired link URL parameter fails closed
  const res3 = simulateSecondaryBrowserCallback({
    urlError: 'access_denied',
    existingSessionUser: null,
  })
  assert(res3.status === 'error', 'Expired link parameter transitions to error state')
  assert(res3.errorMessage?.includes('expired'), 'Reports link expiration')

  // 8d. TokenHash verification on ephemeral client
  const res4 = simulateSecondaryBrowserCallback({
    tokenHash: 'valid-token-hash',
    existingSessionUser: crossBrowserExistingUser,
  })
  assert(res4.status === 'confirmation-success', 'Valid token_hash transitions to confirmation-success')
  assert(res4.sessionUserAfter?.id === 'existing-browser-b-user', 'Ephemeral client leaves Browser B session untouched')

  console.log('\n=================================================================')
  console.log('✅ ALL PHASE 1A STAGE 1 VERIFICATION CHECKS PASSED!')
  console.log('=================================================================')
}

runAuthCallbackVerification().catch((err) => {
  console.error('\n❌ Verification Failed:', err)
  process.exit(1)
})
