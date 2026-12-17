/** Draws the copper current that runs along the timeline line from one circle to another. */

import { useCallback, useEffect, useRef } from 'react'
import { METALS } from '../data/metals'

const TAIL_PX = 130
const DRAIN_MS = 320
const MS_PER_PX = 2.4
const BASE_MS = 700
// The selected circle is drawn at scale-115, so its edge sits further out than its layout box.
const GROWN_SCALE = 1.15

const easeInOut = (t) => 0.5 - Math.cos(Math.PI * t) / 2
const rgba = ([red, green, blue], alpha) => `rgba(${red}, ${green}, ${blue}, ${alpha})`

/**
 * Paints one frame of the current between `tail` and `head` on the line's center height.
 * @param {CanvasRenderingContext2D} context
 * @param {number} width
 * @param {number} height
 * @param {number} tail
 * @param {number} head
 */
function paint(context, width, height, tail, head) {
  context.clearRect(0, 0, width, height)
  const length = Math.abs(head - tail)
  if (length < 0.5) return

  const y = height / 2
  const sheen = context.createLinearGradient(tail, 0, head, 0)
  sheen.addColorStop(0, rgba(METALS[2], 0))
  sheen.addColorStop(0.5, rgba(METALS[0], 0.7))
  sheen.addColorStop(0.85, rgba(METALS[3], 0.95))
  sheen.addColorStop(1, 'rgba(255, 236, 196, 1)')

  context.save()
  context.strokeStyle = sheen
  context.shadowColor = rgba(METALS[3], 0.8)
  context.shadowBlur = 12
  context.globalAlpha = 0.75 + Math.random() * 0.25

  context.lineWidth = 2.5
  context.beginPath()
  context.moveTo(tail, y)
  context.lineTo(head, y)
  context.stroke()

  // The arc is re-jagged at random every frame so it crackles, jumping furthest near the head.
  const steps = Math.max(2, Math.round(length / 5))
  context.lineWidth = 1.25
  context.beginPath()
  for (let step = 0; step <= steps; step += 1) {
    const along = step / steps
    const jolt = step === 0 || step === steps ? 0 : (Math.random() - 0.5) * 10 * along
    const x = tail + (head - tail) * along
    if (step === 0) context.moveTo(x, y)
    else context.lineTo(x, y + jolt)
  }
  context.stroke()
  context.restore()
}

/**
 * @param {{ current: HTMLElement | null }} trackRef Element the canvas covers. Circle positions are measured against it.
 * @param {{ current: (HTMLElement | null)[] }} dotRefs The circles, in order.
 * @returns {{ canvasRef: { current: HTMLCanvasElement | null }, send: (from: number, to: number, onArrive: (side: 'left' | 'right') => void) => void }}
 */
export function useLineCurrent(trackRef, dotRefs) {
  const canvasRef = useRef(null)
  const flightRef = useRef({ frame: 0, head: 0, flying: false })

  useEffect(() => {
    const canvas = canvasRef.current
    const track = trackRef.current
    if (!canvas || !track) return undefined

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(track.clientWidth * ratio)
      canvas.height = Math.round(track.clientHeight * ratio)
      canvas.getContext('2d')?.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(track)

    const flight = flightRef.current
    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(flight.frame)
    }
  }, [trackRef])

  const send = useCallback(
    (from, to, onArrive) => {
      const flight = flightRef.current
      const track = trackRef.current
      const context = canvasRef.current?.getContext('2d')
      const origin = dotRefs.current[from]
      const target = dotRefs.current[to]
      window.cancelAnimationFrame(flight.frame)

      if (!track || !context || !origin || !target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        context?.clearRect(0, 0, track?.clientWidth ?? 0, track?.clientHeight ?? 0)
        flight.flying = false
        onArrive(to > from ? 'left' : 'right')
        return
      }

      const width = track.clientWidth
      const height = track.clientHeight
      const centerOf = (dot) => dot.offsetLeft + dot.offsetWidth / 2
      const targetCenter = centerOf(target)
      // A new pick mid-flight carries on from wherever the current already is.
      const leaving = flight.flying ? flight.head : centerOf(origin)
      const direction = targetCenter >= leaving ? 1 : -1
      const start = flight.flying ? flight.head : leaving + (direction * origin.offsetWidth * GROWN_SCALE) / 2
      const end = targetCenter - (direction * target.offsetWidth * GROWN_SCALE) / 2
      const distance = Math.abs(end - start)
      const duration = BASE_MS + distance * MS_PER_PX
      const began = performance.now()
      flight.flying = true

      const drain = (arrived) => (now) => {
        const progress = Math.min(1, (now - arrived) / DRAIN_MS)
        const length = Math.min(TAIL_PX, distance) * (1 - progress)
        paint(context, width, height, end - direction * length, end)
        if (progress < 1) flight.frame = window.requestAnimationFrame(drain(arrived))
      }

      const travel = (now) => {
        const progress = Math.min(1, (now - began) / duration)
        const head = start + (end - start) * easeInOut(progress)
        flight.head = head
        paint(context, width, height, head - direction * Math.min(TAIL_PX, Math.abs(head - start)), head)
        if (progress < 1) {
          flight.frame = window.requestAnimationFrame(travel)
          return
        }
        flight.flying = false
        onArrive(direction > 0 ? 'left' : 'right')
        flight.frame = window.requestAnimationFrame(drain(now))
      }

      flight.frame = window.requestAnimationFrame(travel)
    },
    [dotRefs, trackRef],
  )

  return { canvasRef, send }
}
