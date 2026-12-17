/** Home page: the gallery with a caption under the centered frame. The center clip can wait until the opening film has settled into it. */

import { GalleryCaptions } from '../components/GalleryCaptions'
import { HomeVideos } from '../components/HomeVideos'

/**
 * @param {{ holdCenter?: boolean, dormant?: boolean, startSlide?: number }} props
 */
export default function HomeScreen({ holdCenter = false, dormant = false, startSlide = 0 }) {
  return (
    <div className={dormant ? 'invisible pointer-events-none' : undefined} inert={dormant}>
      <HomeVideos
        holdCenter={holdCenter}
        autoAdvance={!dormant}
        startSlide={startSlide}
        footer={(slide) => <GalleryCaptions slide={slide} />}
      />
    </div>
  )
}
