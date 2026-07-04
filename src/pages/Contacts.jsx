import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { PlusIcon, PencilIcon, TrashIcon } from '../icons'

const TYPES = ['Client', 'Prospect', 'Partner', 'Vendor']
const EMPTY = { name: '', email: '', company: '', type: 'Client', notes: '', additional_notes: '' }

export default function Contacts() {
  const [contacts, setContacts] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .order('created_at', { ascending: true })
    if (error) setError(error.message)
    else setContacts(data)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  function set(field) {
    return (e) => setForm({ ...form, [field]: e.target.value })
  }

  function openAdd() {
    setEditingId(null)
    setForm(EMPTY)
    setError('')
    setOpen(true)
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) {
      setError('Name is required.')
      return
    }
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) {
      setError('Email address is not valid.')
      return
    }
    const row = {
      name: form.name.trim(),
      email: form.email.trim(),
      company: form.company.trim(),
      type: form.type,
      notes: form.notes.trim(),
      additional_notes: form.additional_notes.trim(),
    }
    const { error } = editingId
      ? await supabase.from('contacts').update(row).eq('id', editingId)
      : await supabase.from('contacts').insert(row)
    if (error) {
      setError(error.message)
      return
    }
    cancelEdit()
    load()
  }

  function startEdit(c) {
    setEditingId(c.id)
    setForm({
      name: c.name,
      email: c.email || '',
      company: c.company || '',
      type: c.type || 'Client',
      notes: c.notes || '',
      additional_notes: c.additional_notes || '',
    })
    setError('')
    setOpen(true)
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(EMPTY)
    setError('')
    setOpen(false)
  }

  async function remove(id) {
    setError('')
    const { error } = await supabase.from('contacts').delete().eq('id', id)
    if (error) setError(error.message)
    else {
      if (editingId === id) cancelEdit()
      load()
    }
  }

  return (
    <main className="page">
      <div className="page-head">
        <h1>Contacts</h1>
        <button className="btn-primary" data-testid="contact-add-toggle" onClick={openAdd}>
          <PlusIcon width={16} height={16} /> Add contact
        </button>
      </div>

      {open && (
        <form className="panel form-panel" onSubmit={submit} data-testid="contact-form">
          <h2>{editingId ? 'Edit contact' : 'New contact'}</h2>
          <div className="form-row">
            <input placeholder="Name" data-testid="contact-name" value={form.name} onChange={set('name')} />
            <input placeholder="Email" data-testid="contact-email" value={form.email} onChange={set('email')} />
            <input placeholder="Company" data-testid="contact-company" value={form.company} onChange={set('company')} />
            <select data-testid="contact-type" value={form.type} onChange={set('type')}>
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <textarea
            className="notes-input"
            placeholder="Notes"
            rows={3}
            data-testid="contact-notes"
            value={form.notes}
            onChange={set('notes')}
          />
          <textarea
            className="notes-input"
            placeholder="Additional Notes"
            rows={3}
            data-testid="contact-additional-notes"
            value={form.additional_notes}
            onChange={set('additional_notes')}
          />
          {error && <p className="error" data-testid="contact-error">{error}</p>}
          <div className="form-actions">
            <button type="submit" className="btn-primary" data-testid="contact-save">
              {editingId ? 'Save changes' : 'Add contact'}
            </button>
            <button type="button" className="btn-ghost" data-testid="contact-cancel" onClick={cancelEdit}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="center-note">Loading…</p>
      ) : contacts.length === 0 ? (
        <p className="center-note" data-testid="contacts-empty">No contacts yet. Add your first client above.</p>
      ) : (
        <div className="panel table-panel">
          <table className="contacts-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Company</th>
                <th>Type</th>
                <th>Notes</th>
                <th>Additional Notes</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c.id} data-testid="contact-row">
                  <td className="cell-name">{c.name}</td>
                  <td>{c.email}</td>
                  <td>{c.company}</td>
                  <td>
                    <span className={`badge badge-${(c.type || 'Client').toLowerCase()}`}>{c.type}</span>
                  </td>
                  <td className="cell-notes">{c.notes}</td>
                  <td className="cell-notes">{c.additional_notes}</td>
                  <td className="row-actions">
                    <button className="icon-btn" onClick={() => startEdit(c)} aria-label="Edit" data-testid={`edit-${c.name}`}>
                      <PencilIcon width={15} height={15} />
                    </button>
                    <button className="icon-btn" onClick={() => remove(c.id)} aria-label="Delete" data-testid={`delete-${c.name}`}>
                      <TrashIcon width={15} height={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
