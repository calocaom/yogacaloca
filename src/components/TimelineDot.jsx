import { useId } from 'react'
import { METALS } from '../data/metals'

const rgb = ([red, green, blue]) => `rgb(${red} ${green} ${blue})`
const MIRRORS = [
  { key: 'upper', transform: undefined },
  { key: 'lower', transform: 'matrix(1 0 0 -1 0 61)' },
]

/**
 * One stop: white outline, dark ring, thin inner ring, and a center that fills while selected.
 * When charged, a copper stroke spreads around the outline from the side the current arrived on.
 * @param {{ selected: boolean, charged: boolean, from?: 'left' | 'right' }} props
 */
export function TimelineDot({ selected, charged, from = 'left' }) {
  const gradientId = `metal${useId().replace(/[^\w-]/g, '')}`

  return (
    <svg
      viewBox="0 0 61 61"
      aria-hidden="true"
      className={`size-full transition-[filter] duration-700 motion-reduce:transition-none ${
        charged ? 'drop-shadow-[0_0_4px_rgb(230_186_92/0.45)]' : ''
      }`}
    >
      <defs>
        <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1="0" y1="61" x2="61" y2="0">
          <stop offset="0" stopColor={rgb(METALS[2])} />
          <stop offset="0.5" stopColor={rgb(METALS[3])} />
          <stop offset="1" stopColor={rgb(METALS[4])} />
        </linearGradient>
      </defs>
      <circle cx="30.5" cy="30.5" r="29.5" strokeWidth="2" className="fill-[#1c231c] stroke-white" />
      {/* A circle's stroke starts at three o'clock and runs clockwise. Two halves, one mirrored, turned to face the arrival side, grow around to meet opposite it. */}
      <g transform={from === 'left' ? 'rotate(180 30.5 30.5)' : undefined}>
        {MIRRORS.map(({ key, transform }) => (
          <circle
            key={key}
            cx="30.5"
            cy="30.5"
            r="29.5"
            fill="none"
            strokeWidth="2.5"
            pathLength="100"
            stroke={`url(#${gradientId})`}
            transform={transform}
            style={{ strokeDasharray: charged ? '50 100' : '0 100' }}
            className={`transition-[stroke-dasharray,opacity] ease-out motion-reduce:transition-none ${
              charged ? 'opacity-100 duration-700' : 'opacity-0 duration-300'
            }`}
          />
        ))}
      </g>
      <circle
        cx="30.5"
        cy="30.5"
        r="19"
        strokeWidth="1.5"
        className={`transition-colors duration-300 motion-reduce:transition-none ${selected ? 'fill-[#e3e4dc]' : 'fill-[#1c231c]'} ${
          charged ? 'stroke-[#e6ba5c] delay-500' : 'stroke-white'
        }`}
      />
    </svg>
  )
}
