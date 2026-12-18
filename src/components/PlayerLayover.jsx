/** Glass player that drops from the sound button: skip, play, skip, then a song request line. */

function PreviousIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-7 fill-current">
      <path d="M11.2 12 19 6.4v11.2L11.2 12zm-8 0L11 6.4v11.2L3.2 12z" />
    </svg>
  )
}

function NextIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-7 fill-current">
      <path d="M12.8 12 5 6.4v11.2L12.8 12zm8 0L13 6.4v11.2L20.8 12z" />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-8 fill-current">
      <path d="M8 5.5v13l11-6.5L8 5.5z" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-8 fill-current">
      <path d="M7 5h3.4v14H7V5zm6.6 0H17v14h-3.4V5z" />
    </svg>
  )
}

/**
 * @param {{
 *   open: boolean,
 *   playing: boolean,
 *   onPrevious: () => void,
 *   onToggle: () => void,
 *   onNext: () => void,
 * }} props
 */
export function PlayerLayover({ open, playing, onPrevious, onToggle, onNext }) {
  return (
    <div
      inert={!open}
      className={`absolute top-full right-0 z-20 mt-3 w-[min(24rem,calc(100vw-2rem))] origin-top transition-[opacity,transform,visibility] duration-300 ease-out max-lg:fixed max-lg:inset-x-4 max-lg:top-20 max-lg:mt-0 max-lg:w-auto ${
        open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0'
      }`}
    >
      <div className="overflow-hidden rounded-3xl border border-white/35 bg-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] backdrop-blur-xl">
        <div className="flex items-center justify-center gap-10 px-6 py-7 text-[#161b16]">
          <button type="button" aria-label="Previous song" onClick={onPrevious} className="transition-opacity hover:opacity-70">
            <PreviousIcon />
          </button>
          <button
            type="button"
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={onToggle}
            className="transition-opacity hover:opacity-70"
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button type="button" aria-label="Next song" onClick={onNext} className="transition-opacity hover:opacity-70">
            <NextIcon />
          </button>
        </div>
        <p className="border-t border-[#161b16]/10 px-4 py-4 text-center font-niramit text-sm font-light tracking-wide whitespace-nowrap text-[#161b16]/80 max-sm:whitespace-normal">
          Recommend me a song for my next yoga sessions
        </p>
      </div>
    </div>
  )
}
