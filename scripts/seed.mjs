// Resets the demo account's data to a fixed seeded state.
// Runs before every test run so tests are deterministic.
import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
const email = process.env.TEST_EMAIL
const password = process.env.TEST_PASSWORD

if (!url || !key || !email || !password) {
  throw new Error('Missing env: SUPABASE_URL, SUPABASE_ANON_KEY, TEST_EMAIL, TEST_PASSWORD')
}

const SEED_CONTACTS = [
  { name: 'Alice Johnson', email: 'alice@acme.com', company: 'Acme Corp', type: 'Client' },
  { name: 'Bob Smith', email: 'bob@globex.com', company: 'Globex', type: 'Prospect' },
  { name: 'Carol White', email: 'carol@initech.com', company: 'Initech', type: 'Partner' },
]

const SEED_DEALS = [
  { name: 'Website Redesign', stage: 'Lead' },
  { name: 'SEO Audit', stage: 'Contacted' },
  { name: 'Mobile App Build', stage: 'Proposal' },
  { name: 'Brand Refresh', stage: 'Won' },
  { name: 'Legacy Retainer', stage: 'Lost' },
]

export async function seed() {
  const supabase = createClient(url, key)

  const { data: auth, error: authError } = await supabase.auth.signInWithPassword({ email, password })
  if (authError) throw new Error(`Seed login failed for test account: ${authError.message}`)
  const userId = auth.user.id

  for (const table of ['deals', 'contacts']) {
    const { error } = await supabase.from(table).delete().eq('user_id', userId)
    if (error) throw new Error(`Failed to clear ${table}: ${error.message}`)
  }

  const { error: cErr } = await supabase.from('contacts').insert(SEED_CONTACTS)
  if (cErr) throw new Error(`Failed to seed contacts: ${cErr.message}`)

  const { error: dErr } = await supabase.from('deals').insert(SEED_DEALS)
  if (dErr) throw new Error(`Failed to seed deals: ${dErr.message}`)

  await supabase.auth.signOut()
  console.log(`Seeded ${SEED_CONTACTS.length} contacts and ${SEED_DEALS.length} deals for ${email}`)
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  seed().catch((err) => {
    console.error(err.message)
    process.exit(1)
  })
}
