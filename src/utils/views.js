/** The site's full-screen views. Each one besides home lives at its own #hash, so links, reloads and Back all work. */

export const VIEWS = ['home', 'experience', 'connect']
export const VIEW_CHANGE_EVENT = 'view:change'

/**
 * The view named by the address bar. A hash that isn't a known view returns null so the current view stays.
 * @returns {string | null}
 */
export function readView() {
  const hash = window.location.hash.slice(1)
  if (!hash) return 'home'
  return VIEWS.includes(hash) ? hash : null
}

/**
 * Switches views without reloading, so the intro film doesn't play again.
 * @param {string} view
 */
export function showView(view) {
  const { pathname, search } = window.location
  window.history.pushState(null, '', view === 'home' ? `${pathname}${search}` : `#${view}`)
  window.dispatchEvent(new Event(VIEW_CHANGE_EVENT))
}
