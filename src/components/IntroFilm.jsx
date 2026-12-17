/** Opening film. Shrinks from 2.9s, sits in the center at 3.4s, then fades evenly for the rest of the clip. */

import { useEffect, useRef } from 'react'

const SHRINK_AT = 2.9
const CENTER_AT = 3.4

/**
 * Smoothstep. Zero slope at both ends, so the shrink leaves and arrives softly.
 * @param {number} amount
 */
function ease(amount) {
  const t = Math.min(1, Math.max(0, amount))
  return t * t * (3 - 2 * t)
}

/**
 * Full-screen intro. It keeps playing while it settles into the center picture.
 * @param {{ onArrive: () => void, onCenter: () => void, onDone: () => void }} props
 */
export function IntroFilm({ onArrive, onCenter, onDone }) {
  const shellRef = useRef(null)
  const videoRef = useRef(null)
  const arriveRef = useRef(onArrive)
  const centerRef = useRef(onCenter)
  const doneRef = useRef(onDone)

  useEffect(() => {
    arriveRef.current = onArrive
    centerRef.current = onCenter
    doneRef.current = onDone
  }, [onArrive, onCenter, onDone])

  useEffect(() => {
    const shell = shellRef.current
    const video = videoRef.current
    if (!shell || !video) return undefined

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    let frame = 0
    let finished = false
    let cancel = false
    let siteOpen = false
    /** @type {{ top: number, left: number, width: number, height: number } | null} */
    let origin = null

    const openSite = () => {
      if (siteOpen) return
      siteOpen = true
      shell.style.pointerEvents = 'none'
      video.style.pointerEvents = 'none'
      centerRef.current()
    }

    const finish = () => {
      if (cancel || finished) return
      finished = true
      openSite()
      arriveRef.current()
      doneRef.current()
    }

    const place = (box) => {
      shell.style.inset = 'auto'
      shell.style.top = `${box.top}px`
      shell.style.left = `${box.left}px`
      shell.style.width = `${box.width}px`
      shell.style.height = `${box.height}px`
    }

    // The picture stays on the media clock, so a stall does not freeze the frame in the wrong size.
    const follow = () => {
      if (cancel || finished) return
      const duration = video.duration
      if (!Number.isFinite(duration) || duration <= CENTER_AT) {
        frame = requestAnimationFrame(follow)
        return
      }

      const time = video.currentTime
      const stage = document.querySelector('[data-gallery-center]')
      const end = stage?.getBoundingClientRect()

      if (!reduceMotion.matches && end && end.width >= 8 && time >= SHRINK_AT) {
        if (!origin) {
          const box = shell.getBoundingClientRect()
          origin = { top: box.top, left: box.left, width: box.width, height: box.height }
        }

        const shrinkT = time >= CENTER_AT ? 1 : ease((time - SHRINK_AT) / (CENTER_AT - SHRINK_AT))
        place({
          top: origin.top + (end.top - origin.top) * shrinkT,
          left: origin.left + (end.left - origin.left) * shrinkT,
          width: origin.width + (end.width - origin.width) * shrinkT,
          height: origin.height + (end.height - origin.height) * shrinkT,
        })

        if (time < CENTER_AT) {
          shell.style.opacity = '1'
          shell.style.filter = 'none'
        } else {
          openSite()
          const progress = ease(
            Math.min(1, (time - CENTER_AT) / Math.max(duration - CENTER_AT, 0.05)),
          )
          shell.style.opacity = String(1 - progress)
          shell.style.filter = `blur(${(progress * 4).toFixed(2)}px)`
        }
      }

      if (!video.ended) frame = requestAnimationFrame(follow)
    }

    const onEnded = () => {
      finish()
    }

    const start = () => {
      video.play().catch(() => {})
    }

    const resume = () => {
      window.removeEventListener('pointerdown', resume)
      if (!finished && video.paused && !video.ended) start()
    }

    video.addEventListener('ended', onEnded)
    video.addEventListener('error', finish)
    video.addEventListener('loadeddata', start)
    window.addEventListener('pointerdown', resume)
    start()
    frame = requestAnimationFrame(follow)

    return () => {
      cancel = true
      cancelAnimationFrame(frame)
      video.removeEventListener('ended', onEnded)
      video.removeEventListener('error', finish)
      video.removeEventListener('loadeddata', start)
      window.removeEventListener('pointerdown', resume)
      document.body.style.overflow = previousOverflow
    }
  }, [])

  return (
    <div ref={shellRef} className="fixed inset-0 z-40 overflow-hidden bg-[#161b16]">
      <video
        ref={videoRef}
        className="size-full object-cover object-center"
        src="/videos/intro.mp4?v=6"
        muted
        playsInline
        preload="auto"
      />
    </div>
  )
}
