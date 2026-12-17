import type { Entry } from '../content'

export function experienceMetrics({ detail, highlights = [] }: Entry) {
  const summary = highlights.join(' ')
  const nodes = detail.match(/(\d+) 种节点类型/)
  const reduction = detail.match(/下降 ([\d.]+)%/)
  const sizes = summary.match(/从 ([\d.]+) MB 降至 ([\d.]+) MB/)
  const bundle = summary.match(/共享版主包缩小 ([\d.]+)%/)
  return {
    primary: nodes ? { number: nodes[1], label: '种节点类型' }
      : reduction ? { number: reduction[1], label: '沙盒 JS 体积' } : null,
    decrease: Boolean(reduction),
    badge: detail.includes('刷新后续传') ? '刷新续传' : undefined,
    sizes: sizes?.slice(1),
    bundle: bundle?.[1],
  }
}
