/** Flat drawings for the example bakery site. Fixed colours: it's someone else's website. */

const line = {
  stroke: "#4A2413",
  strokeWidth: 3,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const Cake = () => (
  <svg viewBox="0 0 120 90" className="h-full w-full" aria-hidden>
    <path d="M60 10v14" {...line} stroke="#D8503A" strokeWidth={5} />
    <path d="M60 3c4 5 3 8 0 8s-4-3 0-8Z" fill="#FFB020" />
    <rect
      x="32"
      y="24"
      width="56"
      height="24"
      rx="4"
      fill="#FFF6EC"
      {...line}
    />
    <path
      d="M32 34c7 9 10-2 18 3s10 6 18 1 12 5 20-3v-7a4 4 0 0 0-4-4H36a4 4 0 0 0-4 4Z"
      fill="#F08BA0"
      {...line}
    />
    <rect
      x="18"
      y="48"
      width="84"
      height="30"
      rx="4"
      fill="#FFF6EC"
      {...line}
    />
    <path d="M18 63h84" {...line} stroke="#D8503A" />
    <path d="M8 80h104" {...line} strokeWidth={5} />
  </svg>
);

export const Loaf = () => (
  <svg viewBox="0 0 120 90" className="h-full w-full" aria-hidden>
    <path
      d="M12 58c0-24 22-38 48-38s48 14 48 38c0 14-8 18-20 18H32c-12 0-20-4-20-18Z"
      fill="#D9924A"
      {...line}
    />
    <path
      d="M36 32c8 6 10 16 8 26M58 27c8 6 10 18 8 30M80 31c7 6 9 15 7 25"
      {...line}
      stroke="#FBE3BF"
      strokeWidth={6}
      fill="none"
    />
    <path d="M8 80h104" {...line} strokeWidth={5} />
  </svg>
);

export const Bun = () => (
  <svg viewBox="0 0 120 90" className="h-full w-full" aria-hidden>
    <circle cx="60" cy="44" r="33" fill="#E0A45E" {...line} />
    <path
      d="M60 44c0-6 9-6 9 2 0 11-18 11-18-2 0-17 28-17 28 2 0 23-37 22-37-3 0-15 12-22 22-21"
      fill="none"
      {...line}
      stroke="#7A3E1D"
      strokeWidth={4}
    />
    <path
      d="M38 28c6-9 18-13 28-10"
      fill="none"
      stroke="#FFF6EC"
      strokeWidth={5}
      strokeLinecap="round"
    />
    <path d="M8 80h104" {...line} strokeWidth={5} />
  </svg>
);
