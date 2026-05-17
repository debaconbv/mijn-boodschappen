import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLists } from '../hooks/useLists'
import styles from './ListsPage.module.css'

export default function ListsPage({ session }) {
  const navigate = useNavigate()
  const { lists, loading, createList, archiveList } = useLists(session.user.id)
  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)
  const [showForm, setShowForm] = useState(false)

  async function handleCreate(e) {
    e.preventDefault()
    if (!newName.trim()) return
    setCreating(true)
    try {
      const list = await createList(newName.trim())
      setNewName('')
      setShowForm(false)
      navigate(`/lijst/${list.id}`)
    } catch (err) {
      alert(err.message)
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2>Mijn lijsten</h2>
        <button onClick={() => setShowForm(s => !s)} className={styles.addBtn}>
          {showForm ? '✕' : '+ Nieuwe lijst'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className={styles.form}>
          <input
            autoFocus
            type="text"
            placeholder="Naam van de lijst"
            value={newName}
            onChange={e => setNewName(e.target.value)}
          />
          <button type="submit" disabled={creating}>
            {creating ? 'Aanmaken…' : 'Aanmaken'}
          </button>
        </form>
      )}

      {loading ? (
        <p className={styles.empty}>Laden…</p>
      ) : lists.length === 0 ? (
        <p className={styles.empty}>Nog geen lijsten. Maak er een aan.</p>
      ) : (
        <ul className={styles.list}>
          {lists.map(list => (
            <li key={list.id} className={styles.item}>
              <button
                className={styles.listName}
                onClick={() => navigate(`/lijst/${list.id}`)}
              >
                <span>{list.name}</span>
                <span className={styles.arrow}>›</span>
              </button>
              <button
                className={styles.archiveBtn}
                onClick={() => {
                  if (confirm(`"${list.name}" archiveren?`)) archiveList(list.id)
                }}
                title="Archiveren"
              >
                ⋯
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
