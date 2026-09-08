import { API_BASE } from '../lib/config'

/**
 * API integration layer for the Fashion BI dashboard.
 * All calls return parsed JSON and throw on non-OK responses.
 * Endpoints mirror the Flask backend (app/api/routes/*).
 */

async function request(path, options) {
  const res = await fetch(`${API_BASE}${path}`, options)
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${path}`)
  }
  return res.json()
}

function queryString(params) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, v)
  })
  const s = qs.toString()
  return s ? `?${s}` : ''
}

/** GET /api/bundling -- association rules with optional filters */
export function fetchRules({ confidence = 0.7, product = '', liftMin = 0 } = {}) {
  return request(`/api/bundling/${queryString({ confidence, product, liftMin })}`)
}

/** GET /api/bundling/stats -- dashboard statistics */
export function fetchStats() {
  return request('/api/bundling/stats')
}

/** GET /api/recommend/products -- unique product list */
export function fetchAllProducts() {
  return request('/api/recommend/products')
}

/** GET /api/recommend/suggest -- recommendations for selected products */
export function fetchSuggestions(products, { min_confidence = 0.7, min_lift = 1.0 } = {}) {
  const path = `/api/recommend/suggest${queryString({
    products: products.join(','),
    min_confidence,
    min_lift,
  })}`
  return request(path)
}

/** GET /api/recommend/similar -- products bought together with a product */
export function fetchSimilar(product) {
  return request(`/api/recommend/similar${queryString({ product })}`)
}
