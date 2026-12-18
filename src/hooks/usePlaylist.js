/** Plays the session playlist across views: pause, resume, and step through the eight tracks. */

import { useCallback, useEffect, useRef, useState } from 'react'
import { bootTrackIndex, PLAYLIST } from '../data/playlist'

const START_INDEX = bootTrackIndex()

/**
 * @param {boolean} active Start the visit track once the site chrome is on screen.
 */
export function usePlaylist(active) {
  const audioRef = useRef(null)
  const indexRef = useRef(START_INDEX)
  const startedRef = useRef(false)
  const heardRef = useRef(false)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'auto'
    audioRef.current = audio

    const onEnded = () => {
      indexRef.current = (indexRef.current + 1) % PLAYLIST.length
      audio.src = PLAYLIST[indexRef.current]
      audio.play().catch(() => setPlaying(false))
    }
    const onPlay = () => {
      heardRef.current = true
      setPlaying(true)
    }
    const onPause = () => setPlaying(false)

    audio.addEventListener('ended', onEnded)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)

    return () => {
      audio.pause()
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audioRef.current = null
    }
  }, [])

  const load = (index) => {
    const audio = audioRef.current
    if (!audio) return null
    indexRef.current = (index + PLAYLIST.length) % PLAYLIST.length
    audio.src = PLAYLIST[indexRef.current]
    return audio
  }

  const play = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (!audio.getAttribute('src')) load(indexRef.current)
    audio.play().catch(() => setPlaying(false))
  }, [])

  const pause = useCallback(() => {
    audioRef.current?.pause()
  }, [])

  const toggle = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) play()
    else pause()
  }, [pause, play])

  const skip = useCallback((step) => {
    const audio = load(indexRef.current + step)
    if (!audio) return
    audio.play().catch(() => setPlaying(false))
  }, [])

  useEffect(() => {
    if (!active || startedRef.current) return
    startedRef.current = true
    play()
  }, [active, play])

  useEffect(() => {
    if (!active) return undefined

    const onClick = (event) => {
      const target = event.target
      if (!(target instanceof Element)) return
      // Timeline tabs keep their own click; they never pause or resume the track.
      if (target.closest('[role="tab"]')) {
        if (!heardRef.current) play()
        return
      }
      if (target.closest('header')) return
      if (!heardRef.current) {
        play()
        return
      }
      toggle()
    }

    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [active, play, toggle])

  return {
    playing,
    toggle,
    previous: () => skip(-1),
    next: () => skip(1),
  }
}
