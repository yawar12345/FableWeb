import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const TYPES = ['Client', 'Prospect', 'Partner', 'Vendor']
const EMPTY = { name: '', email: '', company: '', type: 'Client' }

export default function Contacts() {
  const [contacts, setContacts] = useState([])
  const [form, setForm] = useState(EMPTY)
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
    }
    const { error } = editingId
      ? await supabase.from('contacts').update(row).eq('id', editingId)
      : await supabase.from('contacts').insert(row)
    if (error) {
      setError(error.message)
      return
    }
    setForm(EMPTY)
    setEditingId(null)
    load()
  }

  function startEdit(c) {
    setEditingId(c.id)
    setForm({ name: c.name, email: c.email || '', company: c.company || '', type: c.type || 'Client' })
    setError('')
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(EMPTY)
    setError('')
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
      <h1>Contacts</h1>
      <form className="contact-form" onSubmit={submit} data-testid="contact-form">
        <input placeholder="Name" data-testid="contact-name" value={form.name} onChange={set('name')} />
        <input placeholder="Email" data-testid="contact-email" value={form.email} onChange={set('email')} />
        <input placeholder="Company" data-testid="contact-company" value={form.company} onChange={set('company')} />
        <select data-testid="contact-type" value={form.type} onChange={set('type')}>
          {TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <button type="submit" data-testid="contact-save">
          {editingId ? 'Save changes' : 'Add contact'}
        </button>
        {editingId && (
          <button type="button" data-testid="contact-cancel" onClick={cancelEdit}>
            Cancel
          </button>
        )}
      </form>
      {error && <p className="error" data-testid="contact-error">{error}</p>}
      {loading ? (
        <p className="center-note">Loading…</p>
      ) : contacts.length === 0 ? (
        <p className="center-note" data-testid="contacts-empty">No contacts yet. Add your first client above.</p>
      ) : (
        <table className="contacts-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Company</th>
              <th>Type</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((c) => (
              <tr key={c.id} data-testid="contact-row">
                <td>{c.name}</td>
                <td>{c.email}</td>
                <td>{c.company}</td>
                <td>{c.type}</td>
                <td className="row-actions">
                  <button onClick={() => startEdit(c)} data-testid={`edit-${c.name}`}>Edit</button>
                  <button onClick={() => remove(c.id)} data-testid={`delete-${c.name}`}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}
