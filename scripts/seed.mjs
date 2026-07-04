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
  { name: 'Alice Johnson', email: 'alice@acme.com', company: 'Acme Corp', type: 'Client', notes: 'Prefers email. Kickoff call done.', additional_notes: 'Renewal due in October.' },
  { name: 'Bob Smith', email: 'bob@globex.com', company: 'Globex', type: 'Prospect', notes: 'Met at the spring expo.' },
  { name: 'Carol White', email: 'carol@initech.com', company: 'Initech', type: 'Partner', notes: '' },
]

// contact is an index into SEED_CONTACTS, resolved to contact_id after insert.
const SEED_DEALS = [
  { name: 'Website Redesign', stage: 'Lead', value: 4500, contact: 0 },
  { name: 'SEO Audit', stage: 'Contacted', value: 3200, contact: 2 },
  { name: 'Mobile App Build', stage: 'Proposal', value: 6000, contact: 1 },
  { name: 'Brand Refresh', stage: 'Won', value: 8500, contact: 1 },
  { name: 'Legacy Retainer', stage: 'Lost', value: 1200, contact: 2 },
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

  const { data: inserted, error: cErr } = await supabase.from('contacts').insert(SEED_CONTACTS).select()
  if (cErr) throw new Error(`Failed to seed contacts: ${cErr.message}`)

  const byName = new Map(inserted.map((c) => [c.name, c.id]))
  const deals = SEED_DEALS.map(({ contact, ...d }) => ({
    ...d,
    contact_id: byName.get(SEED_CONTACTS[contact].name),
  }))
  const { error: dErr } = await supabase.from('deals').insert(deals)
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
