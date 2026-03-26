import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'

export type EntityNodeData = {
  kind: string
  label: string
  fullLabel?: string
  metadata?: Record<string, unknown>
  dimmed?: boolean
}

export type EntityRFNode = Node<EntityNodeData, 'entity'>

const kindClass = (kind: string) =>
  `entity-node entity-node--${kind.replace(/[^a-zA-Z0-9_-]/g, '_')}`

export function EntityNode({ data, selected }: NodeProps<EntityRFNode>) {
  const dimmed = data.dimmed && !selected
  return (
    <div
      className={`${kindClass(data.kind)}${selected ? ' entity-node--selected' : ''}${dimmed ? ' entity-node--dimmed' : ''}`}
      title={data.fullLabel ?? data.label}
    >
      <Handle type="target" position={Position.Left} />
      <div className="entity-node__kind">{data.kind}</div>
      <div className="entity-node__label">{data.label}</div>
      <Handle type="source" position={Position.Right} />
    </div>
  )
}
