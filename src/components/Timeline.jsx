/**
 * Row of circles on a line. Picking one fills its center, bounces it a little larger, and shows its text below,
 * while a copper current runs along the line to tint its outline.
 */

import { useEffect, useId, useRef, useState } from 'react'
import { TIMELINE } from '../data/timeline'
import { useLineCurrent } from '../hooks/useLineCurrent'
import { TimelineDot } from './TimelineDot'

/**
 * Clickable timeline. Only the selected circle's text is shown.
 * @param {{ items?: { title?: string, text: string }[], onSelect?: (index: number) => void }} props
 */
export function Timeline({ items = TIMELINE, onSelect }) {
  const [active, setActive] = useState(0)
  // The tint lags the selection: it lands only when the current reaches the circle.
  const [charge, setCharge] = useState({ index: 0, from: 'left' })
  const baseId = useId()
  const tabRefs = useRef([])
  const scrollerRef = useRef(null)
  const trackRef = useRef(null)
  const { canvasRef, send } = useLineCurrent(trackRef, tabRefs)
  const current = items[active]

  const select = (index) => {
    if (index === active) return
    setActive(index)
    onSelect?.(index)
    setCharge(null)
    send(active, index, (from) => setCharge({ index, from }))
  }

  // On phones the row is a strip four slots wide: three circles in full and half of one at each edge.
  // The selected circle slides into the middle slot whenever there are circles on both sides of it.
  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller || scroller.scrollWidth <= scroller.clientWidth) return
    const slot = scroller.clientWidth / 4
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    scroller.scrollTo({ left: Math.max(0, active - 1) * slot, behavior: reduceMotion ? 'auto' : 'smooth' })
  }, [active])

  const onKeyDown = (event) => {
    const last = items.length - 1
    const next = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key]
    if (next === undefined) return

    event.preventDefault()
    select(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <section aria-label="Timeline" className="relative z-10 shrink-0 px-4 pt-2 pb-4 sm:px-6 lg:pb-6">
      <div className="mx-auto w-full max-w-4xl">
        <div
          ref={scrollerRef}
          className="-mx-4 snap-x snap-mandatory scroll-pl-[12.5vw] overflow-x-auto [scrollbar-width:none] sm:mx-0 sm:snap-none sm:overflow-visible [&::-webkit-scrollbar]:hidden"
        >
          <div
            ref={trackRef}
            role="tablist"
            aria-label="Moments"
            onKeyDown={onKeyDown}
            className="relative flex w-max items-center px-[12.5vw] py-2 sm:w-auto sm:justify-between sm:px-0 sm:py-1"
          >
            {/* The line runs under every circle; their solid fills hide it so it only shows in the gaps. */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-[calc(25vw+0.875rem)] top-1/2 z-0 h-0.5 -translate-y-1/2 bg-white/55 sm:inset-x-7 lg:inset-x-8"
            />
            <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 size-full" />
            {items.map((item, index) => {
              const selected = index === active
              return (
                <div key={item.title ?? `moment-${index}`} className="flex w-[25vw] shrink-0 snap-start justify-center sm:w-auto">
                  <button
                    ref={(node) => {
                      tabRefs.current[index] = node
                    }}
                    type="button"
                    role="tab"
                    id={`${baseId}-tab-${index}`}
                    aria-selected={selected}
                    aria-controls={`${baseId}-panel`}
                    aria-label={item.title || 'Introduction'}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => select(index)}
                    className={`relative size-7 shrink-0 rounded-full transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70 motion-reduce:transition-none lg:size-8 ${
                      selected ? 'z-20 scale-115' : 'z-10'
                    }`}
                  >
                    <TimelineDot
                      selected={selected}
                      charged={charge?.index === index}
                      from={charge?.index === index ? charge.from : undefined}
                    />
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        {/* Room for the longest text is kept, so the circles above don't shift when a shorter one is picked. */}
        <div
          role="tabpanel"
          id={`${baseId}-panel`}
          aria-labelledby={`${baseId}-tab-${active}`}
          className="mx-auto mt-3 min-h-30 max-w-xl text-center lg:mt-4"
        >
          <div key={active} className="animate-fade-up motion-reduce:animate-none">
            {current.title ? (
              <h3 className="font-niramit text-base font-normal tracking-wider text-white/60 uppercase sm:text-lg">
                {current.title}
              </h3>
            ) : null}
            <p
              className={`font-niramit font-normal ${current.title ? 'mt-1.5' : 'italic'} text-sm leading-relaxed text-white/85 sm:text-base`}
            >
              {current.text}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
