export type GraphNode = {
  id: string
  kind: string
  label: string
  data: Record<string, unknown>
}

export type GraphLink = {
  source: string
  target: string
  type: string
  data?: Record<string, unknown>
}

export type GraphPayload = {
  nodes: GraphNode[]
  links: GraphLink[]
}
