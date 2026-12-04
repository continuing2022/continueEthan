import { useLayoutEffect, useState } from 'react'
import { stageLayout } from '../components/Stage/geometry'

export function useStageLayout() {
  const [layout, setLayout] = useState(stageLayout)
  useLayoutEffect(() => {
    const resize = () => setLayout(stageLayout())
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  return layout
}
