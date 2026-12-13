# SavOr MoneyTracker: Design System & UI/UX Guidelines

Dokumen ini merupakan acuan resmi (*single source of truth*) untuk desain visual, sistem ilustrasi, token warna, komponen, dan arsitektur responsif pada aplikasi **SavOr MoneyTracker**. Semua pengembangan halaman dan komponen baru wajib mengacu pada panduan ini agar tampilan tetap konsisten, hangat, dan mudah dibaca di seluruh perangkat.

---

## 1. Filosofi Desain

- **Gaya Desain:** *Warm Soft Bento Grid Fintech + Flat Editorial Vector*
- **Karakter:** Hangat (*warm*), ramah (*approachable*), taktil (*tactile*), lapang (*breathable*), dan editorial.
- **Prinsip Utama:**
  1. **Mobile-First & Desktop-Expansive:** Nyaman di layar smartphone 375px (single-column vertical stack), namun memanfaatkan ruang layar lebar di desktop (multi-kolom modular `max-w-7xl`).
  2. **Zero Harsh Borders:** Menghindari garis border gelap tebal. Gunakan border ultra-subtle (`border-black/[0.04]` di light mode atau `border-white/[0.08]` di dark mode) dipadu elevasi taktil lembut.
  3. **Deliberate Radius Hierarchy:** Sudut outer shell dan bento utama membulat besar (`rounded-[32px]` hingga `rounded-[36px]`), sub-card dan squircle badge `rounded-2xl`, input `rounded-xl`, serta tombol CTA dan filter pill aktif berbentuk kapsul (`rounded-full`).
  4. **Full Number Clarity:** Angka nominal finansial wajib ditampilkan penuh dan presisi (`Rp 3.249.632`), bukan disingkat kasar (`3,2 jt`), menggunakan `tabular-nums` pada kartu metrik utama dan modal rincian.
  5. **Vector & Editorial Craft:** Seluruh ikon fungsional memakai vector SVG (`lucide-react`) di dalam `TactileIconBadge`, dan seluruh visual hero, empty state, serta milestone memakai sistem ilustrasi SVG editorial custom di `components/ui/illustrations.tsx` (tanpa emoji mentah).

---

## 2. Design Tokens & Palet Warna (Light & Dark Mode)

Seluruh pasangan warna di bawah dirancang memenuhi standar kontras aksesibilitas WCAG AA (minimal `4.5:1` untuk teks normal dan `3:1` untuk teks besar atau elemen UI).

### A. Kanvas & Permukaan (Canvas & Surfaces)

| Token CSS | Light Mode | Dark Mode | Penggunaan |
|---|---|---|---|
| `--bg-warm` / `--background` | `#F7F4EE` | `#0E1117` | Kanvas latar penuh halaman (warm cream / deep slate charcoal) |
| `--surface-shell` | `#FAF9F6` | `#141821` | Outer canvas shell pembungkus layout utama |
| `--surface-inset` | `#F2EFE9` | `#1A1F2B` | Container bento bertingkat (Savings Statistic, Market panel) |
| `--surface-card` / `--card` | `#FFFFFF` | `#1E2432` | Kartu metrik utama, list item transaksi, kartu quick action |
| `--surface-muted` / `--muted` | `#ECE9E2` | `#262D3D` | Track progress bar, search bar, filter pill non-aktif |
| `--card-border` | `rgba(24, 24, 27, 0.05)` | `rgba(255, 255, 255, 0.08)` | Garis pembatas permukaan halus |
| `--foreground` | `#18181B` | `#F5F3EE` | Teks utama dan angka nominal finansial |
| `--muted-foreground` | `#66645E` | `#9CA3AF` | Label sekunder, timestamp, keterangan pendukung |

### B. Brand, Aksi & Status Semantik

| Token CSS | Light Mode | Dark Mode | Penggunaan |
|---|---|---|---|
| `--brand-orange` / `--primary` | `#E85024` | `#F2643B` | CTA primer, tab filter aktif, tombol FAB `+`, aksen grafik area |
| `--brand-orange-hover` | `#D44319` | `#FF7852` | Hover state tombol CTA primer |
| `--brand-dark` | `#1A1A1A` | `#F5F3EE` | Active pill tab (Home/Savings/1h), tombol CTA gelap (Continue), ink baseline |
| `--brand-dark-foreground` | `#FFFFFF` | `#141821` | Teks di atas `--brand-dark` |
| `--income-color` (Sukses) | `#5BB82A` | `#74D643` | Tren naik, badge positif `+$550`, bar progress income |
| `--income-bar` | `#8CE644` | `#7BD93A` | Fill utama progress bar pemasukan |
| `--expense-color` (Bahaya) | `#E85024` | `#FB6B46` | Nominal pengeluaran, tren turun, bar progress outcome |
| `--warning-color` (Peringatan) | `#D97706` | `#FBBF24` | Tagihan mendekati jatuh tempo, limit anggaran > 80% |
| `--savings-color` (Tabungan) | `#0E93B0` | `#38BDF8` | Indikator tabungan, investasi, aset |

### C. Pastel & Editorial Highlight Palette (Kartu, Badge & Grafik)

| Kategori | Surface (Light) | Surface (Dark) | Teks / Stroke (Light) | Teks / Stroke (Dark) | Contoh Penggunaan |
|---|---|---|---|---|---|
| **Honey Gold (Hero)** | `#F6CA65` | `#3D2E0A` | `#18181B` | `#FDE68A` | Hero Balance Card, kartu rekening utama, koin top-up |
| **Lime Green** | `#D8F5A2` | `#1B3610` | `#166534` | `#D8F5A2` | Kartu Portfolio 1, Income Icon Badge, kategori Groceries |
| **Warm Peach** | `#F5D5BE` | `#3B2118` | `#9A3412` | `#FCD5C5` | Kartu Portfolio 2, Outcome Icon Badge, kategori Bills |
| **Soft Lavender** | `#DCE2FA` | `#1E2442` | `#3730A3` | `#DCE2FA` | Kategori Connection, Utilitas, Langganan |
| **Mint / Sky** | `#DAEFEA` | `#132E35` | `#155E75` | `#86D9E6` | Kategori Savings, Spend Rate Tabungan |
| **Coral Tint** | `#FFE8E0` | `#3D1C14` | `#C23B16` | `#FFA88C` | Header icon modal transaksi, highlight tagihan mendesak |

### D. Token Warna Khusus Ilustrasi (`--illus-*`)

| Token CSS | Light Mode | Dark Mode | Peran dalam Ilustrasi |
|---|---|---|---|
| `--illus-coral` | `#EC6A43` | `#F2744E` | Badan maskot celengan (piggy bank) dan elemen fokus utama |
| `--illus-coral-deep` | `#C94B27` | `#D45733` | Ekor spiral, bayangan telinga, garis bawah aksen headline |
| `--illus-gold` | `#FAD170` | `#F6C453` | Koin utama, lencana pencapaian, bintang kilau |
| `--illus-lime` | `#9CE04B` | `#8CE644` | Pakaian karakter editorial, indikator pertumbuhan |
| `--illus-slate` | `#9CB2C9` | `#647A94` | Balok tangga geometris (sisi terang) |
| `--illus-slate-deep` | `#7E97B3` | `#4A5F78` | Balok tangga geometris (sisi bayangan) |
| `--illus-ink` | `#18181B` | `#E8E6DF` | Outline tipis (`1.5px-2px`), celah koin, bayangan geometris, garis dasar |
| `--illus-halo` | `#EFECE4` | `#232938` | Lingkaran halo organik lembut di belakang ilustrasi |

---

## 3. Gaya Ilustrasi & Aset Visual (`Illustration System`)

Sistem ilustrasi SavOr diadaptasi langsung dari referensi desain untuk memberi identitas editorial yang hidup dan tidak generik.

### A. Karakteristik Visual Wajib
1. **Gaya Bentuk:** *Flat Editorial Vector + Geometric Collage*. Perpaduan bentuk geometris tegas (balok tangga, koin melingkar, potongan bayangan hitam solid) dengan kurva organik ramah (badan celengan bulat, ekor spiral tipis).
2. **Ketebalan Garis (*Stroke Weight*):** `1.5px` hingga `2px` (`strokeLinecap="round"`, `strokeLinejoin="round"`) memakai `--illus-ink`. Garis tidak menutupi seluruh siluet, melainkan dipakai selektif pada detail koin, ekor, kilau 4-sudut, dan garis dasar horizontal (*ground baseline*) agar ilustrasi terasa "berpijak".
3. **Tekstur & Detail Khas:** Bintik polkadot putih lembut (*speckles*) pada sisi kiri-atas celengan untuk memberi dimensi ringan tanpa gradasi berlebih, serta aksen titik geometris kecil di sudut balok tangga.
4. **Komposisi Latar:** Setiap ilustrasi berdiri di atas lingkaran halo pastel netral (`--illus-halo`) dengan garis dasar ink tipis di bagian bawah, sehingga tetap menyatu baik di Light Mode maupun Dark Mode.
5. **Larangan:** Dilarang menggunakan ilustrasi generik (Undraw, Storyset, 3D blob tanpa konteks) atau emoji mentah (`🐷`, `🛒`, `📊`) sebagai pengganti ilustrasi empty state maupun hero.

### B. Ukuran Standar Ilustrasi

| Prop `size` | Dimensi | Penggunaan |
|---|---|---|
| `sm` | `112px x 96px` | Empty state dalam widget bento kecil (My Savings, Recent Transactions) |
| `md` | `160px x 136px` | Empty state halaman penuh (Daftar Transaksi, Tagihan, Anggaran) |
| `lg` | `240px x 204px` | Hero onboarding, layar sambutan, modal pencapaian target |

### C. Daftar Komponen Ilustrasi Tersedia (`components/ui/illustrations.tsx`)

| Komponen / Variant | Kapan Digunakan | Fokus Visual |
|---|---|---|
| `OnboardingWelcomeIllustration` (`welcome`) | Hero banner onboarding, layar sambutan, halaman login/register | Celengan coral di atas tangga balok slate-blue, karakter editorial berbaju lime mengangkat koin emas, kilau 4-sudut |
| `EmptyTransactionsIllustration` (`empty-transactions`) | Saat daftar transaksi kosong atau filter tidak menemukan hasil | Kartu catatan/struk bersih di atas balok tangga, celengan mengintip, koin emas melayang |
| `EmptySavingsGoalIllustration` (`empty-savings`) | Saat belum ada target tabungan di dashboard/budget | Celengan coral bertengger di podium geometris dengan koin emas masuk ke celah |
| `EmptyBillsIllustration` (`empty-bills`) | Saat tidak ada tagihan mendatang atau seluruh tagihan lunas | Kalender/lembar tagihan minimalis dengan lencana koin centang lime |
| `AiScanReceiptIllustration` (`ai-scan`) | Header/placeholder fitur AI Scan Struk & Input Cepat | Lembar struk dengan bingkai sudut pemindai (*viewfinder*) coral dan koin emas |
| `GoalMilestoneIllustration` (`goal-milestone`) | Kartu pencapaian target tabungan 100% atau modal perayaan | Podium 3 tingkat dengan koin piala emas, pita lime, dan kilau 4-sudut |

Contoh penggunaan wrapper tunggal:

```tsx
import { SavOrIllustration } from "@/components/ui/illustrations";

<SavOrIllustration variant="empty-savings" size="sm" />
```

---

## 4. Tipografi, Skala Geometri & Kedalaman (Depth/Elevation)

### A. Hierarki Tipografi (`Bricolage Grotesque`)

| Peran | Ukuran & Weight | Class Acuan | Catatan |
|---|---|---|---|
| **Hero Nominal** | `30px - 36px`, `font-black` | `text-3xl sm:text-4xl font-black tracking-tight tabular-nums` | Wajib angka penuh (`Rp 4.113.890`) |
| **Card Metric Nominal** | `20px - 24px`, `font-black` | `text-xl sm:text-2xl font-black tracking-tight tabular-nums` | Income, Outcome, Portfolio |
| **Page / Section Title** | `18px - 22px`, `font-extrabold` | `text-lg sm:text-xl font-extrabold tracking-tight` | Judul kolom bento & halaman |
| **Card / Row Title** | `13px - 15px`, `font-bold` | `text-xs sm:text-sm font-bold` | Nama merchant, target tabungan |
| **Body & Meta Label** | `11px - 12px`, `font-medium` | `text-[11px] sm:text-xs font-medium text-[var(--muted-foreground)]` | Tanggal, kategori, subjudul |
| **Scale Ticks & Micro Badge** | `10px`, `font-bold` | `text-[10px] font-bold tabular-nums` | `0%`, `75%`, `100%`, delta `+12,3%` |

### B. Skala Border Radius

```css
rounded-[36px]  /* Outer Canvas Shell (Desktop & Tablet) */
rounded-[32px]  /* Bento Container & Kartu Utama (Hero Saldo, Savings Stats, Market) */
rounded-[24px]  /* Sub-cards (Income/Outcome, Portfolio Pastel Card, Spend Rate) */
rounded-2xl     /* Baris Transaksi, Quick Action Tile, Squircle TactileIconBadge */
rounded-xl      /* Input Fields, Select, Dropdown Item */
rounded-full    /* CTA Buttons, Filter Pills, Search Bar, Floating Bottom Nav */
```

### C. Kedalaman & Elevasi (Tactile Surface Rules)
- **Permukaan Dasar (Flat / Inset):** Container bento (`--surface-inset`) duduk rata tanpa shadow besar agar elemen putih di dalamnya menonjol alami.
- **Permukaan Terangkat (Raised Card):** Kartu putih memakai border ultra-tipis (`--card-border`) + bayangan lembut hangat (`--surface-raised-shadow`) dengan *inner top specular highlight* `1px`.
- **Tactile Icon Badge:** Memakai bevel inset halus (`inset 0 1.5px 0.5px rgba(255,255,255,0.75)`) sehingga terasa seperti koin/tombol fisik tanpa kesan glossy berlebihan.
- **Glassmorphism (Dose Cap):** Hanya dipakai pada Floating Bottom Nav atau Sticky Footer Modal (maksimal 1-2 elemen aktif per layar).

---

## 5. Arsitektur Responsif (Desktop vs Mobile)

Threshold breakpoint desktop aplikasi ini adalah `lg:` (**1024px**).

```
Layar Mobile (< 1024px)                  Layar Desktop (>= 1024px)
┌────────────────────────────┐          ┌─────────────────────────────────────────────────────────┐
│ [Menu]  Hello, Fred  [User]│          │ [SavOr]       ( Home  Savings  Stats  Analytics  More ) │
├────────────────────────────┤          ├─────────────────────────────────────────────────────────┤
│                            │          │  [ Kolom Kiri ]     [ Kolom Tengah ]    [ Kolom Kanan ] │
│  Single Column Stack       │          │  - Rekening / Hero  - Savings Stats     - Chart & Pasar │
│  (Vertical Flow)           │          │  - Quick Actions    - Spend Rate        - Portofolio    │
│                            │          │  (col-span-4)       (col-span-4)        (col-span-4)    │
│                            │          │                                                         │
├────────────────────────────┤          │  * Container: w-full max-w-7xl mx-auto                  │
│ [Home][Save] (+) [Stat][Me]│          │  * Bottom Nav: HIDDEN                                   │
└────────────────────────────┘          └─────────────────────────────────────────────────────────┘
```

### Aturan Visibilitas Navigasi:
1. **Desktop Top Navigation (`DashboardHeader`):**
   - Wajib menggunakan class: `hidden lg:flex`.
   - Menampilkan logo brand SavOr, pill menu 5 tab (*Home, Savings, Statistic, Analytics, More*), quick search, notifikasi, dan avatar profil.
   - **Wajib hadir di seluruh halaman:** `/dashboard`, `/dashboard/transactions`, `/dashboard/budget`, dan `/dashboard/profile`.
2. **Mobile Top Header (`AppTopHeader`):**
   - Wajib menggunakan class: `flex lg:hidden`.
   - Menampilkan tombol menu kiri, sapaan `Hello, [Name]`, dan tombol profil kanan.
3. **Mobile Floating Bottom Nav (`BottomNav`):**
   - Wajib menggunakan class: `flex lg:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-50`.
   - Tombol coral `(+)` selalu terkunci tepat di tengah (*dead-center*) dengan *safe clearance* agar tidak menabrak kapsul tab aktif.
4. **Safe-Area Content Padding:**
   - Container halaman wajib memiliki `pb-safe-nav lg:pb-8` agar konten terbawah tidak tertutup oleh bottom bar di mobile.

---

## 6. Standar Komponen & Kode Acuan

### 1. Main Canvas Outer Shell

```tsx
<div className="min-h-screen bg-[var(--bg-warm)] text-[var(--foreground)] px-3 pb-3 pt-0 sm:p-5 md:p-6 lg:p-8 flex justify-center items-start selection:bg-[#E85024]/20 transition-colors">
  <div className="w-full max-w-7xl rounded-[28px] sm:rounded-[32px] md:rounded-[36px] bg-[var(--surface-shell)] border border-[var(--card-border)] p-4 sm:p-6 md:p-8 lg:p-10 shadow-xs flex flex-col gap-6">
    <div className="hidden lg:block">
      <DashboardHeader />
    </div>
    <div className="block lg:hidden">
      <AppTopHeader />
    </div>
    {children}
  </div>
</div>
```

### 2. Nested Bento Container & Bento Card

```tsx
{/* Container Bento Bertingkat (misal: Savings Statistic / Market Panel) */}
<section className="rounded-[28px] sm:rounded-[32px] bg-[var(--surface-inset)] p-4 sm:p-5 border border-[var(--card-border)] flex flex-col gap-4">
  {/* Kartu Putih di Dalamnya */}
  <div className="rounded-[24px] bg-[var(--surface-card)] p-5 border border-[var(--card-border)] shadow-xs transition-all duration-200 hover:-translate-y-0.5">
    {/* Content */}
  </div>
</section>
```

### 3. Hero Balance Card & Sistem Tema Kartu Bank (`components/ui/bank-card-theme.tsx`)

Seluruh kartu rekening bank dan dompet digital (di Dashboard Deck maupun halaman Accounts) wajib menggunakan anatomi kartu yang seragam (`rounded-[28px]`, gradasi 3-stop khas brand resmi, watermark geometris SVG halus di sudut kanan bawah, emblem/chip kanan atas, nominal penuh `tabular-nums`, dan badge pill transparan) melalui `getBankCardTheme(name, bankName)`:

| Bank / E-Wallet | Acuan Identitas Visual Resmi | Gradasi Kartu | Motif Watermark |
|---|---|---|---|
| **blu by BCA Digital** | bluDebit Card (biru muda terang) | `#00B4F0` -> `#009CD7` -> `#007EA7` | Lingkaran konsentris + gelembung |
| **SeaBank** | Kartu Debit/Virtual SeaBank (oranye) | `#FF7A50` -> `#FF5722` -> `#D83B0A` | Gelombang laut berlapis |
| **ShopeePay** | Identitas ShopeePay (oranye-merah) | `#FF6337` -> `#EE4D2D` -> `#C92A0E` | Faset geometris diagonal |
| **BCA** | Paspor BCA (biru royal + chip emas) | `#0066B3` -> `#004E8C` -> `#003366` | Pita gelombang minimalis + EMV chip |
| **Bank Jago** | Kartu Digital Jago (kuning cerah + aksen ungu) | `#FFD449` -> `#FFC107` -> `#F5A600` | Lingkaran kantong + teks ink `#18181B` |
| **Mandiri (Livin')** | Livin' by Mandiri (navy + pita emas) | `#0E3A8A` -> `#092763` -> `#05163B` | Lengkung pita emas `#F6C453` + EMV chip |
| **BRI (BritAma)** | BritAma Classic/Gold (biru BRI + aksen hangat) | `#0072CE` -> `#00529C` -> `#003870` | Sorot diagonal + aksen amber |
| **BNI (Taplus)** | Korporat BNI (deep teal + oranye BNI) | `#006677` -> `#005361` -> `#003B45` | Gelombang oranye `#F15A24` + motif geometris |
| **CIMB Niaga (OCTO)** | OCTO Savers (merah menyala futuristis) | `#DC143C` -> `#B90E2E` -> `#7F081E` | Garis diagonal futuristis |
| **Krom Bank** | Kartu Krom Visa (ungu violet gelap) | `#5B21B6` -> `#431496` -> `#1E0B4B` | Cincin neon lavender |
| **Superbank** | Ekosistem Superbank (hijau segar + lime) | `#00B14F` -> `#009440` -> `#006B2E` | Kurva super-arc lime `#A3F056` |
| **GoPay** | GoPay Green (hijau Gojek) | `#00B829` -> `#009C1E` -> `#007314` | Cincin contactless konsentris |
| **OVO** | OVO Purple (ungu elegan) | `#5B2C98` -> `#4B1C8D` -> `#2E0D5C` | Cincin huruf "O" bertumpuk |
| **DANA** | DANA Electric Blue (biru cyan) | `#1798F7` -> `#108EE9` -> `#0A6AC2` | Gelombang pita halus |
| **LinkAja** | Merah-Putih BUMN | `#E3000F` -> `#C2000D` -> `#8C0009` | Lengkungan tautan (link arcs) |
| **Tunai / Cash** | Hijau Uang Tunai | `#10B981` -> `#059669` -> `#047857` | Bingkai uang kertas + emblem `Rp` |

```tsx
import { getBankCardTheme } from "@/components/ui/bank-card-theme";

const theme = getBankCardTheme(account.name, account.bank_name);
```

### 4. Dual Metric Cards (Income & Outcome) dengan 2px Ink Divider

```tsx
<div className="grid grid-cols-2 gap-3.5">
  {/* Income Card */}
  <div className="bg-[var(--surface-card)] rounded-[24px] p-5 border border-[var(--card-border)] shadow-xs flex flex-col justify-between min-h-[180px]">
    <TactileIconBadge size="lg" shape="circle" variant="lime">
      <ArrowDownLeft className="w-5 h-5 stroke-[2.5]" />
    </TactileIconBadge>
    <div>
      <span className="text-xs font-semibold text-[var(--muted-foreground)]">Income</span>
      <p className="text-xl sm:text-2xl font-black text-[var(--foreground)] tracking-tight mt-0.5 mb-2 tabular-nums">
        Rp 3.249.632
      </p>
      <div className="flex justify-between text-[10px] font-bold text-[var(--muted-foreground)] px-0.5 mb-1 tabular-nums">
        <span>0%</span>
        <span className="text-[#5BB82A] dark:text-[#8CE644]">75%</span>
        <span>100%</span>
      </div>
      <div className="flex items-center gap-1.5 w-full h-3.5">
        <div className="h-full bg-[#8CE644] rounded-full w-[75%]" />
        <div className="w-[2px] h-full bg-[#1A1A1A] dark:bg-[#F5F3EE] rounded-full shrink-0" />
        <div className="h-full bg-[var(--surface-muted)] rounded-full flex-1" />
      </div>
    </div>
  </div>

  {/* Outcome Card */}
  <div className="bg-[var(--surface-card)] rounded-[24px] p-5 border border-[var(--card-border)] shadow-xs flex flex-col justify-between min-h-[180px]">
    <TactileIconBadge size="lg" shape="circle" variant="peach">
      <ArrowUpRight className="w-5 h-5 stroke-[2.5]" />
    </TactileIconBadge>
    <div>
      <span className="text-xs font-semibold text-[var(--muted-foreground)]">Outcome</span>
      <p className="text-xl sm:text-2xl font-black text-[var(--foreground)] tracking-tight mt-0.5 mb-2 tabular-nums">
        Rp 1.487.140
      </p>
      <div className="flex justify-between text-[10px] font-bold text-[var(--muted-foreground)] px-0.5 mb-1 tabular-nums">
        <span>0%</span>
        <span className="text-[#E85024] dark:text-[#FB6B46]">20%</span>
        <span>100%</span>
      </div>
      <div className="flex items-center gap-1.5 w-full h-3.5">
        <div className="h-full bg-[#E85024] rounded-full w-[20%]" />
        <div className="w-[2px] h-full bg-[#1A1A1A] dark:bg-[#F5F3EE] rounded-full shrink-0" />
        <div className="h-full bg-[var(--surface-muted)] rounded-full flex-1" />
      </div>
    </div>
  </div>
</div>
```

### 5. Segmented Filter Pills & Tombol CTA

```tsx
{/* Filter Pills: Coral untuk kategori utama, Dark untuk timeframe, Pastel untuk kategori non-aktif */}
<div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1">
  <button className="px-4 py-2 rounded-full bg-[#E85024] text-white font-bold text-xs shadow-xs shrink-0 cursor-pointer">
    Semua Pengeluaran
  </button>
  <button className="px-4 py-2 rounded-full bg-[#D8F5A2] dark:bg-[#1B3610] text-[#166534] dark:text-[#D8F5A2] font-semibold text-xs shrink-0 cursor-pointer">
    Belanja
  </button>
  <button className="px-4 py-2 rounded-full bg-[#F5D5BE] dark:bg-[#3B2118] text-[#9A3412] dark:text-[#FCD5C5] font-semibold text-xs shrink-0 cursor-pointer">
    Tagihan
  </button>
  <button className="px-4 py-2 rounded-full bg-[#DCE2FA] dark:bg-[#1E2442] text-[#3730A3] dark:text-[#DCE2FA] font-semibold text-xs shrink-0 cursor-pointer">
    Koneksi
  </button>
</div>

{/* Primary Dark Pill CTA (Onboarding / Confirm) & Coral Pill CTA (Add / Save) */}
<div className="flex items-center gap-3">
  <Button variant="dark" size="lg" className="rounded-full">
    Lanjutkan
  </Button>
  <Button variant="brand" size="lg" className="rounded-full">
    Simpan Transaksi
  </Button>
</div>
```

### 6. Baris Transaksi (Vector Icon Badge, Tanpa Emoji Mentah)

```tsx
<div className="flex items-center justify-between gap-3 px-4 py-3.5 bg-[var(--surface-card)] border border-[var(--card-border)] rounded-2xl shadow-xs hover:-translate-y-0.5 transition-all">
  <div className="flex items-center gap-3 min-w-0 flex-1">
    <TactileIconBadge size="md" shape="squircle" variant="peach">
      <ShoppingBag className="w-5 h-5 stroke-[2.2]" />
    </TactileIconBadge>
    <div className="min-w-0 flex-1">
      <h4 className="text-xs sm:text-sm font-bold text-[var(--foreground)] truncate">
        Supermarket GrandLucky
      </h4>
      <p className="text-[11px] sm:text-xs text-[var(--muted-foreground)] font-medium truncate mt-0.5">
        BCA Utama • Belanja
      </p>
    </div>
  </div>
  <div className="text-right shrink-0">
    <p className="text-xs sm:text-sm font-black tabular-nums tracking-tight text-[var(--foreground)]">
      −Rp 142.800
    </p>
    <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5">
      14 Sep • 12:45
    </p>
  </div>
</div>
```

### 7. Empty State Standar (Dengan Editorial Illustration)

```tsx
<div className="flex flex-col items-center justify-center py-10 px-5 gap-3 rounded-[28px] bg-[var(--surface-inset)] border border-[var(--card-border)] text-center">
  <SavOrIllustration variant="empty-transactions" size="md" />
  <div className="max-w-xs">
    <p className="text-sm font-bold text-[var(--foreground)]">Belum Ada Transaksi</p>
    <p className="mt-1 text-xs text-[var(--muted-foreground)]">
      Mulai catat pemasukan atau pengeluaran pertama Anda bulan ini.
    </p>
  </div>
  <Button variant="brand" size="sm" className="rounded-full mt-1">
    Catat Transaksi
  </Button>
</div>
```

### 8. Modal / Dialog Standar (Bottom-Sheet di Mobile, Centered di Desktop)

```tsx
<Dialog open={isOpen} onOpenChange={setIsOpen}>
  <DialogContent
    showHandle={false}
    className="p-0 overflow-hidden rounded-t-[32px] md:rounded-[36px] bg-[var(--surface-card)] border border-[var(--card-border)] shadow-xl max-w-lg w-full mx-auto max-h-[90vh] flex flex-col text-[var(--foreground)]"
  >
    <div className="w-full flex items-center justify-center pt-3 pb-1 md:hidden">
      <div className="w-12 h-1.5 bg-[var(--surface-muted)] rounded-full" />
    </div>

    <div className="flex items-center justify-between px-6 pt-3 pb-2">
      <div className="flex items-center gap-3">
        <TactileIconBadge size="md" shape="squircle" variant="coral">
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </TactileIconBadge>
        <div>
          <DialogTitle className="text-base sm:text-lg font-black">
            Tambah Transaksi
          </DialogTitle>
          <DialogDescription className="text-xs text-[var(--muted-foreground)]">
            Catat pengeluaran dan pemasukan harian
          </DialogDescription>
        </div>
      </div>
      <button
        onClick={() => setIsOpen(false)}
        aria-label="Tutup dialog"
        className="w-9 h-9 rounded-full bg-[var(--surface-muted)] flex items-center justify-center cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>

    <div className="overflow-y-auto px-6 py-3 flex flex-col gap-4">
      {/* Inputs & Selectors */}
    </div>

    <div className="p-5 pt-2 bg-[var(--surface-card)] border-t border-[var(--card-border)]">
      <Button variant="brand" size="lg" className="w-full rounded-full font-black">
        Simpan Transaksi
      </Button>
    </div>
  </DialogContent>
</Dialog>
```

---

## 7. Aturan Penting (Do's & Don'ts)

| Hal yang HARUS Dilakukan (Do) | Hal yang DILARANG (Don't) |
|---|---|
| Gunakan class `hidden lg:flex` untuk elemen eksklusif desktop. | Jangan menaruh `AppTopHeader` di breakpoint desktop tanpa `lg:hidden`. |
| Gunakan angka nominal lengkap (`Rp 3.249.632`) dengan `tabular-nums`. | Jangan menyingkat angka menjadi `3,2 jt` pada kartu metrik utama. |
| Gunakan vector icons SVG (`lucide-react`) dan `TactileIconBadge` pada elemen fungsional. | Jangan memakai karakter emoji mentah (`📥`, `📊`, `🛒`) untuk ikon tombol atau baris transaksi. |
| Gunakan `SavOrIllustration` (`components/ui/illustrations.tsx`) untuk empty state, onboarding, dan milestone. | Jangan memakai kotak kosong polos atau ilustrasi 3D/blob generik yang tidak selaras dengan palet SavOr. |
| Beri `pb-safe-nav lg:pb-8` pada kontainer utama halaman. | Jangan biarkan konten terbawah tertindih oleh Floating Bottom Nav di mobile. |
| Pastikan kontras teks minimal WCAG AA (4.5:1) di Light dan Dark mode. | Jangan menaruh teks abu-abu pucat di atas latar pastel tanpa pengujian kontras. |
| Pertahankan active pill kapsul gelap `#1A1A1A` (atau coral `#E85024` untuk filter kategori). | Jangan membuat tab aktif dengan garis bawah (*underline*) polos. |
