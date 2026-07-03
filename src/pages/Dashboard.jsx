import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { UsersIcon, BriefcaseIcon, TrendIcon, TargetIcon } from '../icons'
import { STAGES, STAGE_COLORS } from './Deals'

const money = (n) => '$' + Number(n).toLocaleString('en-US')
const TYPE_COLORS = { Client: '#22c55e', Prospect: '#6d5ae8', Partner: '#f59e0b', Vendor: '#ec4899' }

function AreaChart({ deals }) {
  // Cumulative deal value over the last 8 weeks, bucketed by created_at.
  const now = Date.now()
  const week = 7 * 24 * 3600 * 1000
  const buckets = Array(8).fill(0)
  let before = 0
  for (const d of deals) {
    const age = now - new Date(d.created_at).getTime()
    const idx = 7 - Math.floor(age / week)
    if (idx < 0) before += Number(d.value)
    else buckets[Math.min(idx, 7)] += Number(d.value)
  }
  let sum = before
  const cum = buckets.map((v) => (sum += v))
  const max = Math.max(...cum, 1)
  const W = 720
  const H = 220
  const pts = cum.map((v, i) => [40 + (i * (W - 60)) / 7, 10 + (H - 40) * (1 - v / max)])
  const line = pts.map((p) => p.join(',')).join(' ')
  const area = `M ${pts[0][0]},${H - 30} L ${line.replaceAll(' ', ' L ')} L ${pts[7][0]},${H - 30} Z`
  const ticks = [0, 0.25, 0.5, 0.75, 1]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" preserveAspectRatio="none" role="img">
      <defs>
        <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7c5cfc" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#7c5cfc" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {ticks.map((t) => {
        const y = 10 + (H - 40) * (1 - t)
        return (
          <g key={t}>
            <line x1="40" y1={y} x2={W - 20} y2={y} stroke="#d9d9e8" strokeDasharray="4 4" />
            <text x="34" y={y + 4} textAnchor="end" className="chart-label">
              {'$' + Math.round((max * t) / 1000) + 'k'}
            </text>
          </g>
        )
      })}
      {pts.map((p, i) => (
        <text key={i} x={p[0]} y={H - 12} textAnchor="middle" className="chart-label">
          W{i + 1}
        </text>
      ))}
      <path d={area} fill="url(#areaFill)" />
      <polyline points={line} fill="none" stroke="#7c5cfc" strokeWidth="2.5" />
    </svg>
  )
}

function Donut({ contacts }) {
  const counts = {}
  for (const c of contacts) counts[c.type || 'Client'] = (counts[c.type || 'Client'] || 0) + 1
  const total = contacts.length || 1
  const R = 70
  const CIRC = 2 * Math.PI * R
  let offset = 0
  const slices = Object.entries(counts).map(([type, n]) => {
    const frac = n / total
    const s = { type, n, frac, offset }
    offset += frac
    return s
  })
  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 200 200" className="donut" role="img">
        {slices.map((s) => (
          <circle
            key={s.type}
            cx="100"
            cy="100"
            r={R}
            fill="none"
            stroke={TYPE_COLORS[s.type] || '#94a3b8'}
            strokeWidth="26"
            strokeDasharray={`${s.frac * CIRC - 4} ${CIRC - s.frac * CIRC + 4}`}
            strokeDashoffset={-s.offset * CIRC + CIRC / 4}
          />
        ))}
      </svg>
      <div className="legend">
        {slices.map((s) => (
          <span key={s.type}>
            <i style={{ background: TYPE_COLORS[s.type] || '#94a3b8' }} /> {s.type}s ({s.n})
          </span>
        ))}
      </div>
    </div>
  )
}

function StageBars({ deals }) {
  const counts = STAGES.map((s) => deals.filter((d) => d.stage === s).length)
  const max = Math.max(...counts, 1)
  return (
    <div className="stage-bars">
      {STAGES.map((s, i) => (
        <div key={s} className="stage-bar">
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{ height: `${(counts[i] / max) * 100}%`, background: STAGE_COLORS[s] }}
            >
              <span>{counts[i]}</span>
            </div>
          </div>
          <label>{s}</label>
        </div>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const [contacts, setContacts] = useState(null)
  const [deals, setDeals] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      supabase.from('contacts').select('*'),
      supabase.from('deals').select('*'),
    ]).then(([c, d]) => {
      if (c.error || d.error) setError((c.error || d.error).message)
      else {
        setContacts(c.data)
        setDeals(d.data)
      }
    })
  }, [])

  if (error) return <main className="page"><p className="error">{error}</p></main>
  if (!contacts || !deals) return <p className="center-note">Loading…</p>

  const pipeline = deals.reduce((s, d) => s + Number(d.value), 0)
  const won = deals.filter((d) => d.stage === 'Won').reduce((s, d) => s + Number(d.value), 0)
  const winRate = deals.length ? Math.round((deals.filter((d) => d.stage === 'Won').length / deals.length) * 100) : 0
  const open = deals.filter((d) => !['Won', 'Lost'].includes(d.stage))
  const clients = contacts.filter((c) => c.type === 'Client').length

  return (
    <main className="page page-wide dashboard" data-testid="dashboard">
      <section className="hero">
        <div>
          <p className="hero-eyebrow">Overview</p>
          <h1>Welcome back 👋</h1>
          <p className="hero-sub">Here's what's happening across your pipeline today.</p>
        </div>
        <div className="hero-stats">
          <div><label>Pipeline</label><strong data-testid="hero-pipeline">{money(pipeline)}</strong></div>
          <div><label>Won</label><strong data-testid="hero-won">{money(won)}</strong></div>
          <div><label>Win rate</label><strong data-testid="hero-winrate">{winRate}%</strong></div>
        </div>
      </section>

      <section className="stat-grid">
        <div className="stat-card" data-testid="stat-contacts">
          <header><label>Contacts</label><span className="stat-icon"><UsersIcon /></span></header>
          <strong>{contacts.length}</strong>
          <small>{clients} {clients === 1 ? 'client' : 'clients'}</small>
        </div>
        <div className="stat-card" data-testid="stat-deals">
          <header><label>Open deals</label><span className="stat-icon"><BriefcaseIcon /></span></header>
          <strong>{open.length}</strong>
          <small>{deals.filter((d) => d.stage === 'Proposal').length} in proposal</small>
        </div>
        <div className="stat-card" data-testid="stat-pipeline">
          <header><label>Pipeline value</label><span className="stat-icon"><TrendIcon /></span></header>
          <strong>{money(pipeline)}</strong>
          <small>all open + closed</small>
        </div>
        <div className="stat-card" data-testid="stat-won">
          <header><label>Won revenue</label><span className="stat-icon"><TargetIcon /></span></header>
          <strong>{money(won)}</strong>
          <small>{winRate}% win rate</small>
        </div>
      </section>

      <section className="chart-row">
        <div className="card chart-card">
          <h2>Pipeline growth</h2>
          <p className="card-sub">Cumulative deal value over the last 8 weeks</p>
          <AreaChart deals={deals} />
        </div>
        <div className="card chart-card">
          <h2>Contact mix</h2>
          <p className="card-sub">Breakdown by contact type</p>
          <Donut contacts={contacts} />
        </div>
      </section>

      <section className="card chart-card">
        <h2>Deals by stage</h2>
        <p className="card-sub">Deal count in each pipeline stage</p>
        <StageBars deals={deals} />
      </section>
    </main>
  )
}
