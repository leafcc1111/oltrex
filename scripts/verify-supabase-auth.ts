/**
 * Automated Verification Script for OLTREX:
 * Supabase Google Authentication Integration & Session Architecture
 */
import fs from 'node:fs'
import path from 'node:path'

// Load .env.local into process.env if present in verification environment
try {
  const envPath = path.resolve(process.cwd(), '.env.local')
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n')
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eqIdx = trimmed.indexOf('=')
      if (eqIdx !== -1) {
        const key = trimmed.slice(0, eqIdx).trim()
        const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '')
        if (!process.env[key]) {
          process.env[key] = val
        }
      }
    }
  }
} catch {
  // Ignore file errors in test environment
}

// Polyfill localStorage environment for Node.js
class LocalStorageMock {
  private store: Record<string, string> = {}

  getItem(key: string): string | null {
    return this.store[key] || null
  }

  setItem(key: string, value: string): void {
    this.store[key] = String(value)
  }

  removeItem(key: string): void {
    delete this.store[key]
  }

  clear(): void {
    this.store = {}
  }
}

// @ts-expect-error polyfill global localStorage
globalThis.localStorage = new LocalStorageMock()

import { supabase, isSupabaseConfigured, createSupabaseClient } from '../src/services/supabaseClient.ts'
import { getStoredProjects, DEMO_PROJECT } from '../src/data/sampleProjects.ts'
import { getStoredProfiles, DEMO_HOMEOWNER_PROFILE } from '../src/services/profileStorage.ts'

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`)
    throw new Error(`Assertion failed: ${msg}`)
  }
  console.log(`  ✓ ${msg}`)
}

async function runAuthVerification() {
  console.log('=================================================================')
  console.log('OLTREX: SUPABASE GOOGLE AUTHENTICATION VERIFICATION')
  console.log('=================================================================\n')

  // -----------------------------------------------------------------
  // Test 1: No Silent Placeholder Fallbacks Audit
  // -----------------------------------------------------------------
  console.log('Test 1: Absence of Silent Placeholder Fallbacks')
  const clientFileContent = fs.readFileSync(
    path.resolve(process.cwd(), 'src/services/supabaseClient.ts'),
    'utf8'
  )
  assert(
    !clientFileContent.includes('placeholder.supabase.co'),
    'supabaseClient.ts does NOT contain placeholder.supabase.co'
  )
  assert(
    !clientFileContent.includes('placeholder-anon-key'),
    'supabaseClient.ts does NOT contain placeholder-anon-key'
  )

  // Explicit unconfigured factory check
  const unconfiguredInstance = createSupabaseClient('', '')
  assert(
    unconfiguredInstance === null,
    'createSupabaseClient returns null when environment variables are missing (no silent fallback)'
  )

  // -----------------------------------------------------------------
  // Test 2: Supabase Client Configuration & Methods
  // -----------------------------------------------------------------
  console.log('\nTest 2: Supabase Client Instance & Capabilities')
  assert(typeof isSupabaseConfigured === 'boolean', 'isSupabaseConfigured boolean flag exported')

  if (isSupabaseConfigured) {
    assert(typeof supabase === 'object' && supabase !== null, 'supabase client instance is exported when configured')
    if (supabase) {
      assert(typeof supabase.auth === 'object', 'supabase.auth service is available')
      assert(typeof supabase.auth.signInWithOAuth === 'function', 'signInWithOAuth method exists on supabase.auth')
      assert(typeof supabase.auth.signOut === 'function', 'signOut method exists on supabase.auth')
      assert(typeof supabase.auth.getSession === 'function', 'getSession method exists on supabase.auth')
      assert(typeof supabase.auth.onAuthStateChange === 'function', 'onAuthStateChange listener exists on supabase.auth')

      // Verify Session structure
      const sessionResult = await supabase.auth.getSession()
      assert(typeof sessionResult === 'object', 'getSession returns valid response structure')
      assert('data' in sessionResult, 'getSession result contains data property')
      assert('error' in sessionResult, 'getSession result contains error property')
    }
  } else {
    assert(supabase === null, 'supabase client is safely null in unconfigured mode')
  }

  // -----------------------------------------------------------------
  // Test 3: Demo Data Isolation & Zero Ingestion into Auth Accounts
  // -----------------------------------------------------------------
  console.log('\nTest 3: Demo Data Isolation')
  const projects = getStoredProjects()
  assert(projects.length >= 1, 'Local demo project is preserved in localStorage')
  assert(projects.some((p) => p.id === DEMO_PROJECT.id && p.isSampleData === true), 'Demo project is marked as sample data')

  const profiles = getStoredProfiles()
  assert(profiles.some((p) => p.id === DEMO_HOMEOWNER_PROFILE.id && p.isSampleData === true), 'Demo homeowner is marked as sample data')

  // -----------------------------------------------------------------
  // Test 4: Cloudflare Pages Redirects Rule
  // -----------------------------------------------------------------
  console.log('\nTest 4: Cloudflare SPA Redirects Configuration')
  const redirectsPath = path.resolve(process.cwd(), 'public/_redirects')
  assert(fs.existsSync(redirectsPath), 'public/_redirects exists')
  const redirectsContent = fs.readFileSync(redirectsPath, 'utf8').trim()
  assert(
    redirectsContent === '/* /index.html 200',
    'public/_redirects correctly contains "/* /index.html 200"'
  )

  // -----------------------------------------------------------------
  // Test 5: Security Audit — No Secrets in Client Bundle
  // -----------------------------------------------------------------
  console.log('\nTest 5: Security Audit')
  const forbiddenKeywords = ['SUPABASE_SERVICE_ROLE_KEY', 'service_role', 'secret_key']
  for (const keyword of forbiddenKeywords) {
    assert(!clientFileContent.includes(keyword), `Client source does not contain forbidden keyword ${keyword}`)
  }

  console.log('\n=================================================================')
  console.log('✅ ALL SUPABASE AUTH INTEGRATION CHECKS PASSED!')
  console.log('=================================================================')
}

runAuthVerification().catch((err) => {
  console.error('\nVerification failed:', err)
  process.exit(1)
})
