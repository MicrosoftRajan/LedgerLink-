export function countEdgesForNode(
  nodeId: string,
  links: { source: string; target: string }[],
): number {
  let n = 0
  for (const l of links) {
    if (l.source === nodeId || l.target === nodeId) n += 1
  }
  return n
}
