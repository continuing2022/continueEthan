import type { PropsWithChildren } from 'react'

export function Stamp({ children }: PropsWithChildren) {
  return <span className="stamp">{children}</span>
}
