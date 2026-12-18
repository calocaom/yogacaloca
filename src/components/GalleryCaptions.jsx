/** Caption under the gallery for the centered frame. Fades in and out with the slide change. */

import { useEffect, useRef, useState } from 'react'
import { CAPTIONS } from '../data/captions'

// A bit shorter than the glide so the line settles as the frame finishes centering.
const FADE_MS = 700

/**
 * @param {string | { text: string, quote?: string, attribution?: string } | undefined} entry
 * @returns {{ text: string, quote?: string, attribution?: string } | null}
 */
function readCaption(entry) {
  if (!entry) return null
  if (typeof entry === 'string') return { text: entry }
  return entry
}

/**
 * @param {{ slide: number | null, lines?: typeof CAPTIONS }} props
 */
export function GalleryCaptions({ slide, lines = CAPTIONS }) {
  const target = slide == null ? null : readCaption(lines[slide])
  const targetKey = target ? JSON.stringify(target) : ''
  const [shown, setShown] = useState(target)
  const [visible, setVisible] = useState(Boolean(target))
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return undefined
    }

    const next = targetKey ? JSON.parse(targetKey) : null
    const fade = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : FADE_MS
    const hide = window.setTimeout(() => setVisible(false), 0)
    const swap = window.setTimeout(() => {
      setShown(next)
      setVisible(Boolean(next))
    }, fade || 16)

    return () => {
      window.clearTimeout(hide)
      window.clearTimeout(swap)
    }
  }, [targetKey])

  return (
    <div className="relative z-20 flex min-h-14 -translate-y-10 items-start justify-center px-4 pt-0 pb-3 sm:min-h-16 sm:-translate-y-3 sm:px-6 sm:pb-4 lg:-translate-y-14" aria-live="polite">
      <div
        className={`max-w-3xl text-center transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {shown ? (
          <>
            <p className="font-niramit text-[14px] font-normal leading-snug tracking-wide text-[#c4c4c4] sm:text-[19px]">
              {shown.text}
            </p>
            {shown.quote ? (
              <figure className="mt-3">
                <blockquote className="font-niramit text-[14px] font-normal leading-snug tracking-wide text-white/70 italic sm:text-[19px]">
                  “{shown.quote}”
                </blockquote>
                {shown.attribution ? (
                  <figcaption className="mt-1.5 font-niramit text-[13px] font-normal tracking-wider text-white/45 uppercase sm:text-[15px]">
                    — {shown.attribution}
                  </figcaption>
                ) : null}
              </figure>
            ) : null}
          </>
        ) : (
          <p className="font-niramit text-[14px] font-normal sm:text-[19px]">{'\u00A0'}</p>
        )}
      </div>
    </div>
  )
}
