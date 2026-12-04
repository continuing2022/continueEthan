export const motion = {
  ease: [0.22, 0.8, 0.2, 1] as const,
  fade: 0.38,
  reducedFade: 0.18,
  character: {
    wakeFallbackMs: 3200,
    lookDampingMs: 220,
    lookReturnDampingMs: 145,
    lookSwapMs: 105,
    mediaFadeMs: 145,
    neutralEpsilon: 0.014,
    maxFrameMs: 48,
    imageCachePages: 10,
    cardLookIntensity: 0.92,
  },
  camera: {
    focusZoom: 1.35,
    compactZoom: 1.28,
    pushZoom: 1.52,
    // Critically damped spring frequency (~5.5 rad/s settles over ~1.2s).
    focusFrequency: 5.5,
    pushFrequency: 8.6,
  },
  pointer: { wakeDistance: 24, focusDelayMs: 300, gazeRestMs: 1150, dozeMs: 8000 },
  layout: { compactAt: 640, bridgeDesktop: 68, bridgeCompact: 42 },
} as const
