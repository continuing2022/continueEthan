import type { Region } from '../components/Stage/geometry'
import { outside } from '../components/Stage/geometry'
import type { CardId } from '../config/cards'

export type LifeState = 'asleep' | 'waking' | 'awake' | 'dozing'
export type InputSource = 'hover' | 'keyboard' | 'touch'
export type NavState =
  | { kind: 'idle' | 'expanding' | 'expanded' | 'recovering' | 'collapsing' }
  | { kind: 'focusing' | 'focused' | 'navigating'; card: CardId; source: InputSource }

export interface HomeState {
  life: LifeState
  nav: NavState
  hover: Region
  hold: InputSource | null
}

export type HomeEvent =
  | { type: 'activity' | 'rest' | 'release' | 'leaveFocus' | 'leaveScene' | 'close' }
  | { type: 'hover'; region: Region }
  | { type: 'reveal'; source: InputSource }
  | { type: 'focus' | 'activate'; card: CardId; source: InputSource }
  | { type: 'settled'; nav: NavState }
  | { type: 'lifeFinished'; life: 'waking' | 'dozing' }

export const subjectOf = (nav: NavState) => 'card' in nav ? nav.card : null
export const isOpen = (nav: NavState) => nav.kind !== 'idle' && nav.kind !== 'collapsing'
const wake = (life: LifeState) => life === 'asleep' || life === 'dozing' ? 'waking' : life

export function createHomeState(returnFrom: CardId | null): HomeState {
  return { life: returnFrom ? 'awake' : 'asleep', nav: { kind: returnFrom ? 'recovering' : 'idle' }, hover: outside, hold: null }
}

export function homeMachine(state: HomeState, event: HomeEvent): HomeState {
  const { nav, life } = state
  switch (event.type) {
    case 'activity':
      return wake(life) === life ? state : { ...state, life: wake(life) }
    case 'lifeFinished':
      return life === event.life ? { ...state, life: life === 'waking' ? 'awake' : 'asleep' } : state
    case 'rest':
      return !state.hold && !state.hover.inside && nav.kind === 'idle' && life === 'awake'
        ? { ...state, life: 'dozing' } : state
    case 'reveal':
      return { ...state, hold: event.source === 'hover' ? null : event.source, life: wake(life),
        nav: isOpen(nav) && nav.kind !== 'navigating' ? nav : { kind: 'expanding' } }
    case 'hover': {
      const { region } = event
      let next = nav
      if (!state.hold && region.inside && !isOpen(nav)) {
        next = { kind: 'expanding' }
      }
      return { ...state, hover: region, nav: next, life: region.inside ? wake(life) : life }
    }
    case 'focus':
      if (nav.kind === 'navigating') return state
      if (event.source === 'hover' && (!isOpen(nav) || state.hold || subjectOf(nav) === event.card)) return state
      return { ...state, life: wake(life), hold: event.source === 'hover' ? null : event.source,
        nav: { kind: 'focusing', card: event.card, source: event.source } }
    case 'activate':
      if (nav.kind === 'idle') return state
      if (event.source === 'touch' && (subjectOf(nav) !== event.card || state.hold !== 'touch')) {
        return { ...state, hold: 'touch', nav: { kind: 'focusing', source: 'touch', card: event.card } }
      }
      return { ...state, nav: { kind: 'navigating', source: event.source, card: event.card } }
    case 'release':
      return { ...state, hold: null, nav: subjectOf(nav) && nav.kind !== 'navigating' ? { kind: 'recovering' } : nav }
    case 'leaveFocus':
      return !state.hover.card && !state.hold && (nav.kind === 'focused' || nav.kind === 'focusing')
        ? { ...state, nav: { kind: 'recovering' } } : state
    case 'leaveScene':
      if (state.hover.inside || state.hold || nav.kind === 'navigating') return state
      // Fall through to a reversible close from the current composition.
    case 'close':
      return { ...state, hold: null, hover: outside, nav: { kind: nav.kind === 'idle' ? 'idle' : 'collapsing' } }
    case 'settled':
      if (event.nav !== nav) return state
      if (nav.kind === 'expanding' || nav.kind === 'recovering') return { ...state, nav: { kind: 'expanded' } }
      if (nav.kind === 'focusing') return { ...state, nav: { ...nav, kind: 'focused' } }
      if (nav.kind === 'collapsing') return { ...state, nav: { kind: 'idle' } }
      return state
  }
}
