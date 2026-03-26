type Props = {
  nodeId: string | null
  kind: string | null
  label: string | null
  metadata: Record<string, unknown> | null
  connectionCount: number
  onFocusNeighborhood: () => void
  focusActive: boolean
  canFocus: boolean
}

function formatValue(v: unknown): string {
  if (v === null || v === undefined) return '—'
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

export function NodeInspector({
  nodeId,
  kind,
  label,
  metadata,
  connectionCount,
  onFocusNeighborhood,
  focusActive,
  canFocus,
}: Props) {
  if (!nodeId || !kind) {
    return (
      <div className="inspector inspector--empty">
        <p className="inspector__hint">
          Select a node on the graph to inspect metadata and relationships.
        </p>
      </div>
    )
  }

  const entries = metadata ? Object.entries(metadata) : []

  return (
    <div className="inspector">
      <div className="inspector__header">
        <span className="inspector__entity">{kind}</span>
        <span className="inspector__connections">{connectionCount} connections</span>
      </div>
      <div className="inspector__id">{label ?? nodeId}</div>
      <dl className="inspector__dl">
        <dt>Node id</dt>
        <dd className="mono">{nodeId}</dd>
        {entries.slice(0, 24).map(([k, v]) => (
          <div key={k} className="inspector__row">
            <dt>{k}</dt>
            <dd title={formatValue(v)}>{formatValue(v)}</dd>
          </div>
        ))}
        {entries.length > 24 && (
          <p className="inspector__more">+ {entries.length - 24} more fields</p>
        )}
      </dl>
      {canFocus && (
        <button
          type="button"
          className="inspector__btn"
          onClick={onFocusNeighborhood}
        >
          {focusActive ? 'Show full graph' : 'Focus neighborhood (2 hops)'}
        </button>
      )}
    </div>
  )
}
