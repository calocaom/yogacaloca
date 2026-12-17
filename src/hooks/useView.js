import { useEffect, useState } from 'react'
import { readView, VIEW_CHANGE_EVENT } from '../utils/views'

/**
 * The current full-screen view. Follows nav clicks, typed #hashes, and the Back and Forward buttons.
 * @returns {string}
 */
export function useView() {
  const [view, setView] = useState(() => readView() ?? 'home')

  useEffect(() => {
    const sync = () => {
      const next = readView()
      if (!next) return
      setView(next)
      window.scrollTo(0, 0)
    }
    window.addEventListener(VIEW_CHANGE_EVENT, sync)
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener(VIEW_CHANGE_EVENT, sync)
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])

  return view
}
