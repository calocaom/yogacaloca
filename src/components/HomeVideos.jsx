/** Home media. Mobile folds the sequence vertically. Desktop scrolls it sideways, with the neighbors cropped at the screen edges. It also advances on its own. */

import { useCallback, useEffect, useRef, useState } from 'react'
import { GALLERY_HOME_EVENT } from '../utils/galleryHome'
import { writeGallerySlide } from '../utils/gallerySlide'
import { CopperRain } from './CopperRain'

const VIDEO_ONE = '/videos/video-1.mp4?v=7'
const VIDEO_TWO = '/videos/video-2.mp4?v=7'
const VIDEO_THREE = '/videos/video-3.mp4?v=7'
const VIDEO_FOUR = '/videos/video-4.mp4?v=7'
const STILL = '/images/class.jpg?v=6'
const LAKE = '/images/lake.jpg?v=6'
const RAINBOW = '/images/rainbow.jpg?v=6'
const AURORA = '/images/aurora.jpg?v=6'
const BENCH = '/images/bench.jpg?v=6'
const WARRIOR = '/images/warrior.jpg?v=6'
const TRIO = '/images/trio.jpg?v=6'
const INVERSIONS = '/images/inversions.jpg?v=6'
const FALLS = '/images/falls.jpg?v=6'
const YOGALOFT = '/images/yogaloft.jpg?v=6'
const DESKTOP_QUERY = '(min-width: 1024px)'

/**
 * Scroll order. A joined waterfall still is first, then the opening clip and the other pictures.
 * At rest that still is centered. The opening clip is next: below on mobile, to the right on desktop.
 * The last picture is the previous slide: above on mobile, to the left on desktop.
 */
const CARDS = [
  { src: FALLS, index: 0, image: true, alt: 'A seated pose and a lunge at a waterfall, side by side' },
  { src: VIDEO_ONE, index: 1, rate: 1 },
  { src: TRIO, index: 2, image: true, alt: 'A forward fold at a stone temple beside a warrior pose at a waterfall' },
  {
    src: YOGALOFT,
    index: 3,
    image: true,
    alt: 'Standing with a mentor outside YogaLoft beside a shared yoga pose in the studio',
  },
  { src: INVERSIONS, index: 4, image: true, alt: 'A headstand in a studio beside a handstand on a beach' },
  { src: BENCH, index: 5, image: true, alt: 'Person meditating on a wooden bench in a courtyard' },
  { src: STILL, index: 6, image: true, alt: 'Yoga class seated on mats' },
  { src: AURORA, index: 7, image: true, alt: 'Person in a beanie under green and purple northern lights' },
  { src: LAKE, index: 8, image: true, alt: 'Person with a backpack sitting on a rock above a mountain lake' },
  { src: VIDEO_FOUR, index: 9, rate: 1 },
  { src: RAINBOW, index: 10, image: true, alt: 'Person in a red jacket standing in front of colorful mountains' },
  { src: WARRIOR, index: 11, image: true, alt: 'Person in a warrior pose with arms extended in front of a waterfall' },
  { src: VIDEO_THREE, index: 12, rate: 4 },
  { src: VIDEO_TWO, index: 13, rate: 8, loops: 1 },
]

const NATIVE_RATE_LIMIT = 16

/** Screen-time overlap where the ending picture dissolves into the opening picture. */
const LOOP_BLEND_SECONDS = 0.9

const PHOTO_HOLD_SECONDS = 8
const GLIDE_SECONDS = 1.6
const CLIP_FALLBACK_SECONDS = 20
const SCROLL_IDLE_MS = 250
// A step is 100 units from neighbor to center. At 55 units in (offset 45), the caption may show.
const CAPTION_WITHIN = 45
const SCROLL_KEYS = new Set([' ', 'PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp'])

function smoothstep(amount) {
  const t = Math.min(1, Math.max(0, amount))
  return t * t * (3 - 2 * t)
}

function easeInOut(amount) {
  return 0.5 - Math.cos(Math.PI * amount) / 2
}

/**
 * Two copies of one clip. Near the end, the outgoing copy fades out
 * while a fresh copy fades in from the first frame, then they swap.
 * Each new `cue` restarts the clip from its first frame.
 * @param {{ src: string, rate: number, cue?: number, onLoop?: () => void }} props
 */
function BlendedLoop({ src, rate, cue = 0, onLoop }) {
  const videoRefs = useRef([])
  const layerRefs = useRef([])
  const onLoopRef = useRef(onLoop)

  useEffect(() => {
    onLoopRef.current = onLoop
  }, [onLoop])

  useEffect(() => {
    const videos = videoRefs.current.filter(Boolean)
    const layers = layerRefs.current.filter(Boolean)
    if (videos.length < 2 || layers.length < 2) return undefined

    let active = 0
    let fading = false
    let frame = 0

    videos.forEach((video) => {
      video.defaultPlaybackRate = rate
      video.playbackRate = rate
      video.loop = false
      video.pause()
      video.currentTime = 0
    })
    layers[0].style.opacity = '1'
    layers[1].style.opacity = '0'

    const handoff = () => {
      const outgoing = videos[active]
      const incoming = videos[1 - active]
      outgoing.pause()
      outgoing.currentTime = 0
      layers[active].style.opacity = '0'
      layers[1 - active].style.opacity = '1'
      incoming.playbackRate = rate
      active = 1 - active
      fading = false
      onLoopRef.current?.()
    }

    const tick = () => {
      const lead = videos[active]
      const follow = videos[1 - active]
      const leadLayer = layers[active]
      const followLayer = layers[1 - active]

      if (lead?.duration) {
        const remaining = (lead.duration - lead.currentTime) / rate

        if (remaining <= LOOP_BLEND_SECONDS) {
          if (!fading) {
            fading = true
            follow.currentTime = 0
            follow.playbackRate = rate
            follow.play().catch(() => {})
          }

          const progress = smoothstep(1 - remaining / LOOP_BLEND_SECONDS)
          leadLayer.style.opacity = String(1 - progress)
          followLayer.style.opacity = String(progress)

          if (remaining <= 0.04 || lead.ended) handoff()
        }
      }

      frame = window.requestAnimationFrame(tick)
    }

    videos[0].play().catch(() => {})
    frame = window.requestAnimationFrame(tick)

    return () => window.cancelAnimationFrame(frame)
  }, [cue, rate, src])

  return (
    <div className="relative size-full">
      {[0, 1].map((index) => (
        <div
          key={index}
          ref={(node) => {
            layerRefs.current[index] = node
          }}
          className="absolute inset-0"
          style={{ opacity: index === 0 ? 1 : 0 }}
        >
          <video
            ref={(node) => {
              videoRefs.current[index] = node
            }}
            className="size-full object-cover object-center"
            src={src}
            muted
            playsInline
            preload="auto"
          />
        </div>
      ))}
    </div>
  )
}

/**
 * Plays a clip at `rate`. Rates above 16x are stepped by seeking and wrapped so the clip loops.
 * While held, the first clip stays on its opening frame until the intro lands on it.
 * Each new `cue` restarts the clip, and `onLoop` fires every time it finishes a full play.
 * @param {{ src: string, rate: number, held?: boolean, cue?: number, onLoop?: () => void }} props
 */
function RatedVideo({ src, rate, held = false, cue = 0, onLoop }) {
  const videoRef = useRef(null)
  const onLoopRef = useRef(onLoop)

  useEffect(() => {
    onLoopRef.current = onLoop
  }, [onLoop])

  useEffect(() => {
    const video = videoRef.current
    if (!video || rate > NATIVE_RATE_LIMIT) return undefined

    video.defaultPlaybackRate = rate
    video.playbackRate = rate
    video.loop = true
    if (held) {
      video.pause()
      video.currentTime = 0
      return undefined
    }
    if (cue) video.currentTime = 0

    // A native loop never fires `ended`, so the playhead jumping back marks one full play.
    let last = video.currentTime
    const onTime = () => {
      if (video.currentTime < last - 0.25) onLoopRef.current?.()
      last = video.currentTime
    }

    video.addEventListener('timeupdate', onTime)
    video.play().catch(() => {})
    return () => video.removeEventListener('timeupdate', onTime)
  }, [cue, held, rate, src])

  if (rate > 1 && rate <= NATIVE_RATE_LIMIT) {
    return <BlendedLoop src={src} rate={rate} cue={cue} onLoop={onLoop} />
  }

  if (rate > NATIVE_RATE_LIMIT) {
    return <ScrubbedLoop src={src} rate={rate} />
  }

  return (
    <video
      ref={videoRef}
      className="size-full object-cover object-center"
      src={src}
      muted
      playsInline
      loop
      preload="auto"
    />
  )
}

/**
 * Steps the playhead for speeds the browser will not play natively.
 * @param {{ src: string, rate: number }} props
 */
function ScrubbedLoop({ src, rate }) {
  const videoRef = useRef(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return undefined

    let frame = 0
    let last = 0
    let mediaTime = 0

    const tick = (now) => {
      if (video.duration) {
        mediaTime = (mediaTime + ((now - last) / 1000) * rate) % video.duration
        if (!video.seeking) video.currentTime = mediaTime
      }
      last = now
      frame = window.requestAnimationFrame(tick)
    }

    const start = () => {
      video.pause()
      last = performance.now()
      frame = window.requestAnimationFrame(tick)
    }

    if (video.readyState >= 1) start()
    else video.addEventListener('loadedmetadata', start)

    return () => {
      window.cancelAnimationFrame(frame)
      video.removeEventListener('loadedmetadata', start)
    }
  }, [rate, src])

  return (
    <video
      ref={videoRef}
      className="size-full object-cover object-center"
      src={src}
      muted
      playsInline
      loop
      autoPlay={rate <= NATIVE_RATE_LIMIT}
      preload="auto"
    />
  )
}

function useDesktop() {
  const [desktop, setDesktop] = useState(() => window.matchMedia(DESKTOP_QUERY).matches)

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY)
    const update = () => setDesktop(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  return desktop
}

/** Keeps each card one step apart as the stack scrolls. */
function cardOffset(index, shift) {
  const cycle = CARDS.length * 100
  const raw = index * 100 - shift
  return ((raw + cycle / 2) % cycle + cycle) % cycle - cycle / 2
}

/**
 * Concave sequence. Scrolling hands the next slide in and the current one out.
 * Desktop scrolls on the horizontal axis. The side slides hinge on the inner edge
 * so they fold back like the phone stack and run off the sides of the screen.
 * With `autoAdvance`, photos hold for 8 seconds and clips play once before the
 * stack glides to the next slide. On desktop the arrow keys step one slide.
 * `footer` shares the gallery's screen, under the stage. It receives the caption frame's index, or null while none is close enough.
 * @param {{ axis: 'vertical' | 'horizontal', holdCenter?: boolean, autoAdvance?: boolean, startSlide?: number, footer?: (slide: number | null) => import('react').ReactNode }} props
 */
function ConcaveStack({ axis, holdCenter = false, autoAdvance = false, startSlide = 0, footer }) {
  const sectionRef = useRef(null)
  const faceRefs = useRef([])
  const controllerRef = useRef(null)
  const horizontal = axis === 'horizontal'
  const [stillCentered, setStillCentered] = useState(false)
  // null while no frame is close enough to the center for its caption to show.
  const [captionSlide, setCaptionSlide] = useState(/** @type {number | null} */ (0))
  const [cues, setCues] = useState(() => CARDS.map(() => 0))
  const autoAdvanceRef = useRef(autoAdvance)
  const handleLoop = useCallback((index) => controllerRef.current?.looped(index), [])

  useEffect(() => {
    const section = sectionRef.current
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const count = CARDS.length
    const span = (count - 1) * 100
    const cycle = count * 100

    let shown = 0
    let aim = 0
    let glideFrame = 0
    let wrapping = false
    let userScrolling = false
    let ownScrollUntil = 0
    let holdTimer = 0
    let idleTimer = 0
    let settled = -1
    let loopCount = 0

    const apply = (shift) => {
      shown = shift
      let centered = CARDS[0]
      let closest = Infinity

      CARDS.forEach((card) => {
        const face = faceRefs.current[card.index]
        const raw = cardOffset(card.index, shift)
        const distance = Math.abs(raw)
        if (distance < closest) {
          closest = distance
          centered = card
        }
        if (!face) return
        const offset = Math.max(-100, Math.min(100, raw))
        const turn = offset * 0.6

        if (horizontal) {
          // Yaw the outer edge toward the viewer. That edge is the long one,
          // as on the inside of a cube, and the edge nearest the center is shorter.
          face.style.transformOrigin = 'center center'
          face.style.transform = `perspective(1600px) translateX(${offset * 1.1}%) rotateY(${-offset * 0.46}deg)`
        } else {
          face.style.transformOrigin = 'center center'
          face.style.transform = `perspective(1000px) translateY(${offset}%) rotateX(${turn}deg)`
        }

        face.style.zIndex = String(12 - Math.round(Math.abs(offset) / 12))
        face.style.visibility = Math.abs(raw) > 140 ? 'hidden' : 'visible'

        // A vintage green wash builds as the frame leaves the center and clears as it returns.
        const veil = face.querySelector('[data-veil]')
        if (veil instanceof HTMLElement) {
          veil.style.opacity = String(Math.min(1, Math.abs(offset) / 70))
        }
      })

      setStillCentered(Boolean(centered.image))
      // Caption waits until the frame is at least 55% of the way into the center.
      setCaptionSlide(closest <= CAPTION_WITHIN ? centered.index : null)
    }

    const scrollRange = () =>
      horizontal ? section.scrollWidth - section.clientWidth : section.offsetHeight - window.innerHeight

    const sync = () => {
      // While wrapping past either end, the glide drives the faces and the scroll stays pinned.
      if (wrapping) return
      if (!section || reduceMotion.matches) {
        apply(0)
        return
      }

      const distance = scrollRange()
      const traveled = horizontal
        ? Math.min(Math.max(section.scrollLeft, 0), distance)
        : Math.min(Math.max(-section.getBoundingClientRect().top, 0), distance)
      apply(distance > 0 ? (traveled / distance) * span : 0)
    }

    const scrollToShift = (shift) => {
      const position = (Math.min(Math.max(shift, 0), span) / span) * scrollRange()
      ownScrollUntil = performance.now() + 120
      if (horizontal) section.scrollLeft = position
      else window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY + position)
    }

    const slideAt = (shift) => ((Math.round(shift / 100) % count) + count) % count

    // The gallery owns the screen only while its frame fills the viewport, not while the page is scrolled past it.
    const inView = () => {
      const rect = section.getBoundingClientRect()
      return rect.top <= 1 && rect.bottom >= window.innerHeight - 1
    }

    const settle = () => {
      window.clearTimeout(holdTimer)
      settled = -1
      loopCount = 0
      if (!autoAdvanceRef.current || reduceMotion.matches || glideFrame || userScrolling) return

      settled = slideAt(shown)
      writeGallerySlide(settled)
      const card = CARDS[settled]
      if (card.image) {
        holdTimer = window.setTimeout(() => step(1), PHOTO_HOLD_SECONDS * 1000)
        return
      }

      // Clips move on when they report enough full plays. This only fires if playback never starts.
      const loops = card.loops ?? 1
      const clip = faceRefs.current[settled]?.querySelector('video')
      const length = clip?.duration ? clip.duration / card.rate : CLIP_FALLBACK_SECONDS
      holdTimer = window.setTimeout(() => step(1), (length * loops + 2) * 1000)
    }

    const glide = (target) => {
      window.cancelAnimationFrame(glideFrame)
      window.clearTimeout(holdTimer)
      window.clearTimeout(idleTimer)
      userScrolling = false
      settled = -1
      aim = target

      const arriving = slideAt(target)
      if (!CARDS[arriving].image) {
        setCues((current) => current.map((value, index) => (index === arriving ? value + 1 : value)))
      }

      const from = shown
      const start = performance.now()
      const frame = (now) => {
        const progress = Math.min(1, (now - start) / (GLIDE_SECONDS * 1000))
        const shift = from + (target - from) * easeInOut(progress)
        wrapping = shift < 0 || shift > span
        scrollToShift(shift)
        apply(shift)

        if (progress < 1) {
          glideFrame = window.requestAnimationFrame(frame)
          return
        }

        // Past either end the faces repeat, so land on the same slide inside the scroll range.
        glideFrame = 0
        wrapping = false
        const rest = ((target % cycle) + cycle) % cycle
        scrollToShift(rest)
        apply(rest)
        settle()
      }

      glideFrame = window.requestAnimationFrame(frame)
    }

    const step = (direction) => {
      if (!autoAdvanceRef.current || reduceMotion.matches) return
      const from = glideFrame ? aim / 100 : Math.round(shown / 100)
      const target = from + direction
      // Wrapping past either end still runs even if a stray scroll nudged the gallery off-screen.
      const wrappingStep = target < 0 || target > count - 1
      if (!inView() && !wrappingStep) {
        settle()
        return
      }
      glide(target * 100)
    }

    const interrupt = () => {
      if (wrapping) return
      window.cancelAnimationFrame(glideFrame)
      glideFrame = 0
      window.clearTimeout(holdTimer)
      window.clearTimeout(idleTimer)
      settled = -1
      userScrolling = true
      idleTimer = window.setTimeout(() => {
        userScrolling = false
        settle()
      }, SCROLL_IDLE_MS)
    }

    const looped = (index) => {
      if (index !== settled || glideFrame || userScrolling) return
      loopCount += 1
      if (loopCount >= (CARDS[index].loops ?? 1)) step(1)
    }

    // The first slide repeats every cycle, so head for whichever copy is closer.
    const goFirst = () => {
      if (horizontal && !inView()) {
        window.scrollTo({ top: window.scrollY + section.getBoundingClientRect().top, behavior: 'smooth' })
      }
      writeGallerySlide(0)
      if (reduceMotion.matches) return
      const from = glideFrame ? aim : shown
      const target = Math.round(from / cycle) * cycle
      if (!glideFrame && Math.abs(target - shown) < 0.5) return
      glide(target)
    }

    const onScroll = () => {
      sync()
      if (performance.now() > ownScrollUntil) interrupt()
    }

    const wrapTo = (target) => {
      if (reduceMotion.matches || glideFrame) return
      glide(target)
    }

    const onWheel = (event) => {
      if (reduceMotion.matches) {
        interrupt()
        return
      }
      if (!inView()) return

      const sideways = horizontal && Math.abs(event.deltaX) >= Math.abs(event.deltaY)
      const forward = sideways ? event.deltaX > 0 : event.deltaY > 0
      const back = sideways ? event.deltaX < 0 : event.deltaY < 0
      const distance = scrollRange()
      const traveled = horizontal
        ? section.scrollLeft
        : Math.max(-section.getBoundingClientRect().top, 0)
      const atStart = traveled <= 1
      const atEnd = traveled >= distance - 1

      // Past the last slide, keep going and the gallery starts again from the first frame.
      if (atEnd && forward) {
        event.preventDefault()
        wrapTo(count * 100)
        return
      }

      // After a restart (or at the first slide), scrolling back wraps to the last frame so the deck can reverse.
      if (atStart && back) {
        event.preventDefault()
        wrapTo(-100)
        return
      }

      if (!horizontal || sideways) {
        interrupt()
        return
      }

      interrupt()
      event.preventDefault()
      section.scrollLeft += event.deltaY
    }

    const onPointerDown = (event) => {
      if (event.target === section) interrupt()
    }

    let touchX = 0
    let touchY = 0
    const onTouchStart = (event) => {
      touchX = event.touches[0].clientX
      touchY = event.touches[0].clientY
    }
    const onTouchEnd = (event) => {
      if (reduceMotion.matches || !inView()) return
      const touch = event.changedTouches[0]
      const dx = touchX - touch.clientX
      const dy = touchY - touch.clientY
      const distance = scrollRange()
      const traveled = horizontal
        ? section.scrollLeft
        : Math.max(-section.getBoundingClientRect().top, 0)
      const atStart = traveled <= 1
      const atEnd = traveled >= distance - 1
      const forward = horizontal ? dx > 36 : dy > 36
      const back = horizontal ? dx < -36 : dy < -36
      if (atEnd && forward) wrapTo(count * 100)
      else if (atStart && back) wrapTo(-100)
    }

    const onKeyDown = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable], [role="tablist"]')) return

      if (horizontal && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
        if (!autoAdvanceRef.current) return
        event.preventDefault()
        step(event.key === 'ArrowRight' ? 1 : -1)
        return
      }

      if (SCROLL_KEYS.has(event.key)) interrupt()
    }

    controllerRef.current = { settle, looped }
    const landing = Math.min(Math.max(0, Math.floor(startSlide)), count - 1)
    if (landing > 0) {
      scrollToShift(landing * 100)
      apply(landing * 100)
    } else {
      sync()
    }
    settle()

    if (horizontal) {
      section.addEventListener('scroll', onScroll, { passive: true })
      section.addEventListener('wheel', onWheel, { passive: false })
      section.addEventListener('pointerdown', onPointerDown)
      section.addEventListener('touchstart', onTouchStart, { passive: true })
      section.addEventListener('touchend', onTouchEnd, { passive: true })
    } else {
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('wheel', onWheel, { passive: false })
      window.addEventListener('touchmove', interrupt, { passive: true })
      window.addEventListener('touchstart', onTouchStart, { passive: true })
      window.addEventListener('touchend', onTouchEnd, { passive: true })
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', sync)
    window.addEventListener(GALLERY_HOME_EVENT, goFirst)
    return () => {
      window.removeEventListener(GALLERY_HOME_EVENT, goFirst)
      controllerRef.current = null
      window.cancelAnimationFrame(glideFrame)
      window.clearTimeout(holdTimer)
      window.clearTimeout(idleTimer)
      section.removeEventListener('scroll', onScroll)
      section.removeEventListener('wheel', onWheel)
      section.removeEventListener('pointerdown', onPointerDown)
      section.removeEventListener('touchstart', onTouchStart)
      section.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchmove', interrupt)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', sync)
    }
  }, [horizontal, startSlide])

  useEffect(() => {
    autoAdvanceRef.current = autoAdvance
    controllerRef.current?.settle()
  }, [autoAdvance])

  const stage = (
    <div
      data-gallery-center
      className={
        horizontal
          ? // Height-capped too, so on short laptop screens the frame leaves room for the nav and the captions.
            'relative z-10 aspect-video w-[min(58vw,52rem,calc((100svh-16rem)*16/9))]'
          : // Three stacked frames have to leave the caption a clear line under the deck.
            'relative z-10 aspect-video w-[min(84vw,40rem,calc(((100svh-12rem)/3)*16/9))]'
      }
    >
      {CARDS.map((card) => (
        <div
          key={card.index}
          ref={(node) => {
            faceRefs.current[card.index] = node
          }}
          className="absolute inset-0 origin-center [transform-style:preserve-3d] [backface-visibility:hidden]"
        >
          <div className="relative size-full overflow-hidden rounded-[2%]">
            <CardMedia
              card={card}
              held={holdCenter && card.index === Math.min(Math.max(0, Math.floor(startSlide)), CARDS.length - 1)}
              cue={cues[card.index]}
              onLoop={handleLoop}
            />
            <span
              data-veil
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[2%] bg-[#2e3d4a]/20 mix-blend-multiply opacity-0"
            />
          </div>
        </div>
      ))}
    </div>
  )

  if (horizontal) {
    return (
      <section
        ref={sectionRef}
        aria-label="Home"
        className="h-svh overflow-x-auto overflow-y-hidden bg-[#161b16]"
      >
        <div className="h-full" style={{ width: `${100 + (CARDS.length - 1) * 80}vw` }}>
          <div className="sticky left-0 flex h-svh w-screen flex-col overflow-hidden pt-22">
            <CopperRain fast={stillCentered} />
            <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-hidden">{stage}</div>
            {footer?.(captionSlide)}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section
      ref={sectionRef}
      aria-label="Home"
      className="relative bg-[#161b16]"
      style={{ height: `${100 + (CARDS.length - 1) * 70}vh` }}
    >
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden pt-20 sm:pt-22">
        <CopperRain fast={stillCentered} />
        <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-hidden">{stage}</div>
        {footer?.(captionSlide)}
      </div>
    </section>
  )
}

/**
 * A clip, or a still that fills the same frame.
 * @param {{ card: { src: string, index: number, rate?: number, image?: boolean, alt?: string }, held?: boolean, cue?: number, onLoop?: (index: number) => void }} props
 */
function CardMedia({ card, held = false, cue = 0, onLoop }) {
  if (card.image) {
    return (
      <img
        src={card.src}
        alt={card.alt ?? ''}
        className="size-full object-cover object-center"
      />
    )
  }

  return (
    <RatedVideo
      src={card.src}
      rate={card.rate}
      held={held}
      cue={cue}
      onLoop={onLoop ? () => onLoop(card.index) : undefined}
    />
  )
}

/**
 * Phone folds the sequence vertically. Desktop scrolls the same order sideways.
 * @param {{ holdCenter?: boolean, autoAdvance?: boolean, startSlide?: number, footer?: (slide: number | null) => import('react').ReactNode }} props
 */
export function HomeVideos({ holdCenter = false, autoAdvance = false, startSlide = 0, footer }) {
  const desktop = useDesktop()
  return (
    <ConcaveStack
      axis={desktop ? 'horizontal' : 'vertical'}
      holdCenter={holdCenter}
      autoAdvance={autoAdvance}
      startSlide={startSlide}
      footer={footer}
    />
  )
}
