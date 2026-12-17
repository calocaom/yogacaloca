/** Let's connect: portfolio contact lines without LinkedIn, in Faculty Glyphic over the copper rain. */

import { CopperRain } from '../components/CopperRain'
import { EMAIL, PHONE, PHONE_HREF } from '../data/contact'

const COPPER = 'rgb(230, 170, 90)'

function EmailIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[0.85em] shrink-0 [-webkit-text-stroke:0]">
      <rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke={COPPER} strokeWidth="1.75" />
      <path d="M4 7l8 6 8-6" fill="none" stroke={COPPER} strokeWidth="1.75" strokeLinejoin="round" />
    </svg>
  )
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[0.85em] shrink-0 [-webkit-text-stroke:0]">
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" fill="none" stroke={COPPER} strokeWidth="1.75" />
      <path d="M10 5.25h4" fill="none" stroke={COPPER} strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="12" cy="18.25" r="1" fill="none" stroke={COPPER} strokeWidth="1.5" />
    </svg>
  )
}

/**
 * @param {{ text: string, href: string, ariaLabel: string, icon: 'email' | 'phone' }} props
 */
function ContactLine({ text, href, ariaLabel, icon }) {
  return (
    <a
      href={href}
      aria-label={ariaLabel}
      className="relative z-10 flex w-fit max-w-full items-center gap-[0.35em] px-1 py-2 font-faculty text-[clamp(1rem,5vw,3.75rem)] font-normal tracking-[0.12em] text-white uppercase transition-opacity hover:opacity-90 [-webkit-text-stroke:0] sm:text-transparent sm:[-webkit-text-stroke:2px_rgba(255,255,255,0.9)]"
    >
      {icon === 'email' ? <EmailIcon /> : <PhoneIcon />}
      <span>{text.toUpperCase()}</span>
    </a>
  )
}

export default function ConnectScreen() {
  return (
    <main className="relative flex h-svh flex-col items-center justify-center gap-10 overflow-hidden bg-[#1A1916] px-4 pt-20 sm:gap-14 sm:px-6 sm:pt-22">
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <CopperRain />
      </div>
      <h1 className="sr-only">Let&apos;s connect</h1>
      <ContactLine text={EMAIL} href={`mailto:${EMAIL}`} ariaLabel={`Email ${EMAIL}`} icon="email" />
      <ContactLine text={PHONE} href={`tel:${PHONE_HREF}`} ariaLabel={`Call ${PHONE}`} icon="phone" />
    </main>
  )
}
