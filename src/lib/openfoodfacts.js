const FIELDS = 'code,product_name,product_name_nl,brands,categories_tags,image_front_thumb_url,image_front_url'

const CAT_NL = {
  'dairies': 'zuivel', 'milks': 'melk', 'plant-based-milks': 'plantaardige melk',
  'beverages': 'dranken', 'waters': 'water', 'fruit-juices': 'fruitsap',
  'sodas': 'frisdrank', 'coffees': 'koffie', 'teas': 'thee',
  'breakfasts': 'ontbijt', 'cereals': 'granen', 'breads': 'brood',
  'biscuits-and-cakes': 'koeken', 'snacks': 'snacks', 'sweet-snacks': 'zoete snacks',
  'chocolates': 'chocolade', 'sweets': 'snoep', 'ice-creams': 'ijs',
  'fruits': 'fruit', 'vegetables': 'groenten', 'meats': 'vlees',
  'fish': 'vis', 'seafood': 'zeevruchten', 'eggs': 'eieren',
  'cheeses': 'kaas', 'yogurts': 'yoghurt', 'butters': 'boter',
  'pastas': 'pasta', 'rices': 'rijst', 'sauces': 'sauzen',
  'spreads': 'beleg', 'jams': 'jam', 'soups': 'soepen',
  'chips-and-fries': 'chips', 'frozen-foods': 'diepvries',
  'canned-foods': 'conserven', 'baby-foods': 'babyvoeding',
  'cleaning-products': 'schoonmaak', 'plant-based-foods': 'plantaardig',
}

function translateCategory(tags = []) {
  // Prefer nl: tag
  const nlTag = tags.find(t => t.startsWith('nl:'))
  if (nlTag) return nlTag.replace('nl:', '').replace(/-/g, ' ')

  // Fall back to en: with translation
  const enTag = tags.find(t => t.startsWith('en:'))
  if (!enTag) return null
  const key = enTag.replace('en:', '')
  return CAT_NL[key] ?? key.replace(/-/g, ' ')
}

function parseProduct(p) {
  const name = p.product_name_nl || p.product_name || ''
  const brand = p.brands?.split(',')[0].trim() ?? ''
  const fullName = brand && !name.toLowerCase().includes(brand.toLowerCase())
    ? `${name} (${brand})`
    : name

  return {
    barcode: p.code ?? null,
    name: fullName.trim(),
    brand: brand || null,
    image_url: p.image_front_url ?? null,
    image_thumb_url: p.image_front_thumb_url ?? null,
    category_hint: translateCategory(p.categories_tags),
  }
}

export async function lookupBarcode(barcode) {
  const res = await fetch(
    `https://world.openfoodfacts.org/api/v2/product/${barcode}?fields=${FIELDS}&lc=nl`
  )
  if (!res.ok) throw new Error('Netwerk fout')
  const json = await res.json()
  if (json.status !== 1 || !json.product) return null
  return parseProduct({ ...json.product, code: barcode })
}

export async function searchProducts(query) {
  if (!query.trim()) return []

  // Split in woorden van minstens 2 tekens
  const words = query.toLowerCase().trim().split(/\s+/).filter(w => w.length >= 2)
  if (words.length === 0) return []

  const params = new URLSearchParams({
    search_terms: query,
    search_simple: '1',
    action: 'process',
    json: '1',
    page_size: '40',
    lc: 'nl',
    fields: FIELDS,
  })

  const res = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?${params}`)
  if (!res.ok) throw new Error('Netwerk fout')
  const json = await res.json()

  return (json.products ?? [])
    .filter(p => {
      const name = (p.product_name_nl || p.product_name || '').toLowerCase()
      if (!name) return false
      // Alle zoekwoorden moeten in de naam voorkomen
      return words.every(w => name.includes(w))
    })
    .map(parseProduct)
    .slice(0, 12)
}
