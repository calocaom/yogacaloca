/** Thin copper and gold filaments falling behind the frames. */

import { useEffect, useRef } from 'react'
import { METALS } from '../data/metals'

/**
 * @param {number} width
 * @param {number} height
 * @param {boolean} anywhere
 */
function makeDrop(width, height, anywhere) {
  const color = METALS[Math.floor(Math.random() * METALS.length)]
  // Most filaments stay short and slow. The rare fast ones are the long streaks.
  const pace = Math.random() ** 2.2
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -Math.random() * height * 0.35,
    length: 6 + pace * 78,
    speed: 28 + pace * 170,
    color,
  }
}

/**
 * Vertical metal rain. Each filament is one pixel wide, with a bright edge so it reads as copper or gold.
 * @param {{ fast?: boolean }} props When a still image is the centered slide, every drop falls twice as fast.
 */
export function CopperRain({ fast = false }) {
  const canvasRef = useRef(null)
  const fastRef = useRef(fast)

  useEffect(() => {
    fastRef.current = fast
  }, [fast])

  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas?.parentElement
    const context = canvas?.getContext('2d')
    if (!canvas || !parent || !context) return undefined

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let height = 0
    let frame = 0
    let last = performance.now()
    /** @type {{ x: number, y: number, length: number, speed: number, color: number[] }[]} */
    let drops = []

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const rect = parent.getBoundingClientRect()
      width = rect.width
      height = rect.height
      if (width < 1 || height < 1) return
      canvas.width = Math.floor(width * ratio)
      canvas.height = Math.floor(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      const count = Math.round(width / 14)
      drops = Array.from({ length: count }, () => makeDrop(width, height, true))
      if (reduceMotion.matches) paint()
    }

    const paint = () => {
      context.clearRect(0, 0, width, height)
      context.lineWidth = 1
      context.lineCap = 'butt'
      drops.forEach((drop) => {
        const [red, green, blue] = drop.color
        const top = drop.y - drop.length
        const sheen = context.createLinearGradient(drop.x, top, drop.x, drop.y)
        sheen.addColorStop(0, `rgba(${red}, ${green}, ${blue}, 0)`)
        sheen.addColorStop(0.42, `rgba(${red}, ${green}, ${blue}, 0.72)`)
        sheen.addColorStop(0.78, 'rgba(255, 236, 196, 0.95)')
        sheen.addColorStop(1, `rgba(${red}, ${green}, ${blue}, 0)`)
        context.strokeStyle = sheen
        context.beginPath()
        context.moveTo(drop.x, top)
        context.lineTo(drop.x, drop.y)
        context.stroke()
      })
    }

    const draw = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      drops.forEach((drop) => {
        drop.y += drop.speed * (fastRef.current ? 2 : 1) * dt
        if (drop.y - drop.length <= height) return
        const next = makeDrop(width, height, false)
        drop.x = next.x
        drop.y = next.y
        drop.length = next.length
        drop.speed = next.speed
        drop.color = next.color
      })
      paint()
      frame = window.requestAnimationFrame(draw)
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(parent)
    if (!reduceMotion.matches) frame = window.requestAnimationFrame(draw)

    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  )
}
