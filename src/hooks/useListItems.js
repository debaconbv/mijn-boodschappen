import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function useListItems(listId) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!listId) return
    fetchItems()
  }, [listId])

  async function fetchItems() {
    setLoading(true)
    const { data, error } = await supabase
      .from('list_items')
      .select(`
        *,
        items ( id, name, category_id, image_url, notes ),
        stores ( id, name )
      `)
      .eq('list_id', listId)
      .is('deleted_at', null)
      .order('sort_order', { ascending: true })

    if (!error) setItems(data)
    setLoading(false)
  }

  async function toggleCheck(listItemId, currentState) {
    await supabase
      .from('list_items')
      .update({ is_checked: !currentState })
      .eq('id', listItemId)

    setItems(prev =>
      prev.map(i => i.id === listItemId ? { ...i, is_checked: !currentState } : i)
    )
  }

  async function archiveChecked() {
    const checkedIds = items.filter(i => i.is_checked).map(i => i.id)
    if (!checkedIds.length) return

    await supabase
      .from('list_items')
      .update({ deleted_at: new Date().toISOString() })
      .in('id', checkedIds)

    setItems(prev => prev.filter(i => !checkedIds.includes(i.id)))
  }

  async function removeItem(listItemId) {
    await supabase
      .from('list_items')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', listItemId)

    setItems(prev => prev.filter(i => i.id !== listItemId))
  }

  return { items, loading, toggleCheck, archiveChecked, removeItem, refetch: fetchItems }
}
