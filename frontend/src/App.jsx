import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import BundlingAnalysis from './pages/BundlingAnalysis.jsx'
import NetworkGraph from './pages/NetworkGraph.jsx'
import Recommendations from './pages/Recommendations.jsx'
import Visualizations from './pages/Visualizations.jsx'

/**
 * Root application. Defines the shared layout and page routes.
 * Uses an "AnimatePresence-aware" approach: pages animate on mount
 * via the PageTransition helper inside each page's wrapper.
 */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<BundlingAnalysis />} />
        <Route path="/network" element={<NetworkGraph />} />
        <Route path="/recommend" element={<Recommendations />} />
        <Route path="/visualizations" element={<Visualizations />} />
        <Route path="*" element={<BundlingAnalysis />} />
      </Route>
    </Routes>
  )
}
