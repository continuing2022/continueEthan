import type { CardId } from './cards'

export interface NormalizedPoint {
  x: number
  y: number
}

export const sceneAsset = (path: string) => `${import.meta.env.BASE_URL}scene/${path}`

export const sceneConfig = {
  roomAspect: 2,
  overscanMargin: 0.08,
  maxParallax: 0.015,
  focalDepth: 0.502,
  // Foot-bottom center anchored on the white round rug in normalized room coordinates.
  charAnchor: { x: 0.50, y: 0.77 } as NormalizedPoint,
  // Character width relative to covered room image height so character scale stays locked to furniture.
  charHeightScale: 0.275,
  // Foot-bottom normalized Y inside the 4:5 character canvas/poster frame.
  charFootInFrame: 0.958,
  // Torso visual center offset above foot-bottom as a fraction of character height.
  charBodyCenterRatio: 0.45,
  focusTargets: {
    projects: { x: 0.20, y: 0.28 },   // 左侧书架和地球仪
    experience: { x: 0.88, y: 0.22 }, // 右侧窗外的城市
    notes: { x: 0.28, y: 0.78 },      // 地毯上摊开的书
    resume: { x: 0.86, y: 0.62 },     // 右侧铁皮柜和书堆
  } satisfies Record<CardId, NormalizedPoint>,
  layers: {
    cardsParallaxPx: 2.8,
    leavesParallaxPx: 34,
    leavesCameraFollow: 0.14,
  },
  assets: {
    room: 'room.webp',
    portrait: 'room_portrait.webp',
    useOptionalPortrait: false,
    depth: 'room_depth.png',
    leaves: 'fg_leaves.png',
  },
  // 32x16 WebP thumbnail of room.webp for instant zero-white-screen blurred placeholder.
  thumbDataUrl:
    'data:image/webp;base64,UklGRi4DAABXRUJQVlA4WAoAAAAgAAAAHwAADwAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggQAEAANAFAJ0BKiAAEAACADYlqAJ0yhHg+grwGF/2SXMI+kDSBTIPE19H7/QqPuYWm0m4KpzYeZgGLgAA/uRqonfEb4Dt+l9hsVISX0jEyCgnpf4OB9E7eM9HQ3a9AV9xnYLDfx/BK4OH6/Sdfnxydum2z/qTrgnQhaf2aXLNM+qFdAf5fgd1zAEtY1fsZvt4Abl1czcMgOYJizENDrO5mn1dFuuoR6vvZfFwQAIB6F3BNrdPKJqjxwchKImCiSWknnDIApGFH4nSKTHQp3X3JvAZ2/BVLaCNrGrvPmL99HDIeW8gaf1WtOVBPECE2bjVtt01fuCi3v3s6SWwj8WNJwQ9StsE+sn0fyF280YwrRV+ijMBmLti79KKcajiXdtoLovp6jKWaf3jeAcw5GvIl+d5YKRzDmNRs+thkWCV0bGKAAAA',
} as const
