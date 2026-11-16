import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="16 0 146 134"
      role="img"
      aria-label="Mojo"
      className={cn("h-8 w-auto", className)}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="mojo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8167FF" />
          <stop offset="1" stopColor="#5A3DF0" />
        </linearGradient>
        <linearGradient id="mojo-coin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFC94D" />
          <stop offset="1" stopColor="#FFA000" />
        </linearGradient>
      </defs>
      <rect x="20" y="10" width="120" height="120" rx="28" fill="url(#mojo-bg)" />
      <polyline
        points="52,98 52,46 80,76 108,46 108,98"
        fill="none"
        stroke="#fff"
        strokeWidth="14"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="134" cy="24" r="22" fill="url(#mojo-coin)" stroke="#fff" strokeWidth="3" />
      <text x="134" y="34" textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontSize="28" fontWeight="700" fill="#8A4B00">$</text>
    </svg>
  );
}