import { useState } from 'react'
import { useItems } from '../hooks/useItems'
import { useLists } from '../hooks/useLists'
import { supabase } from '../lib/supabase'
import ItemForm from '../components/ItemForm'
import OFFSearch from '../components/OFFSearch'
import styles from './LibraryPage.module.css'

const PRIORITY_LABELS = {
  this_week: 'Deze week',
  this_month: 'Deze maand',
  backlog: 'Backlog',
}

const PRIORITY_ORDER = ['this_week', 'this_month', 'backlog']

export default function LibraryPage({ session }) {
  const { items, loading, createItem, updateItem, deleteItem } = useItems(session.user.id)
  const { lists, createList } = useLists(session.user.id)

  const [search, setSearch] = useState('')
  const [filterPriority, setFilterPriority] = useState('all')
  const [editingItem, setEditingItem] = useState(null)
  const [saving, setSaving] = useState(false)

  // Tab: 'library' | 'online'
  const [tab, setTab] = useState('library')

  // Select mode
  const [selectMode, setSelectMode] = useState(false)
  const [selected, setSelected] = useState(new Set())
  const [showListPicker, setShowListPicker] = useState(false)

  const filtered = items.filter(item => {
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase())
    const matchPriority = filterPriority === 'all' || item.priority === filterPriority
    return matchSearch && matchPriority
  })

  const grouped = PRIORITY_ORDER.reduce((acc, p) => {
    const group = filtered.filter(i => i.priority === p)
    if (group.length > 0) acc[p] = group
    return acc
  }, {})

  function toggleSelect(id) {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  function exitSelectMode() {
    setSelectMode(false)
    setSelected(new Set())
  }

  async function handleSave(fields, storeLinks) {
    setSaving(true)
    try {
      if (editingItem === 'new' || editingItem?._prefill) {
        await createItem(fields, storeLinks)
      } else {
        await updateItem(editingItem.id, fields, storeLinks)
      }
      setEditingItem(null)
    } catch (e) {
      alert(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item) {
    if (!confirm(`"${item.name}" definitief verwijderen?`)) return
    await deleteItem(item.id)
  }

  function handleOFFSelect(product) {
    // Pre-fill ItemForm with OpenFoodFacts product data
    setEditingItem({
      _prefill: true,
      name: product.name,
      image_url: product.image_url,
      priority: 'backlog',
      category_id: '',
      notes: null,
      item_stores: [],
      _category_hint: product.category_hint,
    })
  }

  return (
    <div className={styles.page}>
      {/* Tab bar */}
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${tab === 'library' ? styles.tabActive : ''}`}
          onClick={() => { setTab('library'); exitSelectMode() }}
        >
          Mijn bibliotheek
        </button>
        <button
          className={`${styles.tab} ${tab === 'online' ? styles.tabActive : ''}`}
          onClick={() => { setTab('online'); exitSelectMode() }}
        >
          Online zoeken
        </button>
      </div>

      {/* Online zoeken tab */}
      {tab === 'online' && (
        <>
          <OFFSearch onSelect={handleOFFSelect} />
          {editingItem !== null && (
            <Drawer
              title="Toevoegen aan bibliotheek"
              onClose={() => setEditingItem(null)}
            >
              {editingItem._category_hint && (
                <p className={styles.offHint}>
                  OpenFoodFacts categorie: <strong>{editingItem._category_hint}</strong>
                </p>
              )}
              <ItemForm
                initial={editingItem}
                onSave={handleSave}
                onCancel={() => setEditingItem(null)}
                saving={saving}
              />
            </Drawer>
          )}
        </>
      )}

      {/* Bibliotheek tab */}
      {tab === 'library' && <>
      <div className={styles.toolbar}>
        {selectMode ? (
          <>
            <span className={styles.selectCount}>
              {selected.size} geselecteerd
            </span>
            <button className={styles.cancelSelectBtn} onClick={exitSelectMode}>
              Annuleren
            </button>
          </>
        ) : (
          <>
            <input
              type="search"
              placeholder="Zoeken…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className={styles.search}
            />
            <button
              className={styles.selectBtn}
              onClick={() => setSelectMode(true)}
              disabled={items.length === 0}
            >
              Selecteer
            </button>
            <button className={styles.addBtn} onClick={() => setEditingItem('new')}>
              + Item
            </button>
          </>
        )}
      </div>

      {!selectMode && (
        <div className={styles.filters}>
          {['all', ...PRIORITY_ORDER].map(p => (
            <button
              key={p}
              className={`${styles.filterBtn} ${filterPriority === p ? styles.filterActive : ''}`}
              onClick={() => setFilterPriority(p)}
            >
              {p === 'all' ? 'Alles' : PRIORITY_LABELS[p]}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <p className={styles.empty}>Laden…</p>
      ) : filtered.length === 0 ? (
        <p className={styles.empty}>
          {items.length === 0
            ? 'Bibliotheek is leeg. Voeg je eerste item toe.'
            : 'Geen items gevonden.'}
        </p>
      ) : (
        Object.entries(grouped).map(([priority, group]) => (
          <div key={priority} className={styles.group}>
            {!selectMode && <h3 className={styles.groupTitle}>{PRIORITY_LABELS[priority]}</h3>}
            <ul className={styles.list}>
              {group.map(item => (
                <ItemCard
                  key={item.id}
                  item={item}
                  selectMode={selectMode}
                  selected={selected.has(item.id)}
                  onToggleSelect={() => toggleSelect(item.id)}
                  onEdit={() => !selectMode && setEditingItem(item)}
                  onDelete={() => handleDelete(item)}
                />
              ))}
            </ul>
          </div>
        ))
      )}

      {/* Select mode action bar */}
      {selectMode && (
        <div className={styles.actionBar}>
          <button
            className={styles.selectAllBtn}
            onClick={() => {
              if (selected.size === filtered.length) {
                setSelected(new Set())
              } else {
                setSelected(new Set(filtered.map(i => i.id)))
              }
            }}
          >
            {selected.size === filtered.length ? 'Deselecteer alles' : 'Selecteer alles'}
          </button>
          <button
            className={styles.addToListBtn}
            disabled={selected.size === 0}
            onClick={() => setShowListPicker(true)}
          >
            Voeg toe aan lijst ({selected.size})
          </button>
        </div>
      )}

      {editingItem !== null && (
        <Drawer
          title={editingItem === 'new' ? 'Nieuw item' : 'Item bewerken'}
          onClose={() => setEditingItem(null)}
        >
          <ItemForm
            initial={editingItem === 'new' ? null : editingItem}
            onSave={handleSave}
            onCancel={() => setEditingItem(null)}
            saving={saving}
          />
        </Drawer>
      )}

      {showListPicker && (
        <ListPicker
          lists={lists}
          selectedItems={[...selected]}
          userId={session.user.id}
          onCreateList={createList}
          onClose={() => setShowListPicker(false)}
          onDone={() => { setShowListPicker(false); exitSelectMode() }}
        />
      )}
      </>}
    </div>
  )
}

function ItemCard({ item, selectMode, selected, onToggleSelect, onEdit, onDelete }) {
  const preferredStore = item.item_stores?.find(s => s.is_preferred)
  const otherStores = item.item_stores?.filter(s => !s.is_preferred) ?? []

  return (
    <li
      className={`${styles.card} ${selected ? styles.cardSelected : ''}`}
      onClick={selectMode ? onToggleSelect : undefined}
    >
      {selectMode && (
        <div className={styles.checkCircle}>
          {selected && <span className={styles.checkMark}>✓</span>}
        </div>
      )}
      <button
        className={styles.cardBody}
        onClick={selectMode ? onToggleSelect : onEdit}
      >
        <div className={styles.cardMain}>
          <span className={styles.itemName}>
            {item.categories?.icon && <span className={styles.catIcon}>{item.categories.icon}</span>}
            {item.name}
          </span>
          {item.categories && (
            <span className={styles.catLabel}>{item.categories.name}</span>
          )}
        </div>
        <div className={styles.cardMeta}>
          {preferredStore && (
            <span className={styles.storeTag}>★ {preferredStore.stores.name}</span>
          )}
          {otherStores.map(s => (
            <span key={s.store_id} className={styles.storeTag}>{s.stores.name}</span>
          ))}
        </div>
      </button>
      {!selectMode && (
        <button className={styles.deleteBtn} onClick={onDelete} title="Verwijderen">✕</button>
      )}
    </li>
  )
}

function ListPicker({ lists, selectedItems, userId, onCreateList, onClose, onDone }) {
  const [newListName, setNewListName] = useState('')
  const [adding, setAdding] = useState(false)
  const [showNew, setShowNew] = useState(false)

  async function addToList(listId) {
    setAdding(true)
    const rows = selectedItems.map(itemId => ({
      list_id: listId,
      item_id: itemId,
      added_by: userId,
    }))

    const { error } = await supabase
      .from('list_items')
      .upsert(rows, { onConflict: 'list_id,item_id', ignoreDuplicates: true })

    if (error) {
      alert(error.message)
      setAdding(false)
      return
    }
    onDone()
  }

  async function handleCreateAndAdd() {
    if (!newListName.trim()) return
    setAdding(true)
    try {
      const list = await onCreateList(newListName.trim())
      await addToList(list.id)
    } catch (e) {
      alert(e.message)
      setAdding(false)
    }
  }

  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.drawer}>
        <div className={styles.drawerHeader}>
          <h3>Voeg toe aan lijst</h3>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>
        <div className={styles.drawerBody}>
          <p className={styles.pickerHint}>{selectedItems.length} item(s) toevoegen aan:</p>

          {lists.length === 0 && !showNew && (
            <p className={styles.empty}>Nog geen lijsten.</p>
          )}

          <ul className={styles.pickerList}>
            {lists.map(list => (
              <li key={list.id}>
                <button
                  className={styles.pickerItem}
                  onClick={() => addToList(list.id)}
                  disabled={adding}
                >
                  {list.name}
                  <span className={styles.pickerArrow}>›</span>
                </button>
              </li>
            ))}
          </ul>

          {showNew ? (
            <div className={styles.newListForm}>
              <input
                autoFocus
                type="text"
                placeholder="Naam nieuwe lijst"
                value={newListName}
                onChange={e => setNewListName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreateAndAdd()}
              />
              <button onClick={handleCreateAndAdd} disabled={adding || !newListName.trim()}>
                {adding ? 'Aanmaken…' : 'Aanmaken & toevoegen'}
              </button>
            </div>
          ) : (
            <button className={styles.newListBtn} onClick={() => setShowNew(true)}>
              + Nieuwe lijst aanmaken
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function Drawer({ title, onClose, children }) {
  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.drawer}>
        <div className={styles.drawerHeader}>
          <h3>{title}</h3>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>
        <div className={styles.drawerBody}>
          {children}
        </div>
      </div>
    </div>
  )
}
