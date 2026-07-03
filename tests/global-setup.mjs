// Resets test data to the seeded state before every test run.
import { seed } from '../scripts/seed.mjs'

export default async function globalSetup() {
  if (process.env.SKIP_SEED) return // UI-only smoke runs before the DB is provisioned
  await seed()
}
