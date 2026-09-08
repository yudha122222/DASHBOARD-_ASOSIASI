import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { Activity, Percent, TrendingUp, Filter, Download, RefreshCw } from 'lucide-react'
import PageTransition from '../components/PageTransition.jsx'
import PageHeader from '../components/PageHeader.jsx'
import AnimatedCard from '../components/AnimatedCard.jsx'
import StatCard from '../components/StatCard.jsx'
import { Spinner, ErrorState, EmptyState } from '../components/StateViews.jsx'
import { fetchRules, fetchStats } from '../api/client.js'

/**
 * Bundling Analysis dashboard: association rules with filters,
 * stats cards, a data table, and confidence/lift charts.
 */
export default function BundlingAnalysis() {
  const [rules, setRules] = useState([])
  const [stats, setStats] = useState(null)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [confidence, setConfidence] = useState(0.7)
  const [product, setProduct] = useState('')
  const [liftOnly, setLiftOnly] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [rulesData, statsData] = await Promise.all([
        fetchRules({ confidence, product, liftMin: liftOnly ? 1 : 0 }),
        fetchStats(),
      ])
      setRules(rulesData)
      setStats(statsData)

      // Build product option list from returned rules
      const seen = new Set()
      rulesData.forEach((r) => {
        ;[...r.antecedents, ...r.consequents].forEach((p) => seen.add(p))
      })
      setProducts(Array.from(seen).sort())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const exportCsv = () => {
    if (!rules.length) return
    const header = ['Antecedent', 'Consequent', 'Support', 'Confidence', 'Lift']
    const rows = rules.map((r) => [
      r.antecedents.join('+'),
      r.consequents.join('+'),
      r.support,
      r.confidence,
      r.lift,
    ])
    const csv = [header, ...rows].map((row) => row.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'association_rules.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const chartData = useMemo(() => {
    return rules.slice(0, 10).map((r, i) => ({
      name: `R${i + 1}`,
      confidence: +(r.confidence * 100).toFixed(1),
      lift: +r.lift.toFixed(2),
    }))
  }, [rules])

  return (
    <PageTransition>
      <PageHeader
        title="Bundling Analysis"
        subtitle="Analisis pola pembelian produk fashion"
        actions={
          <>
            <button
              onClick={exportCsv}
              disabled={!rules.length}
              className="control-pill border border-black/10 bg-white text-app-text hover:bg-black/5 disabled:opacity-50"
            >
              <Download size={16} className="mr-2 inline" />
              Export CSV
            </button>
            <button
              onClick={load}
              className="control-pill bg-app-accent text-white hover:bg-app-accentHover"
            >
              <RefreshCw size={16} className="mr-2 inline" />
              Refresh
            </button>
          </>
        }
      />

      {/* Stats */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Rules" value={stats ? stats.total_rules : '-'} icon={<Activity size={20} />} delay={0} />
        <StatCard
          title="Avg Confidence"
          value={stats ? `${(stats.avg_confidence * 100).toFixed(1)}%` : '-'}
          icon={<Percent size={20} />}
          delay={0.05}
        />
        <StatCard
          title="Avg Lift"
          value={stats ? stats.avg_lift.toFixed(2) : '-'}
          icon={<TrendingUp size={20} />}
          delay={0.1}
        />
        <StatCard
          title="Tampil (Filter)"
          value={rules.length}
          icon={<Filter size={20} />}
          delay={0.15}
        />
      </div>

      {/* Filters */}
      <AnimatedCard className="neu-card mb-6 p-6">
        <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-app-text">
          <Filter size={18} className="text-app-accent" />
          Filter Kontrol
        </h3>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-app-muted">
              Confidence min:{' '}
              <span className="font-semibold text-app-accent">{confidence.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min={0.5}
              max={1}
              step={0.05}
              value={confidence}
              onChange={(e) => setConfidence(parseFloat(e.target.value))}
              className="w-full accent-app-accent"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-app-muted">Filter Produk</label>
            <select
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              className="w-full rounded-pill border border-black/10 bg-white px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-app-accent/40"
            >
              <option value="">Semua Produk</option>
              {products.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-app-text">
              <input
                type="checkbox"
                checked={liftOnly}
                onChange={(e) => setLiftOnly(e.target.checked)}
                className="h-4 w-4 accent-app-accent"
              />
              Hanya lift &gt; 1
            </label>
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            onClick={load}
            className="control-pill bg-app-accent text-white hover:bg-app-accentHover"
          >
            Terapkan Filter
          </button>
        </div>
      </AnimatedCard>

      {/* Rules table */}
      <AnimatedCard className="apple-card mb-6 overflow-hidden">
        <div className="border-b border-black/5 px-6 py-4">
          <h3 className="text-base font-semibold text-app-text">Association Rules</h3>
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <Spinner />
          ) : error ? (
            <ErrorState message={error} />
          ) : rules.length === 0 ? (
            <EmptyState message="Tidak ada rules dengan filter saat ini" />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-app-bg/60 text-xs uppercase text-app-muted">
                <tr>
                  <th className="px-5 py-3 text-left">Antecedent</th>
                  <th className="px-5 py-3 text-left">Consequent</th>
                  <th className="px-5 py-3 text-center">Support</th>
                  <th className="px-5 py-3 text-center">Confidence</th>
                  <th className="px-5 py-3 text-center">Lift</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {rules.map((r, i) => (
                    <motion.tr
                      key={`${i}-${r.support}-${r.confidence}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="border-t border-black/5 hover:bg-app-bg/50"
                    >
                      <td className="px-5 py-3">
                        <Tags items={r.antecedents} />
                      </td>
                      <td className="px-5 py-3">
                        <Tags items={r.consequents} color="green" />
                      </td>
                      <td className="px-5 py-3 text-center">{(r.support * 100).toFixed(1)}%</td>
                      <td className="px-5 py-3 text-center">{(r.confidence * 100).toFixed(1)}%</td>
                      <td className="px-5 py-3 text-center">
                        <span
                          className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                            r.lift > 1.5
                              ? 'bg-green-100 text-green-700'
                              : r.lift > 1
                              ? 'bg-yellow-100 text-yellow-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {r.lift.toFixed(2)}
                        </span>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          )}
        </div>
      </AnimatedCard>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <AnimatedCard className="apple-card p-6">
          <h3 className="mb-4 text-base font-semibold text-app-text">Confidence Distribution</h3>
          <div className="h-64">
            {chartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#6e6e73" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#6e6e73" />
                  <Tooltip />
                  <Bar dataKey="confidence" name="Confidence (%)" fill="#0071e3" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="Belum ada data" />
            )}
          </div>
        </AnimatedCard>

        <AnimatedCard className="apple-card p-6" delay={0.05}>
          <h3 className="mb-4 text-base font-semibold text-app-text">Lift Distribution</h3>
          <div className="h-64">
            {chartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#6e6e73" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#6e6e73" />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="lift" name="Lift" stroke="#6b46c1" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="Belum ada data" />
            )}
          </div>
        </AnimatedCard>
      </div>
    </PageTransition>
  )
}

function Tags({ items, color = 'blue' }) {
  const palette =
    color === 'green'
      ? 'bg-green-100 text-green-700'
      : 'bg-blue-100 text-blue-700'
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((it) => (
        <span key={it} className={`rounded-pill px-2 py-0.5 text-xs font-medium ${palette}`}>
          {it}
        </span>
      ))}
    </div>
  )
}
