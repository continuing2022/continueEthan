import { lifeKeys, type LifePropId } from './params'

const PROP_ICONS: Record<LifePropId, string> = {
  door: '🚪',
  skate: '🛹',
}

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
          title={`${item.hint}（快捷键 ${item.key.toUpperCase()}）`}
          onClick={() => onTrigger(item.id)}
        >
          <span className="life-keys__icon" aria-hidden="true">{PROP_ICONS[item.id]}</span>
          <span>{item.label}</span>
          <kbd aria-hidden="true">{item.key.toUpperCase()}</kbd>
        </button>
      ))}
    </nav>
  )
}
