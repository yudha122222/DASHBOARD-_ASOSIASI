/**
 * Global UI configuration and shared constants for the Fashion BI dashboard.
 */

// Single source of truth for API base. In production the SPA is served from
// Flask and API paths are relative. In dev, Vite proxies /api to Flask.
export const API_BASE = ''

export const NAV_ITEMS = [
  { path: '/', label: 'Bundling Analysis', icon: 'layers' },
  { path: '/network', label: 'Network Graph', icon: 'project-diagram' },
  { path: '/recommend', label: 'Recommendations', icon: 'lightbulb' },
  { path: '/visualizations', label: 'Advanced Viz', icon: 'chart-pie' },
]

// Default filter values shared across pages.
export const DEFAULT_FILTERS = {
  confidence: 0.7,
  liftMin: 1,
}
