export function FulcroIcon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="128" height="128" rx="28" fill="#3584e4" />
      <rect
        x="4"
        y="4"
        width="120"
        height="120"
        rx="24"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="2"
      />
      {/* Base do fulcro */}
      <path d="M40 100H88L64 60L40 100Z" fill="#ffffff" />
      {/* Alavanca inclinada */}
      <g transform="rotate(-14 64 56)">
        <rect x="20" y="47" width="88" height="12" rx="6" fill="#ffffff" />
      </g>
      {/* Pino de articulação */}
      <circle cx="64" cy="57" r="6" fill="#3584e4" />
      <circle cx="64" cy="57" r="2.5" fill="#ffffff" />
    </svg>
  );
}
