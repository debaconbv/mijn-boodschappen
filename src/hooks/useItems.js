import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function useItems(userId) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) return
    fetchItems()
  }, [userId])

  async function fetchItems() {
    setLoading(true)
    const { data, error } = await supabase
      .from('items')
      .select(`
        *,
        categories ( id, name, icon ),
        item_stores ( store_id, is_preferred, stores ( id, name ) )
      `)
      .eq('owner_id', userId)
      .order('name', { ascending: true })

    if (!error) setItems(data)
    setLoading(false)
  }

  async function createItem(fields, storeLinks) {
    const { data, error } = await supabase
      .from('items')
      .insert({ ...fields, owner_id: userId })
      .select()
      .single()

    if (error) throw error

    if (storeLinks.length > 0) {
      await supabase.from('item_stores').insert(
        storeLinks.map(s => ({ item_id: data.id, store_id: s.store_id, is_preferred: s.is_preferred }))
      )
    }

    await fetchItems()
    return data
  }

  async function updateItem(itemId, fields, storeLinks) {
    const { error } = await supabase
      .from('items')
      .update(fields)
      .eq('id', itemId)

    if (error) throw error

    await supabase.from('item_stores').delete().eq('item_id', itemId)

    if (storeLinks.length > 0) {
      await supabase.from('item_stores').insert(
        storeLinks.map(s => ({ item_id: itemId, store_id: s.store_id, is_preferred: s.is_preferred }))
      )
    }

    await fetchItems()
  }

  async function deleteItem(itemId) {
    await supabase.from('items').delete().eq('id', itemId)
    setItems(prev => prev.filter(i => i.id !== itemId))
  }

  return { items, loading, createItem, updateItem, deleteItem, refetch: fetchItems }
}
