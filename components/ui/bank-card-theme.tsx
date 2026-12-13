import React from "react";

export type ChipVariant = "silver" | "gold" | "none";

export interface BankCardTheme {
  id: string;
  bgStyle: string;
  textColor: string;
  subTextColor: string;
  badgeBg: string;
  chipStyle: ChipVariant;
  hasContactless: boolean;
  networkMark: React.ReactNode;
  cardArtwork: React.ReactNode;
  /** Kept for backward compatibility */
  emblem: React.ReactNode;
  patternSvg: React.ReactNode;
}

/** Realistic brushed metallic EMV chip + contactless waves */
export function CardHardwareStrip({
  chipStyle,
  hasContactless,
  darkInk = false,
}: {
  chipStyle: ChipVariant;
  hasContactless: boolean;
  darkInk?: boolean;
}) {
  if (chipStyle === "none" && !hasContactless) return null;

  const chipBg =
    chipStyle === "gold"
      ? "bg-gradient-to-br from-[#F7E094] via-[#D8B252] to-[#B68D2E] border-[#FBEAB2]/70"
      : "bg-gradient-to-br from-[#EEF2F6] via-[#CBD5E1] to-[#94A3B8] border-white/70";
  const lineCol = chipStyle === "gold" ? "bg-[#7A5B14]/45" : "bg-[#334155]/40";

  return (
    <div className="flex items-center gap-2 select-none" aria-hidden="true">
      {chipStyle !== "none" && (
        <div
          className={`relative w-9 h-7 rounded-[6px] border shadow-xs overflow-hidden ${chipBg}`}
        >
          <div className={`absolute inset-x-0 top-[33%] h-[1px] ${lineCol}`} />
          <div className={`absolute inset-x-0 top-[66%] h-[1px] ${lineCol}`} />
          <div className={`absolute inset-y-0 left-[34%] w-[1px] ${lineCol}`} />
          <div className={`absolute inset-y-0 right-[34%] w-[1px] ${lineCol}`} />
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/30 to-transparent" />
        </div>
      )}
      {hasContactless && (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          className={darkInk ? "text-[#18181B]/75" : "text-white/85"}
        >
          <path d="M8.5 16.5a5 5 0 0 0 0-9" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M12.5 19a9 9 0 0 0 0-14" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M16.5 21.5a13 13 0 0 0 0-19" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
}

/** Authentic Mastercard overlapping red/amber circles */
function MastercardMark() {
  return (
    <div className="flex items-center select-none" aria-label="Mastercard">
      <div className="w-6 h-6 rounded-full bg-[#EB001B] shadow-2xs" />
      <div className="w-6 h-6 rounded-full bg-[#F79E1B]/95 -ml-2.5 shadow-2xs" />
    </div>
  );
}

/** Authentic sleek VISA wordmark */
function VisaMark({ dark = false }: { dark?: boolean }) {
  return (
    <span
      className={`text-[15px] font-black italic tracking-tight leading-none select-none ${
        dark ? "text-[#1A1F71]" : "text-white drop-shadow-2xs"
      }`}
    >
      VISA
    </span>
  );
}

/** Authentic QRIS / Digital Wallet pill mark */
function QrisMark({ dark = false }: { dark?: boolean }) {
  return (
    <span
      className={`px-2 py-0.5 rounded-md text-[10px] font-black tracking-widest border select-none ${
        dark
          ? "bg-black/10 text-[#18181B] border-black/15"
          : "bg-white/15 text-white border-white/25 backdrop-blur-xs"
      }`}
    >
      QRIS
    </span>
  );
}

/**
 * Shared realistic Indonesian bank & e-wallet physical/digital card theme resolver.
 * Each bank's cardArtwork reproduces its real-world physical card design (e.g., matte black
 * + layered 3D turquoise wave for bluDebit Card, purple + yellow sweep for Bank Jago, etc.).
 */
export function getBankCardTheme(name: string = "", bankName: string = ""): BankCardTheme {
  const query = `${name} ${bankName}`.toLowerCase();

  // 1. blu by BCA Digital — REAL bluDebit Card (Matte Jet Black top + 3D layered turquoise wave bottom + Mastercard)
  if (query.includes("blu")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        {/* Subtle matte black sheen */}
        <rect width="360" height="220" fill="#0B0D10" />
        <ellipse cx="70" cy="30" rx="160" ry="70" fill="white" fillOpacity="0.04" />
        {/* Back 3D turquoise crest */}
        <path
          d="M0 142 C58 118, 92 126, 128 148 C156 120, 198 118, 224 146 C262 152, 310 132, 360 118 L360 220 L0 220 Z"
          fill="#55DCE3"
        />
        {/* Mid layered ocean wave shadow */}
        <path
          d="M0 156 C62 138, 108 164, 152 146 C192 130, 232 158, 286 144 C318 136, 342 130, 360 128 L360 220 L0 220 Z"
          fill="#1ECAD3"
        />
        {/* Front deep turquoise base */}
        <path
          d="M0 168 C78 158, 146 174, 218 156 C272 142, 322 148, 360 142 L360 220 L0 220 Z"
          fill="#11B4C4"
        />
      </svg>
    );
    return {
      id: "blubca",
      bgStyle: "bg-[#0B0D10]",
      textColor: "text-white",
      subTextColor: "text-white/85",
      badgeBg: "bg-black/30 text-white border-white/25",
      chipStyle: "silver",
      hasContactless: true,
      networkMark: <MastercardMark />,
      cardArtwork: artwork,
      emblem: <MastercardMark />,
      patternSvg: artwork,
    };
  }

  // 2. Bank Jago — REAL Jago Visa Physical Card (Vibrant Jago Purple + bold Jago Yellow corner sweep + Visa)
  if (query.includes("jago")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="jagoBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6D28D9" />
            <stop offset="55%" stopColor="#5B21B6" />
            <stop offset="100%" stopColor="#3B0F82" />
          </linearGradient>
        </defs>
        <rect width="360" height="220" fill="url(#jagoBg)" />
        {/* Signature Jago yellow wave sweep */}
        <path
          d="M210 220 C235 162, 284 134, 360 116 L360 220 Z"
          fill="#FFC700"
        />
        <path
          d="M242 220 C264 176, 304 156, 360 146 L360 220 Z"
          fill="#F5A600"
          fillOpacity="0.65"
        />
        <circle cx="88" cy="40" r="95" fill="white" fillOpacity="0.05" />
      </svg>
    );
    return {
      id: "jago",
      bgStyle: "bg-[#5B21B6]",
      textColor: "text-white",
      subTextColor: "text-white/85",
      badgeBg: "bg-black/25 text-white border-white/20",
      chipStyle: "silver",
      hasContactless: true,
      networkMark: <VisaMark dark />,
      cardArtwork: artwork,
      emblem: <VisaMark />,
      patternSvg: artwork,
    };
  }

  // 3. SeaBank — REAL SeaBank Physical Debit Card (Vivid Matte Orange + playful hand-drawn smiley & heart + bold SeaBank wordmark + brush underline + Gold EMV Chip + Mastercard)
  if (query.includes("seabank") || query.includes("sea bank")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="seaBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5400" />
            <stop offset="55%" stopColor="#FF4800" />
            <stop offset="100%" stopColor="#E63B00" />
          </linearGradient>
        </defs>
        <rect width="360" height="220" fill="url(#seaBg)" />
        {/* Subtle matte card light reflection */}
        <ellipse cx="90" cy="24" rx="140" ry="60" fill="white" fillOpacity="0.06" />

        {/* Playful hand-drawn heart + smiley doodle above SeaBank */}
        <path
          d="M188 94 C182 86, 173 91, 178 99 C182 105, 190 109, 193 111 C195 107, 197 98, 195 92 C193 87, 189 89, 188 94 Z"
          fill="#FFA76D"
          fillOpacity="0.82"
        />
        <path
          d="M210 95 L208 106 M224 91 L222 103"
          stroke="#FFA76D"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeOpacity="0.88"
        />
        <path
          d="M198 113 C206 125, 224 122, 236 105"
          stroke="#FFA76D"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeOpacity="0.88"
        />

        {/* Oversized crisp white SeaBank wordmark sweeping across lower half */}
        <text
          x="180"
          y="174"
          textAnchor="middle"
          fill="#FFFFFF"
          fillOpacity="0.24"
          fontSize="74"
          fontWeight="800"
          letterSpacing="-2.5"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          SeaBank
        </text>

        {/* Hand-drawn double brush-stroke underline beneath SeaBank */}
        <path
          d="M148 192 C210 176, 278 164, 344 160"
          stroke="#FFA76D"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeOpacity="0.72"
        />
        <path
          d="M172 200 C230 185, 290 175, 346 172"
          stroke="#FFA76D"
          strokeWidth="3"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />
      </svg>
    );
    return {
      id: "seabank",
      bgStyle: "bg-[#FF4800]",
      textColor: "text-white",
      subTextColor: "text-white/95",
      badgeBg: "bg-black/20 text-white border-white/25",
      chipStyle: "gold",
      hasContactless: false,
      networkMark: <MastercardMark />,
      cardArtwork: artwork,
      emblem: <MastercardMark />,
      patternSvg: artwork,
    };
  }

  // 4. BCA — REAL Paspor BCA Blue (Fresh BCA Blue + translucent flowing ribbons + Gold EMV Chip + Mastercard)
  if (query.includes("bca")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="bcaBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0077C8" />
            <stop offset="55%" stopColor="#005BAA" />
            <stop offset="100%" stopColor="#003E7E" />
          </linearGradient>
        </defs>
        <rect width="360" height="220" fill="url(#bcaBg)" />
        <path
          d="M-20 190 C90 110, 195 165, 380 65"
          stroke="white"
          strokeWidth="36"
          strokeOpacity="0.09"
        />
        <path
          d="M40 225 C140 140, 235 185, 380 115"
          stroke="#38BDF8"
          strokeWidth="22"
          strokeOpacity="0.18"
        />
        <circle cx="315" cy="185" r="95" stroke="white" strokeWidth="1.5" strokeOpacity="0.12" />
      </svg>
    );
    return {
      id: "bca",
      bgStyle: "bg-[#005BAA]",
      textColor: "text-white",
      subTextColor: "text-white/85",
      badgeBg: "bg-white/20 text-white border-white/25",
      chipStyle: "gold",
      hasContactless: true,
      networkMark: <MastercardMark />,
      cardArtwork: artwork,
      emblem: <MastercardMark />,
      patternSvg: artwork,
    };
  }

  // 5a. Bank Mandiri Platinum — REAL Mandiri Debit Platinum Nusantara (Matte Obsidian Black + Minangkabau/Jam Gadang Nusantara folk art + Gold EMV Chip + VISA Platinum)
  if ((query.includes("mandiri") || query.includes("livin")) && (query.includes("platinum") || query.includes("black"))) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="mandiriPlatBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1B1D21" />
            <stop offset="48%" stopColor="#2A2D34" />
            <stop offset="100%" stopColor="#090A0C" />
          </linearGradient>
          <radialGradient id="mandiriPlatGlow" cx="50%" cy="48%" r="55%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="360" height="220" fill="url(#mandiriPlatBg)" />
        <rect width="360" height="220" fill="url(#mandiriPlatGlow)" />

        {/* Top-left Minangkabau curved headdress & botanical leaves */}
        <path d="M6 28 C28 46, 54 44, 72 22 C66 44, 42 56, 12 46 Z" fill="#C83E2B" opacity="0.88" />
        <path d="M12 24 C30 38, 52 38, 68 20" stroke="#F4C553" strokeWidth="2.5" strokeDasharray="3 3" opacity="0.9" />
        <path d="M56 12 Q78 22 98 10" stroke="#3E8E8C" strokeWidth="2" opacity="0.65" />
        <circle cx="72" cy="14" r="2.5" fill="#E85A4F" opacity="0.7" />
        <circle cx="84" cy="16" r="2.5" fill="#7FB069" opacity="0.7" />

        {/* Left graceful Nusantara dancer sash & peacock feather fan */}
        <path d="M10 155 C24 108, 42 92, 54 96 C62 128, 48 164, 24 198 Z" fill="#2E7D82" opacity="0.52" />
        <path d="M54 114 C82 94, 118 98, 134 128 C114 142, 86 144, 58 134 Z" fill="#6E8248" opacity="0.46" />
        <circle cx="90" cy="115" r="3" fill="#F4C553" opacity="0.55" />
        <circle cx="106" cy="120" r="3" fill="#F4C553" opacity="0.55" />
        <circle cx="120" cy="127" r="2.5" fill="#F4C553" opacity="0.5" />

        {/* Bottom-left Rumah Gadang roof silhouette */}
        <path d="M58 214 L74 182 L94 196 L112 174 L130 196 L146 182 L158 214 Z" fill="#9E2A2B" opacity="0.62" />
        <path d="M74 182 L94 196 L112 174 L130 196 L146 182" stroke="#38B2AC" strokeWidth="2.5" opacity="0.65" />

        {/* Right Jam Gadang Bukittinggi tower silhouette */}
        <path d="M306 218 L312 128 L338 128 L344 218 Z" fill="#2A4D69" opacity="0.58" />
        <path d="M302 128 L325 100 L348 128 Z" fill="#3B8D8C" opacity="0.72" />
        <path d="M312 114 L325 90 L338 114 Z" fill="#52B2B0" opacity="0.7" />
        <circle cx="325" cy="146" r="6.5" fill="#F5F3EE" opacity="0.7" />
        <path d="M325 146 L325 142 M325 146 L328 146" stroke="#18181B" strokeWidth="1.2" strokeLinecap="round" />

        {/* Subtle Mandarin golden wave accent top-right */}
        <path
          d="M276 28 C286 18, 294 34, 304 24 C314 14, 322 30, 334 20"
          stroke="#F6B91E"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.92"
        />

        {/* Soft dark center veil for crisp balance legibility */}
        <rect x="0" y="54" width="360" height="106" fill="black" fillOpacity="0.28" />
      </svg>
    );
    const visaPlat = (
      <div className="flex flex-col items-end leading-none select-none">
        <VisaMark />
        <span className="text-[8px] font-semibold tracking-wider text-white/80 mt-0.5">Platinum</span>
      </div>
    );
    return {
      id: "mandiri-platinum",
      bgStyle: "bg-[#14161A]",
      textColor: "text-white",
      subTextColor: "text-white/85",
      badgeBg: "bg-white/15 text-white border-white/25",
      chipStyle: "gold",
      hasContactless: true,
      networkMark: visaPlat,
      cardArtwork: artwork,
      emblem: visaPlat,
      patternSvg: artwork,
    };
  }

  // 5b. Bank Mandiri Gold (Default) — REAL Mandiri Debit Gold Nusantara (Brushed Champagne Gold + Joglo & Nusantara Batik Folk Art + Gold EMV Chip + VISA)
  if (query.includes("mandiri") || query.includes("livin")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="mandiriGoldCardBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C9A24B" />
            <stop offset="35%" stopColor="#E6CE8A" />
            <stop offset="70%" stopColor="#CFA750" />
            <stop offset="100%" stopColor="#9A7328" />
          </linearGradient>
          <radialGradient id="mandiriGoldSheen" cx="42%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#FFF7D6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#9A7328" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="360" height="220" fill="url(#mandiriGoldCardBg)" />
        <rect width="360" height="220" fill="url(#mandiriGoldSheen)" />

        {/* Top-left Javanese Joglo roof silhouette */}
        <path d="M12 50 L36 22 L60 50 Z" fill="#7A561E" opacity="0.55" />
        <path d="M6 56 L66 56 L60 48 L12 48 Z" fill="#7A561E" opacity="0.65" />
        <rect x="18" y="56" width="3" height="14" fill="#7A561E" opacity="0.45" />
        <rect x="51" y="56" width="3" height="14" fill="#7A561E" opacity="0.45" />
        <line x1="6" y1="74" x2="88" y2="74" stroke="#7A561E" strokeWidth="2.5" opacity="0.4" />

        {/* Top botanical olive & maroon leaf garland */}
        <path d="M64 12 C95 22, 130 20, 162 8" stroke="#6E5A24" strokeWidth="1.8" opacity="0.55" />
        <ellipse cx="82" cy="18" rx="4" ry="8" transform="rotate(-20 82 18)" fill="#5F7032" opacity="0.55" />
        <ellipse cx="98" cy="20" rx="4" ry="8" transform="rotate(15 98 20)" fill="#8E2D2A" opacity="0.5" />
        <ellipse cx="116" cy="19" rx="4" ry="8" transform="rotate(-15 116 19)" fill="#5F7032" opacity="0.55" />
        <ellipse cx="134" cy="15" rx="4" ry="8" transform="rotate(20 134 15)" fill="#8E2D2A" opacity="0.5" />

        {/* Bottom-left Nusantara decorative bird/scroll & terracotta teapot */}
        <path d="M14 176 C30 156, 56 164, 52 192 C44 210, 18 206, 14 176 Z" fill="#5D471D" opacity="0.48" />
        <path d="M24 180 C34 172, 44 178, 42 190" stroke="#E6CE8A" strokeWidth="2" opacity="0.7" />
        <ellipse cx="102" cy="196" rx="18" ry="12" fill="#A65E32" opacity="0.42" />
        <path d="M88 188 Q102 174 116 188" stroke="#A65E32" strokeWidth="2.5" opacity="0.45" />

        {/* Right Nusantara Jamu / Batik figure motif & woven rattan rings */}
        <circle cx="254" cy="116" r="24" stroke="#8C6422" strokeWidth="2.2" opacity="0.42" />
        <circle cx="268" cy="134" r="22" stroke="#8C6422" strokeWidth="2.2" opacity="0.38" />
        <path d="M294 128 C312 118, 332 122, 344 140 C328 152, 308 152, 294 128 Z" fill="#2E6B6B" opacity="0.58" />
        <path d="M286 150 C296 150, 308 168, 302 208 L280 208 C276 178, 280 154, 286 150 Z" fill="#1E3A5F" opacity="0.55" />
        <circle cx="292" cy="168" r="3" fill="#F6E2A8" opacity="0.7" />
        <circle cx="290" cy="184" r="3" fill="#F6E2A8" opacity="0.7" />
        <path d="M196 184 C216 208, 248 206, 266 178" stroke="#1E3A5F" strokeWidth="7" strokeLinecap="round" opacity="0.5" />
        <path d="M332 196 C344 178, 352 154, 356 126" stroke="#5F7032" strokeWidth="2" opacity="0.5" />

        {/* Signature Mandiri golden wave accent top-right */}
        <path
          d="M276 28 C286 18, 294 34, 304 24 C314 14, 322 30, 334 20"
          stroke="#F6B91E"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Soft luminous center wash so dark navy balance text stays ultra crisp */}
        <rect x="0" y="54" width="360" height="104" fill="#F3E2AE" fillOpacity="0.32" />
      </svg>
    );
    return {
      id: "mandiri",
      bgStyle: "bg-[#CFA750]",
      textColor: "text-[#0B2559]",
      subTextColor: "text-[#143066]/90",
      badgeBg: "bg-[#0B2559]/12 text-[#0B2559] border-[#0B2559]/20",
      chipStyle: "gold",
      hasContactless: true,
      networkMark: <VisaMark dark />,
      cardArtwork: artwork,
      emblem: <VisaMark dark />,
      patternSvg: artwork,
    };
  }

  // 6. BRI — REAL BritAma Card (BRI Blue + metallic diagonal beams + warm amber accent + Mastercard)
  if (query.includes("bri")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="briBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#006CC4" />
            <stop offset="55%" stopColor="#004F99" />
            <stop offset="100%" stopColor="#003166" />
          </linearGradient>
        </defs>
        <rect width="360" height="220" fill="url(#briBg)" />
        <path d="M140 220 L275 0 L335 0 L205 220 Z" fill="white" fillOpacity="0.09" />
        <path d="M235 220 L360 35 L360 115 L292 220 Z" fill="#F59E0B" fillOpacity="0.26" />
      </svg>
    );
    return {
      id: "bri",
      bgStyle: "bg-[#004F99]",
      textColor: "text-white",
      subTextColor: "text-white/85",
      badgeBg: "bg-white/20 text-white border-white/25",
      chipStyle: "gold",
      hasContactless: true,
      networkMark: <MastercardMark />,
      cardArtwork: artwork,
      emblem: <MastercardMark />,
      patternSvg: artwork,
    };
  }

  // 7. BNI — REAL BNI Taplus (Corporate BNI Deep Teal + sweeping BNI Orange wave + Mastercard)
  if (query.includes("bni")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="bniBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#006875" />
            <stop offset="55%" stopColor="#004F59" />
            <stop offset="100%" stopColor="#00333B" />
          </linearGradient>
        </defs>
        <rect width="360" height="220" fill="url(#bniBg)" />
        <path
          d="M0 180 C105 130, 210 190, 360 115 L360 220 L0 220 Z"
          fill="#F15A24"
          fillOpacity="0.34"
        />
        <path
          d="M150 220 C220 165, 285 162, 360 142 L360 220 Z"
          fill="#F15A24"
          fillOpacity="0.52"
        />
      </svg>
    );
    return {
      id: "bni",
      bgStyle: "bg-[#004F59]",
      textColor: "text-white",
      subTextColor: "text-white/85",
      badgeBg: "bg-black/25 text-white border-white/25",
      chipStyle: "gold",
      hasContactless: true,
      networkMark: <MastercardMark />,
      cardArtwork: artwork,
      emblem: <MastercardMark />,
      patternSvg: artwork,
    };
  }

  // 8. CIMB Niaga — REAL OCTO Card (Crimson Red + sleek overlapping modern curves + Mastercard)
  if (query.includes("cimb") || query.includes("octo")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cimbBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#D91636" />
            <stop offset="55%" stopColor="#B30C28" />
            <stop offset="100%" stopColor="#730517" />
          </linearGradient>
        </defs>
        <rect width="360" height="220" fill="url(#cimbBg)" />
        <path d="M115 220 L255 0 L325 0 L185 220 Z" fill="white" fillOpacity="0.08" />
        <path d="M220 220 L360 18 L360 110 L285 220 Z" fill="#FF4D6D" fillOpacity="0.22" />
      </svg>
    );
    return {
      id: "cimb",
      bgStyle: "bg-[#B30C28]",
      textColor: "text-white",
      subTextColor: "text-white/85",
      badgeBg: "bg-black/20 text-white border-white/25",
      chipStyle: "silver",
      hasContactless: true,
      networkMark: <MastercardMark />,
      cardArtwork: artwork,
      emblem: <MastercardMark />,
      patternSvg: artwork,
    };
  }

  // 9. Krom Bank — REAL Krom Visa Card (Futuristic Deep Violet + iridescent lavender sweep + Visa)
  if (query.includes("krom")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="kromBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4C1D95" />
            <stop offset="55%" stopColor="#2E1065" />
            <stop offset="100%" stopColor="#14072E" />
          </linearGradient>
        </defs>
        <rect width="360" height="220" fill="url(#kromBg)" />
        <path
          d="M0 175 C95 110, 210 188, 360 95 L360 220 L0 220 Z"
          fill="#8B5CF6"
          fillOpacity="0.28"
        />
        <circle cx="295" cy="175" r="88" stroke="#C4B5FD" strokeWidth="1.5" strokeOpacity="0.24" />
      </svg>
    );
    return {
      id: "krom",
      bgStyle: "bg-[#2E1065]",
      textColor: "text-white",
      subTextColor: "text-violet-100/85",
      badgeBg: "bg-white/15 text-white border-white/20",
      chipStyle: "silver",
      hasContactless: true,
      networkMark: <VisaMark />,
      cardArtwork: artwork,
      emblem: <VisaMark />,
      patternSvg: artwork,
    };
  }

  // 10. Superbank — Official Superbank Emerald + Bold Lime 3D Bottom Wave + QRIS
  if (query.includes("superbank") || query.includes("super bank")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="superBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#009E49" />
            <stop offset="60%" stopColor="#007A38" />
            <stop offset="100%" stopColor="#005225" />
          </linearGradient>
        </defs>
        <rect width="360" height="220" fill="url(#superBg)" />
        <path
          d="M0 164 C85 130, 175 186, 268 144 C308 126, 338 124, 360 128 L360 220 L0 220 Z"
          fill="#A3F056"
          fillOpacity="0.34"
        />
        <path
          d="M0 184 C115 156, 225 194, 360 152 L360 220 L0 220 Z"
          fill="#A3F056"
          fillOpacity="0.5"
        />
      </svg>
    );
    return {
      id: "superbank",
      bgStyle: "bg-[#007A38]",
      textColor: "text-white",
      subTextColor: "text-white/90",
      badgeBg: "bg-black/25 text-white border-white/25",
      chipStyle: "none",
      hasContactless: true,
      networkMark: <QrisMark />,
      cardArtwork: artwork,
      emblem: <QrisMark />,
      patternSvg: artwork,
    };
  }

  // 11. ShopeePay — Vivid Shopee Orange-Red + crisp geometric diagonal light facets + QRIS
  if (query.includes("shopee")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="shopeeBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5F33" />
            <stop offset="55%" stopColor="#EE4D2D" />
            <stop offset="100%" stopColor="#BF270B" />
          </linearGradient>
        </defs>
        <rect width="360" height="220" fill="url(#shopeeBg)" />
        <path d="M165 220 L295 0 L360 0 L240 220 Z" fill="white" fillOpacity="0.1" />
        <rect x="242" y="106" width="84" height="84" rx="20" transform="rotate(45 284 148)" fill="white" fillOpacity="0.12" />
      </svg>
    );
    return {
      id: "shopee",
      bgStyle: "bg-[#EE4D2D]",
      textColor: "text-white",
      subTextColor: "text-white/90",
      badgeBg: "bg-black/20 text-white border-white/25",
      chipStyle: "none",
      hasContactless: true,
      networkMark: <QrisMark />,
      cardArtwork: artwork,
      emblem: <QrisMark />,
      patternSvg: artwork,
    };
  }

  // 12. GoPay — Signature GoPay Green + layered emerald-mint waves + QRIS
  if (query.includes("gopay") || query.includes("goto")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="gopayBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00B829" />
            <stop offset="55%" stopColor="#009B1D" />
            <stop offset="100%" stopColor="#006B12" />
          </linearGradient>
        </defs>
        <rect width="360" height="220" fill="url(#gopayBg)" />
        <circle cx="300" cy="185" r="118" stroke="white" strokeWidth="2" strokeOpacity="0.15" />
        <circle cx="300" cy="185" r="82" stroke="white" strokeWidth="2" strokeOpacity="0.2" />
        <circle cx="300" cy="185" r="46" fill="white" fillOpacity="0.14" />
      </svg>
    );
    return {
      id: "gopay",
      bgStyle: "bg-[#009B1D]",
      textColor: "text-white",
      subTextColor: "text-white/90",
      badgeBg: "bg-black/20 text-white border-white/25",
      chipStyle: "none",
      hasContactless: true,
      networkMark: <QrisMark />,
      cardArtwork: artwork,
      emblem: <QrisMark />,
      patternSvg: artwork,
    };
  }

  // 13. OVO — Royal OVO Purple + iconic overlapping "O" rings + QRIS
  if (query.includes("ovo")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ovoBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#5B2C98" />
            <stop offset="55%" stopColor="#451A82" />
            <stop offset="100%" stopColor="#260A4E" />
          </linearGradient>
        </defs>
        <rect width="360" height="220" fill="url(#ovoBg)" />
        <circle cx="270" cy="160" r="68" stroke="white" strokeWidth="14" strokeOpacity="0.12" />
        <circle cx="325" cy="122" r="52" stroke="#C084FC" strokeWidth="10" strokeOpacity="0.2" />
      </svg>
    );
    return {
      id: "ovo",
      bgStyle: "bg-[#451A82]",
      textColor: "text-white",
      subTextColor: "text-purple-100/85",
      badgeBg: "bg-white/15 text-white border-white/20",
      chipStyle: "none",
      hasContactless: true,
      networkMark: <QrisMark />,
      cardArtwork: artwork,
      emblem: <QrisMark />,
      patternSvg: artwork,
    };
  }

  // 14. DANA — Electric DANA Blue + flowing liquid waves + QRIS
  if (query.includes("dana")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="danaBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1898F7" />
            <stop offset="55%" stopColor="#108EE9" />
            <stop offset="100%" stopColor="#0962B5" />
          </linearGradient>
        </defs>
        <rect width="360" height="220" fill="url(#danaBg)" />
        <path
          d="M0 162 C95 112, 195 195, 360 122 L360 220 L0 220 Z"
          fill="white"
          fillOpacity="0.14"
        />
        <path
          d="M0 188 C115 150, 220 205, 360 156 L360 220 L0 220 Z"
          fill="#7DD3FC"
          fillOpacity="0.2"
        />
      </svg>
    );
    return {
      id: "dana",
      bgStyle: "bg-[#108EE9]",
      textColor: "text-white",
      subTextColor: "text-white/90",
      badgeBg: "bg-black/20 text-white border-white/25",
      chipStyle: "none",
      hasContactless: true,
      networkMark: <QrisMark />,
      cardArtwork: artwork,
      emblem: <QrisMark />,
      patternSvg: artwork,
    };
  }

  // 15. LinkAja — National Red + sweeping white link curves + QRIS
  if (query.includes("linkaja") || query.includes("link aja")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="linkBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E3000F" />
            <stop offset="55%" stopColor="#C2000D" />
            <stop offset="100%" stopColor="#850008" />
          </linearGradient>
        </defs>
        <rect width="360" height="220" fill="url(#linkBg)" />
        <rect x="175" y="118" width="136" height="58" rx="29" stroke="white" strokeWidth="6" strokeOpacity="0.16" />
        <rect x="215" y="152" width="128" height="52" rx="26" stroke="white" strokeWidth="6" strokeOpacity="0.12" />
      </svg>
    );
    return {
      id: "linkaja",
      bgStyle: "bg-[#C2000D]",
      textColor: "text-white",
      subTextColor: "text-white/90",
      badgeBg: "bg-black/20 text-white border-white/25",
      chipStyle: "none",
      hasContactless: true,
      networkMark: <QrisMark />,
      cardArtwork: artwork,
      emblem: <QrisMark />,
      patternSvg: artwork,
    };
  }

  // 16. Tunai / Cash — Banknote Emerald + guilloche wave pattern + Rp
  if (query.includes("cash") || query.includes("tunai")) {
    const artwork = (
      <svg
        viewBox="0 0 360 220"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cashBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="55%" stopColor="#059669" />
            <stop offset="100%" stopColor="#046C4E" />
          </linearGradient>
        </defs>
        <rect width="360" height="220" fill="url(#cashBg)" />
        <rect x="18" y="18" width="324" height="184" rx="18" stroke="white" strokeWidth="1.5" strokeOpacity="0.14" strokeDasharray="6 6" />
        <circle cx="290" cy="175" r="76" stroke="white" strokeWidth="2" strokeOpacity="0.14" />
      </svg>
    );
    const rpMark = (
      <span className="px-2 py-0.5 rounded-md bg-white/20 text-white text-[11px] font-black tracking-wide">
        CASH
      </span>
    );
    return {
      id: "cash",
      bgStyle: "bg-[#059669]",
      textColor: "text-white",
      subTextColor: "text-white/90",
      badgeBg: "bg-black/20 text-white border-white/25",
      chipStyle: "none",
      hasContactless: false,
      networkMark: rpMark,
      cardArtwork: artwork,
      emblem: rpMark,
      patternSvg: artwork,
    };
  }

  // Default fallback — SavOr Honey Gold Metallic Card
  const fallbackArt = (
    <svg
      viewBox="0 0 360 220"
      preserveAspectRatio="none"
      className="w-full h-full"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="goldBg" x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FAD77B" />
          <stop offset="55%" stopColor="#F6CA65" />
          <stop offset="100%" stopColor="#DDA63A" />
        </linearGradient>
      </defs>
      <rect width="360" height="220" fill="url(#goldBg)" />
      <path
        d="M0 165 C105 130, 210 185, 360 120 L360 220 L0 220 Z"
        fill="#18181B"
        fillOpacity="0.06"
      />
    </svg>
  );
  return {
    id: "default",
    bgStyle: "bg-[#F6CA65]",
    textColor: "text-[#18181B]",
    subTextColor: "text-[#18181B]/75",
    badgeBg: "bg-black/10 text-[#18181B] border-black/15",
    chipStyle: "gold",
    hasContactless: true,
    networkMark: <MastercardMark />,
    cardArtwork: fallbackArt,
    emblem: <MastercardMark />,
    patternSvg: fallbackArt,
  };
}
