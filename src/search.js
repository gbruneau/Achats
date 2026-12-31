import { lang } from '@/i18n'

// Forgiving search for product names: capitals, accents, ligatures,
// apostrophes and hyphens don't matter (in any script: Chinese, Arabic,
// Devanagari and Bengali letters are kept), so "era" finds "Sirop d'érable" and
// "oeuf" finds "Œufs".

/** Lowercase, without accents or punctuation: "Sirop d’Érable" → "sirop d erable". */
export function fold(text) {
  return String(text)
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    // Arabic short vowels and tatweel are optional.
    .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()
}

/**
 * How well a name matches a search, or 0 for no match. Every word typed must
 * appear in the name. Names starting with the search come first, then names
 * with a word starting with it, then the rest.
 */
export function matchScore(name, query) {
  const q = fold(query)
  if (!q) return 0
  const n = fold(name)
  if (!q.split(' ').every((word) => n.includes(word))) return 0
  if (n.startsWith(q)) return 3
  if ((' ' + n).includes(' ' + q)) return 2
  return 1
}

const collators = {}
/** Alphabetical order in the interface language. */
export const collator = () => (collators[lang.value] ??= new Intl.Collator(lang.value, { sensitivity: 'base', numeric: true }))

/** The products matching a search, best first, then alphabetical. */
export function searchProducts(products, query, limit = Infinity) {
  return products
    .map((product) => ({ product, score: matchScore(product.name, query) }))
    .filter((m) => m.score)
    .sort((a, b) => b.score - a.score || collator().compare(a.product.name, b.product.name))
    .slice(0, limit)
    .map((m) => m.product)
}
