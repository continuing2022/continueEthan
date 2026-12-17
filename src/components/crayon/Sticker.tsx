import type { PropsWithChildren } from 'react'

export function Sticker({ children }: PropsWithChildren) {
  return <span className="sticker">{children}</span>
}

export function Stickers({ tags }: { tags?: string[] }) {
  return tags?.length ? (
    <div className="stickers">{tags.map(tag => <Sticker key={tag}>{tag}</Sticker>)}</div>
  ) : null
}
