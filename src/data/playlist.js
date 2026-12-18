/** Eight yoga-session tracks, in play order. Track 1 is the first-visit song. */
export const PLAYLIST = [
  '/audio/track-1.mp3',
  '/audio/track-2.mp3',
  '/audio/track-3.mp3',
  '/audio/track-4.mp3',
  '/audio/track-5.mp3',
  '/audio/track-6.mp3',
  '/audio/track-7.mp3',
  '/audio/track-8.mp3',
]

const VISIT_KEY = 'yoga-caloca-playlist-visit'

/** First load of the tab plays track 1 with the intro. A reload picks any of the eight. */
export function bootTrackIndex() {
  const booted = window.__yogaPlaylist?.index
  if (Number.isInteger(booted) && booted >= 0 && booted < PLAYLIST.length) return booted

  try {
    if (sessionStorage.getItem(VISIT_KEY) === '1') {
      return Math.floor(Math.random() * PLAYLIST.length)
    }
    sessionStorage.setItem(VISIT_KEY, '1')
    return 0
  } catch {
    return 0
  }
}
