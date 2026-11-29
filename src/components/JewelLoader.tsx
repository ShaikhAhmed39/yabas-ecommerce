/**
 * Loading indicator in the shop's own style: a solitaire ring whose band draws itself while the diamond sparkles.
 * Uses the surrounding text colour, so it is gold on cream pages and cream on dark buttons.
 * Motion is switched off for visitors who prefer reduced motion (the ring then simply stays drawn).
 */
export function JewelLoader({ size = 24, label = 'Please wait', className = '' }: { size?: number; label?: string; className?: string }) {
  return (
    <svg role="img" aria-label={label} width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
      <circle className="jl-band" cx="24" cy="32" r="11" stroke="currentColor" strokeWidth="3" strokeLinecap="round" pathLength="100" />
      <g className="jl-gem">
        <path d="M24 3.5l6 6.5-6 8.5-6-8.5z" fill="currentColor" />
        <path d="M18 10h12M24 3.5v15" stroke="rgba(255,255,255,.55)" strokeWidth="1" />
      </g>
      <path className="jl-spark" d="M38 6v6M35 9h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
