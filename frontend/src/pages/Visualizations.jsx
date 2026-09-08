import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import * as d3 from 'd3'
import {
  ScatterChart, Scatter, XAxis, YAxis, ZAxis, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend, CartesianGrid,
} from 'recharts'
import { Flame, CircleDot, Target, ChartScatter, Radar as RadarIcon, Waves } from 'lucide-react'
import PageTransition from '../components/PageTransition.jsx'
import PageHeader from '../components/PageHeader.jsx'
import AnimatedCard from '../components/AnimatedCard.jsx'
import { Spinner, ErrorState, EmptyState } from '../components/StateViews.jsx'
import { fetchRules } from '../api/client.js'

/**
 * Advanced Visualizations: heatmap, chord diagram, bubble, scatter, radar,
 * and sankey diagrams all driven by the association rules API.
 */
export default function Visualizations() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const heatRef = useRef(null)
  const chordRef = useRef(null)
  const sankeyRef = useRef(null)

  useEffect(() => {
    fetchRules({ confidence: 0.6, liftMin: 1 })
      .then((d) => {
        setData(d)
        return d
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!data.length) return
    renderHeatmap()
    renderChord()
    renderSankey()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  // ---------- Heatmap ----------
  const renderHeatmap = () => {
    const el = heatRef.current
    if (!el) return
    const products = new Set()
    data.forEach((r) => {
      r.antecedents.forEach((p) => products.add(p))
      r.consequents.forEach((p) => products.add(p))
    })
    const list = Array.from(products).slice(0, 15)
    const matrix = list.map(() => list.map(() => 0))
    data.forEach((rule) => {
      rule.antecedents.forEach((ant) =>
        rule.consequents.forEach((cons) => {
          const i = list.indexOf(ant)
          const j = list.indexOf(cons)
          if (i >= 0 && j >= 0) matrix[i][j] = Math.max(matrix[i][j], rule.confidence)
        })
      )
    })

    el.innerHTML = ''
    const cell = 40
    const width = list.length * cell + 150
    const height = list.length * cell + 100
    const svg = d3.select(el).append('svg').attr('width', width).attr('height', height)
    const color = d3.scaleSequential(d3.interpolateRdYlGn).domain([0, d3.max(matrix.flat())])

    list.forEach((rowProd, i) =>
      list.forEach((colProd, j) => {
        svg
          .append('rect')
          .attr('x', 100 + j * cell)
          .attr('y', 50 + i * cell)
          .attr('width', cell - 1)
          .attr('height', cell - 1)
          .attr('fill', matrix[i][j] > 0 ? color(matrix[i][j]) : '#f5f5f7')
          .append('title')
          .text(`${rowProd} → ${colProd}: ${matrix[i][j].toFixed(2)}`)
      })
    )

    list.forEach((prod, i) =>
      svg
        .append('text')
        .attr('x', 95)
        .attr('y', 50 + i * cell + cell / 2)
        .attr('text-anchor', 'end')
        .attr('font-size', '10px')
        .attr('fill', '#1d1d1f')
        .text(prod)
    )

    list.forEach((prod, i) =>
      svg
        .append('text')
        .attr('x', 100 + i * cell + cell / 2)
        .attr('y', 40)
        .attr('text-anchor', 'middle')
        .attr('font-size', '10px')
        .attr('transform', `rotate(-45, ${100 + i * cell + cell / 2}, 40)`)
        .attr('fill', '#1d1d1f')
        .text(prod)
    )
  }

  // ---------- Chord ----------
  const renderChord = () => {
    const el = chordRef.current
    if (!el) return
    el.innerHTML = ''
    const width = el.clientWidth || 500
    const height = 400
    const outer = Math.min(width, height) * 0.35

    const freq = {}
    data.forEach((r) => {
      r.antecedents.forEach((p) => (freq[p] = (freq[p] || 0) + 1))
      r.consequents.forEach((p) => (freq[p] = (freq[p] || 0) + 1))
    })
    const top = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([p]) => p)

    const matrix = top.map(() => top.map(() => 0))
    data.forEach((rule) =>
      rule.antecedents.forEach((ant) =>
        rule.consequents.forEach((cons) => {
          const i = top.indexOf(ant)
          const j = top.indexOf(cons)
          if (i >= 0 && j >= 0) matrix[i][j] += rule.lift
        })
      )
    )

    const svg = d3
      .select(el)
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${width / 2}, ${height / 2})`)

    const chord = d3.chord().padAngle(0.05).sortSubgroups(d3.descending)
    const arc = d3.arc().innerRadius(outer - 25).outerRadius(outer)
    const ribbon = d3.ribbon().radius(outer - 25)
    const color = d3.scaleOrdinal(d3.schemeCategory10)
    const chords = chord(matrix)

    svg
      .append('g')
      .selectAll('path')
      .data(chords.groups)
      .enter()
      .append('path')
      .attr('fill', (d, i) => color(i))
      .attr('d', arc)

    svg
      .append('g')
      .selectAll('path')
      .data(chords)
      .enter()
      .append('path')
      .attr('d', ribbon)
      .attr('fill', (d) => color(d.source.index))
      .attr('opacity', 0.7)

    svg
      .append('g')
      .selectAll('text')
      .data(chords.groups)
      .enter()
      .append('text')
      .each((d) => {
        d.angle = (d.startAngle + d.endAngle) / 2
      })
      .attr('dy', '0.35em')
      .attr('transform', (d) =>
        `rotate(${(d.angle * 180) / Math.PI - 90}) translate(${outer + 10}) ${
          d.angle > Math.PI ? 'rotate(180)' : ''
        }`
      )
      .attr('text-anchor', (d) => (d.angle > Math.PI ? 'end' : 'start'))
      .attr('font-size', '10px')
      .attr('fill', '#1d1d1f')
      .text((d, i) => top[i])
  }

  // ---------- Sankey ----------
  const renderSankey = () => {
    const el = sankeyRef.current
    if (!el) return
    el.innerHTML = ''
    const width = el.clientWidth || 800
    const height = 500
    const margin = { top: 20, right: 150, bottom: 20, left: 150 }

    const nodeMap = new Map()
    const links = []
    data.slice(0, 20).forEach((rule) => {
      rule.antecedents.forEach((ant) => {
        if (!nodeMap.has(ant)) nodeMap.set(ant, { id: ant, type: 'source' })
      })
      rule.consequents.forEach((cons) => {
        if (!nodeMap.has(cons)) nodeMap.set(cons, { id: cons, type: 'target' })
      })
      rule.antecedents.forEach((ant) =>
        rule.consequents.forEach((cons) =>
          links.push({ source: ant, target: cons, value: rule.support * 100 })
        )
      )
    })

    const sourceNodes = Array.from(nodeMap.values())
      .filter((n) => data.slice(0, 20).some((r) => r.antecedents.includes(n.id)))
      .slice(0, 10)
    const targetNodes = Array.from(nodeMap.values())
      .filter((n) => data.slice(0, 20).some((r) => r.consequents.includes(n.id)))
      .slice(0, 10)

    const svg = d3.select(el).append('svg').attr('width', width).attr('height', height)
    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left}, ${margin.top})`)
    const innerWidth = width - margin.left - margin.right
    const innerHeight = height - margin.top - margin.bottom
    const nodeH = 30
    const spacing = sourceNodes.length
      ? (innerHeight - sourceNodes.length * nodeH) / (sourceNodes.length + 1)
      : 0

    sourceNodes.forEach((node, i) => {
      node.x = 0
      node.y = spacing + i * (nodeH + spacing)
      node.width = 20
      node.height = nodeH
    })
    targetNodes.forEach((node, i) => {
      node.x = innerWidth - 20
      node.y = spacing + i * (nodeH + spacing)
      node.width = 20
      node.height = nodeH
    })

    const ids = new Set([...sourceNodes, ...targetNodes].map((n) => n.id))
    const visible = links.filter((l) => ids.has(l.source) && ids.has(l.target))
    const linkColor = d3
      .scaleSequential(d3.interpolateBlues)
      .domain([0, d3.max(visible, (l) => l.value) || 0])

    visible.forEach((link) => {
      const source = sourceNodes.find((n) => n.id === link.source)
      const target = targetNodes.find((n) => n.id === link.target)
      if (!source || !target) return
      const srcY = source.y + source.height / 2
      const tgtY = target.y + target.height / 2
      const midX = (source.x + source.width + target.x) / 2
      const path = d3.path()
      path.moveTo(source.x + source.width, srcY)
      path.bezierCurveTo(midX, srcY, midX, tgtY, target.x, tgtY)
      g
        .append('path')
        .attr('d', path.toString())
        .attr('stroke', linkColor(link.value))
        .attr('stroke-width', Math.max(2, link.value / 2))
        .attr('fill', 'none')
        .attr('opacity', 0.5)
        .append('title')
        .text(`${link.source} → ${link.target}: ${link.value.toFixed(1)}%`)
    })

    sourceNodes.forEach((node) => {
      const group = g
        .append('g')
        .attr('transform', `translate(${node.x}, ${node.y})`)
      group
        .append('rect')
        .attr('width', node.width)
        .attr('height', node.height)
        .attr('fill', '#0071e3')
        .attr('rx', 3)
      group
        .append('text')
        .attr('x', -5)
        .attr('y', node.height / 2)
        .attr('text-anchor', 'end')
        .attr('dominant-baseline', 'middle')
        .attr('font-size', '11px')
        .attr('fill', '#1d1d1f')
        .text(node.id)
    })
    targetNodes.forEach((node) => {
      const group = g
        .append('g')
        .attr('transform', `translate(${node.x}, ${node.y})`)
      group
        .append('rect')
        .attr('width', node.width)
        .attr('height', node.height)
        .attr('fill', '#10b981')
        .attr('rx', 3)
      group
        .append('text')
        .attr('x', node.width + 5)
        .attr('y', node.height / 2)
        .attr('dominant-baseline', 'middle')
        .attr('font-size', '11px')
        .attr('fill', '#1d1d1f')
        .text(node.id)
    })

    g.append('text')
      .attr('x', 0)
      .attr('y', -5)
      .attr('font-size', '12px')
      .attr('font-weight', 'bold')
      .attr('fill', '#0071e3')
      .text('Dibeli')
    g.append('text')
      .attr('x', innerWidth - 20)
      .attr('y', -5)
      .attr('text-anchor', 'end')
      .attr('font-size', '12px')
      .attr('font-weight', 'bold')
      .attr('fill', '#10b981')
      .text('Juga Dibeli')
  }

  // ---------- Derived chart data (Recharts) ----------
  const bubbleData = data.slice(0, 50).map((r) => ({
    x: +(r.confidence * 100).toFixed(2),
    y: +r.lift.toFixed(2),
    z: +(r.support * 100).toFixed(2),
  }))

  const scatterData = {
    strong: data.filter((r) => r.lift > 1.5).map((r) => ({
      support: +(r.support * 100).toFixed(2),
      confidence: +(r.confidence * 100).toFixed(2),
    })),
    weak: data.filter((r) => r.lift <= 1.5).map((r) => ({
      support: +(r.support * 100).toFixed(2),
      confidence: +(r.confidence * 100).toFixed(2),
    })),
  }

  const radarData = (() => {
    const top5 = data.slice(0, 5).map((r, i) => ({
      name: `R${i + 1}`,
      confidence: +(r.confidence * 100).toFixed(1),
      lift: +(r.lift * 20).toFixed(1),
      support: +(r.support * 100).toFixed(1),
      antSupport: +(r.antecedent_support * 100).toFixed(1),
      consSupport: +(r.consequent_support * 100).toFixed(1),
    }))
    return top5
  })()

  return (
    <PageTransition>
      <PageHeader
        title="Advanced Visualizations"
        subtitle="Analisis visual komprehensif untuk asosiasi produk"
      />

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} />
      ) : data.length === 0 ? (
        <EmptyState message="Belum ada data" />
      ) : (
        <>
          {/* Heatmap */}
          <AnimatedCard className="apple-card mb-6 overflow-hidden p-6">
            <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-app-text">
              <Flame size={18} className="text-app-accent" />
              Product Association Heatmap (Confidence)
            </h3>
            <div ref={heatRef} className="w-full overflow-auto" style={{ height: 500 }} />
          </AnimatedCard>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Chord */}
            <AnimatedCard className="apple-card p-6">
              <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-app-text">
                <CircleDot size={18} className="text-app-accent" />
                Product Relationship Chord
              </h3>
              <div ref={chordRef} className="w-full" style={{ height: 400 }} />
            </AnimatedCard>

            {/* Bubble */}
            <AnimatedCard className="apple-card p-6" delay={0.05}>
              <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-app-text">
                <Target size={18} className="text-app-accent" />
                Confidence vs Lift Bubble
              </h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                    <XAxis type="number" dataKey="x" name="Confidence (%)" stroke="#6e6e73" tick={{ fontSize: 12 }} />
                    <YAxis type="number" dataKey="y" name="Lift" stroke="#6e6e73" tick={{ fontSize: 12 }} />
                    <ZAxis type="number" dataKey="z" range={[30, 200]} />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                    <Scatter data={bubbleData} fill="#0071e3" fillOpacity={0.5} />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </AnimatedCard>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Scatter */}
            <AnimatedCard className="apple-card p-6">
              <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-app-text">
                <ChartScatter size={18} className="text-app-accent" />
                Support vs Confidence Scatter
              </h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                    <XAxis type="number" dataKey="support" name="Support (%)" stroke="#6e6e73" tick={{ fontSize: 12 }} />
                    <YAxis type="number" dataKey="confidence" name="Confidence (%)" stroke="#6e6e73" tick={{ fontSize: 12 }} />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                    <Legend />
                    <Scatter name="Lift &gt; 1.5" data={scatterData.strong} fill="#22c55e" fillOpacity={0.6} />
                    <Scatter name="Lift &le; 1.5" data={scatterData.weak} fill="#ef4444" fillOpacity={0.6} />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </AnimatedCard>

            {/* Radar */}
            <AnimatedCard className="apple-card p-6" delay={0.05}>
              <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-app-text">
                <RadarIcon size={18} className="text-app-accent" />
                Top Rules Metrics Radar
              </h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#e5e5e5" />
                    <PolarAngleAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <PolarRadiusAxis stroke="#e5e5e5" />
                    <Radar name="Confidence" dataKey="confidence" stroke="#0071e3" fill="#0071e3" fillOpacity={0.3} />
                    <Radar name="Lift*20" dataKey="lift" stroke="#a855f7" fill="#a855f7" fillOpacity={0.3} />
                    <Radar name="Support" dataKey="support" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                    <Legend />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </AnimatedCard>
          </div>

          {/* Sankey */}
          <AnimatedCard className="apple-card mt-6 overflow-hidden p-6">
            <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-app-text">
              <Waves size={18} className="text-app-accent" />
              Product Flow Sankey
            </h3>
            <div ref={sankeyRef} className="w-full overflow-auto" style={{ height: 500 }} />
          </AnimatedCard>
        </>
      )}
    </PageTransition>
  )
}