import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Sparkles, Trash2, ShoppingCart, Tag, TrendingUp, Box } from 'lucide-react'
import PageTransition from '../components/PageTransition.jsx'
import PageHeader from '../components/PageHeader.jsx'
import AnimatedCard from '../components/AnimatedCard.jsx'
import StatCard from '../components/StatCard.jsx'
import { Spinner, ErrorState } from '../components/StateViews.jsx'
import { fetchAllProducts, fetchSuggestions, fetchSimilar } from '../api/client.js'

/**
 * Recommendation Engine: pick products, get association-based suggestions,
 * plus a quick explorer for products frequently bought together.
 */
export default function Recommendations() {
  const [allProducts, setAllProducts] = useState([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(new Set())
  const [exploreProduct, setExploreProduct] = useState('')
  const [similar, setSimilar] = useState([])
  const [recommendations, setRecommendations] = useState([])
  const [recommendCount, setRecommendCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchAllProducts()
      .then((p) => setAllProducts(Array.isArray(p) ? p : []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const toggleProduct = (product) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(product)) next.delete(product)
      else next.add(product)
      return next
    })
  }

  const clearSelection = () => {
    setSelected(new Set())
    setRecommendations([])
  }

  const getRecommendations = async () => {
    if (selected.size === 0) return
    setBusy(true)
    try {
      const res = await fetchSuggestions(Array.from(selected))
      setRecommendations(res)
      setRecommendCount((c) => c + 1)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const onExplore = async (value) => {
    setExploreProduct(value)
    if (!value) {
      setSimilar([])
      return
    }
    try {
      setSimilar(await fetchSimilar(value))
    } catch (e) {
      setError(e.message)
    }
  }

  const visibleProducts = allProducts.filter((p) =>
    p.toLowerCase().includes(search.toLowerCase())
  )

  const avgConfidence = recommendations.length
    ? (recommendations.reduce((s, r) => s + r.confidence, 0) / recommendations.length * 100).toFixed(1)
    : 0

  return (
    <PageTransition>
      <PageHeader
        title="Recommendations"
        subtitle="Saran produk berdasarkan association rules"
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Total Produk" value={allProducts.length} icon={<Box size={20} />} />
        <StatCard title="Rekomendasi Dibuat" value={recommendCount} icon={<TrendingUp size={20} />} delay={0.05} />
        <StatCard title="Avg Confidence" value={`${avgConfidence}%`} icon={<Tag size={20} />} delay={0.1} />
      </div>

      {/* Product picker */}
      <AnimatedCard className="neu-card mb-6 p-6">
        <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-app-text">
          <ShoppingCart size={18} className="text-app-accent" />
          Pilih Produk di Keranjang
        </h3>

        <div className="relative mb-4">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-app-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari produk..."
            className="w-full rounded-pill border border-black/10 bg-white py-2 pl-11 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-app-accent/40"
          />
        </div>

        {loading ? (
          <Spinner />
        ) : error ? (
          <ErrorState message={error} />
        ) : (
          <div
            className="grid max-h-60 grid-cols-2 gap-3 overflow-y-auto rounded-card border border-black/5 bg-white p-3 md:grid-cols-4 lg:grid-cols-6"
          >
            <AnimatePresence>
              {visibleProducts.map((p) => {
                const active = selected.has(p)
                return (
                  <motion.button
                    key={p}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => toggleProduct(p)}
                    className={`rounded-pill px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-app-accent text-white'
                        : 'bg-app-bg text-app-text hover:bg-black/5'
                    }`}
                  >
                    {p}
                  </motion.button>
                )
              })}
            </AnimatePresence>
          </div>
        )}

        {/* Selected chips */}
        <div className="mt-4 flex min-h-[50px] flex-wrap gap-2 rounded-card bg-app-bg p-3">
          {selected.size === 0 ? (
            <span className="text-sm text-app-muted">Belum ada produk dipilih</span>
          ) : (
            Array.from(selected).map((p) => (
              <span
                key={p}
                className="inline-flex items-center gap-2 rounded-pill bg-white px-3 py-1 text-sm font-medium shadow-neu-sm"
              >
                {p}
                <button
                  onClick={() => toggleProduct(p)}
                  className="text-app-muted hover:text-red-500"
                  aria-label={`Hapus ${p}`}
                >
                  ×
                </button>
              </span>
            ))
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={getRecommendations}
            disabled={selected.size === 0 || busy}
            className="control-pill bg-app-accent text-white hover:bg-app-accentHover disabled:opacity-50"
          >
            <Sparkles size={16} className="mr-2 inline" />
            {busy ? 'Memproses...' : 'Dapatkan Rekomendasi'}
          </button>
          <button
            onClick={clearSelection}
            className="control-pill border border-black/10 bg-white text-app-text hover:bg-black/5"
          >
            <Trash2 size={16} className="mr-2 inline" />
            Bersihkan
          </button>
        </div>
      </AnimatedCard>

      {/* Recommendations result */}
      <AnimatePresence>
        {recommendations.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-6"
          >
            <div className="mb-4 flex items-center gap-2 text-app-text">
              <Sparkles size={20} className="text-app-accent" />
              <h3 className="text-lg font-semibold">Produk yang Direkomendasikan</h3>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {recommendations.map((rec, i) => (
                <motion.div
                  key={rec.product}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="apple-card flex flex-col p-5"
                >
                  <div className="mb-3 flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <span className="grid h-8 w-8 place-items-center rounded-pill bg-app-accent text-sm font-bold text-white">
                        {i + 1}
                      </span>
                      <span className="text-base font-semibold">{rec.product}</span>
                    </div>
                    <span
                      className={`rounded-pill px-2 py-0.5 text-xs font-semibold ${
                        rec.confidence > 0.8
                          ? 'bg-green-100 text-green-700'
                          : rec.confidence > 0.7
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {(rec.confidence * 100).toFixed(0)}%
                    </span>
                  </div>

                  <div className="mb-4 space-y-3 text-sm">
                    <div>
                      <div className="mb-1 flex justify-between text-app-muted">
                        <span>Confidence</span>
                        <span className="font-semibold text-app-text">
                          {(rec.confidence * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-pill bg-app-bg">
                        <motion.div
                          className="h-full rounded-pill bg-app-accent"
                          initial={{ width: 0 }}
                          animate={{ width: `${rec.confidence * 100}%` }}
                          transition={{ duration: 0.6 }}
                        />
                      </div>
                    </div>
                    <div className="flex justify-between text-app-muted">
                      <span>Lift</span>
                      <span className="font-semibold text-app-text">{rec.lift.toFixed(2)}x</span>
                    </div>
                    <div className="flex justify-between text-app-muted">
                      <span>Support</span>
                      <span className="font-semibold text-app-text">
                        {(rec.support * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  <div className="mt-auto border-t border-black/5 pt-3">
                    <p className="mb-2 text-xs text-app-muted">Berdasarkan pembelian:</p>
                    <div className="flex flex-wrap gap-1">
                      {rec.based_on.slice(0, 3).map((b) => (
                        <span key={b} className="rounded-pill bg-app-bg px-2 py-0.5 text-xs">
                          {b}
                        </span>
                      ))}
                      {rec.based_on.length > 3 && (
                        <span className="text-xs text-app-muted">+{rec.based_on.length - 3} lagi</span>
                      )}
                    </div>
                    <button
                      onClick={() => toggleProduct(rec.product)}
                      className="mt-4 w-full control-pill border border-app-accent text-app-accent hover:bg-app-accent hover:text-white"
                    >
                      + Tambah ke Pilihan
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Quick explorer */}
      <AnimatedCard className="neu-card p-6" delay={0.05}>
        <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-app-text">
          <Search size={18} className="text-app-accent" />
          Quick Product Explorer
        </h3>
        <select
          value={exploreProduct}
          onChange={(e) => onExplore(e.target.value)}
          className="mb-4 w-full rounded-pill border border-black/10 bg-white px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-app-accent/40"
        >
          <option value="">Pilih produk untuk dijelajahi...</option>
          {allProducts.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        {similar.length > 0 && (
          <div>
            <p className="mb-3 text-sm font-semibold text-app-text">Sering Dibeli Bersamaan:</p>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
              {similar.map((sim) => (
                <motion.div
                  key={sim.product}
                  whileHover={{ scale: 1.03 }}
                  className="rounded-card bg-white p-4 text-center shadow-neu-sm"
                >
                  <p className="mb-2 text-sm font-semibold text-app-text">{sim.product}</p>
                  <div className="mb-3 flex justify-center gap-2 text-xs text-app-muted">
                    <span className="rounded-pill bg-app-bg px-2 py-0.5">{sim.count}x</span>
                    <span className="rounded-pill bg-app-bg px-2 py-0.5">{sim.strength.toFixed(2)}</span>
                  </div>
                  <button
                    onClick={() => toggleProduct(sim.product)}
                    className="w-full rounded-pill bg-app-accent px-2 py-1 text-xs text-white hover:bg-app-accentHover"
                  >
                    Tambah
                  </button>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </AnimatedCard>
    </PageTransition>
  )
}
