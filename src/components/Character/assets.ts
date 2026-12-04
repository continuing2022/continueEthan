import { motion } from '../../config/motion'

export type Direction = 'right' | 'down_right' | 'down' | 'down_left' | 'left' | 'up_left' | 'up' | 'up_right'

export const directions: Direction[] = [
  'right', 'down_right', 'down', 'down_left', 'left', 'up_left', 'up', 'up_right',
]

export interface Clip {
  count: number
  peak?: number
  pages: string[]
}

export interface EyeTrack {
  // Frame, screen-left eye x/y, screen-right eye x/y in registered atlas pixels.
  landmarks: [number, number, number, number, number][]
  closedFrames: number[]
}

export interface Timeline {
  width: number
  height: number
  fps: number
  columns: number
  pageSize: number
  clips: Partial<Record<'idle' | 'wake' | Direction, Clip>> & {
    observe?: Clip & { eyes?: EyeTrack; marks: Record<Direction | 'neutral' | 'blink' | 'rest', number> }
  }
}

export const characterAsset = (path: string) => `${import.meta.env.BASE_URL}character/${path}`

interface CachedPage {
  image: HTMLImageElement
  ready: boolean
}

export class FrameLibrary {
  timeline?: Timeline
  private images = new Map<string, CachedPage | null>()

  constructor(private onPageChange: () => void) {}

  async load() {
    const response = await fetch(characterAsset('timeline.json'))
    if (!response.ok) throw new Error('Character timeline is unavailable')
    const timeline: Timeline = await response.json()
    if (![timeline.width, timeline.height, timeline.fps, timeline.columns, timeline.pageSize]
      .every((value) => Number.isInteger(value) && value > 0) || !timeline.clips) {
      throw new Error('Invalid character timeline')
    }
    this.timeline = timeline
  }

  getFrame(clip: Clip, index: number) {
    const timeline = this.timeline
    if (!timeline) return undefined
    const frame = Math.max(0, Math.min(clip.count - 1, index))
    const page = clip.pages[Math.floor(frame / timeline.pageSize)]
    const cached = this.getImage(page)
    if (!cached?.ready) return undefined
    const cell = frame % timeline.pageSize
    return {
      image: cached.image,
      index: frame,
      x: (cell % timeline.columns) * timeline.width,
      y: Math.floor(cell / timeline.columns) * timeline.height,
      width: timeline.width,
      height: timeline.height,
    }
  }

  warm(clip: Clip, ordered = false) {
    if (ordered) {
      clip.pages.forEach((page) => this.getImage(page))
      return
    }
    this.getImage(clip.pages[0])
  }

  isUnavailable(clip: Clip, index = 0) {
    return this.images.get(clip.pages[Math.floor(index / (this.timeline?.pageSize ?? 1))]) === null
  }

  private getImage(path?: string) {
    if (!path) return undefined
    if (this.images.has(path)) {
      const cached = this.images.get(path) ?? null
      this.images.delete(path)
      this.images.set(path, cached)
      return cached
    }
    const image = new Image()
    const cached = { image, ready: false }
    image.decoding = 'async'
    image.src = characterAsset(path)
    this.images.set(path, cached)
    const oldest = this.images.keys().next().value
    if (oldest && this.images.size > motion.character.imageCachePages) this.images.delete(oldest)
    void image.decode().then(() => {
      cached.ready = true
    }, () => {
      if (this.images.get(path) === cached) this.images.set(path, null)
    }).finally(this.onPageChange)

    return cached
  }
}
