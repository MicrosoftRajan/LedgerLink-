import {
  useCallback,
  useMemo,
  type MouseEvent,
} from 'react'
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { computeLayout } from '../lib/layoutGraph'
import {
  filterGraphByEdgeTypes,
  filterGraphByNodes,
  neighborhoodIdsFiltered,
} from '../lib/graphNeighborhood'
import type { GraphPayload } from '../types/graph'

import { EntityNode } from './nodes/EntityNode'

import type { NodeTypes } from '@xyflow/react'

const nodeTypes = { entity: EntityNode } satisfies NodeTypes

// Keep the graph readable by showing only the most important O2C flow edges.
// This makes traces easier to see and reduces UI clutter.
const FLOW_EDGE_TYPES = new Set<string>([
  // Order -> Delivery (fulfillment chain)
  'PLACED',
  'FULFILLED_BY',
  // Delivery -> Billing (invoice)
  'BILLED_AS',
  // Billing -> Accounting / AR
  'POSTED_TO_AR',
  // Accounting -> Payment clearing
  'CLEARS',
  'MADE_PAYMENT',
])

type Props = {
  fullGraph: GraphPayload
  selectedNodeId: string | null
  onSelectNode: (id: string | null) => void
  focusRootId: string | null
  onFocusRootChange: (id: string | null) => void
}

type FlowBodyProps = {
  displayedGraph: GraphPayload
  selectedNodeId: string | null
  onSelectNode: (id: string | null) => void
  focusRootId: string | null
  onFocusRootChange: (id: string | null) => void
}

function GraphFlowBody({
  displayedGraph,
  selectedNodeId,
  onSelectNode,
  focusRootId,
  onFocusRootChange,
}: FlowBodyProps) {
  const { fitView } = useReactFlow()

  const layout = useMemo(
    () => computeLayout(displayedGraph),
    [displayedGraph],
  )

  const [nodes, , onNodesChange] = useNodesState<Node>(layout.nodes)
  const [edges, , onEdgesChange] = useEdgesState<Edge>(layout.edges)

  const neighborSet = useMemo(() => {
    if (!selectedNodeId) return null
    const s = new Set<string>()
    for (const l of displayedGraph.links) {
      if (l.source === selectedNodeId) s.add(l.target)
      if (l.target === selectedNodeId) s.add(l.source)
    }
    s.add(selectedNodeId)
    return s
  }, [displayedGraph.links, selectedNodeId])

  const nodesView = useMemo(
    () =>
      nodes.map((n) => ({
        ...n,
        data: {
          ...n.data,
          dimmed: Boolean(
            selectedNodeId && neighborSet && !neighborSet.has(n.id),
          ),
        },
      })),
    [nodes, selectedNodeId, neighborSet],
  )

  const edgesView = useMemo(
    () =>
      edges.map((e) => {
        const active =
          selectedNodeId &&
          (e.source === selectedNodeId || e.target === selectedNodeId)
        return {
          ...e,
          type: 'smoothstep',
          markerEnd: 'arrowclosed',
          label: undefined,
          animated: Boolean(active),
          style: {
            stroke: active ? 'var(--edge-active)' : 'var(--edge-muted)',
            strokeWidth: active ? 2.5 : 1,
            opacity: selectedNodeId && !active ? 0.35 : 1,
          },
        }
      }),
    [edges, selectedNodeId],
  )

  const onInit = useCallback(() => {
    requestAnimationFrame(() => {
      fitView({ padding: 0.15, duration: 400 })
    })
  }, [fitView])

  const onNodeClick = useCallback(
    (_: MouseEvent, node: Node) => {
      onSelectNode(node.id)
    },
    [onSelectNode],
  )

  const onPaneClick = useCallback(() => {
    onSelectNode(null)
  }, [onSelectNode])

  const big = nodes.length > 200

  return (
    <div className="graph-wrap">
      <div className="graph-toolbar">
        <span className="graph-toolbar__stat">
          {displayedGraph.nodes.length} nodes · {displayedGraph.links.length}{' '}
          links
        </span>
        {focusRootId && (
          <button
            type="button"
            className="graph-toolbar__btn"
            onClick={() => onFocusRootChange(null)}
          >
            Reset to full graph
          </button>
        )}
      </div>
      <ReactFlow
        nodes={nodesView}
        edges={edgesView}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        onInit={onInit}
        nodeTypes={nodeTypes}
        minZoom={0.02}
        maxZoom={2}
        onlyRenderVisibleElements={big}
        proOptions={{ hideAttribution: true }}
        fitView
      >
        <Background gap={20} size={1} color="var(--grid-color)" />
        <Controls showInteractive={false} />
        <MiniMap
          nodeStrokeWidth={2}
          zoomable
          pannable
          maskColor="rgba(0,0,0,0.12)"
        />
      </ReactFlow>
    </div>
  )
}

function GraphCanvasInner({
  fullGraph,
  selectedNodeId,
  onSelectNode,
  focusRootId,
  onFocusRootChange,
}: Props) {
  const displayedGraph = useMemo(() => {
    if (!focusRootId) {
      // Base view: keep only flow edges + their endpoints.
      return filterGraphByEdgeTypes(fullGraph, FLOW_EDGE_TYPES)
    }

    // Focus view: expand from root but only traverse flow edges.
    const ids = neighborhoodIdsFiltered(
      fullGraph.links,
      focusRootId,
      3,
      FLOW_EDGE_TYPES,
    )
    const filtered = filterGraphByNodes(fullGraph, ids)
    return {
      ...filtered,
      links: filtered.links.filter((l) => FLOW_EDGE_TYPES.has(l.type)),
    }
  }, [fullGraph, focusRootId])

  const remountKey = `${focusRootId ?? 'full'}|${displayedGraph.nodes.length}|${displayedGraph.links.length}`

  return (
    <GraphFlowBody
      key={remountKey}
      displayedGraph={displayedGraph}
      selectedNodeId={selectedNodeId}
      onSelectNode={onSelectNode}
      focusRootId={focusRootId}
      onFocusRootChange={onFocusRootChange}
    />
  )
}

export function GraphPanel(props: Props) {
  return (
    <ReactFlowProvider>
      <GraphCanvasInner {...props} />
    </ReactFlowProvider>
  )
}
