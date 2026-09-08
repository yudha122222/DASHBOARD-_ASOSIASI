import { motion } from 'framer-motion'
import AnimatedCard from './AnimatedCard.jsx'

/**
 * Neumorphic statistic card with a title, a large value, and an optional icon.
 */
export default function StatCard({ title, value, icon, delay = 0 }) {
  return (
    <AnimatedCard delay={delay} className="neu-card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-app-muted">
            {title}
          </p>
          <p className="mt-2 text-3xl font-bold text-app-text">{value}</p>
        </div>
        {icon && (
          <motion.span
            className="grid h-11 w-11 place-items-center rounded-pill bg-white text-app-accent shadow-neu-sm"
            whileHover={{ scale: 1.06 }}
          >
            {icon}
          </motion.span>
        )}
      </div>
    </AnimatedCard>
  )
}
