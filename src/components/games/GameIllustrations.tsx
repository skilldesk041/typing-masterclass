import React from "react";

interface IllustrationProps {
  className?: string;
}

export const FallingWordsArt: React.FC<IllustrationProps> = ({ className = "" }) => (
  <svg
    viewBox="0 0 132 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-[120px] h-[88px] shrink-0 select-none ${className}`}
    aria-hidden="true"
  >
    {/* Subtle falling trails */}
    <line x1="22" y1="8" x2="22" y2="62" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 4" />
    <line x1="68" y1="2" x2="68" y2="48" stroke="#93c5fd" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="106" y1="10" x2="106" y2="66" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="2 4" />
    <line x1="42" y1="68" x2="42" y2="88" stroke="#e2e8f0" strokeWidth="1.5" strokeLinecap="round" />

    {/* learn pill */}
    <g>
      <rect x="48" y="16" width="52" height="24" rx="7" fill="#93c5fd" fillOpacity="0.9" />
      <text
        x="74"
        y="32"
        textAnchor="middle"
        fill="#0f172a"
        fontSize="12"
        fontWeight="600"
        fontFamily="Inter, system-ui, sans-serif"
      >
        learn
      </text>
      <path d="M74 44v6m-3-3l3 3 3-3" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </g>

    {/* type pill */}
    <g>
      <rect x="8" y="42" width="44" height="23" rx="7" fill="#c4b5fd" fillOpacity="0.92" />
      <text
        x="30"
        y="58"
        textAnchor="middle"
        fill="#1e1b4b"
        fontSize="11.5"
        fontWeight="600"
        fontFamily="Inter, system-ui, sans-serif"
      >
        type
      </text>
    </g>

    {/* speed pill */}
    <g>
      <rect x="64" y="58" width="54" height="23" rx="7" fill="#e2e8f0" className="dark:fill-slate-700" />
      <text
        x="91"
        y="74"
        textAnchor="middle"
        fill="#0f172a"
        className="dark:fill-slate-100"
        fontSize="11.5"
        fontWeight="600"
        fontFamily="Inter, system-ui, sans-serif"
      >
        speed
      </text>
    </g>
  </svg>
);

export const SpeedRaceArt: React.FC<IllustrationProps> = ({ className = "" }) => (
  <svg
    viewBox="0 0 144 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-[132px] h-[88px] shrink-0 select-none ${className}`}
    aria-hidden="true"
  >
    {/* Checkered flag */}
    <g transform="translate(88, 6) rotate(4)">
      <path d="M0 0C8 -3 16 3 24 0C32 -3 40 3 48 0V18C40 21 32 15 24 18C16 21 8 15 0 18V0Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" />
      <rect x="2" y="2" width="7" height="5" fill="#1e293b" />
      <rect x="16" y="2" width="7" height="5" fill="#1e293b" />
      <rect x="30" y="2" width="7" height="5" fill="#1e293b" />
      <rect x="9" y="7" width="7" height="5" fill="#1e293b" />
      <rect x="23" y="7" width="7" height="5" fill="#1e293b" />
      <rect x="37" y="7" width="7" height="5" fill="#1e293b" />
      <rect x="2" y="12" width="7" height="5" fill="#1e293b" />
      <rect x="16" y="12" width="7" height="5" fill="#1e293b" />
      <rect x="30" y="12" width="7" height="5" fill="#1e293b" />
    </g>

    {/* Curving race track */}
    <path
      d="M4 76C26 56 62 32 126 30C102 48 118 70 138 86H4V76Z"
      fill="#cbd5e1"
      fillOpacity="0.65"
    />
    <path
      d="M22 76C48 56 76 42 124 38"
      stroke="#ffffff"
      strokeWidth="2"
      strokeDasharray="6 6"
      strokeLinecap="round"
    />
    <path d="M12 88C54 78 92 78 134 86" stroke="#94a3b8" strokeWidth="1.5" strokeOpacity="0.5" />

    {/* Sleek sports car */}
    <g transform="translate(52, 46)">
      <ellipse cx="36" cy="30" rx="34" ry="5" fill="#0f172a" fillOpacity="0.2" />
      {/* Body */}
      <path
        d="M6 21C8 14 16 12 24 11L35 3C42 1 54 1 60 6L68 13C73 14 75 18 74 23H4C3 22 4 21 6 21Z"
        fill="#f8fafc"
        stroke="#334155"
        strokeWidth="1.4"
      />
      {/* Windshield */}
      <path d="M26 11L36 4.5C43 3 52 3.5 56 7L60 11H26Z" fill="#334155" />
      {/* Headlight */}
      <path d="M8 17L15 16" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
      {/* Side stripe */}
      <path d="M22 18L56 17" stroke="#64748b" strokeWidth="1.3" strokeLinecap="round" />
      {/* Wheels */}
      <circle cx="20" cy="24" r="6.5" fill="#0f172a" />
      <circle cx="20" cy="24" r="2.8" fill="#cbd5e1" />
      <circle cx="58" cy="24" r="6.5" fill="#0f172a" />
      <circle cx="58" cy="24" r="2.8" fill="#cbd5e1" />
    </g>
  </svg>
);

export const WordShooterArt: React.FC<IllustrationProps> = ({ className = "" }) => (
  <svg
    viewBox="0 0 132 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-[120px] h-[88px] shrink-0 select-none ${className}`}
    aria-hidden="true"
  >
    {/* Corner targeting brackets */}
    <path d="M20 30V20H30" stroke="#334155" className="dark:stroke-slate-300" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M102 20H112V30" stroke="#334155" className="dark:stroke-slate-300" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M20 66V76H30" stroke="#334155" className="dark:stroke-slate-300" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M102 76H112V66" stroke="#334155" className="dark:stroke-slate-300" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

    {/* Crosshair ticks */}
    <line x1="66" y1="10" x2="66" y2="20" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="66" y1="76" x2="66" y2="86" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="8" y1="48" x2="18" y2="48" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="114" y1="48" x2="124" y2="48" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />

    {/* Subtle flying spark */}
    <rect x="94" y="18" width="5" height="2" rx="1" transform="rotate(-12 94 18)" fill="#64748b" />
    <rect x="28" y="72" width="6" height="2" rx="1" transform="rotate(8 28 72)" fill="#94a3b8" />

    {/* Target word card */}
    <g transform="rotate(-6 66 48)">
      <rect x="22" y="34" width="88" height="28" rx="8" fill="#dbeafe" fillOpacity="0.85" className="dark:fill-slate-800" />
      <text
        x="66"
        y="53"
        textAnchor="middle"
        fill="#0f172a"
        className="dark:fill-slate-100"
        fontSize="14.5"
        fontWeight="700"
        fontFamily="Inter, system-ui, sans-serif"
        letterSpacing="-0.2"
      >
        computer
      </text>
    </g>
  </svg>
);

export const SpaceTypingArt: React.FC<IllustrationProps> = ({ className = "" }) => (
  <svg
    viewBox="0 0 132 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-[120px] h-[88px] shrink-0 select-none ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="ufoBeam" x1="66" y1="36" x2="66" y2="88" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#64748b" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0.02" />
      </linearGradient>
    </defs>

    {/* Subtle tractor beam */}
    <path d="M44 40H88L108 90H24L44 40Z" fill="url(#ufoBeam)" />

    {/* Tiny stars */}
    <circle cx="22" cy="18" r="1.5" fill="#94a3b8" />
    <circle cx="110" cy="24" r="1.8" fill="#94a3b8" />
    <circle cx="96" cy="12" r="1" fill="#cbd5e1" />
    <circle cx="34" cy="46" r="1" fill="#cbd5e1" />

    {/* UFO Dome */}
    <path d="M44 28C44 16 54 10 66 10C78 10 88 16 88 28H44Z" fill="#475569" />
    <path d="M51 22C54 16 61 13 68 13" stroke="#93c5fd" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.65" />

    {/* UFO Saucer Body */}
    <ellipse cx="66" cy="31" rx="44" ry="12" fill="#334155" />
    <ellipse cx="66" cy="28" rx="40" ry="7.5" fill="#64748b" />
    <ellipse cx="66" cy="35" rx="22" ry="4" fill="#1e293b" />

    {/* UFO Lights */}
    <circle cx="36" cy="31" r="2.5" fill="#bae6fd" />
    <circle cx="51" cy="34" r="2.5" fill="#e0f2fe" />
    <circle cx="66" cy="35" r="2.5" fill="#bae6fd" />
    <circle cx="81" cy="34" r="2.5" fill="#e0f2fe" />
    <circle cx="96" cy="31" r="2.5" fill="#bae6fd" />
  </svg>
);

export const ZombieTypingArt: React.FC<IllustrationProps> = ({ className = "" }) => (
  <svg
    viewBox="0 0 132 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-[120px] h-[88px] shrink-0 select-none ${className}`}
    aria-hidden="true"
  >
    {/* Misty moonlight backdrop */}
    <circle cx="72" cy="48" r="38" fill="#cbd5e1" fillOpacity="0.4" />
    <circle cx="52" cy="34" r="18" fill="#e2e8f0" fillOpacity="0.55" />

    {/* Ground hill */}
    <path d="M4 86C24 68 58 66 86 72C104 75 118 76 128 84V92H4V86Z" fill="#64748b" fillOpacity="0.65" />

    {/* Small tombstone */}
    <path d="M18 82V68C18 62 24 60 28 60C32 60 36 62 36 68V82H18Z" fill="#475569" fillOpacity="0.8" />
    <path d="M27 65V73M24 68H30" stroke="#94a3b8" strokeWidth="1.2" strokeLinecap="round" />

    {/* Rising zombie hand */}
    <g fill="#334155" className="dark:fill-slate-400">
      <path d="M62 84L65 56C65.5 52 63 45 60 40C59 38 61 36 63 38L67 45L69 32C69.5 29 73 29.5 72.5 33L71 45L76 34C77 31 80.5 32.5 79.5 35.5L75.5 47L82 39C83.5 37 86.5 39 84.5 42L78 52L85 50C87.5 49 88.5 52 86 53.5L76 59L75 84H62Z" />
    </g>

    {/* Distant hand silhouette */}
    <g fill="#64748b" fillOpacity="0.65">
      <path d="M100 84L101 69L98 63C97.5 61.5 99.5 60.5 100.5 62L102.5 65L104 58C104.5 56.5 106.5 57 106 58.8L105 65.5L108.5 61C109.5 59.8 111 61 110 62.5L106.5 69.5L106 84H100Z" />
    </g>

    {/* Mist swirl */}
    <path d="M10 82H122" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.7" />
  </svg>
);

export const WordMarathonArt: React.FC<IllustrationProps> = ({ className = "" }) => (
  <svg
    viewBox="0 0 132 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-[120px] h-[88px] shrink-0 select-none ${className}`}
    aria-hidden="true"
  >
    {/* Speed lines left */}
    <line x1="8" y1="36" x2="28" y2="36" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.6" />
    <line x1="2" y1="48" x2="24" y2="48" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.55" />
    <line x1="12" y1="60" x2="28" y2="60" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.5" />
    <line x1="18" y1="71" x2="32" y2="71" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" />

    {/* Stopwatch top button */}
    <rect x="70" y="7" width="16" height="6" rx="2" fill="#1e293b" className="dark:fill-slate-300" />
    <rect x="75" y="13" width="6" height="6" fill="#334155" className="dark:fill-slate-400" />
    {/* Side pusher */}
    <path d="M103 22L109 16L113 20L107 26Z" fill="#334155" className="dark:fill-slate-400" />

    {/* Outer bezel */}
    <circle cx="78" cy="52" r="34" fill="#1e293b" className="dark:fill-slate-700" />
    <circle cx="78" cy="52" r="29" fill="#ffffff" className="dark:fill-slate-900" stroke="#94a3b8" strokeWidth="1" />

    {/* Dial tick marks */}
    <line x1="78" y1="26" x2="78" y2="30" stroke="#334155" className="dark:stroke-slate-300" strokeWidth="2" strokeLinecap="round" />
    <line x1="78" y1="74" x2="78" y2="78" stroke="#334155" className="dark:stroke-slate-300" strokeWidth="2" strokeLinecap="round" />
    <line x1="52" y1="52" x2="56" y2="52" stroke="#334155" className="dark:stroke-slate-300" strokeWidth="2" strokeLinecap="round" />
    <line x1="100" y1="52" x2="104" y2="52" stroke="#334155" className="dark:stroke-slate-300" strokeWidth="2" strokeLinecap="round" />
    <line x1="60" y1="34" x2="62.5" y2="36.5" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="96" y1="34" x2="93.5" y2="36.5" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="60" y1="70" x2="62.5" y2="67.5" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="96" y1="70" x2="93.5" y2="67.5" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />

    {/* 60s Text */}
    <text
      x="78"
      y="57"
      textAnchor="middle"
      fill="#0f172a"
      className="dark:fill-slate-100"
      fontSize="16"
      fontWeight="800"
      fontFamily="Inter, system-ui, sans-serif"
      letterSpacing="-0.5"
    >
      60s
    </text>
  </svg>
);
