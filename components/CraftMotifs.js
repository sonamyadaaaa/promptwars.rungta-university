"use client";

/**
 * Chhattisgarh Craft Motifs & Lightweight Inline Illustrations
 * Each inline SVG is < 2 KB, inspired sparingly by Dhokra brass dots,
 * Godna line geometry, and paddy stalks — never placed behind body text.
 */

export function DhokraDivider({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`my-1 flex items-center justify-center gap-3 text-accent ${className}`}
    >
      <span className="h-[2px] flex-1 bg-border" />
      <svg
        viewBox="0 0 88 16"
        className="h-4 w-22 shrink-0"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="8" cy="8" r="2.5" fill="currentColor" />
        <circle cx="22" cy="8" r="2.5" fill="currentColor" />
        <path
          d="M36 8L44 2L52 8L44 14L36 8Z"
          stroke="currentColor"
          strokeWidth="2.2"
          fill="#EAF3EC"
        />
        <circle cx="44" cy="8" r="2" fill="#185634" />
        <circle cx="66" cy="8" r="2.5" fill="currentColor" />
        <circle cx="80" cy="8" r="2.5" fill="currentColor" />
      </svg>
      <span className="h-[2px] flex-1 bg-border" />
    </div>
  );
}

/**
 * Simple warm flat/line-style inline SVG of an elderly woman & man
 * helped by a large glowing phone (under 2 KB).
 */
export function VillageEldersIllustration({ className = "h-28 w-40" }) {
  return (
    <svg
      viewBox="0 0 180 120"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Warm paddy halo */}
      <ellipse cx="90" cy="102" rx="76" ry="10" fill="#EAF3EC" />

      {/* Elderly woman (left) */}
      <circle cx="46" cy="36" r="13" fill="#FFF3D1" stroke="#185634" strokeWidth="2.5" />
      <circle cx="46" cy="22" r="5" fill="#141D17" />
      <circle cx="46" cy="33" r="1.8" fill="#A81E18" />
      <path
        d="M26 88C26 67 35 55 46 55C57 55 66 67 66 88"
        fill="#EAF3EC"
        stroke="#185634"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M34 62L58 82"
        stroke="#F2A900"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Helpful Phone in center */}
      <rect
        x="73"
        y="30"
        width="34"
        height="58"
        rx="7"
        fill="#FFFFFF"
        stroke="#141D17"
        strokeWidth="2.5"
      />
      <circle cx="90" cy="54" r="11" fill="#185634" stroke="#F2A900" strokeWidth="2.5" />
      <path
        d="M90 49V56M86 53C86 55.2 87.8 57 90 57C92.2 57 94 55.2 94 53M90 57V60"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M84 76H96" stroke="#185634" strokeWidth="2.5" strokeLinecap="round" />

      {/* Gentle voice wave arcs */}
      <path
        d="M111 46C114 49 114 55 111 58"
        stroke="#F2A900"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M69 46C66 49 66 55 69 58"
        stroke="#F2A900"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Elderly man (right) */}
      <circle cx="134" cy="36" r="13" fill="#FFF3D1" stroke="#185634" strokeWidth="2.5" />
      <path
        d="M123 30C127 25 141 25 145 30"
        stroke="#141D17"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M127 40C130 43 138 43 141 40"
        stroke="#3B473E"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M114 88C114 67 123 55 134 55C145 55 154 67 154 88"
        fill="#FFFFFF"
        stroke="#185634"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Minimal friendly empty-state basket & rice grain motif (< 1.5 KB).
 */
export function EmptyCraftIllustration({ className = "h-24 w-32" }) {
  return (
    <svg
      viewBox="0 0 128 96"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <ellipse cx="64" cy="80" rx="46" ry="8" fill="#EAF3EC" />
      <path
        d="M32 42H96L88 74C87 77 84 79 80 79H48C44 79 41 77 40 74L32 42Z"
        fill="#FFF3D1"
        stroke="#185634"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M26 42H102" stroke="#185634" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M44 55H84" stroke="#F2A900" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="54" cy="66" r="2.2" fill="#185634" />
      <circle cx="64" cy="66" r="2.2" fill="#F2A900" />
      <circle cx="74" cy="66" r="2.2" fill="#185634" />
      <path
        d="M64 16C68 22 68 29 64 34C60 29 60 22 64 16Z"
        fill="#EAF3EC"
        stroke="#185634"
        strokeWidth="2.2"
      />
    </svg>
  );
}
