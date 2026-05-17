import { useParams, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useListItems } from '../hooks/useListItems'
import styles from './ListDetailPage.module.css'

export default function ListDetailPage({ session }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { items, loading, toggleCheck, archiveChecked, removeItem } = useListItems(id)
  const [list, setList] = useState(null)
  const [showAddForm, setShowAddForm] = useState(false)

  useEffect(() => {
    supabase
      .from('shopping_lists')
      .select('id, name')
      .eq('id', id)
      .single()
      .then(({ data }) => setList(data))
  }, [id])

  const checked = items.filter(i => i.is_checked)
  const unchecked = items.filter(i => !i.is_checked)

  return (
    <div className={styles.page}>
      <div className={styles.topbar}>
        <button className={styles.back} onClick={() => navigate('/')}>‹ Terug</button>
        <h2 className={styles.title}>{list?.name ?? '…'}</h2>
        <button className={styles.addBtn} onClick={() => setShowAddForm(s => !s)}>
          {showAddForm ? '✕' : '+'}
        </button>
      </div>

      {showAddForm && (
        <AddItemForm
          listId={id}
          userId={session.user.id}
          onAdded={() => { setShowAddForm(false); window.location.reload() }}
        />
      )}

      {loading ? (
        <p className={styles.empty}>Laden…</p>
      ) : items.length === 0 ? (
        <p className={styles.empty}>Lijst is leeg. Voeg items toe via +.</p>
      ) : (
        <>
          <ul className={styles.list}>
            {unchecked.map(item => (
              <ListItem
                key={item.id}
                item={item}
                onToggle={() => toggleCheck(item.id, item.is_checked)}
                onRemove={() => removeItem(item.id)}
              />
            ))}
          </ul>

          {checked.length > 0 && (
            <div className={styles.checkedSection}>
              <div className={styles.checkedHeader}>
                <span>Afgevinkt ({checked.length})</span>
                <button className={styles.archiveAll} onClick={archiveChecked}>
                  Archiveer alles
                </button>
              </div>
              <ul className={styles.list}>
                {checked.map(item => (
                  <ListItem
                    key={item.id}
                    item={item}
                    onToggle={() => toggleCheck(item.id, item.is_checked)}
                    onRemove={() => removeItem(item.id)}
                  />
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function ListItem({ item, onToggle, onRemove }) {
  return (
    <li className={`${styles.item} ${item.is_checked ? styles.checked : ''}`}>
      <button className={styles.checkbox} onClick={onToggle}>
        {item.is_checked ? '✓' : ''}
      </button>
      <div className={styles.itemInfo}>
        <span className={styles.itemName}>{item.items?.name}</span>
        {item.stores && (
          <span className={styles.store}>{item.stores.name}</span>
        )}
        {item.quantity !== 1 && (
          <span className={styles.qty}>{item.quantity} {item.unit ?? 'x'}</span>
        )}
      </div>
      <button className={styles.removeBtn} onClick={onRemove} title="Verwijderen">✕</button>
    </li>
  )
}

function AddItemForm({ listId, userId, onAdded }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [selected, setSelected] = useState(null)
  const [qty, setQty] = useState(1)
  const [unit, setUnit] = useState('')
  const [saving, setSaving] = useState(false)

  async function search(q) {
    setQuery(q)
    setSelected(null)
    if (q.length < 1) { setResults([]); return }

    const { data } = await supabase
      .from('items')
      .select('id, name, notes')
      .eq('owner_id', userId)
      .ilike('name', `%${q}%`)
      .limit(8)

    setResults(data ?? [])
  }

  async function handleAdd(e) {
    e.preventDefault()
    if (!selected) return
    setSaving(true)

    const { error } = await supabase.from('list_items').insert({
      list_id: listId,
      item_id: selected.id,
      quantity: qty,
      unit: unit || null,
      added_by: userId,
    })

    if (error) {
      alert(error.message)
      setSaving(false)
      return
    }
    onAdded()
  }

  return (
    <div className={styles.addForm}>
      <input
        autoFocus
        type="text"
        placeholder="Zoek item uit bibliotheek…"
        value={query}
        onChange={e => search(e.target.value)}
      />

      {results.length > 0 && !selected && (
        <ul className={styles.suggestions}>
          {results.map(r => (
            <li key={r.id}>
              <button onClick={() => { setSelected(r); setQuery(r.name); setResults([]) }}>
                {r.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected && (
        <form onSubmit={handleAdd} className={styles.qtyRow}>
          <input
            type="number"
            min="0.1"
            step="0.1"
            value={qty}
            onChange={e => setQty(e.target.value)}
            className={styles.qtyInput}
          />
          <input
            type="text"
            placeholder="eenheid (kg, stuks…)"
            value={unit}
            onChange={e => setUnit(e.target.value)}
            className={styles.unitInput}
          />
          <button type="submit" disabled={saving}>
            {saving ? '…' : 'Toevoegen'}
          </button>
        </form>
      )}
    </div>
  )
}
