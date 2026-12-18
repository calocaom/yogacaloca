/** Plays the session playlist across views: pause, resume, and step through the eight tracks. */

import { useCallback, useEffect, useRef, useState } from 'react'
import { bootTrackIndex, PLAYLIST } from '../data/playlist'

const START_INDEX = bootTrackIndex()

/**
 * @param {boolean} interactive Pause and resume from page clicks once the site chrome is on screen.
 */
export function usePlaylist(interactive) {
  const audioRef = useRef(null)
  const indexRef = useRef(START_INDEX)
  const heardRef = useRef(false)
  const [playing, setPlaying] = useState(false)

  const play = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (!audio.getAttribute('src')) {
      indexRef.current = (indexRef.current + PLAYLIST.length) % PLAYLIST.length
      audio.src = PLAYLIST[indexRef.current]
    }
    audio.play().catch(() => setPlaying(false))
  }, [])

  useEffect(() => {
    const booted = window.__yogaPlaylist?.audio
    const audio = booted ?? new Audio()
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

    if (!audio.getAttribute('src')) audio.src = PLAYLIST[indexRef.current]
    if (audio.paused) audio.play().catch(() => setPlaying(false))
    else {
      heardRef.current = true
      setPlaying(true)
    }

    // Keep trying while the intro is on screen. Autoplay can fail until the track can play.
    const retry = () => {
      if (!heardRef.current && audio.paused) play()
    }
    audio.addEventListener('canplay', retry)
    const intro = document.querySelector('video[src*="intro"]')
    intro?.addEventListener('playing', retry)

    const unlock = () => {
      if (!heardRef.current) play()
    }
    window.addEventListener('pointerdown', unlock)

    return () => {
      window.removeEventListener('pointerdown', unlock)
      audio.removeEventListener('canplay', retry)
      intro?.removeEventListener('playing', retry)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      // The boot track stays alive across Strict Mode remounts so the intro does not lose the song.
      if (audio !== booted) audio.pause()
      audioRef.current = null
    }
  }, [play])

  const load = (index) => {
    const audio = audioRef.current
    if (!audio) return null
    indexRef.current = (index + PLAYLIST.length) % PLAYLIST.length
    audio.src = PLAYLIST[indexRef.current]
    return audio
  }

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
    if (!interactive) return undefined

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
  }, [interactive, play, toggle])

  return {
    playing,
    toggle,
    previous: () => skip(-1),
    next: () => skip(1),
  }
}
