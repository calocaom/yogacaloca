/**
 * Two-line menu toggle. The lines meet and cross into an X while the menu is open.
 * @param {{ open: boolean, onToggle: () => void, controls: string, className?: string }} props
 */
export function MenuButton({ open, onToggle, controls, className = '' }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      aria-label={open ? 'Close menu' : 'Open menu'}
      onClick={onToggle}
      className={`grid size-11 place-items-center text-white ${className}`}
    >
      <span className="relative block h-2.5 w-10" aria-hidden="true">
        <span
          className={`absolute left-0 h-0.5 w-full bg-current transition-[top,transform] duration-300 ease-out ${
            open ? 'top-1 rotate-45' : 'top-px'
          }`}
        />
        <span
          className={`absolute left-0 h-0.5 w-full bg-current transition-[top,transform] duration-300 ease-out ${
            open ? 'top-1 -rotate-45' : 'top-[7px]'
          }`}
        />
      </span>
    </button>
  )
}
