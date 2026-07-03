import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { PlusIcon, PencilIcon, TrashIcon } from '../icons'

export const STAGES = ['Lead', 'Contacted', 'Proposal', 'Won', 'Lost']
export const STAGE_COLORS = {
  Lead: '#06b6d4',
  Contacted: '#f59e0b',
  Proposal: '#6d5ae8',
  Won: '#22c55e',
  Lost: '#f43f5e',
}

const money = (n) => '$' + Number(n).toLocaleString('en-US')
const EMPTY = { name: '', value: '', contact_id: '' }

export default function Deals() {
  const [deals, setDeals] = useState([])
  const [contacts, setContacts] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    const [d, c] = await Promise.all([
      supabase.from('deals').select('*').order('created_at', { ascending: true }),
      supabase.from('contacts').select('id,name').order('created_at', { ascending: true }),
    ])
    if (d.error || c.error) setError((d.error || c.error).message)
    else {
      setDeals(d.data)
      setContacts(c.data)
    }
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const contactName = (id) => contacts.find((c) => c.id === id)?.name

  function openAdd() {
    setEditingId(null)
    setForm(EMPTY)
    setError('')
    setOpen(true)
  }

  function startEdit(d) {
    setEditingId(d.id)
    setForm({ name: d.name, value: String(d.value ?? 0), contact_id: d.contact_id || '' })
    setError('')
    setOpen(true)
  }

  function close() {
    setEditingId(null)
    setForm(EMPTY)
    setError('')
    setOpen(false)
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) {
      setError('Deal name is required.')
      return
    }
    const value = form.value === '' ? 0 : Number(form.value)
    if (Number.isNaN(value) || value < 0) {
      setError('Deal value must be a positive number.')
      return
    }
    const row = { name: form.name.trim(), value, contact_id: form.contact_id || null }
    const { error } = editingId
      ? await supabase.from('deals').update(row).eq('id', editingId)
      : await supabase.from('deals').insert({ ...row, stage: 'Lead' })
    if (error) setError(error.message)
    else {
      close()
      load()
    }
  }

  async function removeDeal(id) {
    setError('')
    const { error } = await supabase.from('deals').delete().eq('id', id)
    if (error) setError(error.message)
    else load()
  }

  async function moveDeal(id, stage) {
    const deal = deals.find((d) => d.id === id)
    if (!deal || deal.stage === stage) return
    setError('')
    // Persist first; the card only moves once the database confirms.
    const { error } = await supabase.from('deals').update({ stage }).eq('id', id)
    if (error) setError(`Could not move deal: ${error.message}`)
    else setDeals((ds) => ds.map((d) => (d.id === id ? { ...d, stage } : d)))
  }

  function onDrop(e, stage) {
    e.preventDefault()
    const id = e.dataTransfer.getData('text/plain')
    if (id) moveDeal(id, stage)
  }

  return (
    <main className="page page-wide">
      <div className="page-head">
        <h1>Deals</h1>
        <button className="btn-primary" data-testid="deal-add-toggle" onClick={openAdd}>
          <PlusIcon width={16} height={16} /> Add deal
        </button>
      </div>

      {open && (
        <form className="panel form-panel" onSubmit={submit}>
          <h2>{editingId ? 'Edit deal' : 'New deal'}</h2>
          <div className="form-row">
            <input
              placeholder="Deal name"
              data-testid="deal-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <input
              placeholder="Value ($)"
              type="number"
              min="0"
              data-testid="deal-value"
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
            />
            <select
              data-testid="deal-contact"
              value={form.contact_id}
              onChange={(e) => setForm({ ...form, contact_id: e.target.value })}
            >
              <option value="">No contact</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          {error && <p className="error" data-testid="deal-error">{error}</p>}
          <div className="form-actions">
            <button type="submit" className="btn-primary" data-testid="deal-add">
              {editingId ? 'Save changes' : 'Add deal'}
            </button>
            <button type="button" className="btn-ghost" data-testid="deal-cancel" onClick={close}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {!open && error && <p className="error" data-testid="deal-error">{error}</p>}

      {loading ? (
        <p className="center-note">Loading…</p>
      ) : (
        <div className="board">
          {STAGES.map((stage) => {
            const cards = deals.filter((d) => d.stage === stage)
            const total = cards.reduce((s, d) => s + Number(d.value), 0)
            return (
              <section
                key={stage}
                className="column"
                data-testid={`column-${stage}`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => onDrop(e, stage)}
              >
                <header className="column-head" style={{ borderTopColor: STAGE_COLORS[stage] }}>
                  <h2>{stage}</h2>
                  <span className="count">
                    {cards.length} · {money(total)}
                  </span>
                </header>
                {cards.map((d) => (
                  <article
                    key={d.id}
                    className="card deal-card"
                    data-testid="deal-card"
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', d.id)}
                  >
                    <div className="deal-top">
                      <span className="deal-title">{d.name}</span>
                      <span className="deal-actions">
                        <button
                          className="icon-btn"
                          aria-label={`Edit ${d.name}`}
                          onClick={() => startEdit(d)}
                        >
                          <PencilIcon width={14} height={14} />
                        </button>
                        <button
                          className="icon-btn"
                          aria-label={`Delete ${d.name}`}
                          onClick={() => removeDeal(d.id)}
                        >
                          <TrashIcon width={14} height={14} />
                        </button>
                      </span>
                    </div>
                    {contactName(d.contact_id) && <span className="deal-contact">{contactName(d.contact_id)}</span>}
                    <span className="deal-value">{money(d.value)}</span>
                  </article>
                ))}
              </section>
            )
          })}
        </div>
      )}
    </main>
  )
}
