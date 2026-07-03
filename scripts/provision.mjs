// One-time Supabase provisioning via the Management API.
// Needs SUPABASE_ACCESS_TOKEN (a Personal Access Token) in the environment.
// Creates the schema, the demo test user (confirmed), and verifies login.
import 'dotenv/config'
import fs from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const pat = process.env.SUPABASE_ACCESS_TOKEN
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const email = process.env.TEST_EMAIL
const password = process.env.TEST_PASSWORD
if (!pat || !url || !email || !password) {
  console.error('Missing env: SUPABASE_ACCESS_TOKEN, SUPABASE_URL, TEST_EMAIL, TEST_PASSWORD')
  process.exit(1)
}
const ref = new URL(url).hostname.split('.')[0]
const api = `https://api.supabase.com/v1/projects/${ref}`
const headers = { Authorization: `Bearer ${pat}`, 'Content-Type': 'application/json' }

async function mgmt(method, path, body) {
  const res = await fetch(`${api}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 300)}`)
  return text ? JSON.parse(text) : null
}

// 1. Schema
const sql = fs.readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8')
await mgmt('POST', '/database/query', { query: sql })
console.log('Schema applied.')

// 2. Service key (needed for the auth admin API)
const keys = await mgmt('GET', '/api-keys?reveal=true')
const service =
  keys.find((k) => k.name === 'service_role')?.api_key ||
  keys.find((k) => k.type === 'secret')?.api_key
if (!service) throw new Error('No service/secret API key found on the project')

// 3. Demo user, pre-confirmed (public signup rejects this email domain)
const create = await fetch(`${url}/auth/v1/admin/users`, {
  method: 'POST',
  headers: { apikey: service, Authorization: `Bearer ${service}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password, email_confirm: true }),
})
const created = await create.json()
if (create.ok) console.log('Demo user created.')
else if (`${created.error_code}` === 'email_exists' || create.status === 422)
  console.log('Demo user already exists.')
else throw new Error(`Creating demo user failed: ${create.status} ${JSON.stringify(created).slice(0, 300)}`)

// 4. Verify login works with the anon key, like the app does
const anon = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
const client = createClient(url, anon)
const { error } = await client.auth.signInWithPassword({ email, password })
if (error) throw new Error(`Verification login failed: ${error.message}`)
console.log('Verified: demo user can log in. Provisioning complete.')
