/** Remembers which gallery frame was centered, so a home reload can land the intro on it. */

const KEY = 'yogacaloca:gallery-slide'

/**
 * @param {number} count
 * @returns {number}
 */
export function readGallerySlide(count = Infinity) {
  const raw = Number(window.sessionStorage.getItem(KEY))
  if (!Number.isInteger(raw) || raw < 0) return 0
  if (!Number.isFinite(count)) return raw
  return Math.min(raw, Math.max(0, count - 1))
}

/**
 * @param {number} index
 */
export function writeGallerySlide(index) {
  window.sessionStorage.setItem(KEY, String(Math.max(0, Math.floor(index))))
}
