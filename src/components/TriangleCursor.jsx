/** Triangle mark that replaces the pointer on devices with a mouse. */

import { useEffect, useRef } from 'react'

const FINE_POINTER = '(hover: hover) and (pointer: fine)'

/**
 * Follows the pointer with the triangle mark and hides the system cursor.
 */
export function TriangleCursor() {
  const cursorRef = useRef(null)

  useEffect(() => {
    const cursor = cursorRef.current
    const finePointer = window.matchMedia(FINE_POINTER)
    if (!cursor || !finePointer.matches) return undefined

    document.documentElement.classList.add('triangle-cursor')

    const place = (event) => {
      cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -50%) rotate(-45deg) scale(0.75)`
      cursor.style.opacity = '1'
    }

    const hide = () => {
      cursor.style.opacity = '0'
    }

    window.addEventListener('pointermove', place)
    document.documentElement.addEventListener('pointerleave', hide)

    return () => {
      document.documentElement.classList.remove('triangle-cursor')
      window.removeEventListener('pointermove', place)
      document.documentElement.removeEventListener('pointerleave', hide)
    }
  }, [])

  return (
    <img
      ref={cursorRef}
      src="/images/cursor.png"
      alt=""
      aria-hidden="true"
      draggable="false"
      className="pointer-events-none fixed top-0 left-0 z-50 w-7 opacity-0 invert"
    />
  )
}
