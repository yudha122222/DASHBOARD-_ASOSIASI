import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Shirt, Menu, X } from 'lucide-react'
import { NAV_ITEMS } from '../lib/config'
import NavIcon from './NavIcon.jsx'

/**
 * Shared responsive layout: vertical app sidebar + main content area.
 * Implements an Apple-inspired minimal design:
 *  - frosted-glass sidebar on larger screens, bottom sheet on mobile
 *  - active nav item highlighted with a subtle pill indicator
 *  - main content keyed by route so PageTransition animates on navigation
 */
export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false)

  const NavList = ({ onNavigate }) => (
    <nav className="space-y-1">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          onClick={onNavigate}
          end={item.path === '/'}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-pill px-4 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-app-accent text-white shadow-sm'
                : 'text-app-muted hover:bg-black/5 hover:text-app-text'
            }`
          }
        >
          <NavIcon id={item.icon} size={20} />
          {item.label}
        </NavLink>
      ))}
    </nav>
  )

  const Brand = (
    <div className="flex items-center gap-3 px-4 py-4">
      <span className="grid h-10 w-10 place-items-center rounded-pill bg-app-accent text-white">
        <Shirt size={20} strokeWidth={1.8} />
      </span>
      <div className="leading-tight">
        <p className="font-semibold text-app-text">Fashion BI</p>
        <p className="text-xs text-app-muted">Market Basket Analysis</p>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen bg-app-bg">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-black/5 bg-white/60 backdrop-blur-xl md:flex">
        {Brand}
        <div className="flex-1 overflow-y-auto px-3 py-2">
          <NavList />
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-black/5 bg-white/70 px-4 py-3 backdrop-blur-xl md:hidden">
        <button
          aria-label="Open menu"
          onClick={() => setMobileOpen(true)}
          className="grid h-10 w-10 place-items-center rounded-pill text-app-text"
        >
          <Menu size={22} />
        </button>
        <span className="font-semibold">Fashion BI</span>
        <span className="w-10" />
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/40 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-white shadow-card md:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.25 }}
            >
              <div className="flex items-center justify-between pr-4">
                {Brand}
                <button
                  aria-label="Close menu"
                  onClick={() => setMobileOpen(false)}
                  className="grid h-10 w-10 place-items-center rounded-pill text-app-muted"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-2">
                <NavList onNavigate={() => setMobileOpen(false)} />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto px-4 pb-10 pt-20 md:px-8 md:pt-8">
        <Outlet />
      </main>
    </div>
  )
}
