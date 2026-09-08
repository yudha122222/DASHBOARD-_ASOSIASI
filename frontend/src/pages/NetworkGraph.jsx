import { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'
import { motion } from 'framer-motion'
import { Share2, CircleDot, GitBranch, Link2, Network, RotateCcw, Download } from 'lucide-react'
import PageTransition from '../components/PageTransition.jsx'
import PageHeader from '../components/PageHeader.jsx'
import AnimatedCard from '../components/AnimatedCard.jsx'
import { Spinner, ErrorState, EmptyState } from '../components/StateViews.jsx'
import { fetchRules } from '../api/client.js'

/**
 * Interactive force-directed network graph of product associations.
 * Renders via D3 into a React-owned container ref.
 */
export default function NetworkGraph() {
  const containerRef = useRef(null)
  const svgRef = useRef(null)
  const [allRules, setAllRules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [nodeInfo, setNodeInfo] = useState(null)

  const [minConf, setMinConf] = useState(0.5)
  const [minLift, setMinLift] = useState(1)
  const [maxNodes, setMaxNodes] = useState(20)

  const simulationRef = useRef(null)

  useEffect(() => {
    fetchRules({ confidence: 0.5, liftMin: 1 })
      .then(setAllRules)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!allRules.length) return
    renderGraph()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allRules, minConf, minLift, maxNodes])

  const buildGraphData = (rules) => {
    const nodeMap = new Map()
    const edges = []

    rules.forEach((rule) => {
      rule.antecedents.forEach((p) => {
        if (!nodeMap.has(p)) nodeMap.set(p, { id: p, frequency: 0, connections: [] })
        nodeMap.get(p).frequency += 1
      })
      rule.consequents.forEach((p) => {
        if (!nodeMap.has(p)) nodeMap.set(p, { id: p, frequency: 0, connections: [] })
        nodeMap.get(p).frequency += 1
      })
      rule.antecedents.forEach((s) =>
        rule.consequents.forEach((t) => {
          edges.push({ source: s, target: t, confidence: rule.confidence, lift: rule.lift, support: rule.support })
          nodeMap.get(s).connections.push(t)
          nodeMap.get(t).connections.push(s)
        })
      )
    })

    const nodes = Array.from(nodeMap.values())
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, maxNodes)

    const ids = new Set(nodes.map((n) => n.id))
    const links = edges.filter((e) => ids.has(e.source) && ids.has(e.target))
    return { nodes, links }
  }

  const renderGraph = () => {
    const container = containerRef.current
    if (!container) return
    const width = container.clientWidth
    const height = container.clientHeight

    const filtered = allRules.filter((r) => r.confidence >= minConf && r.lift >= minLift)
    const { nodes, links } = buildGraphData(filtered)

    // Clear previous content
    container.innerHTML = ''

    const svg = d3.select(container).append('svg').attr('width', width).attr('height', height)
    svgRef.current = svg

    const zoom = d3
      .zoom()
      .scaleExtent([0.5, 5])
      .on('zoom', (event) => g.attr('transform', event.transform))
    svg.call(zoom)
    const g = svg.append('g')

    svg
      .append('defs')
      .append('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '-0 -5 10 10')
      .attr('refX', 18)
      .attr('refY', 0)
      .attr('orient', 'auto')
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .append('path')
      .attr('d', 'M 0,-5 L 10,0 L 0,5')
      .attr('fill', '#999')

    const simulation = d3
      .forceSimulation(nodes)
      .force('link', d3.forceLink(links).id((d) => d.id).distance(100))
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(30))
    simulationRef.current = simulation

    const link = g
      .append('g')
      .selectAll('line')
      .data(links)
      .enter()
      .append('line')
      .attr('stroke', '#999')
      .attr('stroke-opacity', 0.6)
      .attr('stroke-width', (d) => Math.min(d.lift * 2, 5))
      .attr('marker-end', 'url(#arrowhead)')

    const node = g
      .append('g')
      .selectAll('g')
      .data(nodes)
      .enter()
      .append('g')
      .call(
        d3
          .drag()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart()
            d.fx = d.x
            d.fy = d.y
          })
          .on('drag', (event, d) => {
            d.fx = event.x
            d.fy = event.y
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0)
            d.fx = null
            d.fy = null
          })
      )

    node
      .append('circle')
      .attr('r', (d) => 5 + Math.sqrt(d.frequency) * 3)
      .attr('fill', (d) => d3.interpolateBlues(Math.min(d.frequency / 10, 1)))
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .on('click', (event, d) => {
        setNodeInfo({
          id: d.id,
          frequency: d.frequency,
          connections: Array.from(new Set(d.connections)),
        })
      })

    node
      .append('text')
      .text((d) => d.id)
      .attr('font-size', '10px')
      .attr('dx', 12)
      .attr('dy', 4)
      .attr('fill', '#333')

    simulation.on('tick', () => {
      link
        .attr('x1', (d) => d.source.x)
        .attr('y1', (d) => d.source.y)
        .attr('x2', (d) => d.target.x)
        .attr('y2', (d) => d.target.y)
      node.attr('transform', (d) => `translate(${d.x},${d.y})`)
    })
  }

  const resetZoom = () => {
    if (svgRef.current && containerRef.current) {
      const svg = svgRef.current
      svg.transition().duration(750).call(d3.zoom().transform, d3.zoomIdentity)
    }
  }

  const exportSvg = () => {
    if (!svgRef.current) return
    const svgNode = svgRef.current.node()
    const blob = new Blob([svgNode.outerHTML], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'network-graph.svg'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <PageTransition>
      <PageHeader
        title="Network Graph"
        subtitle="Visualisasi relasi antar produk berdasarkan association rules"
        actions={
          <>
            <button
              onClick={resetZoom}
              className="control-pill border border-black/10 bg-white text-app-text hover:bg-black/5"
            >
              <RotateCcw size={16} className="mr-2 inline" />
              Reset Zoom
            </button>
            <button
              onClick={exportSvg}
              className="control-pill border border-black/10 bg-white text-app-text hover:bg-black/5"
            >
              <Download size={16} className="mr-2 inline" />
              Export SVG
            </button>
          </>
        }
      />

      {/* Controls */}
      <AnimatedCard className="neu-card mb-6 p-6">
        <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-app-text">
          <Network size={18} className="text-app-accent" />
          Kontrol Graf
        </h3>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-app-muted">
              Min Confidence:{' '}
              <span className="font-semibold text-app-accent">{minConf.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min={0.5}
              max={1}
              step={0.05}
              value={minConf}
              onChange={(e) => setMinConf(parseFloat(e.target.value))}
              className="w-full accent-app-accent"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-app-muted">
              Min Lift: <span className="font-semibold text-app-accent">{minLift.toFixed(1)}</span>
            </label>
            <input
              type="range"
              min={1}
              max={3}
              step={0.1}
              value={minLift}
              onChange={(e) => setMinLift(parseFloat(e.target.value))}
              className="w-full accent-app-accent"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-app-muted">
              Max Nodes: <span className="font-semibold text-app-accent">{maxNodes}</span>
            </label>
            <input
              type="range"
              min={10}
              max={50}
              step={5}
              value={maxNodes}
              onChange={(e) => setMaxNodes(parseInt(e.target.value, 10))}
              className="w-full accent-app-accent"
            />
          </div>
        </div>
      </AnimatedCard>

      {/* Graph */}
      <AnimatedCard className="apple-card mb-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-black/5 px-6 py-4">
          <h3 className="flex items-center gap-2 text-base font-semibold text-app-text">
            <Share2 size={18} className="text-app-accent" />
            Interactive Network Graph
          </h3>
          <span className="text-xs text-app-muted">Drag • Scroll zoom • Klik node</span>
        </div>
        <div className="p-4">
          {loading ? (
            <div className="h-[560px]">
              <Spinner />
            </div>
          ) : error ? (
            <div className="h-[560px]">
              <ErrorState message={error} />
            </div>
          ) : allRules.length === 0 ? (
            <div className="h-[560px]">
              <EmptyState message="Belum ada data" />
            </div>
          ) : (
            <div
              ref={containerRef}
              className="h-[560px] w-full rounded-card bg-app-bg"
              style={{ background: 'linear-gradient(135deg,#f5f5f7 0%,#e8e8ed 100%)' }}
            />
          )}
        </div>
      </AnimatedCard>

      {/* Node info */}
      <motion.div
        layout
        className="apple-card p-6"
        animate={{ opacity: nodeInfo ? 1 : 0.4 }}
      >
        <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-app-text">
          <CircleDot size={18} className="text-app-accent" />
          Informasi Produk Terpilih
        </h3>
        {nodeInfo ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-card bg-app-bg p-4">
              <p className="text-xs uppercase text-app-muted">Produk</p>
              <p className="mt-1 font-semibold">{nodeInfo.id}</p>
            </div>
            <div className="rounded-card bg-app-bg p-4">
              <p className="text-xs uppercase text-app-muted">Frekuensi</p>
              <p className="mt-1 font-semibold">{nodeInfo.frequency}</p>
            </div>
            <div className="rounded-card bg-app-bg p-4">
              <p className="text-xs uppercase text-app-muted">Koneksi</p>
              <p className="mt-1 font-semibold">{nodeInfo.connections.length}</p>
            </div>
            {nodeInfo.connections.length > 0 && (
              <div className="md:col-span-3">
                <p className="mb-2 text-sm text-app-muted">Produk terhubung:</p>
                <div className="flex flex-wrap gap-2">
                  {nodeInfo.connections.slice(0, 10).map((c) => (
                    <span key={c} className="rounded-pill bg-app-bg px-3 py-1 text-sm text-app-text">
                      {c}
                    </span>
                  ))}
                  {nodeInfo.connections.length > 10 && (
                    <span className="text-sm text-app-muted">+{nodeInfo.connections.length - 10} lagi</span>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-app-muted">Klik sebuah node pada graf untuk melihat detail.</p>
        )}
      </motion.div>

      {/* Legend */}
      <AnimatedCard className="apple-card mt-6 p-6" delay={0.05}>
        <h3 className="mb-4 text-base font-semibold text-app-text">Legend</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex items-center gap-3 text-sm text-app-muted">
            <GitBranch size={18} className="text-app-accent" />
            <span>
              Tebal garis = asosiasi kuat (lift &gt; 1.5), tipis = lemah (&le; 1.5)
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm text-app-muted">
            <Link2 size={18} className="text-app-accent" />
            <span>Ukuran node = frekuensi kemunculan dalam rules</span>
          </div>
        </div>
      </AnimatedCard>
    </PageTransition>
  )
}
