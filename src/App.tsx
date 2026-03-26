import { useCallback, useEffect, useMemo, useState } from 'react'

import { ChatSidebar, type ChatMessage } from './components/ChatSidebar'
import { GraphPanel } from './components/GraphPanel'
import { NodeInspector } from './components/NodeInspector'
import { countEdgesForNode } from './lib/graphStats'
import type { GraphPayload } from './types/graph'

import './App.css'

const welcome: ChatMessage[] = [
  {
    id: 'welcome',
    role: 'assistant',
    text: 'Hi! I can help you analyze the Order to Cash process. Click a node to inspect metadata and connections, or use Focus neighborhood to expand a two-hop subgraph.',
  },
]

function findOutgoingTargets(
  graph: GraphPayload,
  sourceId: string,
  edgeType: string,
): string[] {
  return graph.links
    .filter((l) => l.source === sourceId && l.type === edgeType)
    .map((l) => l.target)
}

function findIncomingSources(
  graph: GraphPayload,
  targetId: string,
  edgeType: string,
): string[] {
  return graph.links
    .filter((l) => l.target === targetId && l.type === edgeType)
    .map((l) => l.source)
}

function firstLabel(graph: GraphPayload, nodeId: string | undefined): string {
  if (!nodeId) return 'Not found'
  const n = graph.nodes.find((x) => x.id === nodeId)
  return n?.label ?? nodeId
}

export default function App() {
  const [fullGraph, setFullGraph] = useState<GraphPayload | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [focusRootId, setFocusRootId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>(welcome)

  useEffect(() => {
    fetch('/o2c-graph.json')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<GraphPayload>
      })
      .then(setFullGraph)
      .catch((e: unknown) =>
        setLoadError(e instanceof Error ? e.message : String(e)),
      )
  }, [])

  const selectedMeta = useMemo(() => {
    if (!selectedNodeId || !fullGraph) return null
    return fullGraph.nodes.find((n) => n.id === selectedNodeId) ?? null
  }, [selectedNodeId, fullGraph])

  const connectionCount = useMemo(() => {
    if (!selectedNodeId || !fullGraph) return 0
    return countEdgesForNode(selectedNodeId, fullGraph.links)
  }, [selectedNodeId, fullGraph])

  const onSelectNode = useCallback((id: string | null) => {
    setSelectedNodeId(id)
  }, [])

  const toggleFocus = useCallback(() => {
    if (focusRootId) setFocusRootId(null)
    else if (selectedNodeId) setFocusRootId(selectedNodeId)
  }, [focusRootId, selectedNodeId])

  const onChatSend = useCallback(
    (text: string) => {
      const uid = () => crypto.randomUUID()
      setMessages((m) => [...m, { id: uid(), role: 'user', text }])
      const lower = text.toLowerCase()

      if (!fullGraph) {
        setMessages((m) => [
          ...m,
          {
            id: uid(),
            role: 'assistant',
            text: 'Graph is still loading. Please try again in a moment.',
          },
        ])
        return
      }

      const traceMatch = lower.match(
        /trace\s+(?:billing\s+document|invoice)\s+([a-z0-9_-]+)/i,
      )

      if (traceMatch) {
        const rawId = traceMatch[1]
        const billingNodeId = `BILL:${rawId}`
        const billingExists = fullGraph.nodes.some((n) => n.id === billingNodeId)

        if (!billingExists) {
          setMessages((m) => [
            ...m,
            {
              id: uid(),
              role: 'assistant',
              text: `I could not find billing document ${rawId} in the loaded graph.`,
            },
          ])
          return
        }

        const deliveryIds = findIncomingSources(fullGraph, billingNodeId, 'BILLED_AS')
        const deliveryId = deliveryIds[0]
        const salesOrderIds = deliveryId
          ? findIncomingSources(fullGraph, deliveryId, 'FULFILLED_BY')
          : []
        const salesOrderId = salesOrderIds[0]

        const jeIds = findOutgoingTargets(fullGraph, billingNodeId, 'POSTED_TO_AR')
        const jeId = jeIds[0]
        const paymentIds = jeId ? findIncomingSources(fullGraph, jeId, 'CLEARS') : []

        setSelectedNodeId(billingNodeId)
        setFocusRootId(billingNodeId)

        const answer = [
          `Trace for billing document ${rawId}:`,
          `- Sales Order: ${firstLabel(fullGraph, salesOrderId)}`,
          `- Delivery: ${firstLabel(fullGraph, deliveryId)}`,
          `- Billing: ${firstLabel(fullGraph, billingNodeId)}`,
          `- Journal Entry: ${firstLabel(fullGraph, jeId)}`,
          `- Payments linked: ${paymentIds.length}`,
        ].join('\n')

        setMessages((m) => [...m, { id: uid(), role: 'assistant', text: answer }])
        return
      }

      let answer =
        'Try: "Trace billing document 90504248". I will return Sales Order -> Delivery -> Billing -> Journal Entry and highlight the billing node.'
      if (
        /^(what|who|how|why)\s+(is|are|do|does)/i.test(text.trim()) &&
        !/order|delivery|bill|payment|invoice|sales|customer|product|journal/i.test(
          lower,
        )
      ) {
        answer =
          'This system is designed to answer questions related to the provided dataset only.'
      }
      setMessages((m) => [...m, { id: uid(), role: 'assistant', text: answer }])
    },
    [fullGraph],
  )

  if (loadError) {
    return (
      <div className="app app--error">
        <p>Could not load graph data: {loadError}</p>
        <p className="muted">
          Run{' '}
          <code className="mono">
            python scripts/o2c_build_graph.py --out-dir frontend/public
          </code>{' '}
          to generate <code className="mono">o2c-graph.json</code>.
        </p>
      </div>
    )
  }

  if (!fullGraph) {
    return (
      <div className="app app--loading">
        <p>Loading graph…</p>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="app__top">
        <h1 className="app__title">Order-to-Cash context graph</h1>
        <div className="app__actions">
          <span className="app__badge">React Flow</span>
        </div>
      </header>
      <main className="app__main">
        <section className="app__graph" aria-label="Graph visualization">
          <GraphPanel
            fullGraph={fullGraph}
            selectedNodeId={selectedNodeId}
            onSelectNode={onSelectNode}
            focusRootId={focusRootId}
            onFocusRootChange={setFocusRootId}
          />
        </section>
        <aside className="app__side">
          <NodeInspector
            nodeId={selectedMeta?.id ?? null}
            kind={selectedMeta?.kind ?? null}
            label={selectedMeta?.label ?? null}
            metadata={selectedMeta?.data ?? null}
            connectionCount={connectionCount}
            onFocusNeighborhood={toggleFocus}
            focusActive={Boolean(focusRootId)}
            canFocus={Boolean(selectedNodeId)}
          />
          <ChatSidebar
            messages={messages}
            onSend={onChatSend}
            status="Dodge AI is awaiting instructions."
          />
        </aside>
      </main>
    </div>
  )
}
