// A shared 24-unit ink grid keeps the small stickers legible at different HUD sizes.
const drawings = {
  tulip: <>
    <path fill="#ff6b5b" d="M2.4 10Q3 1 7.5 7Q12-1 16 6.8Q21 1 21.7 10C23 24 2 25.5 2.4 10Z" />
    <path d="M8.6 11v1m6.7-1.2v1M10 15q2.2 2 4.3-.2" />
  </>,
  replay: <path d="M5 3.5 4.3 10 11 9M5 9C8-1 23 3 20 14.5 18 23 4.5 22 4 14" strokeWidth="2.8" />,
  hand: <path fill="#fff8e7" d="M9 15V4.3a2 2 0 0 1 4 0v6c.8-1.6 3.6-1 3.6 1 1-1 3-.2 3 1.5 3 .2 1.5 7.5-1.6 9H9c-2-1-3-4.5-5.6-7.2-2-3 1.8-5 5.6.4Z" />,
  auto: <>
    <circle cx="12" cy="13" r="8.5" fill="#fffdf7" />
    <path d="m3 6 3-3m12 0 3 3m-9 2v5l3 1.8M6 20l-1 1.5M18 20l1 1.5" />
  </>,
  morning: <>
    <path d="M4 17a8 8 0 0 1 16 0" fill="#ffb632" />
    <path stroke="#e8382f" d="M1.5 17h21M4 7l1.5 1.5M12 3v2.4m8 1.7-1.5 1.6" />
    <path stroke="#e87827" d="M8 20h8" />
  </>,
  afternoon: <>
    <circle cx="12" cy="12" r="6.7" fill="#ffd23f" />
    <path d="M12 1v1.6M12 21v1.8M1 12h1.8m18.5 0H23M4.2 4.2l1.3 1.3m13 13 1.4 1.3M4 20l1.4-1.5M18.5 5.4 20 4" />
    <path d="M9.5 11v.6m5-.6v.6M10.6 14q1.5 1.4 3 0" strokeWidth="1.5" />
  </>,
  night: <path d="M16.5 3a9.3 9.3 0 1 0 3.2 16C11 19 8.8 8 16.5 3Z" fill="#ffdc58" />,
  star: <path d="m12 1 3.2 7 7.5 1-5.3 5.4 1.3 7.7-7-3.9-6.5 3.5 1.2-7.4L1 8.6l7.5-.7Z" fill="#ff725c" />,
  notes: <>
    <path d="m12 10-.5 11" />
    <circle cx="12" cy="8" r="5" fill="#ff6955" />
    <path stroke="#fff4d7" d="m10 6 .6-.3" />
  </>,
  resume: <>
    <path d="M8 8C7 1 17 1 16 8M3 13v5m18-5v5" />
    <rect x="5" y="7" width="14" height="14" rx="4" fill="#ffc538" />
    <rect x="8" y="13" width="8" height="5" rx="1.7" fill="#ffefaf" />
  </>,
  projects: <>
    <path d="M3 10h18v10H3z" fill="#574331" />
    <path d="M2 5.5 20 3l.7 4.5L3 10z" fill="#fffdf7" />
    <path d="m6 5 3 4m3-5 3 4" />
    <path d="M10 12.5v5l5-2.5z" fill="#fffdf7" stroke="none" />
  </>,
  experience: <>
    <path d="M2 8q0-3 3-3h12q3 0 3.5 3l1.5 6q.5 4-3 4H5q-3 0-3-3Z" fill="#ffca39" />
    <path d="M5 8h5v4H5zm9 0h4l1 4h-5z" fill="#cfebff" />
    <circle cx="6.5" cy="18" r="2.6" fill="#eee0c8" />
    <circle cx="17.5" cy="18" r="2.6" fill="#eee0c8" />
  </>,
  bubble: <>
    <path d="M4 16C-5 0 23-1 22 12q-1 9-13 7l-6 2Z" fill="#fffdf7" />
    <path d="M8 11h.2m3.8 0h.2m3.8 0h.2" strokeWidth="3.2" />
  </>,
  sparks: <path d="M6 15 2 7m10 6 3-10m2 14 5-5" stroke="#ffd23f" strokeWidth="3" />,
}

export function HudIcon({ name, className }: { name: keyof typeof drawings; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"
      fill="none" stroke="#2b2118" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {drawings[name]}
    </svg>
  )
}
