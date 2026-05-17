import { useState, useRef, useEffect } from 'react'
import { searchProducts } from '../lib/openfoodfacts'
import styles from './OFFSearch.module.css'

export default function OFFSearch({ onSelect }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const debounceRef = useRef(null)

  useEffect(() => {
    if (query.length < 2) {
      setResults([])
      setSearched(false)
      setLoading(false)
      clearTimeout(debounceRef.current)
      return
    }

    // Toon laadstatus direct — vóór debounce
    setLoading(true)

    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await searchProducts(query)
        setResults(res)
        setSearched(true)
      } catch {
        setResults([])
        setSearched(true)
      } finally {
        setLoading(false)
      }
    }, 250)

    return () => clearTimeout(debounceRef.current)
  }, [query])

  return (
    <div className={styles.wrapper}>
      <div className={styles.searchRow}>
        <input
          autoFocus
          type="search"
          placeholder="Zoek product op naam…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          className={styles.input}
        />
      </div>

      {query.length < 2 && (
        <p className={styles.hint}>Typ minstens 2 letters om te zoeken.</p>
      )}

      {query.length >= 2 && loading && (
        <div className={styles.loadingState}>
          <div className={styles.skeleton} />
          <div className={styles.skeleton} />
          <div className={styles.skeleton} />
          <p className={styles.loadingText}>Zoeken naar "{query}"…</p>
        </div>
      )}

      {searched && !loading && results.length === 0 && (
        <p className={styles.hint}>Geen resultaten voor "{query}".</p>
      )}

      {!loading && results.length > 0 && (
        <ul className={styles.list}>
          {results.map((product, i) => (
            <li key={product.barcode ?? i}>
              <button className={styles.item} onClick={() => onSelect(product)}>
                <div className={styles.thumb}>
                  {product.image_thumb_url
                    ? <img src={product.image_thumb_url} alt="" />
                    : <span className={styles.noImg}>🛒</span>
                  }
                </div>
                <div className={styles.info}>
                  <span className={styles.name}>{product.name || '—'}</span>
                  {product.category_hint && (
                    <span className={styles.category}>{product.category_hint}</span>
                  )}
                </div>
                <span className={styles.add}>+</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
