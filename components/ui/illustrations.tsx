import React from "react";
import { cn } from "@/lib/utils";

export type IllustrationSize = "sm" | "md" | "lg";

export type IllustrationVariant =
  | "welcome"
  | "dashboard-growth"
  | "empty-transactions"
  | "empty-savings"
  | "empty-bills"
  | "ai-scan"
  | "goal-milestone";

export interface IllustrationProps extends React.SVGProps<SVGSVGElement> {
  size?: IllustrationSize;
  title?: string;
}

const SIZE_CLASSES: Record<IllustrationSize, string> = {
  sm: "w-28 h-24",
  md: "w-40 h-[136px]",
  lg: "w-60 h-[204px]",
};

function getA11yProps(title?: string) {
  return title
    ? { role: "img" as const, "aria-label": title }
    : { "aria-hidden": true as const };
}

/**
 * Hero / Onboarding editorial illustration:
 * Coral piggy bank on stepped slate-blue blocks, lime-clad character lifting a gold coin,
 * crisp ink sparkle, and grounding baseline.
 */
export function OnboardingWelcomeIllustration({
  size = "lg",
  title,
  className,
  ...props
}: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 240 204"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(SIZE_CLASSES[size], "shrink-0 select-none", className)}
      {...getA11yProps(title)}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {/* Warm circular halo */}
      <circle cx="106" cy="94" r="68" fill="var(--illus-halo)" />

      {/* Ground shadow oval */}
      <ellipse cx="114" cy="182" rx="64" ry="8" fill="var(--illus-ink)" fillOpacity="0.12" />

      {/* Stepped slate-blue geometric podium */}
      <rect x="34" y="148" width="44" height="32" rx="4" fill="var(--illus-slate)" />
      <rect x="74" y="132" width="46" height="48" rx="4" fill="var(--illus-slate-deep)" />
      <rect x="48" y="128" width="38" height="22" rx="3" fill="var(--illus-ink)" fillOpacity="0.88" />
      <circle cx="46" cy="160" r="3" fill="var(--surface-card)" fillOpacity="0.8" />
      <circle cx="98" cy="154" r="3.5" fill="var(--surface-card)" fillOpacity="0.7" />
      <path d="M108 164L122 150V180H108V164Z" fill="var(--illus-ink)" fillOpacity="0.2" />

      {/* Curly piggy tail */}
      <path
        d="M44 102C35 100 32 108 38 111C43 113 39 119 32 118"
        stroke="var(--illus-coral-deep)"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Coral piggy bank body */}
      <ellipse cx="86" cy="100" rx="40" ry="31" fill="var(--illus-coral)" />
      {/* Piggy legs */}
      <rect x="62" y="124" width="11" height="14" rx="4" fill="var(--illus-coral-deep)" />
      <rect x="96" y="124" width="11" height="14" rx="4" fill="var(--illus-coral-deep)" />
      {/* Piggy snout */}
      <rect x="121" y="96" width="12" height="16" rx="6" fill="var(--illus-ink)" />
      <circle cx="125" cy="102" r="1.4" fill="var(--surface-card)" />
      <circle cx="129" cy="102" r="1.4" fill="var(--surface-card)" />
      {/* Piggy ear */}
      <path d="M104 72L116 64L118 80Z" fill="var(--illus-coral-deep)" />
      {/* Geometric dark inner cutout shadow */}
      <path
        d="M78 88C84 82 96 84 98 96C100 106 90 114 82 110C75 106 72 94 78 88Z"
        fill="var(--illus-ink)"
        fillOpacity="0.86"
      />
      {/* White organic speckles */}
      <circle cx="64" cy="88" r="2.8" fill="#FFFFFF" fillOpacity="0.85" />
      <circle cx="72" cy="80" r="1.8" fill="#FFFFFF" fillOpacity="0.8" />
      <circle cx="58" cy="100" r="2.2" fill="#FFFFFF" fillOpacity="0.7" />
      <circle cx="104" cy="96" r="2" fill="#FFFFFF" fillOpacity="0.75" />
      {/* Coin slot */}
      <rect x="76" y="72" width="18" height="3.5" rx="1.75" fill="var(--illus-ink)" />
      {/* Eye */}
      <circle cx="112" cy="90" r="2.6" fill="var(--illus-ink)" />

      {/* Coins dropping into piggy bank */}
      <circle cx="88" cy="54" r="11" fill="var(--illus-gold)" stroke="var(--illus-ink)" strokeWidth="1.75" />
      <text
        x="88"
        y="58"
        textAnchor="middle"
        fill="var(--illus-ink)"
        fontSize="11"
        fontWeight="800"
      >
        $
      </text>
      <circle cx="101" cy="64" r="7.5" fill="var(--illus-ink)" />
      <circle cx="101" cy="64" r="4.5" stroke="var(--illus-gold)" strokeWidth="1.2" />

      {/* Editorial character in lime top */}
      <path
        d="M150 132C150 120 158 114 170 114C181 114 190 121 190 133L186 164H152L150 132Z"
        fill="var(--illus-lime)"
      />
      {/* Character trousers */}
      <path d="M153 162H186V180H153V162Z" fill="var(--illus-ink)" />
      {/* Character raised arm */}
      <path
        d="M185 126L199 102"
        stroke="var(--illus-coral-deep)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* Character head */}
      <circle cx="169" cy="99" r="9.5" fill="var(--illus-coral-deep)" />
      <path d="M160 97C160 90 166 86 173 88C178 89 180 94 179 98H160Z" fill="var(--illus-ink)" />

      {/* Gold coin held up */}
      <circle cx="198" cy="84" r="14" fill="var(--illus-gold)" stroke="var(--illus-ink)" strokeWidth="1.75" />
      <circle cx="198" cy="84" r="9.5" stroke="var(--illus-ink)" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <text
        x="198"
        y="88.5"
        textAnchor="middle"
        fill="var(--illus-ink)"
        fontSize="12"
        fontWeight="800"
      >
        $
      </text>

      {/* 4-point editorial ink sparkle & plus accents */}
      <path
        d="M164 44C165.5 55 169 58.5 180 60C169 61.5 165.5 65 164 76C162.5 65 159 61.5 148 60C159 58.5 162.5 55 164 44Z"
        fill="var(--illus-ink)"
      />
      <path
        d="M134 52V62M129 57H139"
        stroke="var(--illus-ink)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="145" cy="82" r="2.2" fill="var(--illus-ink)" />
      <circle cx="52" cy="54" r="2.5" fill="var(--illus-lime)" />

      {/* Grounding horizontal baseline */}
      <line
        x1="24"
        y1="180"
        x2="216"
        y2="180"
        stroke="var(--illus-ink)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Empty State for Transactions:
 * Clean ledger receipt card perched on stepped slate blocks with a floating gold coin and coral accent.
 */
export function EmptyTransactionsIllustration({
  size = "md",
  title,
  className,
  ...props
}: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 240 204"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(SIZE_CLASSES[size], "shrink-0 select-none", className)}
      {...getA11yProps(title)}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <circle cx="120" cy="98" r="66" fill="var(--illus-halo)" />

      {/* Stepped slate blocks */}
      <rect x="44" y="146" width="52" height="32" rx="4" fill="var(--illus-slate)" />
      <rect x="92" y="134" width="60" height="44" rx="4" fill="var(--illus-slate-deep)" />
      <circle cx="58" cy="160" r="3" fill="var(--surface-card)" fillOpacity="0.8" />
      <circle cx="138" cy="154" r="3" fill="var(--surface-card)" fillOpacity="0.7" />

      {/* Stylized receipt / ledger card */}
      <rect
        x="76"
        y="46"
        width="84"
        height="104"
        rx="14"
        fill="var(--surface-card)"
        stroke="var(--illus-ink)"
        strokeWidth="1.75"
      />
      {/* Top coral header strip inside card */}
      <rect x="90" y="62" width="38" height="10" rx="5" fill="var(--illus-coral)" />
      <circle cx="142" cy="67" r="5" fill="var(--illus-lime)" />

      {/* Clean ledger placeholder rows */}
      <rect x="90" y="86" width="56" height="6" rx="3" fill="var(--illus-halo)" />
      <rect x="90" y="100" width="42" height="6" rx="3" fill="var(--illus-halo)" />
      <rect x="90" y="114" width="50" height="6" rx="3" fill="var(--illus-halo)" />
      <line
        x1="90"
        y1="132"
        x2="146"
        y2="132"
        stroke="var(--illus-ink)"
        strokeWidth="1.5"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />

      {/* Floating gold coin */}
      <circle cx="168" cy="96" r="18" fill="var(--illus-gold)" stroke="var(--illus-ink)" strokeWidth="1.75" />
      <text
        x="168"
        y="101"
        textAnchor="middle"
        fill="var(--illus-ink)"
        fontSize="14"
        fontWeight="800"
      >
        Rp
      </text>

      {/* Coral accent badge bottom-left */}
      <circle cx="64" cy="116" r="14" fill="var(--illus-coral)" />
      <circle cx="60" cy="111" r="2.2" fill="#FFFFFF" fillOpacity="0.85" />
      <path
        d="M59 117H69M64 112V122"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Sparkle & baseline */}
      <path
        d="M174 44C175 51 177.5 53.5 184 54.5C177.5 55.5 175 58 174 65C173 58 170.5 55.5 164 54.5C170.5 53.5 173 51 174 44Z"
        fill="var(--illus-ink)"
      />
      <path
        d="M54 64V74M49 69H59"
        stroke="var(--illus-ink)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <line
        x1="32"
        y1="178"
        x2="208"
        y2="178"
        stroke="var(--illus-ink)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Empty State / Prompt for Savings Goals:
 * Coral piggy bank perched on geometric blocks with a golden coin ready to drop in.
 */
export function EmptySavingsGoalIllustration({
  size = "md",
  title,
  className,
  ...props
}: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 240 204"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(SIZE_CLASSES[size], "shrink-0 select-none", className)}
      {...getA11yProps(title)}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <circle cx="120" cy="98" r="66" fill="var(--illus-halo)" />

      {/* Geometric podium */}
      <rect x="64" y="142" width="112" height="36" rx="6" fill="var(--illus-slate)" />
      <rect x="122" y="142" width="54" height="36" rx="6" fill="var(--illus-slate-deep)" />
      <circle cx="78" cy="158" r="3" fill="var(--surface-card)" fillOpacity="0.8" />
      <circle cx="160" cy="158" r="3" fill="var(--surface-card)" fillOpacity="0.7" />

      {/* Curly tail */}
      <path
        d="M72 104C62 102 60 111 66 113C71 115 67 121 60 120"
        stroke="var(--illus-coral-deep)"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Coral piggy bank */}
      <ellipse cx="118" cy="104" rx="44" ry="33" fill="var(--illus-coral)" />
      <rect x="92" y="129" width="12" height="14" rx="4" fill="var(--illus-coral-deep)" />
      <rect x="130" y="129" width="12" height="14" rx="4" fill="var(--illus-coral-deep)" />
      <rect x="157" y="100" width="13" height="17" rx="6.5" fill="var(--illus-ink)" />
      <circle cx="161.5" cy="106.5" r="1.5" fill="var(--surface-card)" />
      <circle cx="165.5" cy="106.5" r="1.5" fill="var(--surface-card)" />
      <path d="M138 74L151 65L153 82Z" fill="var(--illus-coral-deep)" />

      {/* Geometric dark inner shadow & speckles */}
      <path
        d="M110 92C116 86 128 89 130 100C132 110 122 118 114 114C107 110 104 98 110 92Z"
        fill="var(--illus-ink)"
        fillOpacity="0.85"
      />
      <circle cx="94" cy="92" r="3" fill="#FFFFFF" fillOpacity="0.85" />
      <circle cx="102" cy="83" r="2" fill="#FFFFFF" fillOpacity="0.8" />
      <circle cx="88" cy="104" r="2.2" fill="#FFFFFF" fillOpacity="0.7" />
      <rect x="108" y="74" width="20" height="3.5" rx="1.75" fill="var(--illus-ink)" />
      <circle cx="146" cy="94" r="2.8" fill="var(--illus-ink)" />

      {/* Dropping gold coin + motion lines */}
      <circle cx="118" cy="48" r="14" fill="var(--illus-gold)" stroke="var(--illus-ink)" strokeWidth="1.75" />
      <text
        x="118"
        y="53"
        textAnchor="middle"
        fill="var(--illus-ink)"
        fontSize="13"
        fontWeight="800"
      >
        $
      </text>
      <path
        d="M118 65V70"
        stroke="var(--illus-ink)"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeDasharray="2 3"
      />

      {/* Sparkle & lime dot */}
      <path
        d="M174 52C175 60 177.5 62.5 185 63.5C177.5 64.5 175 67 174 75C173 67 170.5 64.5 163 63.5C170.5 62.5 173 60 174 52Z"
        fill="var(--illus-ink)"
      />
      <circle cx="68" cy="64" r="5" fill="var(--illus-lime)" />

      <line
        x1="34"
        y1="178"
        x2="206"
        y2="178"
        stroke="var(--illus-ink)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Empty State for Upcoming Bills:
 * Crisp calendar bill card with a lime verified coin badge.
 */
export function EmptyBillsIllustration({
  size = "md",
  title,
  className,
  ...props
}: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 240 204"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(SIZE_CLASSES[size], "shrink-0 select-none", className)}
      {...getA11yProps(title)}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <circle cx="120" cy="98" r="64" fill="var(--illus-halo)" />

      {/* Calendar body */}
      <rect
        x="68"
        y="56"
        width="104"
        height="98"
        rx="16"
        fill="var(--surface-card)"
        stroke="var(--illus-ink)"
        strokeWidth="1.75"
      />
      <path
        d="M68 72C68 63.1634 75.1634 56 84 56H156C164.837 56 172 63.1634 172 72V82H68V72Z"
        fill="var(--illus-slate)"
      />
      {/* Calendar rings */}
      <rect x="92" y="46" width="8" height="20" rx="4" fill="var(--illus-ink)" />
      <rect x="140" y="46" width="8" height="20" rx="4" fill="var(--illus-ink)" />

      {/* Minimal date tiles */}
      <rect x="84" y="96" width="18" height="14" rx="4" fill="var(--illus-halo)" />
      <rect x="111" y="96" width="18" height="14" rx="4" fill="var(--illus-halo)" />
      <rect x="138" y="96" width="18" height="14" rx="4" fill="var(--illus-halo)" />
      <rect x="84" y="120" width="18" height="14" rx="4" fill="var(--illus-halo)" />
      <rect x="111" y="120" width="18" height="14" rx="4" fill="var(--illus-gold)" />

      {/* Lime check coin */}
      <circle cx="164" cy="138" r="22" fill="var(--illus-lime)" stroke="var(--illus-ink)" strokeWidth="1.75" />
      <path
        d="M155 138L161 144L174 131"
        stroke="var(--illus-ink)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Coral dot & sparkle */}
      <circle cx="58" cy="128" r="8" fill="var(--illus-coral)" />
      <path
        d="M186 58V68M181 63H191"
        stroke="var(--illus-ink)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      <line
        x1="36"
        y1="178"
        x2="204"
        y2="178"
        stroke="var(--illus-ink)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * AI Scan Receipt Illustration:
 * Stylized receipt inside coral viewfinder corners with golden coin highlight.
 */
export function AiScanReceiptIllustration({
  size = "md",
  title,
  className,
  ...props
}: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 240 204"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(SIZE_CLASSES[size], "shrink-0 select-none", className)}
      {...getA11yProps(title)}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <circle cx="120" cy="98" r="64" fill="var(--illus-halo)" />

      {/* Viewfinder corners */}
      <path
        d="M58 68V52H74M166 52H182V68M182 132V148H166M74 148H58V132"
        stroke="var(--illus-coral)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Receipt paper */}
      <path
        d="M84 56H156V146L146 140L136 146L126 140L116 146L106 140L96 146L84 140V56Z"
        fill="var(--surface-card)"
        stroke="var(--illus-ink)"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <rect x="98" y="72" width="44" height="6" rx="3" fill="var(--illus-slate)" />
      <rect x="98" y="86" width="32" height="5" rx="2.5" fill="var(--illus-halo)" />
      <rect x="98" y="114" width="44" height="6" rx="3" fill="var(--illus-lime)" />

      {/* Scan beam line */}
      <line
        x1="66"
        y1="102"
        x2="174"
        y2="102"
        stroke="var(--illus-coral)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Gold coin accent */}
      <circle cx="174" cy="74" r="13" fill="var(--illus-gold)" stroke="var(--illus-ink)" strokeWidth="1.75" />
      <text
        x="174"
        y="78.5"
        textAnchor="middle"
        fill="var(--illus-ink)"
        fontSize="11"
        fontWeight="800"
      >
        $
      </text>

      <line
        x1="36"
        y1="178"
        x2="204"
        y2="178"
        stroke="var(--illus-ink)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Goal Milestone / Achievement Illustration:
 * 3-step slate podium with golden trophy coin, lime ribbon, and editorial sparkles.
 */
export function GoalMilestoneIllustration({
  size = "md",
  title,
  className,
  ...props
}: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 240 204"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(SIZE_CLASSES[size], "shrink-0 select-none", className)}
      {...getA11yProps(title)}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <circle cx="120" cy="96" r="66" fill="var(--illus-halo)" />

      {/* 3-step podium */}
      <rect x="46" y="146" width="46" height="32" rx="4" fill="var(--illus-slate)" />
      <rect x="92" y="122" width="56" height="56" rx="4" fill="var(--illus-ink)" />
      <rect x="148" y="138" width="46" height="40" rx="4" fill="var(--illus-slate-deep)" />

      {/* Center gold medal / coin */}
      <circle cx="120" cy="84" r="28" fill="var(--illus-gold)" stroke="var(--illus-ink)" strokeWidth="2" />
      <circle cx="120" cy="84" r="20" stroke="var(--illus-ink)" strokeWidth="1.25" strokeDasharray="3 3" />
      <path
        d="M111 84L117 90L130 77"
        stroke="var(--illus-ink)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Geometric confetti & sparkles */}
      <rect x="66" y="76" width="12" height="12" rx="3" fill="var(--illus-lime)" transform="rotate(-15 66 76)" />
      <circle cx="174" cy="96" r="7" fill="var(--illus-coral)" />
      <path
        d="M168 46C169 54 171.5 56.5 179 57.5C171.5 58.5 169 61 168 69C167 61 164.5 58.5 157 57.5C164.5 56.5 167 54 168 46Z"
        fill="var(--illus-ink)"
      />
      <path
        d="M72 52V62M67 57H77"
        stroke="var(--illus-ink)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      <line
        x1="32"
        y1="178"
        x2="208"
        y2="178"
        stroke="var(--illus-ink)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export interface SavOrIllustrationProps extends IllustrationProps {
  variant: IllustrationVariant;
  interactive?: boolean;
}

const WEBP_ILLUSTRATION_MAP: Partial<
  Record<IllustrationVariant, { src: string; alt: string }>
> = {
  welcome: {
    src: "/illustrations/welcome-savor.webp",
    alt: "Ilustrasi celengan dan kontrol keuangan harian SavOr",
  },
  "dashboard-growth": {
    src: "/illustrations/dashboard-growth.webp",
    alt: "Ilustrasi pertumbuhan grafik dan portofolio keuangan",
  },
  "empty-savings": {
    src: "/illustrations/savings-goals.webp",
    alt: "Ilustrasi celengan di atas tangga target tabungan",
  },
  "goal-milestone": {
    src: "/illustrations/savings-goals.webp",
    alt: "Ilustrasi pencapaian target tabungan SavOr",
  },
  "empty-transactions": {
    src: "/illustrations/empty-transactions.webp",
    alt: "Ilustrasi catatan struk dan transaksi keuangan",
  },
  "empty-bills": {
    src: "/illustrations/bills-calendar.webp",
    alt: "Ilustrasi kalender tagihan rapi dan terpantau",
  },
};

const WEBP_SIZE_CLASSES: Record<IllustrationSize, string> = {
  sm: "w-24 h-24 sm:w-28 sm:h-28",
  md: "w-36 h-36 sm:w-44 sm:h-44",
  lg: "w-52 h-52 sm:w-64 sm:h-64",
};

export function SavOrIllustration({
  variant,
  size = "md",
  title,
  className,
  interactive = true,
  ...props
}: SavOrIllustrationProps) {
  const webpAsset = WEBP_ILLUSTRATION_MAP[variant];

  if (webpAsset) {
    return (
      <div
        className={cn(
          "relative overflow-hidden shrink-0 select-none dark:rounded-3xl dark:bg-[#FAF9F6] dark:p-1.5",
          interactive &&
            "transition-transform duration-300 ease-out hover:-translate-y-1 hover:scale-[1.03] active:scale-[0.98]",
          WEBP_SIZE_CLASSES[size],
          className
        )}
      >
        <img
          src={webpAsset.src}
          alt={title ?? webpAsset.alt}
          width={256}
          height={256}
          loading={size === "lg" ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-contain mix-blend-multiply dark:mix-blend-normal"
        />
      </div>
    );
  }

  switch (variant) {
    case "ai-scan":
      return <AiScanReceiptIllustration size={size} title={title} className={className} {...props} />;
    default:
      return <OnboardingWelcomeIllustration size={size} title={title} className={className} {...props} />;
  }
}

export type CornerBackdropVariant =
  | "welcome"
  | "dashboard-growth"
  | "empty-transactions"
  | "empty-savings"
  | "empty-bills";

export type CornerBackdropShape =
  | "circle"
  | "arch"
  | "squircle"
  | "blob"
  | "diagonal";

export interface EditorialCornerBackdropProps {
  variant: CornerBackdropVariant;
  shape?: CornerBackdropShape;
  className?: string;
  imageClassName?: string;
}

const SHAPE_STYLES: Record<CornerBackdropShape, { container: string; img: string }> = {
  circle: {
    container: "-right-7 -top-7 h-40 w-40 sm:h-44 sm:w-44 rounded-full",
    img: "scale-110 translate-y-2 -translate-x-1",
  },
  arch: {
    container: "right-0 inset-y-0 w-36 sm:w-44 rounded-l-[96px]",
    img: "scale-105 translate-x-1",
  },
  squircle: {
    container: "-right-5 -top-5 h-36 w-36 sm:h-44 sm:w-44 rounded-[36px] -rotate-6",
    img: "scale-110 rotate-6 translate-y-1",
  },
  blob: {
    container:
      "-right-6 -top-6 h-40 w-44 sm:h-48 sm:w-52 rounded-[62%_38%_46%_54%/44%_56%_44%_56%]",
    img: "scale-105 translate-y-1 -translate-x-1",
  },
  diagonal: {
    container: "right-0 top-0 h-32 w-36 sm:h-36 sm:w-44 rounded-bl-[76px]",
    img: "scale-105 translate-x-2 -translate-y-1",
  },
};

/**
 * Integrated editorial illustration tucked behind card headers (z-0)
 * inside any `relative overflow-hidden` card, with varied non-monotonous shapes.
 */
export function EditorialCornerBackdrop({
  variant,
  shape = "circle",
  className,
  imageClassName,
}: EditorialCornerBackdropProps) {
  const asset = WEBP_ILLUSTRATION_MAP[variant];
  if (!asset) return null;
  const preset = SHAPE_STYLES[shape];

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute z-0 overflow-hidden bg-[#F5F1E8]/90 dark:bg-[#232938]/85 ring-1 ring-black/[0.04] dark:ring-white/[0.06]",
        preset.container,
        className
      )}
    >
      <img
        src={asset.src}
        alt=""
        width={256}
        height={256}
        loading="lazy"
        decoding="async"
        className={cn(
          "h-full w-full object-contain mix-blend-multiply dark:mix-blend-normal dark:opacity-85",
          preset.img,
          imageClassName
        )}
      />
    </div>
  );
}
