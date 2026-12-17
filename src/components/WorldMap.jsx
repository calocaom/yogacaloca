/** White outline of the continents. The selected moment's places light up on it as glowing timeline dots. */

import { WORLD_LAND } from '../data/worldLand'
import { MAP_HEIGHT, MAP_WIDTH, project } from '../utils/worldProjection'
import { TimelineDot } from './TimelineDot'

const SWEEP_MS = 900
const PULSE_SECONDS = 2.8
// A moment whose places spread wider than this share of the map is shown whole on phones too.
const WIDE_SPREAD = 0.45

const across = (coordinates) => project(coordinates)[0] / MAP_WIDTH

/**
 * One place: two rings of copper light pulse out from a timeline dot.
 * In a group, dots are smaller and unlabeled, and light up in a sweep from west to east.
 * @param {{ name: string, coordinates: [number, number], shown: boolean, grouped: boolean, order: number }} props
 */
function MapDot({ name, coordinates, shown, grouped, order }) {
  const [x, y] = project(coordinates)
  const delay = shown && grouped ? `${Math.round(across(coordinates) * SWEEP_MS)}ms` : '0ms'
  const pulse = shown ? 'animate-radiate' : ''
  // Offset each dot's pulse so a group shimmers instead of beating in unison.
  const phase = -((order * 0.37) % PULSE_SECONDS)

  return (
    <span
      className={`absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-500 ${
        grouped ? 'size-1.5 sm:size-2.5 lg:size-3' : 'size-4 sm:size-5'
      } ${shown ? 'opacity-100' : 'opacity-0'}`}
      style={{ left: `${(x / MAP_WIDTH) * 100}%`, top: `${(y / MAP_HEIGHT) * 100}%`, transitionDelay: delay }}
    >
      <span
        className={`absolute inset-0 rounded-full bg-[radial-gradient(circle,rgb(242_214_140/0.95),rgb(230_186_92/0.5)_45%,transparent_70%)] motion-reduce:animate-none ${pulse}`}
        style={{ animationDelay: `${phase}s` }}
      />
      <span
        className={`absolute inset-0 rounded-full bg-[radial-gradient(circle,rgb(242_214_140/0.95),rgb(230_186_92/0.5)_45%,transparent_70%)] motion-reduce:animate-none ${pulse}`}
        style={{ animationDelay: `${phase - PULSE_SECONDS / 2}s` }}
      />
      <span
        className={`relative block size-full transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none ${
          shown ? 'scale-125' : 'scale-50'
        }`}
        style={{ transitionDelay: delay }}
      >
        <TimelineDot selected={shown} charged={shown} />
      </span>
      {grouped ? null : (
        <span
          className={`absolute top-full left-1/2 mt-2 -translate-x-1/2 font-niramit text-xs font-normal tracking-wider whitespace-nowrap text-white/75 uppercase transition-opacity duration-500 ${
            shown ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {name}
        </span>
      )}
    </span>
  )
}

/**
 * Fills the space it's given while keeping the map's proportions, so the dots stay on their places at any size.
 * Phones show it at twice the screen width and slide it to center the `focus` moment's places, unless those
 * places span most of the world, in which case the whole map shows.
 * @param {{ dots: { moment: number, name: string, coordinates: [number, number] }[], active: number, focus: number }} props
 */
export function WorldMap({ dots, active, focus }) {
  const shown = dots.filter((dot) => dot.moment === active)
  const label = shown.length ? `World map marking ${shown.map((dot) => dot.name).join(', ')}` : 'World map'
  const groupSize = (moment) => dots.filter((dot) => dot.moment === moment).length

  const spread = dots.filter((dot) => dot.moment === focus).map((dot) => across(dot.coordinates))
  const west = spread.length ? Math.min(...spread) : 0.5
  const east = spread.length ? Math.max(...spread) : 0.5
  const zoom = east - west > WIDE_SPREAD ? '[--zoom:1]' : '[--zoom:2] sm:[--zoom:1]'

  const width = `min(100cqw * var(--zoom), 100cqh * ${MAP_WIDTH / MAP_HEIGHT})`
  const spare = `(100cqw - ${width})`
  // A map narrower than its box sits centered. A wider one centers the focused places, but never past the map's edges.
  const shift = `clamp(min(${spare}, ${spare} / 2), 50cqw - ${width} * ${(west + east) / 2}, max(0px, ${spare} / 2))`

  return (
    <div className={`flex min-h-0 flex-1 items-center overflow-hidden py-4 [container-type:size] sm:px-6 sm:py-6 ${zoom}`}>
      <div
        role="img"
        aria-label={label}
        className="relative shrink-0 transition-[transform,width] duration-1000 ease-in-out motion-reduce:transition-none"
        style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}`, width, transform: `translateX(${shift})` }}
      >
        <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} className="absolute inset-0 size-full" aria-hidden="true">
          <path
            d={WORLD_LAND}
            fill="none"
            stroke="white"
            strokeOpacity="0.8"
            strokeWidth="0.8"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {dots.map((dot, order) => (
          <MapDot
            key={`${dot.moment}-${dot.name}`}
            name={dot.name}
            coordinates={dot.coordinates}
            shown={dot.moment === active}
            grouped={groupSize(dot.moment) > 1}
            order={order}
          />
        ))}
      </div>
    </div>
  )
}
