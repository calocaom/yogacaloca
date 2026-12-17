/** Experience view: the world map with the timeline under it, on one screen. */

import { useState } from 'react'
import { Timeline } from '../components/Timeline'
import { WorldMap } from '../components/WorldMap'
import { TIMELINE } from '../data/timeline'

const DOTS = TIMELINE.flatMap((item, moment) => (item.places ?? []).map((place) => ({ moment, ...place })))

export default function ExperienceScreen() {
  const [active, setActive] = useState(0)
  // Moments without places leave the map where it was rather than sliding back to the middle.
  const [focus, setFocus] = useState(0)

  const select = (index) => {
    setActive(index)
    if (TIMELINE[index].places?.length) setFocus(index)
  }

  return (
    <main className="flex h-svh flex-col overflow-hidden bg-[#161b16] pt-20 sm:pt-22">
      <h1 className="sr-only">Experience</h1>
      <WorldMap dots={DOTS} active={active} focus={focus} />
      <Timeline items={TIMELINE} onSelect={select} />
    </main>
  )
}
