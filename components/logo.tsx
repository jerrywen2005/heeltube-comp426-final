/**
 * The HeelTube logo: a Carolina-blue play button and a two-tone wordmark
 * (Carolina blue + navy, or white in dark mode), with the "Chapel Hill
 * Creators" tagline on wider screens. Drawn as SVG and text so it stays
 * sharp at any size and follows the light/dark theme.
 */

export function PlayMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 28" className={className} aria-hidden>
      <defs>
        <linearGradient id="heeltube-mark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6fb4e1" />
          <stop offset="1" stopColor="#3a88c0" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="26" rx="8" fill="url(#heeltube-mark)" />
      <path d="M16 8.5v11l9.5-5.5z" fill="#ffffff" />
    </svg>
  );
}

export default function Logo() {
  return (
    <span className="flex items-center gap-2">
      <PlayMark className="h-7 w-10 shrink-0 drop-shadow-sm" />
      <span className="flex flex-col leading-none">
        <span className="text-xl font-black tracking-tight uppercase">
          <span className="text-carolina">Heel</span>
          <span className="text-brand">Tube</span>
        </span>
        <span className="text-brand/70 hidden pt-0.5 text-[9px] font-bold tracking-[0.18em] uppercase sm:block">
          Chapel Hill Creators
        </span>
      </span>
    </span>
  );
}
