/** Root shell. Plays the opening film into the gallery on a home reload; other views open in place. */

import { useState } from 'react'
import { CursorTrail } from './components/CursorTrail'
import { IntroFilm } from './components/IntroFilm'
import { NavBar } from './components/NavBar'
import { TriangleCursor } from './components/TriangleCursor'
import { usePlaylist } from './hooks/usePlaylist'
import { useView } from './hooks/useView'
import ConnectScreen from './screens/ConnectScreen'
import ExperienceScreen from './screens/ExperienceScreen'
import HomeScreen from './screens/HomeScreen'
import { readGallerySlide } from './utils/gallerySlide'
import { readView } from './utils/views'

const bootView = readView() ?? 'home'
const bootSlide = readGallerySlide()
const playIntro = bootView === 'home'

export default function App() {
  const [centerHeld, setCenterHeld] = useState(playIntro)
  const [introOn, setIntroOn] = useState(playIntro)
  const [revealed, setRevealed] = useState(!playIntro)
  const requested = useView()
  // The visit track starts with the intro. Click-to-pause waits until the chrome is up.
  const playlist = usePlaylist(revealed)
  // The opening film lands on the gallery, so home stays up until it has finished.
  const view = introOn ? 'home' : requested

  const screen =
    view === 'experience' ? (
      <ExperienceScreen />
    ) : view === 'connect' ? (
      <ConnectScreen />
    ) : (
      <HomeScreen holdCenter={centerHeld} dormant={playIntro && !revealed} startSlide={bootSlide} />
    )

  return (
    <>
      {screen}
      {introOn ? (
        <IntroFilm
          onArrive={() => setCenterHeld(false)}
          onCenter={() => setRevealed(true)}
          onDone={() => setIntroOn(false)}
        />
      ) : null}
      {revealed ? <CursorTrail /> : null}
      {revealed ? (
        <NavBar
          view={view}
          playing={playlist.playing}
          onToggle={playlist.toggle}
          onPrevious={playlist.previous}
          onNext={playlist.next}
        />
      ) : null}
      {revealed ? <TriangleCursor /> : null}
    </>
  )
}
