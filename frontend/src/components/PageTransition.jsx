import { motion } from 'framer-motion'

/**
 * Animated page wrapper using Framer Motion.
 * Provides a subtle fade + slide-up entrance for each routed page.
 *
 * Note: deliberately no `exit` prop. Exit is NOT needed because React Router
 * swaps page components immediately on navigation. Relying on an exit
 * animation inside `AnimatePresence mode="wait"` could block navigation
 * and force the user to refresh the page.
 */
export default function PageTransition({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}
