import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function useLists(userId) {
  const [lists, setLists] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) return
    fetchLists()
  }, [userId])

  async function fetchLists() {
    setLoading(true)
    const { data, error } = await supabase
      .from('shopping_lists')
      .select('*')
      .eq('is_archived', false)
      .order('created_at', { ascending: false })

    if (!error) setLists(data)
    setLoading(false)
  }

  async function createList(name) {
    const { data, error } = await supabase
      .from('shopping_lists')
      .insert({ name, owner_id: userId })
      .select()
      .single()

    if (error) throw error

    // Owner must also be in list_members
    await supabase.from('list_members').insert({
      list_id: data.id,
      user_id: userId,
      role: 'owner',
    })

    setLists(prev => [data, ...prev])
    return data
  }

  async function archiveList(listId) {
    await supabase
      .from('shopping_lists')
      .update({ is_archived: true })
      .eq('id', listId)

    setLists(prev => prev.filter(l => l.id !== listId))
  }

  return { lists, loading, createList, archiveList, refetch: fetchLists }
}
