import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function useCategories() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true })
      .then(({ data, error }) => {
        if (!error) setCategories(data)
        setLoading(false)
      })
  }, [])

  async function createCategory(name, icon) {
    const { data, error } = await supabase
      .from('categories')
      .insert({ name, icon })
      .select()
      .single()

    if (error) throw error
    setCategories(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)))
    return data
  }

  return { categories, loading, createCategory }
}
