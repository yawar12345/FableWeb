import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

export const STAGES = ['Lead', 'Contacted', 'Proposal', 'Won', 'Lost']

export default function Deals() {
  const [deals, setDeals] = useState([])
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    const { data, error } = await supabase
      .from('deals')
      .select('*')
      .order('created_at', { ascending: true })
    if (error) setError(error.message)
    else setDeals(data)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  async function addDeal(e) {
    e.preventDefault()
    setError('')
    if (!name.trim()) {
      setError('Deal name is required.')
      return
    }
    const { error } = await supabase.from('deals').insert({ name: name.trim(), stage: 'Lead' })
    if (error) setError(error.message)
    else {
      setName('')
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
      <h1>Deals</h1>
      <form className="deal-form" onSubmit={addDeal}>
        <input
          placeholder="New deal name"
          data-testid="deal-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" data-testid="deal-add">Add deal</button>
      </form>
      {error && <p className="error" data-testid="deal-error">{error}</p>}
      {loading ? (
        <p className="center-note">Loading…</p>
      ) : (
        <div className="board">
          {STAGES.map((stage) => {
            const cards = deals.filter((d) => d.stage === stage)
            return (
              <section
                key={stage}
                className="column"
                data-testid={`column-${stage}`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => onDrop(e, stage)}
              >
                <h2>
                  {stage} <span className="count">{cards.length}</span>
                </h2>
                {cards.map((d) => (
                  <article
                    key={d.id}
                    className="card"
                    data-testid="deal-card"
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', d.id)}
                  >
                    <span>{d.name}</span>
                    <button
                      className="card-delete"
                      aria-label={`Delete ${d.name}`}
                      onClick={() => removeDeal(d.id)}
                    >
                      ×
                    </button>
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
