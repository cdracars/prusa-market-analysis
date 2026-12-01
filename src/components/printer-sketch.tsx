export function PrinterSketch({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 320 240"
      fill="none"
      className={compact ? "printer-sketch compact" : "printer-sketch"}
      aria-hidden="true"
    >
      <g stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
        <path d="m70 185 110 40 95-55-112-35Z" opacity=".35" />
        <path d="M70 185V50l110 35v140M180 85l95-55v140M70 50l95-35 110 15" />
        <path
          d="M83 174V68l84 27v107M195 94l66-39v106M83 68l82-29 96 16"
          opacity=".45"
        />
        <path
          d="m89 159 80 27 74-42-80-25Z"
          fill="currentColor"
          fillOpacity=".06"
        />
        <path d="m89 159 80 27 74-42M169 186v12M89 159v12l80 27 74-42v-12" />
        <path
          d="m97 104 88 29 61-36M135 89v28l22 7v-28z"
          stroke="#ff773d"
          strokeWidth="2.5"
        />
        <path
          d="m145 121 1 23m-5-2 5 6 5-3"
          stroke="#ff773d"
          strokeWidth="2.5"
        />
        <path
          d="m139 159 23 8 22-13-22-7Z"
          stroke="#ff773d"
          fill="#ff773d"
          fillOpacity=".2"
        />
        <path
          d="M50 59v121m-5-121h10m-10 121h10M91 218l72 26m-72-31v10m72 16v10M285 51v117m-5-117h10m-10 117h10"
          opacity=".25"
          strokeDasharray="3 4"
        />
      </g>
      {!compact && (
        <g fill="currentColor" opacity=".6" fontSize="9" fontFamily="monospace">
          <text x="20" y="36">
            REBUILD. REPRINT. REPEAT.
          </text>
          <text x="213" y="211">
            FIG. 01
          </text>
          <text x="20" y="221">
            A NEW CHAPTER
          </text>
        </g>
      )}
    </svg>
  );
}
