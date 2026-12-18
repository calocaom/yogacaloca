/** Top bar. The logo returns home. Wide screens list the links inline; smaller screens tuck them into a sliding menu. */

import { useEffect, useId, useState } from 'react'
import { goHome } from '../utils/galleryHome'
import { showView } from '../utils/views'
import { MenuButton } from './MenuButton'
import { SoundButton } from './SoundButton'

const DESKTOP_QUERY = '(min-width: 1024px)'

const LINKS = [
  { label: 'Home', href: '/', view: 'home' },
  { label: 'Experience', href: '#experience', view: 'experience' },
  { label: 'Mission', href: '#mission' },
]

const CONNECT = { label: "Let's connect", href: '#connect', view: 'connect' }

/**
 * Fixed bar across the top of the screen.
 * @param {{
 *   view: string,
 *   playing: boolean,
 *   onToggle: () => void,
 *   onPrevious: () => void,
 *   onNext: () => void,
 * }} props The view on screen, marked as the current link.
 */
export function NavBar({ view, playing, onToggle, onPrevious, onNext }) {
  const [open, setOpen] = useState(false)
  const drawerId = useId()

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY)
    const closeOnDesktop = (event) => {
      if (event.matches) setOpen(false)
    }
    media.addEventListener('change', closeOnDesktop)
    return () => media.removeEventListener('change', closeOnDesktop)
  }, [])

  useEffect(() => {
    if (!open) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  // Views swap in place so the intro doesn't replay. Home while already home glides the gallery back to its first slide.
  const follow = (event, link) => {
    setOpen(false)
    if (!link.view) return
    event.preventDefault()
    if (link.view !== view) showView(link.view)
    else if (link.view === 'home') goHome()
  }

  return (
    <header className={`fixed inset-x-0 top-0 z-50 ${view === 'connect' ? 'bg-[#1A1916]' : 'bg-[#161b16]'}`}>
      <div className="relative z-10 flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a
          href="/"
          aria-label="Yoga Caloca, home"
          onClick={(event) => follow(event, LINKS[0])}
          className="transition-opacity hover:opacity-80"
        >
          <img src="/images/logo.png" alt="" className="h-14 w-auto sm:h-16" />
        </a>

        <div className="flex items-center gap-2 lg:gap-8">
          <SoundButton
            onOpen={() => setOpen(false)}
            playing={playing}
            onToggle={onToggle}
            onPrevious={onPrevious}
            onNext={onNext}
          />
          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-8 font-niramit text-base font-light uppercase tracking-wider">
              {LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    aria-current={link.view === view ? 'page' : undefined}
                    onClick={(event) => follow(event, link)}
                    className={`nav-link transition-[color,font-weight] ${
                      link.view === view ? 'font-semibold tracking-[0.14em]' : 'font-light text-white/70'
                    }`}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={CONNECT.href}
                  aria-current={CONNECT.view === view ? 'page' : undefined}
                  onClick={(event) => follow(event, CONNECT)}
                  className={`nav-connect whitespace-nowrap rounded-full border px-4 py-2 transition-[color,border-color,font-weight] ${
                    CONNECT.view === view
                      ? 'border-[rgb(230,170,90)] font-semibold tracking-[0.14em]'
                      : 'border-white/40 font-light text-white'
                  }`}
                >
                  {CONNECT.label}
                </a>
              </li>
            </ul>
          </nav>

          <MenuButton
            open={open}
            onToggle={() => setOpen((current) => !current)}
            controls={drawerId}
            className="lg:hidden"
          />
        </div>
      </div>

      <MenuDrawer id={drawerId} open={open} view={view} onClose={() => setOpen(false)} onFollow={follow} />
    </header>
  )
}

/**
 * Full-screen menu that slides in from the right. Tapping outside the links closes it.
 * @param {{ id: string, open: boolean, view: string, onClose: () => void, onFollow: (event: MouseEvent, link: { view?: string }) => void }} props
 */
function MenuDrawer({ id, open, view, onClose, onFollow }) {
  return (
    <div
      id={id}
      inert={!open}
      onClick={onClose}
      className={`fixed inset-0 overflow-y-auto px-4 pt-28 pb-10 transition-[transform,visibility] duration-300 ease-out sm:px-6 lg:hidden ${
        view === 'connect' ? 'bg-[#1A1916]' : 'bg-[#161b16]'
      } ${open ? 'visible translate-x-0' : 'invisible translate-x-full'}`}
    >
      <nav aria-label="Menu">
        <ul
          onClick={(event) => event.stopPropagation()}
          className="ml-auto flex w-fit flex-col items-end gap-6 pt-6 text-right font-niramit text-3xl font-light leading-none tracking-wider uppercase sm:text-4xl md:text-5xl"
        >
          {[...LINKS, CONNECT].map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                aria-current={link.view === view ? 'page' : undefined}
                onClick={(event) => onFollow(event, link)}
                className={`nav-link transition-[color,font-weight,opacity] ${
                  link.view === view ? 'font-semibold tracking-[0.14em]' : 'font-light text-white/70'
                }`}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
