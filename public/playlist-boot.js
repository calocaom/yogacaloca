/** Starts the visit track as soon as the page loads, alongside the intro film. */
(function bootPlaylist() {
  var tracks = [
    '/audio/track-1.mp3',
    '/audio/track-2.mp3',
    '/audio/track-3.mp3',
    '/audio/track-4.mp3',
    '/audio/track-5.mp3',
    '/audio/track-6.mp3',
    '/audio/track-7.mp3',
    '/audio/track-8.mp3',
  ]
  var visitKey = 'yoga-caloca-playlist-visit'
  var index = 0
  try {
    if (sessionStorage.getItem(visitKey) === '1') {
      index = Math.floor(Math.random() * tracks.length)
    } else {
      sessionStorage.setItem(visitKey, '1')
    }
  } catch {
    index = 0
  }

  var audio = new Audio()
  audio.preload = 'auto'
  audio.src = tracks[index]

  var play = function () {
    audio.play().catch(function () {})
  }
  play()

  var unlock = function () {
    if (!audio.paused) return
    play()
  }
  var stopUnlock = function () {
    window.removeEventListener('pointerdown', unlock)
    window.removeEventListener('keydown', unlock)
  }
  audio.addEventListener('play', stopUnlock)
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)

  window.__yogaPlaylist = { audio: audio, index: index, play: play }
})()
