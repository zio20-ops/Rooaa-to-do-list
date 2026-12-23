export function MonogramCrest({ size = 44, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="30" fill="url(#roaaSealGrad)" />
      <circle
        cx="32"
        cy="32"
        r="25"
        stroke="#F6DCE2"
        strokeWidth="1.2"
        strokeDasharray="2.5 2.5"
        opacity="0.88"
      />
      <circle cx="32" cy="32" r="21.5" stroke="#DFBAC5" strokeWidth="0.7" opacity="0.55" />
      <path d="M32 6.5L33.4 9.2L32 11.9L30.6 9.2L32 6.5Z" fill="#F6DCE2" opacity="0.9" />
      <text
        x="32"
        y="42"
        textAnchor="middle"
        fontFamily="'Cormorant Garamond', Georgia, serif"
        fontStyle="italic"
        fontWeight="600"
        fontSize="31"
        fill="#FFF9F5"
      >
        R
      </text>
      <defs>
        <linearGradient id="roaaSealGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#853858" />
          <stop offset="55%" stopColor="#6E2C47" />
          <stop offset="100%" stopColor="#4F1E33" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function RibbonBowDivider({ label, className = '' }) {
  return (
    <div className={`ribbon-divider ${className}`} aria-hidden={!label}>
      <span className="ribbon-line" />
      <span className="ribbon-emblem">
        <svg width="24" height="14" viewBox="0 0 24 14" fill="none" aria-hidden="true">
          <path
            d="M12 7C9.6 3.6 5.2 2 3.1 4.2C1.2 6.2 3.2 10 6.8 9.2C9.2 8.7 10.9 7.8 12 7Z"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M12 7C14.4 3.6 18.8 2 20.9 4.2C22.8 6.2 20.8 10 17.2 9.2C14.8 8.7 13.1 7.8 12 7Z"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="7" r="1.9" fill="currentColor" />
          <path d="M10.9 8.4L8.6 12.6" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M13.1 8.4L15.4 12.6" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
        {label && <span className="ribbon-label">{label}</span>}
      </span>
      <span className="ribbon-line" />
    </div>
  );
}

export function BotanicalSprig({ className = '' }) {
  return (
    <svg
      viewBox="0 0 220 280"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M42 268C72 214 106 168 126 116C142 74 150 42 162 18"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      {/* Delicate blossom */}
      <path
        d="M162 18C152 10 144 17 151 28C156 35 168 34 172 25C176 17 169 12 162 18Z"
        stroke="currentColor"
        strokeWidth="1.15"
      />
      <path
        d="M162 18C164 6 177 8 176 20C175 29 164 36 155 31"
        stroke="currentColor"
        strokeWidth="1.1"
      />
      <path
        d="M148 25C138 22 135 34 146 38C155 41 163 36 164 30"
        stroke="currentColor"
        strokeWidth="1.1"
      />
      <circle cx="161" cy="24" r="2.2" fill="currentColor" opacity="0.55" />

      {/* Side leaves */}
      <path
        d="M126 112C104 96 78 96 66 108C79 119 102 121 126 112Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path d="M122 111C103 108 86 108 70 108" stroke="currentColor" strokeWidth="0.7" opacity="0.6" />

      <path
        d="M135 84C157 68 184 68 197 79C182 93 158 95 135 84Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path d="M139 83C159 79 177 79 193 79" stroke="currentColor" strokeWidth="0.7" opacity="0.6" />

      <path
        d="M104 156C82 142 57 146 46 160C62 172 86 170 104 156Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M111 146C136 135 162 141 174 157C154 167 130 163 111 146Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M84 196C64 185 40 190 30 205C46 216 68 212 84 196Z"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <path
        d="M90 194C112 184 134 190 144 205C126 214 106 210 90 194Z"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />

      {/* Bud */}
      <path d="M148 52C140 44 131 40 123 36" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <path
        d="M123 36C116 28 107 32 110 42C113 48 122 46 123 36Z"
        stroke="currentColor"
        strokeWidth="1.05"
      />
      {/* Sparkles */}
      <path d="M188 46L190 52L196 54L190 56L188 62L186 56L180 54L186 52L188 46Z" fill="currentColor" opacity="0.45" />
      <path d="M62 72L63.3 75.7L67 77L63.3 78.3L62 82L60.7 78.3L57 77L60.7 75.7L62 72Z" fill="currentColor" opacity="0.4" />
    </svg>
  );
}
