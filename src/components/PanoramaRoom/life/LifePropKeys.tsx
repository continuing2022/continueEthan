import { lifeKeys, type LifePropId } from './params'

export function LifePropKeys({
  disabled = false,
  onTrigger,
}: {
  disabled?: boolean
  onTrigger: (id: LifePropId) => void
}) {
  return (
    <nav className="life-keys" aria-label="房间里可以动手的物件">
      {lifeKeys.map(item => (
        <button
          key={item.id}
          type="button"
          disabled={disabled}
          aria-keyshortcuts={item.key.toUpperCase()}
          title={`${item.hint}（${item.key.toUpperCase()}）`}
          onClick={() => onTrigger(item.id)}
        >
          <span>{item.label}</span>
          <kbd>{item.key.toUpperCase()}</kbd>
        </button>
      ))}
    </nav>
  )
}
