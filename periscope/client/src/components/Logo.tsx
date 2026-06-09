interface LogoProps {
  size?: number;
  className?: string;
}

// Custom inline SVG logo — a periscope/optic mark: an angled scope barrel with
// a watching lens and a faint sightline, in the warm-gold accent.
export function Logo({ size = 28, className }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-label="Periscope"
      role="img"
      className={className}
      data-testid="img-logo"
    >
      <circle cx="24" cy="24" r="21" stroke="currentColor" strokeWidth="1.25" opacity="0.35" />
      {/* sightline crosshair */}
      <line x1="24" y1="6" x2="24" y2="14" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <line x1="24" y1="34" x2="24" y2="42" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <line x1="6" y1="24" x2="14" y2="24" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <line x1="34" y1="24" x2="42" y2="24" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      {/* periscope barrel */}
      <path
        d="M19 31 V20 a5 5 0 0 1 5-5 h6 a4 4 0 0 0 4-4 V9"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* lens / objective */}
      <circle cx="19" cy="31" r="3.4" fill="currentColor" />
      <circle cx="24" cy="24" r="1.6" fill="currentColor" opacity="0.85" />
    </svg>
  );
}
