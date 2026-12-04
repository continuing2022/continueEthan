import { identity } from '../../config/site'

export function SiteBrand({ home = false }: { home?: boolean }) {
  const Name = home ? 'h1' : 'p'
  return <Name className="brand__name">{identity.name}</Name>
}
