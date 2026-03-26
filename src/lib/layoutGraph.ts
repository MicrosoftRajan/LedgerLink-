import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
} from 'd3-force'
import type { Edge, Node } from '@xyflow/react'

import type { GraphNode, GraphPayload } from '../types/graph'

type SimNode = GraphNode & { x?: number; y?: number; fx?: number | null; fy?: number | null }

const MAX_LABEL = 22

export function truncateLabel(label: string): string {
  if (label.length <= MAX_LABEL) return label
  return `${label.slice(0, MAX_LABEL - 1)}…`
}

export function computeLayout(
  graph: GraphPayload,
  options?: { width?: number; height?: number; iterations?: number },
): { nodes: Node[]; edges: Edge[] } {
  const width = options?.width ?? 1400
  const height = options?.height ?? 900
  const iterations = options?.iterations ?? Math.min(400, 120 + graph.nodes.length)

  const nodeById = new Map<string, SimNode>()
  for (const n of graph.nodes) {
    nodeById.set(n.id, {
      ...n,
      x: (Math.random() - 0.5) * width * 0.6,
      y: (Math.random() - 0.5) * height * 0.6,
    })
  }

  const simNodes = Array.from(nodeById.values())
  const simLinks: { source: SimNode; target: SimNode }[] = []
  for (const l of graph.links) {
    const s = nodeById.get(l.source)
    const t = nodeById.get(l.target)
    if (!s || !t) continue
    simLinks.push({ source: s, target: t })
  }

  const simulation = forceSimulation(simNodes as SimNode[])
    .force(
      'link',
      forceLink(simLinks).distance(38).strength(0.35),
    )
    .force('charge', forceManyBody().strength(-80))
    .force('center', forceCenter(0, 0))
    .force(
      'collide',
      forceCollide<SimNode>().radius((d) =>
        d.kind === 'Product' || d.kind === 'SalesOrderItem' || d.kind === 'DeliveryItem'
          ? 10
          : 16,
      ),
    )
    .alphaDecay(0.022)
    .stop()

  for (let i = 0; i < iterations; i++) simulation.tick()

  const rfNodes: Node[] = simNodes.map((n) => ({
    id: n.id,
    type: 'entity',
    position: { x: n.x ?? 0, y: n.y ?? 0 },
    data: {
      kind: n.kind,
      label: truncateLabel(n.label),
      fullLabel: n.label,
      metadata: n.data,
    },
  }))

  const seenEdge = new Set<string>()
  const rfEdges: Edge[] = []
  for (const l of graph.links) {
    if (!nodeById.has(l.source) || !nodeById.has(l.target)) continue
    const key = `${l.source}|${l.type}|${l.target}`
    if (seenEdge.has(key)) continue
    seenEdge.add(key)
    rfEdges.push({
      id: key,
      source: l.source,
      target: l.target,
      label: l.type,
      data: { relation: l.type },
    })
  }

  return { nodes: rfNodes, edges: rfEdges }
}
