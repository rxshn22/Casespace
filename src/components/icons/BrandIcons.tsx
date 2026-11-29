/*
  Third-party brand marks used in Source pickers and sign in (Figma: devicon:figma 289:1878, Drive Icon 1827:29942, Google Icon 237:2652)
  Brand colors are part of each logo, so they are the one allowed exception to "no raw hex in components"
*/

type BrandIconProps = { size?: number; className?: string };

export function FigmaLogo({ size = 16, className }: BrandIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 38 57" className={className} aria-hidden="true">
      <path d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0z" fill="#1ABCFE" />
      <path d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0z" fill="#0ACF83" />
      <path d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19z" fill="#FF7262" />
      <path d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z" fill="#F24E1E" />
      <path d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z" fill="#A259FF" />
    </svg>
  );
}

export function GoogleDriveLogo({ size = 16, className }: BrandIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 87.3 78" className={className} aria-hidden="true">
      <path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" fill="#0066DA" />
      <path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0-1.2 4.5h27.5z" fill="#00AC47" />
      <path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z" fill="#EA4335" />
      <path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" fill="#00832D" />
      <path d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684FC" />
      <path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#FFBA00" />
    </svg>
  );
}

/** Google "G" for Continue with Google (Google Icon 237:2653) */
export function GoogleLogo({ size = 16, className }: BrandIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** Outlook mark for Continue with Outlook (Login System 237:2907) | simplified: envelope with the "O" tile */
export function OutlookLogo({ size = 16, className }: BrandIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path fill="#1A73C8" d="M17 9h24a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H17z" />
      <path fill="#2AA2EC" d="M17 9h24a3 3 0 0 1 3 3v7H17z" />
      <path fill="#0B5CAD" d="m44 20-13.5 9L17 20v19h24a3 3 0 0 0 3-3z" />
      <path fill="#50C2F5" d="m17 22 13.5 9L44 22v14a3 3 0 0 1-3 3H17z" opacity=".55" />
      <rect x="4" y="13" width="22" height="22" rx="3" fill="#0F6CBD" />
      <ellipse cx="15" cy="24" rx="5.6" ry="6.6" fill="none" stroke="#fff" strokeWidth="2.6" />
    </svg>
  );
}

/* Tool logos for onboarding (Onboarding Prompt 5 289:2711, Bento Doodle Strip tool slots) | SVGs exported from Figma */

export function CanvaLogo({ size = 16, className }: BrandIconProps) {
  const id = "canva-" + size;
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-a`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(3.09 14.18) rotate(-49.4) scale(12.37)">
          <stop stopColor="#6420FF" />
          <stop offset="1" stopColor="#6420FF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-b`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(4.24 1.82) rotate(54.7) scale(13.95)">
          <stop stopColor="#00C4CC" />
          <stop offset="1" stopColor="#00C4CC" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-c`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(3.09 14.18) rotate(-45.2) scale(12.22 5.62)">
          <stop stopColor="#6420FF" />
          <stop offset="1" stopColor="#6420FF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-d`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(6.54 2.16) rotate(66.5) scale(12.6 21.1)">
          <stop stopColor="#00C4CC" />
          <stop offset="1" stopColor="#00C4CC" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="8" cy="8" r="8" fill="#7D2AE7" />
      <circle cx="8" cy="8" r="8" fill={`url(#${id}-a)`} />
      <circle cx="8" cy="8" r="8" fill={`url(#${id}-b)`} />
      <circle cx="8" cy="8" r="8" fill={`url(#${id}-c)`} />
      <circle cx="8" cy="8" r="8" fill={`url(#${id}-d)`} />
      <path
        d="M11.4539 9.64105C11.3877 9.64105 11.3295 9.69685 11.2691 9.81865C10.5863 11.2031 9.40713 12.1827 8.04253 12.1827C6.46453 12.1827 5.48733 10.7583 5.48733 8.79065C5.48733 5.45705 7.34453 3.52985 8.97593 3.52985C9.73813 3.52985 10.2037 4.00885 10.2037 4.77125C10.2037 5.67605 9.68973 6.15505 9.68973 6.47405C9.68973 6.61725 9.77873 6.70405 9.95533 6.70405C10.6653 6.70405 11.4983 5.88845 11.4983 4.73605C11.4983 3.61905 10.5259 2.79785 8.89473 2.79785C6.19873 2.79785 3.80273 5.29725 3.80273 8.75545C3.80273 11.4323 5.33133 13.2015 7.68993 13.2015C10.1933 13.2015 11.6407 10.7107 11.6407 9.90205C11.6407 9.72305 11.5495 9.64105 11.4539 9.64105Z"
        fill="#fff"
      />
    </svg>
  );
}

export function SketchLogo({ size = 16, className }: BrandIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={className} aria-hidden="true">
      <path d="M3.491 1.292 8 .818l4.509.474L16 5.94l-8 9.242L0 5.94l3.491-4.648Z" fill="#FDB300" />
      <path d="M3.241 5.939 8 15.182 0 5.939h3.241Zm9.518 0L8 15.182l8-9.243h-3.241Z" fill="#EA6C00" />
      <path d="M3.24 5.939h9.519L8 15.182 3.24 5.939Z" fill="#FDAD00" />
      <path d="M8 .818 3.491 1.292 3.24 5.94 8 .818Zm0 0 4.508.474.251 4.648L8 .818Z" fill="#FDD231" />
      <path d="M16 5.94 12.509 1.292l.25 4.648H16Z" fill="#FDAD00" />
      <path d="M8 .818 3.24 5.939h9.519L8 .818Z" fill="#FEEEB7" />
      <path d="M0 5.94 3.491 1.292 3.241 5.94H0Z" fill="#FDAD00" />
    </svg>
  );
}

export function PhotoshopLogo({ size = 16, className }: BrandIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={className} aria-hidden="true">
      <path d="M2.833.2h10.334A2.833 2.833 0 0 1 16 3.034v9.933a2.833 2.833 0 0 1-2.833 2.833H2.833A2.833 2.833 0 0 1 0 12.967V3.034A2.833 2.833 0 0 1 2.833.2Z" fill="#001E36" />
      <path
        d="M5.73298 4.1665C5.53298 4.1665 5.33298 4.1665 5.12636 4.17325C4.91961 4.17988 4.72623 4.17988 4.54623 4.18663C4.36623 4.19325 4.19961 4.19325 4.03961 4.19988C3.88623 4.2065 3.77961 4.2065 3.66623 4.2065C3.61961 4.2065 3.59961 4.23313 3.59961 4.27988V11.1399C3.59961 11.1999 3.62623 11.2266 3.67961 11.2266H4.97298C5.01961 11.2199 5.05298 11.1799 5.04623 11.1333V8.99325C5.17286 8.99325 5.26623 8.99325 5.33298 8.99988C5.39961 9.0065 5.50623 9.0065 5.66623 9.0065C6.21298 9.0065 6.71298 8.9465 7.16623 8.77988C7.59961 8.61988 7.97298 8.33988 8.23961 7.9665C8.50628 7.59317 8.63961 7.11984 8.63961 6.5465C8.63961 6.2465 8.58636 5.95988 8.48636 5.67988C8.3804 5.39462 8.21441 5.13544 7.99961 4.91988C7.74609 4.67358 7.44091 4.48682 7.10623 4.37313C6.73286 4.23313 6.27961 4.1665 5.73298 4.1665ZM5.88173 5.47963C6.11923 5.48413 6.35048 5.52563 6.56623 5.61313C6.75961 5.6865 6.91961 5.81988 7.03298 5.99313C7.13931 6.17243 7.1925 6.37826 7.18636 6.58663C7.18636 6.87988 7.11961 7.10663 6.97961 7.27325C6.83286 7.43988 6.64623 7.56663 6.43298 7.62663C6.18623 7.70663 5.92623 7.7465 5.66623 7.7465H5.31286C5.23286 7.7465 5.14636 7.73988 5.05298 7.73325V5.49325C5.09961 5.4865 5.19298 5.47988 5.32636 5.48663C5.45298 5.47988 5.60623 5.47988 5.77961 5.47988C5.81378 5.47905 5.84782 5.47896 5.88173 5.47963ZM11.473 5.82C10.9996 5.82 10.6062 5.89325 10.293 6.05325C10.0064 6.18663 9.75961 6.39988 9.59298 6.6665C9.44636 6.91325 9.36623 7.1865 9.36623 7.47325C9.36054 7.7091 9.41322 7.94269 9.51961 8.15325C9.64429 8.37746 9.81741 8.57104 10.0264 8.71988C10.3196 8.92046 10.6379 9.08183 10.973 9.19988C11.2996 9.3265 11.5196 9.4265 11.6264 9.51313C11.733 9.59988 11.7864 9.6865 11.7864 9.77988C11.7864 9.89988 11.713 10.0133 11.6064 10.0599C11.4864 10.1199 11.3064 10.1533 11.053 10.1533C10.7864 10.1533 10.5196 10.1199 10.2662 10.0533C9.97531 9.98828 9.69637 9.87806 9.43961 9.72663C9.41961 9.71325 9.39961 9.70663 9.37961 9.72C9.35961 9.73325 9.35298 9.75988 9.35298 9.77988V10.9399C9.34636 10.9933 9.37961 11.0399 9.42636 11.0665C9.64255 11.1675 9.87122 11.2393 10.1064 11.2799C10.4064 11.3399 10.7062 11.3665 11.0129 11.3665C11.4929 11.3665 11.893 11.2933 12.2196 11.1533C12.5196 11.0333 12.7796 10.8266 12.9662 10.5599C13.141 10.2976 13.2317 9.98836 13.2262 9.67325C13.2328 9.43522 13.1802 9.19928 13.073 8.98663C12.9462 8.75988 12.7662 8.57325 12.5462 8.43325C12.2244 8.23114 11.8798 8.06776 11.5196 7.9465C11.3588 7.87993 11.2008 7.80653 11.0462 7.7265C10.9596 7.67988 10.8796 7.61988 10.8196 7.5465C10.7796 7.49313 10.753 7.43325 10.753 7.37325C10.753 7.31325 10.773 7.24663 10.8062 7.19325C10.853 7.12663 10.9262 7.07988 11.0129 7.05988C11.1396 7.02663 11.2796 7.0065 11.4129 7.01313C11.6662 7.01313 11.9129 7.0465 12.1596 7.09988C12.3864 7.1465 12.5996 7.21988 12.7996 7.32663C12.8262 7.33988 12.8596 7.33988 12.9196 7.32663C12.93 7.31891 12.9385 7.30884 12.9443 7.29724C12.9501 7.28565 12.9531 7.27285 12.953 7.25988V6.17325C12.953 6.1465 12.9462 6.11988 12.9396 6.09325C12.9262 6.06663 12.8996 6.03988 12.873 6.03325C12.6891 5.9581 12.4964 5.90657 12.2996 5.87988C12.0259 5.84002 11.7496 5.82009 11.473 5.82Z"
        fill="#31A8FF"
      />
    </svg>
  );
}

/** tone "muted" is the grey mark in the prompt chip, "color" the brown and orange one in the tool slots (as drawn in Figma) */
export function IllustratorLogo({ size = 16, className, tone = "color" }: BrandIconProps & { tone?: "color" | "muted" }) {
  const box = tone === "color" ? "#5D4037" : "#A3A3AB";
  const mark = tone === "color" ? "#FFB74D" : "#1A1A1D";
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={className} aria-hidden="true">
      <rect width="16" height="16" rx="2.286" fill={box} />
      <path
        d="M10.6717 5.2852C10.6039 5.28664 10.5365 5.27465 10.4733 5.24992C10.4101 5.22519 10.3525 5.1882 10.3037 5.1411C10.2095 5.03848 10.1589 4.90321 10.1628 4.76395C10.1605 4.69609 10.1726 4.6285 10.1983 4.56563C10.224 4.50277 10.2626 4.44603 10.3117 4.39913C10.4116 4.30614 10.5433 4.25479 10.6798 4.25556C10.7491 4.25194 10.8184 4.26284 10.8832 4.28756C10.9481 4.31229 11.0071 4.35029 11.0564 4.39913C11.1457 4.50252 11.1942 4.63499 11.1928 4.77164C11.1913 4.90828 11.1399 5.03967 11.0483 5.1411C10.9996 5.19078 10.9408 5.22934 10.8757 5.25412C10.8107 5.27891 10.7411 5.28986 10.6717 5.2852ZM10.1424 6.35717H11.2139V11.7143H10.1424V6.35717ZM7.12637 5.29645L7.12101 5.28574H6.00672C5.99062 5.28838 5.97613 5.29705 5.96618 5.30998C5.95624 5.32291 5.95158 5.33914 5.95315 5.35538C5.95338 5.48819 5.94263 5.62078 5.92101 5.75181C5.89422 5.82145 5.87815 5.8911 5.85672 5.95003L5.71208 6.36788L3.71387 11.7143H4.8603L5.26208 10.6429H8.06922L8.49244 11.7143H9.64958L7.12637 5.29645ZM5.66387 9.57145L6.62815 6.9786L6.63351 7.00003L6.64422 7.02145L7.43708 9.03574L7.64601 9.57145H5.66387Z"
        fill={mark}
      />
    </svg>
  );
}

export function GoogleDocsLogo({ size = 16, className }: BrandIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={className} aria-hidden="true">
      <path d="M11.451 15.126H5.544c-.769 0-1.153 0-1.458-.121a1.84 1.84 0 0 1-.965-.965C3 13.735 3 13.35 3 12.582V2.544c0-.769 0-1.153.12-1.458A1.84 1.84 0 0 1 4.087.12C4.39 0 4.775 0 5.544 0h3.3l4.709 4.709c.143.143.214.214.269.295a1 1 0 0 1 .16.387c.018.096.018.198.018.402-.003 4.204-.005 4.245-.005 6.786 0 .77 0 1.156-.121 1.46a1.84 1.84 0 0 1-.965.966c-.305.12-.69.12-1.458.12Z" fill="#3186FF" />
      <path d="M13.57 4.726a1.27 1.27 0 0 0-.773-.257H9.944a1.1 1.1 0 0 1-1.1-1.1V0l4.726 4.726Z" fill="#76BBFF" />
      <path d="M10.735 9.11h-4.47a.516.516 0 0 0 0 1.031h4.47a.516.516 0 0 0 0-1.031ZM9.36 11.602H6.265a.516.516 0 0 0 0 1.031H9.36a.516.516 0 0 0 0-1.031Z" fill="#fff" />
    </svg>
  );
}

/** white mark drawn in currentColor, so it stays visible on a light selected chip */
export function FramerLogo({ size = 16, className }: BrandIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={className} aria-hidden="true">
      <path d="M4 .005h9.993v5H8.993L4 .005Zm0 5h5l5 5H9v5l-5-5v-5Z" fill="currentColor" />
    </svg>
  );
}
