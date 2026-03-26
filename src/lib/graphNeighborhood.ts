import type { GraphLink, GraphPayload } from '../types/graph'

function buildAdjacency(links: GraphLink[]): Map<string, Set<string>> {
  const adj = new Map<string, Set<string>>()
  for (const l of links) {
    if (!adj.has(l.source)) adj.set(l.source, new Set())
    if (!adj.has(l.target)) adj.set(l.target, new Set())
    adj.get(l.source)!.add(l.target)
    adj.get(l.target)!.add(l.source)
  }
  return adj
}

/** BFS expansion: root + all nodes within `depth` hops (undirected). */
export function neighborhoodIds(
  links: GraphLink[],
  rootId: string,
  depth: number,
): Set<string> {
  const adj = buildAdjacency(links)
  const seen = new Set<string>([rootId])
  let frontier = [rootId]
  for (let d = 0; d < depth; d++) {
    const next: string[] = []
    for (const id of frontier) {
      for (const n of adj.get(id) ?? []) {
        if (!seen.has(n)) {
          seen.add(n)
          next.push(n)
        }
      }
    }
    frontier = next
  }
  return seen
}

function buildAdjacencyFiltered(
  links: GraphLink[],
  allowedTypes: Set<string>,
): Map<string, Set<string>> {
  const adj = new Map<string, Set<string>>()
  for (const l of links) {
    if (!allowedTypes.has(l.type)) continue
    if (!adj.has(l.source)) adj.set(l.source, new Set())
    if (!adj.has(l.target)) adj.set(l.target, new Set())
    adj.get(l.source)!.add(l.target)
    adj.get(l.target)!.add(l.source)
  }
  return adj
}

/**
 * BFS expansion that only traverses edges whose `type` is in `allowedTypes`.
 * Undirected traversal so traces still work even when the "business flow"
 * direction is reversed (e.g. billing -> delivery via incoming edges).
 */
export function neighborhoodIdsFiltered(
  links: GraphLink[],
  rootId: string,
  depth: number,
  allowedTypes: Set<string>,
): Set<string> {
  const adj = buildAdjacencyFiltered(links, allowedTypes)
  const seen = new Set<string>([rootId])
  let frontier = [rootId]
  for (let d = 0; d < depth; d++) {
    const next: string[] = []
    for (const id of frontier) {
      for (const n of adj.get(id) ?? []) {
        if (!seen.has(n)) {
          seen.add(n)
          next.push(n)
        }
      }
    }
    frontier = next
  }
  return seen
}

export function filterGraphByNodes(
  graph: GraphPayload,
  keep: Set<string>,
): GraphPayload {
  const nodes = graph.nodes.filter((n) => keep.has(n.id))
  const nodeSet = new Set(nodes.map((n) => n.id))
  const links = graph.links.filter(
    (l) => nodeSet.has(l.source) && nodeSet.has(l.target),
  )
  return { nodes, links }
}

/**
 * Keep only edges whose `type` is in `allowedTypes`, and keep the nodes that
 * are endpoints of those edges.
 */
export function filterGraphByEdgeTypes(
  graph: GraphPayload,
  allowedTypes: Set<string>,
): GraphPayload {
  const links = graph.links.filter((l) => allowedTypes.has(l.type))
  const nodeIds = new Set<string>()
  for (const l of links) {
    nodeIds.add(l.source)
    nodeIds.add(l.target)
  }
  const nodes = graph.nodes.filter((n) => nodeIds.has(n.id))
  return { nodes, links }
}
