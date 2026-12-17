import { useLocation } from 'react-router-dom'

export function useEntryHash() {
  const { hash } = useLocation()
  try { return decodeURIComponent(hash.slice(1)) }
  catch { return '' }
}
