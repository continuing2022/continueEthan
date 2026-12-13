import type { CardId } from '../../config/cards'
import {
  lightingThemes,
  roomZones,
  type LightingMode,
  type TimePeriod,
} from '../../config/roomZones'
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
          <circle cx="28" cy="28" r="25" className="compass-dial__ring" />
          <text x="28" y="10.5" textAnchor="middle" className="compass-dial__cardinal compass-dial__cardinal--n">N</text>
          <text x="46.5" y="30.5" textAnchor="middle" className="compass-dial__cardinal">E</text>
          <text x="28" y="49" textAnchor="middle" className="compass-dial__cardinal">S</text>
          <text x="9.5" y="30.5" textAnchor="middle" className="compass-dial__cardinal">W</text>

          <g transform={`rotate(${yaw} 28 28)`}>
            <path d="M28,28 L17,11 A20,20 0 0,1 39,11 Z" className="compass-dial__cone" />
            <path d="M28,11 L31.2,28 L28,25.5 L24.8,28 Z" className="compass-dial__needle-north" />
            <circle cx="28" cy="28" r="2.8" className="compass-dial__hub" />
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
              data-active={active || undefined}
              aria-pressed={active}
              onClick={() => onSelectZone(zone.id, zone.yaw, zone.pitch)}
              title={zone.hint}
            >
              <span className="compass-zone-btn__bearing">{zone.bearing}</span>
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
        <span>{chatOpen ? '收起对话' : '找他聊聊'}</span>
      </button>
    </nav>
  )
}

function MoodIcon({ kind }: { kind: 'sunrise' | 'sun' | 'moon' }) {
  if (kind === 'sunrise') {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M17 18a5 5 0 0 0-10 0" />
        <line x1="12" y1="3" x2="12" y2="9" />
        <line x1="4.22" y1="10.22" x2="5.64" y2="11.64" />
        <line x1="19.78" y1="10.22" x2="18.36" y2="11.64" />
        <line x1="2" y1="18" x2="22" y2="18" />
      </svg>
    )
  }
  if (kind === 'sun') {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="4.5" />
        <line x1="12" y1="2" x2="12" y2="4.5" />
        <line x1="12" y1="19.5" x2="12" y2="22" />
        <line x1="4.93" y1="4.93" x2="6.7" y2="6.7" />
        <line x1="17.3" y1="17.3" x2="19.07" y2="19.07" />
        <line x1="2" y1="12" x2="4.5" y2="12" />
        <line x1="19.5" y1="12" x2="22" y2="12" />
      </svg>
    )
  }
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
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
    { value: 'auto', label: '跟随时间' },
    { value: 'morning', label: '清晨' },
    { value: 'afternoon', label: '午后' },
    { value: 'night', label: '夜晚' },
  ]

  return (
    <div className="ambient-bar">
      {showLighting && (
        <div className="ambient-lighting" role="group" aria-label="房间时间光影氛围">
          <span className="ambient-lighting__current" title={`当前光影：${theme.label} (${theme.timeRange})`}>
            <MoodIcon kind={theme.badgeIcon} />
            <strong>{theme.label}</strong>
          </span>
          <div className="ambient-lighting__modes">
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="ambient-mode-btn"
                data-active={mode === opt.value || undefined}
                aria-pressed={mode === opt.value}
                onClick={() => onChangeMode(opt.value)}
              >
                {opt.label}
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
        <svg className="ambient-radio-btn__chime" viewBox="0 0 24 28" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 1V5M4 14C4 2 20 2 20 14Z" fill={radioPlaying ? '#BCE4F1' : 'none'} />
          <path d="M12 14V19M10 19H15V26H10Z" />
          <circle cx="14.5" cy="10" r="1.7" fill="#E95B3C" stroke="none" />
        </svg>
        <span className="ambient-radio-btn__label">风铃</span>
      </button>
    </div>
  )
}
