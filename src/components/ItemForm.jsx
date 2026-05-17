import { useState, lazy, Suspense } from 'react'
import { useStores } from '../hooks/useStores'
import { useCategories } from '../hooks/useCategories'
import { lookupBarcode } from '../lib/openfoodfacts'
import styles from './ItemForm.module.css'

const BarcodeScanner = lazy(() => import('./BarcodeScanner'))

const PRIORITIES = [
  { value: 'this_week', label: 'Deze week' },
  { value: 'this_month', label: 'Deze maand' },
  { value: 'backlog', label: 'Backlog' },
]

export default function ItemForm({ initial, onSave, onCancel, saving }) {
  const { stores, createStore } = useStores()
  const { categories, createCategory } = useCategories()

  const [name, setName] = useState(initial?.name ?? '')
  const [priority, setPriority] = useState(initial?.priority ?? 'backlog')
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [imageUrl, setImageUrl] = useState(initial?.image_url ?? '')

  const [storeLinks, setStoreLinks] = useState(
    initial?.item_stores?.map(s => ({ store_id: s.store_id, is_preferred: s.is_preferred })) ?? []
  )

  const [newStoreName, setNewStoreName] = useState('')
  const [newCatName, setNewCatName] = useState('')
  const [newCatIcon, setNewCatIcon] = useState('')
  const [showNewStore, setShowNewStore] = useState(false)
  const [showNewCat, setShowNewCat] = useState(false)
  const [showScanner, setShowScanner] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [scanHint, setScanHint] = useState(null) // { barcode, category_hint }

  async function handleBarcode(barcode) {
    setShowScanner(false)
    setScanning(true)
    setScanHint(null)
    try {
      const product = await lookupBarcode(barcode)
      if (!product) {
        setScanHint({ barcode, category_hint: null })
        alert(`Barcode ${barcode} niet gevonden in OpenFoodFacts. Je kunt de naam zelf invullen.`)
      } else {
        setName(product.name)
        if (product.image_url) setImageUrl(product.image_url)
        setScanHint({ barcode, category_hint: product.category_hint })
      }
    } catch (e) {
      alert('Fout bij opzoeken: ' + e.message)
    } finally {
      setScanning(false)
    }
  }

  function toggleStore(storeId) {
    setStoreLinks(prev => {
      const exists = prev.find(s => s.store_id === storeId)
      if (exists) {
        const next = prev.filter(s => s.store_id !== storeId)
        return next.map((s, i) => ({ ...s, is_preferred: i === 0 }))
      }
      return [...prev, { store_id: storeId, is_preferred: prev.length === 0 }]
    })
  }

  function setPreferred(storeId) {
    setStoreLinks(prev => prev.map(s => ({ ...s, is_preferred: s.store_id === storeId })))
  }

  async function handleAddStore() {
    if (!newStoreName.trim()) return
    try {
      const store = await createStore(newStoreName.trim())
      setStoreLinks(prev => [...prev, { store_id: store.id, is_preferred: prev.length === 0 }])
      setNewStoreName('')
      setShowNewStore(false)
    } catch (e) { alert(e.message) }
  }

  async function handleAddCategory() {
    if (!newCatName.trim()) return
    try {
      const cat = await createCategory(newCatName.trim(), newCatIcon.trim() || null)
      setCategoryId(cat.id)
      setNewCatName('')
      setNewCatIcon('')
      setShowNewCat(false)
    } catch (e) { alert(e.message) }
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) return
    onSave(
      {
        name: name.trim(),
        priority,
        category_id: categoryId || null,
        notes: notes.trim() || null,
        image_url: imageUrl || null,
      },
      storeLinks
    )
  }

  return (
    <>
      {showScanner && (
        <Suspense fallback={null}>
          <BarcodeScanner
            onDetected={handleBarcode}
            onClose={() => setShowScanner(false)}
          />
        </Suspense>
      )}

      <form onSubmit={handleSubmit} className={styles.form}>

        {/* Scan button */}
        <button
          type="button"
          className={styles.scanBtn}
          onClick={() => setShowScanner(true)}
          disabled={scanning}
        >
          {scanning ? '🔍 Opzoeken…' : '📷 Scan barcode'}
        </button>

        {scanHint?.category_hint && (
          <p className={styles.scanHint}>
            OpenFoodFacts categorie: <strong>{scanHint.category_hint}</strong>
          </p>
        )}

        {/* Product image preview */}
        {imageUrl && (
          <div className={styles.imagePreview}>
            <img src={imageUrl} alt="Product" />
            <button type="button" className={styles.removeImage} onClick={() => setImageUrl('')}>✕</button>
          </div>
        )}

        {/* Name */}
        <div className={styles.field}>
          <label>Naam *</label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="bijv. Melk"
            required
          />
        </div>

        {/* Priority */}
        <div className={styles.field}>
          <label>Prioriteit</label>
          <div className={styles.priorities}>
            {PRIORITIES.map(p => (
              <button
                key={p.value}
                type="button"
                className={`${styles.priBtn} ${priority === p.value ? styles.priActive : ''}`}
                onClick={() => setPriority(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category */}
        <div className={styles.field}>
          <label>Categorie</label>
          <div className={styles.row}>
            <select value={categoryId} onChange={e => setCategoryId(e.target.value)} className={styles.select}>
              <option value="">— geen —</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.icon ? `${c.icon} ` : ''}{c.name}</option>
              ))}
            </select>
            <button type="button" className={styles.inlineAdd} onClick={() => setShowNewCat(s => !s)}>
              + Nieuw
            </button>
          </div>
          {showNewCat && (
            <div className={styles.inlineForm}>
              <input
                type="text"
                placeholder="Naam categorie"
                value={newCatName}
                onChange={e => setNewCatName(e.target.value)}
              />
              <input
                type="text"
                placeholder="Emoji"
                value={newCatIcon}
                onChange={e => setNewCatIcon(e.target.value)}
                maxLength={2}
                className={styles.emojiInput}
              />
              <button type="button" onClick={handleAddCategory}>Opslaan</button>
            </div>
          )}
        </div>

        {/* Stores */}
        <div className={styles.field}>
          <label>Winkels</label>
          {stores.length === 0 && !showNewStore && (
            <p className={styles.hint}>Nog geen winkels. Voeg er een toe.</p>
          )}
          {stores.map(store => {
            const linked = storeLinks.find(s => s.store_id === store.id)
            return (
              <div key={store.id} className={styles.storeRow}>
                <label className={styles.storeCheck}>
                  <input
                    type="checkbox"
                    checked={!!linked}
                    onChange={() => toggleStore(store.id)}
                  />
                  {store.name}
                </label>
                {linked && storeLinks.length > 1 && (
                  <button
                    type="button"
                    className={`${styles.prefBtn} ${linked.is_preferred ? styles.prefActive : ''}`}
                    onClick={() => setPreferred(store.id)}
                    title="Voorkeur winkel"
                  >
                    {linked.is_preferred ? '★' : '☆'}
                  </button>
                )}
              </div>
            )
          })}
          <button type="button" className={styles.inlineAdd} onClick={() => setShowNewStore(s => !s)}>
            + Nieuwe winkel
          </button>
          {showNewStore && (
            <div className={styles.inlineForm}>
              <input
                type="text"
                placeholder="Naam winkel"
                value={newStoreName}
                onChange={e => setNewStoreName(e.target.value)}
              />
              <button type="button" onClick={handleAddStore}>Opslaan</button>
            </div>
          )}
        </div>

        {/* Notes */}
        <div className={styles.field}>
          <label>Notities</label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Optioneel…"
            rows={2}
          />
        </div>

        <div className={styles.actions}>
          <button type="button" className={styles.cancelBtn} onClick={onCancel}>Annuleren</button>
          <button type="submit" disabled={saving}>
            {saving ? 'Opslaan…' : 'Opslaan'}
          </button>
        </div>
      </form>
    </>
  )
}
