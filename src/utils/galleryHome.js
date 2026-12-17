/** Lets the nav send the gallery back to its first slide without reloading the page. */

export const GALLERY_HOME_EVENT = 'gallery:home'

export function goHome() {
  window.dispatchEvent(new Event(GALLERY_HOME_EVENT))
}
