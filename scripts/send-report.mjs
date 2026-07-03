// Emails the Playwright test report. Used by CI after the staging test run.
import 'dotenv/config'
import fs from 'node:fs'
import nodemailer from 'nodemailer'

const user = process.env.GMAIL_USER
const pass = process.env.GMAIL_APP_PASSWORD
if (!user || !pass) {
  console.error('Missing GMAIL_USER / GMAIL_APP_PASSWORD')
  process.exit(1)
}

let subject = 'FableCRM pipeline: test run report'
let body = 'Playwright results file not found — the test step may have crashed before producing results.'

if (fs.existsSync('playwright-results.json')) {
  const results = JSON.parse(fs.readFileSync('playwright-results.json', 'utf8'))
  const s = results.stats
  const failed = s.unexpected
  const status = failed === 0 ? 'PASSED' : 'FAILED'
  subject = `FableCRM staging tests ${status}: ${s.expected} passed, ${failed} failed`

  const lines = [
    `Status: ${status}`,
    `Passed: ${s.expected}`,
    `Failed: ${failed}`,
    `Flaky: ${s.flaky}`,
    `Skipped: ${s.skipped}`,
    `Duration: ${(s.duration / 1000).toFixed(1)}s`,
    `Run: ${process.env.GITHUB_SERVER_URL || ''}/${process.env.GITHUB_REPOSITORY || ''}/actions/runs/${process.env.GITHUB_RUN_ID || ''}`,
    '',
  ]

  const failures = []
  const walk = (suite, path = []) => {
    for (const sub of suite.suites || []) walk(sub, [...path, sub.title])
    for (const spec of suite.specs || []) {
      if (!spec.ok) failures.push([...path, spec.title].filter(Boolean).join(' › '))
    }
  }
  for (const suite of results.suites || []) walk(suite, [suite.title])
  if (failures.length) {
    lines.push('Failed tests:', ...failures.map((f) => `  ✗ ${f}`))
  }
  body = lines.join('\n')
}

const attachments = fs.existsSync('report.zip')
  ? [{ filename: 'playwright-report.zip', path: 'report.zip' }]
  : []

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: { user, pass },
})

await transporter.sendMail({
  from: `FableCRM CI <${user}>`,
  to: 'yawar.atiq2812@gmail.com',
  subject,
  text: body,
  attachments,
})

console.log(`Report email sent: "${subject}" (attachments: ${attachments.length})`)
