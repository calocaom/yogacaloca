/** Glass sound mark. A dash when paused, a traveling wave while a track plays. Opens the player layover. */

import { useEffect, useId, useRef, useState } from 'react'
import { PlayerLayover } from './PlayerLayover'

const SIZE = 44
const SEGMENTS = 32
const WAVE = 'rgba(255, 255, 255, 0.88)'

function sineInOut(amount) {
  return 0.5 - Math.cos(Math.PI * amount) / 2
}

function fit(value, inMin, inMax, outMin, outMax, ease) {
  const t = Math.min(1, Math.max(0, (value - inMin) / (inMax - inMin)))
  return outMin + (outMax - outMin) * (ease ? ease(t) : t)
}

/**
 * Header sound mark and the playlist layover that drops from it.
 * @param {{
 *   className?: string,
 *   onOpen?: () => void,
 *   playing: boolean,
 *   onToggle: () => void,
 *   onPrevious: () => void,
 *   onNext: () => void,
 * }} props
 */
export function SoundButton({ className = '', onOpen, playing, onToggle, onPrevious, onNext }) {
  const canvasRef = useRef(null)
  const rootRef = useRef(null)
  const playingRef = useRef(false)
  const timeRef = useRef(0)
  const [open, setOpen] = useState(false)
  const panelId = useId()

  useEffect(() => {
    playingRef.current = playing
  }, [playing])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return undefined

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let last = performance.now()

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(SIZE * ratio)
      canvas.height = Math.round(SIZE * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    resize()

    const paint = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!reduceMotion.matches) timeRef.current += dt * 0.6

      const size = SIZE
      context.save()
      context.clearRect(0, 0, size, size)
      context.translate(size / 2, size / 2)

      context.strokeStyle = WAVE
      context.lineWidth = size * 0.05
      context.lineCap = 'round'
      context.beginPath()

      const span = size * 0.4
      const amplitude = size * 0.28 * (playingRef.current ? 1 : 0)
      for (let i = 0; i <= SEGMENTS; i += 1) {
        const x = -span / 2 + (span * i) / SEGMENTS
        const envelope = fit(Math.abs(i / SEGMENTS - 0.5), 0.5, 0.25, 0.3, 1, sineInOut)
        const y = Math.sin(timeRef.current * 8 + (i / SEGMENTS) * 7) * (amplitude / 2) * envelope
        if (i === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      }
      context.stroke()
      context.restore()

      frame = window.requestAnimationFrame(paint)
    }

    frame = window.requestAnimationFrame(paint)
    window.addEventListener('resize', resize)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [])

  useEffect(() => {
    if (!open) return undefined

    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const toggleOpen = () => {
    setOpen((current) => {
      const nextOpen = !current
      if (nextOpen) onOpen?.()
      return nextOpen
    })
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? 'Close player' : 'Open player'}
        onClick={toggleOpen}
        className="relative size-11 shrink-0 overflow-hidden rounded-full border border-white/35 bg-white/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.55),inset_0_-8px_12px_rgba(255,255,255,0.06)] backdrop-blur-md transition-[background-color,border-color] hover:border-white/50 hover:bg-white/30"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/40 via-white/10 to-transparent"
        />
        <canvas ref={canvasRef} width="90" height="90" className="relative z-10 block size-full" />
      </button>

      <div id={panelId}>
        <PlayerLayover open={open} playing={playing} onPrevious={onPrevious} onToggle={onToggle} onNext={onNext} />
      </div>
    </div>
  )
}
