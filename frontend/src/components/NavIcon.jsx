import { Layers, Share2, Lightbulb, PieChart } from 'lucide-react'
import { NAV_ITEMS } from '../lib/config'

/**
 * Renders the navigation icon for a given menu item id, using lucide-react.
 * Uses a PeerDep-safe mapping so adding icons is trivial.
 */
export function NavIcon({ id, size = 20 }) {
  const map = {
    layers: Layers,
    'project-diagram': Share2,
    lightbulb: Lightbulb,
    'chart-pie': PieChart,
  }
  const Icon = map[id] || Layers
  return <Icon size={size} strokeWidth={1.8} />
}

export default NavIcon
