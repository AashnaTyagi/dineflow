interface BrandLogoProps {
  dark?: boolean;
  compact?: boolean;
}

export const BrandLogo = ({ dark = false, compact = false }: BrandLogoProps) => (
  <div className="inline-flex items-center gap-2.5 select-none">
    <div
      className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-sm ring-1 ${
        dark
          ? 'bg-brand-500 text-brand-950 ring-brand-400/30'
          : 'bg-brand-900 text-white ring-brand-800/20'
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-[19px] w-[19px]"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4.5 13.5a7.5 7.5 0 0 1 15 0" />
        <path d="M3 16.5h18" />
        <path d="M7 19.5h10" />
        <circle cx="12" cy="4.8" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    </div>
    {!compact && (
      <span
        className={`font-display text-lg font-extrabold tracking-tight ${
          dark ? 'text-white' : 'text-ink'
        }`}
      >
        Dine<span className={dark ? 'text-brand-400' : 'text-brand-700'}>Flow</span>
      </span>
    )}
  </div>
);
