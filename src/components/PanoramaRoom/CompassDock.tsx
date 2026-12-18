import type { CardId } from '../../config/cards'
import {
  lightingThemes,
  roomZones,
  type LightingMode,
  type TimePeriod,
} from '../../config/roomZones'
import { HudIcon } from './HudIcon'
import { activeZoneAtYaw, wrapAngle } from './panoramaMath'

const COMPACT_ZONE_LABELS: Record<CardId, string> = {
  projects: '项目',
  resume: '简历',
  experience: '经历',
  notes: '笔记',
}

export function CompassDock({
  yaw,
  chatOpen,
  companionAwake,
  onSelectZone,
  onToggleChat,
}: {
  yaw: number
  chatOpen: boolean
  companionAwake: boolean
  onSelectZone: (zoneId: CardId, targetYaw: number, targetPitch: number) => void
  onToggleChat: () => void
}) {
  const activeId = activeZoneAtYaw(yaw)
  const compassDeg = Math.round(wrapAngle(yaw)) % 360

  return (
    <nav className="compass-dock" aria-label="房间四面快捷方位导航">
      <div className="compass-dial" title={`当前朝向 ${compassDeg}°（左右拖拽画面可 360° 环视）`}>
        <svg viewBox="0 0 56 56" className="compass-dial__svg" aria-hidden="true">
          <circle cx="28" cy="28" r="25.5" fill="#fffdf5" stroke="#2b2118" strokeWidth="3" />
          <circle cx="28" cy="28" r="21" fill="none" stroke="#dcac58" strokeDasharray="2 3" strokeWidth="1.6" />
          <g transform={`rotate(${yaw} 28 28)`} stroke="#2b2118" strokeWidth="2" strokeLinejoin="round">
            <path d="M28 28 16 11Q28 3 40 11Z" fill="rgba(255,210,63,.52)" stroke="none" />
            <path d="M28 12 34 28H22Z" fill="#e8382f" />
            <path d="M28 44 34 28H22Z" fill="#7bc6ff" />
            <circle cx="28" cy="28" r="4" fill="#ffd23f" />
          </g>
          <g textAnchor="middle" fill="#2b2118" fontSize="7">
            <text x="28" y="10">N</text><text x="47.5" y="30">E</text>
            <text x="28" y="51">S</text><text x="8.5" y="30">W</text>
          </g>
        </svg>
        <span className="compass-dial__deg">{compassDeg}°</span>
      </div>

      <div className="compass-dock__zones" role="group" aria-label="快速转向目标墙面">
        {roomZones.map((zone) => {
          const active = zone.id === activeId
          return (
            <button
              key={zone.id}
              type="button"
              className="compass-zone-btn"
              data-zone={zone.id}
              data-active={active || undefined}
              aria-pressed={active}
              aria-label={zone.label}
              onClick={() => onSelectZone(zone.id, zone.yaw, zone.pitch)}
              title={zone.hint}
            >
              <span className="compass-zone-btn__bearing">{zone.bearing}</span>
              <HudIcon name={zone.id} className="compass-zone-btn__icon" />
              {active && <HudIcon name="star" className="compass-zone-btn__star" />}
              <span className="compass-zone-btn__label compass-zone-btn__label--full">{zone.shortLabel}</span>
              <span className="compass-zone-btn__label compass-zone-btn__label--compact" aria-hidden="true">
                {COMPACT_ZONE_LABELS[zone.id]}
              </span>
            </button>
          )
        })}
      </div>
      <button
        type="button"
        className="compass-chat-btn"
        data-open={chatOpen || undefined}
        aria-pressed={chatOpen}
        onClick={onToggleChat}
        title="唤醒角落里的小男孩进行互动对话"
      >
        <span className="compass-chat-btn__dot" data-awake={companionAwake || undefined} />
        <HudIcon name="bubble" className="compass-chat-btn__bubble" />
        <span>{chatOpen ? '收起对话' : '找他聊聊!'}</span>
        {!chatOpen && <HudIcon name="sparks" className="compass-chat-btn__sparks" />}
      </button>
    </nav>
  )
}

export function TimeLightingControls({
  mode,
  effectivePeriod,
  radioPlaying,
  showLighting = true,
  onChangeMode,
  onToggleRadio,
}: {
  mode: LightingMode
  effectivePeriod: TimePeriod
  radioPlaying: boolean
  showLighting?: boolean
  onChangeMode: (next: LightingMode) => void
  onToggleRadio: () => void
}) {
  const theme = lightingThemes[effectivePeriod]
  const options: Array<{ value: LightingMode; label: string }> = [
    { value: 'auto', label: '跟随' },
    { value: 'morning', label: '清晨' },
    { value: 'afternoon', label: '午后' },
    { value: 'night', label: '夜晚' },
  ]

  return (
    <div className="ambient-bar">
      {showLighting && (
        <div className="ambient-lighting" role="group" aria-label="房间时间光影氛围">
          <span className="ambient-lighting__current" title={`当前光影：${theme.label} (${theme.timeRange})`}>
            <HudIcon name={effectivePeriod} />
            <strong>{theme.label}</strong>
          </span>
          <div className="ambient-lighting__modes">
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="ambient-mode-btn"
                title={opt.value === 'auto' ? '跟随系统时间' : opt.label}
                data-active={mode === opt.value || undefined}
                aria-pressed={mode === opt.value}
                onClick={() => onChangeMode(opt.value)}
              >
                <HudIcon name={opt.value} />
                {opt.label}
                {mode === opt.value && <HudIcon name="star" className="ambient-mode-btn__star" />}
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        className="ambient-radio-btn"
        data-playing={radioPlaying || undefined}
        aria-pressed={radioPlaying}
        aria-label={radioPlaying ? '关闭风铃' : '开启风铃'}
        onClick={onToggleRadio}
        title="微风和玻璃风铃 · 合上窗帘时声音变轻"
      >
        <span className="ambient-radio-btn__cord" aria-hidden="true" />
        <svg className="ambient-radio-btn__chime" viewBox="0 0 24 32" aria-hidden="true"
          fill="none" stroke="#2b2118" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 1v6" stroke="#e8382f" />
          <path d="M2 15C2 2 22 2 22 15Z" fill={radioPlaying ? '#9ee2fa' : '#e3f5fc'} />
          <path d="M6 11q1-2 4-2" stroke="#fff" />
          <circle cx="15.5" cy="11" r="2.1" fill="#ff6650" stroke="none" />
          <path d="M12 15v4M9 19h7v11H9Z" fill="#ffe169" />
        </svg>
        {radioPlaying && <span className="ambient-radio-btn__badge" aria-hidden="true">♪ ON</span>}
        <span className="ambient-radio-btn__label">风铃</span>
      </button>
    </div>
  )
}
