import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function useStores() {
  const [stores, setStores] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('stores')
      .select('*')
      .order('name', { ascending: true })
      .then(({ data, error }) => {
        if (!error) setStores(data)
        setLoading(false)
      })
  }, [])

  async function createStore(name) {
    const { data, error } = await supabase
      .from('stores')
      .insert({ name })
      .select()
      .single()

    if (error) throw error
    setStores(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)))
    return data
  }

  return { stores, loading, createStore }
}
