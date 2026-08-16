# OLD WEBAPP SPECIFICATION

> **Source of truth:** This document is a complete, verbatim analysis of the existing "One Call Home Solution" web application found in this repository. It is intended to allow a separate coding agent to reproduce the old frontend exactly. No redesigns, improvements, or modernizations are included.

---

## 1. Overall Website Identity

### Website / Business Name
- **Display name:** "One Call Home Solution"
- **Logo text:** "One call" (small uppercase) + "HOME SOLUTION" (large bold)
- **Tagline / subtitle:** "One trusted solution for all your home needs, serving Nashik and nearby areas."
- **Copyright:** "© 2025 One Call Home Solution Services · Nashik, Maharashtra"

### Overall Purpose
A single-page home-services marketplace for Nashik, India. Visitors can browse a catalog of home services, request a booking (with optional price negotiation), track their booking by ID + phone, and professionals can apply to join the team. An admin dashboard exists for internal operations (confirming bookings, reviewing workers, editing service prices).

### Target Users
- **Customers:** Residents of Nashik and nearby areas needing home services.
- **Professionals:** Skilled tradespeople (electricians, cleaners, drivers, caregivers, etc.) in Nashik.
- **Admin staff:** Internal team managing bookings, worker applications, and service pricing.

### Overall Visual Impression
- Clean, modern, card-based design with a strong navy-and-yellow color scheme.
- Professional yet approachable. Heavy use of rounded corners (22–28px on cards, 26px on sections).
- High contrast text on light backgrounds; dark navy text (#092e5b) on white/light cards.
- Subtle shadows and hover lift effects on cards.
- Consistent use of uppercase section kickers, bold section titles, and colored accent chips.

### Design Style
- TailwindCSS 3 utility-first styling with custom CSS classes defined in `client/global.css`.
- Radix UI component primitives (toaster, tooltip) from the shadcn/ui pattern.
- Lucide React icons throughout.
- No CSS modules or CSS-in-JS; all styling is via Tailwind utility classes and custom `@layer components` classes.

### Color Palette

**Core brand colors (from global.css and tailwind.config.ts):**

| Variable / Class | Hex | Usage |
|---|---|---|
| `--primary` (light) | `hsl(222.2 47.4% 11.2%)` ≈ `#092e5b` | Primary navy — headers, footer, buttons |
| `--primary-foreground` | `hsl(210 40% 98%)` ≈ `#f7f9fc` | Text on primary |
| `--secondary` (light) | `hsl(210 40% 96.1%)` ≈ `#eef6fb` | Light backgrounds |
| `--background` (light) | `hsl(0 0% 100%)` = `#ffffff` | Page background |
| `--foreground` (light) | `hsl(222.2 84% 4.9%)` ≈ `#092e5b` | Body text |
| `--border` (light) | `hsl(214.3 31.8% 91.4%)` ≈ `#d6e3eb` | Borders |
| `--radius` | `0.5rem` = `8px` | Default border radius (Tailwind `rounded`) |

**Hardcoded brand colors used throughout Index.tsx and Admin.tsx:**

| Hex | Name / Usage |
|---|---|
| `#092e5b` | Primary navy — main text, headers, footer bg, primary buttons |
| `#f8bd18` | Primary yellow — accent, CTA buttons, logo icon bg |
| `#e29b00` | Darker orange-yellow — section kicker text, accent text |
| `#124b82` | Darker navy — hover state for navy buttons |
| `#eeb20e` | Golden yellow — hero CTA button bg |
| `#f7c52f` | Lighter yellow — hover state for golden CTA |
| `#082f59` | Darker navy — hero section bg |
| `#04254d` | Semi-transparent overlay (with `/cc` alpha) |
| `#f7fafc` | Light blue-gray — page wrapper bg |
| `#f2f7fa` | Light blue-gray — admin shell bg |
| `#e2f5dc` | Light green — green accent chip bg |
| `#e2eefc` | Light blue — blue accent chip bg |
| `#eee5fb` | Light purple — purple accent chip bg |
| `#fde5ec` | Light rose — rose accent chip bg |
| `#fff0d9` | Light orange — orange accent chip bg |
| `#ffe4e2` | Light red — red accent chip bg |
| `#267b42` | Green — green accent text, success |
| `#205596` | Blue — blue accent text |
| `#6640a0` | Purple — purple accent text |
| `#b73d63` | Rose — rose accent text |
| `#b96718` | Orange — orange accent text |
| `#ba3033` | Red — red accent text |
| `#d9483d` | Red — logo dot badge |
| `#2b9953` | Green — admin confirm button |
| `#c33b38` | Red — error text, decline button |
| `#2465a5` | Blue — admin stat icons, service card icons |
| `#587186` | Gray-blue — nav links |
| `#6d8092` | Gray-blue — body text secondary |
| `#718696` | Gray-blue — admin text |
| `#8094a2` | Gray-blue — admin stat labels |
| `#8a9ca8` | Gray-blue — admin stat sub-labels |
| `#8ca0af` | Gray — footer text |
| `#9db0bd` | Gray — icon colors |
| `#b9ccda` | Light blue-gray — footer text |
| `#7892a4` | Gray — footer copyright |
| `#e1ebf2` | Light blue-gray — borders, dividers |
| `#d6e3eb` | Light blue-gray — input borders |
| `#c5d5e1` | Light blue-gray — dashed borders |
| `#c9d9e4` | Light blue-gray — admin borders |
| `#dce8ef` | Light blue-gray — admin card borders |
| `#dce9f1` | Light blue-gray — modal header border |
| `#edf2f5` | Light blue-gray — admin dividers |
| `#eef6fb` | Light blue — how-it-works bg |
| `#f4f8fb` | Light blue — hover bg for service list items |
| `#f5f8fa` | Light blue — modal selected-service bg |
| `#f8fbfd` | Light blue — UPI upload bg |
| `#fff0ef` | Light pink — error message bg |
| `#fff8e6` | Light yellow — offer note bg |
| `#fffaf0` | Light yellow — offer section bg |
| `#e5f7e8` | Light green — success checkmark bg |
| `#e3f6e8` | Light green — success status pill bg |
| `#ffe8e6` | Light red — rejected status pill bg |
| `#fff0d9` | Light orange — pending status pill bg |
| `#f8f6f9` | Light purple — not used directly (sidebar) |

**Category accent colors (from `accentClasses` in Index.tsx):**

| Accent | Chip bg | Icon bg | Dot bg |
|---|---|---|---|
| green | `bg-[#e2f5dc] text-[#267b42]` | `bg-[#2f9b55]` | `bg-[#3fa85e]` |
| blue | `bg-[#e2eefc] text-[#205596]` | `bg-[#2465a5]` | `bg-[#4c85c2]` |
| purple | `bg-[#eee5fb] text-[#6640a0]` | `bg-[#7043ad]` | `bg-[#8d5bc8]` |
| rose | `bg-[#fde5ec] text-[#b73d63]` | `bg-[#d84d77]` | `bg-[#df6b8c]` |
| orange | `bg-[#fff0d9] text-[#b96718]` | `bg-[#e87d26]` | `bg-[#ef9849]` |
| red | `bg-[#ffe4e2] text-[#ba3033]` | `bg-[#d8343c]` | `bg-[#e25b62]` |

### Typography / Fonts
- **Body font:** "DM Sans", sans-serif (set in `global.css` body rule and `tailwind.config.ts` `fontFamily.sans`)
- **Heading font:** "Plus Jakarta Sans", sans-serif (set in `global.css` h1–h6 rule and `tailwind.config.ts` `fontFamily.display`)
- **Font weights used:** 400, 500, 600, 700, 800 (DM Sans); 500, 600, 700, 800 (Plus Jakarta Sans)
- **Google Fonts import URL:** `https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap`

### Border Radius Style
- Default Tailwind radius: `0.5rem` (8px) via `--radius`
- Cards: `rounded-[24px]` (service cards), `rounded-[22px]` (admin cards, booking tracker), `rounded-[26px]` (booking modal, worker form, admin empty panels), `rounded-[28px]` (booking modal container, admin login card)
- Buttons: `rounded-full` (primary CTAs), `rounded-xl` (form inputs), `rounded-2xl` (payment option buttons)
- Logo icon: `rounded-2xl`
- Status pills: `rounded-full`
- QR grid: `border-radius: 12px`

### Button Style
- **Primary CTA buttons:** `rounded-full`, solid fill (navy `#092e5b` or yellow `#f8bd18` or golden `#eeb20e`), uppercase tracking, font-black, with hover transitions.
- **Secondary buttons:** `rounded-full`, border-only, transparent fill.
- **Form submit buttons:** `rounded-full`, full-width, font-black.
- **Icon buttons:** Circular (`rounded-full`), grid place-items for icon centering.
- **Payment option buttons:** `rounded-2xl`, border-based selection with yellow border highlight when active.
- **Service list item buttons:** `rounded-xl`, text-left, hover bg-[#f4f8fb].
- **Admin action buttons:** `rounded-full`, small, border or solid fill.

### Card Style
- White background (`bg-white`)
- Border: `border-[#dbe6ef]` or `border-[#dce8ef]` or `border-[#dce9f1]`
- Shadow: `shadow-[0_10px_30px_rgba(20,58,91,.05)]` (standard), `shadow-[0_18px_38px_rgba(20,58,91,.12)]` (hover), `shadow-2xl` (modal), `shadow-[0_18px_50px_rgba(0,0,0,.15)]` (worker form)
- Rounded corners: 22–28px depending on context
- Padding: 4–7 (responsive)

### Shadows
- Standard card: `0_10px_30px_rgba(20,58,91,.05)`
- Hover card: `0_18px_38px_rgba(20,58,91,.12)`
- Modal: `shadow-2xl`
- Hero image card: `0_25px_70px_rgba(0,0,0,.22)`
- Admin stat: `0_5px_20px_rgba(20,58,91,.04)`
- Hero CTA: `0_8px_24px_rgba(248,189,24,.25)`
- Logo: `0_5px_12px_rgba(248,186,22,.3)`
- Worker form: `0_18px_50px_rgba(0,0,0,.15)`

### Spacing / Layout Characteristics
- Max-width container: `max-w-7xl` (1280px)
- Horizontal padding: `px-5` (mobile) → `sm:px-8` → `lg:px-10`
- Vertical padding: `py-16` to `py-24` for sections
- Grid layouts: 2-col on mobile, 3-col on md, 4-col on lg/xl for service cards
- Flexbox for header items, hero content, stats
- Consistent gap: `gap-5`, `gap-6`, `gap-7`, `gap-8`, `gap-10`, `gap-12`

### Desktop / Mobile Behavior
- **Mobile breakpoint:** 768px (from `use-mobile.tsx` `MOBILE_BREAKPOINT = 768`)
- **Desktop nav:** Hidden on mobile (`md:flex`), shown on md+
- **Mobile menu:** Toggle button (Menu/X icon) visible on mobile only (`md:hidden`)
- **Hero layout:** Single column on mobile, 2-column grid on lg+
- **Service cards:** 1-col mobile → 2-col md → 3-col lg → 4-col xl
- **Stats:** 2-col mobile → 4-col sm
- **Forms:** Single column on mobile, 2-column grid on sm+
- **Booking modal:** Full-width on mobile (items-end), centered card on sm+

### Recurring Visual Patterns
- **Section kicker:** `text-[11px] font-black uppercase tracking-[0.2em]` — yellow `#e29b00` on light, `#f8bd18` on dark
- **Section title:** `text-4xl font-black tracking-[-0.065em]` — `#092e5b`, scales to `sm:text-5xl`
- **Accent chips:** Small uppercase badges with colored bg
- **Status pills:** `rounded-full px-2.5 py-1 text-[10px] font-black uppercase`
- **Field labels:** `text-[11px] font-black uppercase tracking-[0.12em]` — `#5d7688`
- **Field inputs:** `field-input` class — rounded-xl, border, white bg, `#092e5b` text
- **Trust badges:** Icon + text in flex row with green check icons
- **Card hover:** `-translate-y-1` lift + shadow increase + image scale-105

---

## 2. Complete Page Inventory

### Page 1: Homepage (`/`)
- **Route/path:** `/`
- **Page purpose:** Landing page for One Call Home Solution. Shows emergency banner, hero, stats, booking tracker, service catalog, how-it-works, worker interest form, contact, and footer.
- **Who can access it:** Public (no authentication required)
- **Header/navigation:** See Section 4
- **Hero section:** See Section 3
- **Sections in order (top to bottom):**
  1. Emergency banner (yellow bar)
  2. Header (sticky, with logo + nav)
  3. Hero section (dark blue, headline + CTAs + trust badges + service quick-pick)
  4. Stats section (4 stat cards)
  5. BookingTracker section (track booking form + results)
  6. Services section (category filter + service cards + show-all button)
  7. How-it-works section (3-step cards)
  8. WorkerInterest section (professional signup form)
  9. Contact section (yellow bar with phone + email)
  10. Footer (dark blue, logo + links + copyright)
- **Cards:** Service cards, stat cards, hero quick-pick card, booking tracker card
- **Buttons:** "Book a service", "Book help now", "Call 84465 70223", "See all services", "Show all categories", service list item buttons, "Book this category", "View N more" / "Show less", "Track", "Send my interest"
- **Forms:** Booking tracker form (booking ID + phone), worker interest form (name, phone, area, skills, experience, message)
- **Images/icons:** Hero image (service quick-pick), service category images (8 Pexels photos), QR code (UPI), Lucide icons throughout
- **Text/headings:** Hero headline, section titles, section kickers, stat values, service titles, descriptions
- **Footer:** Logo, tagline, links, copyright
- **Responsive behavior:** See Section 11
- **What happens when each important element is clicked:**
  - "Book a service" (header) → Opens BookingModal with first category (Home cleaning)
  - "Book help now" (hero) → Opens BookingModal with first category
  - "Call 84465 70223" → Opens tel: link
  - "See all services" → Scrolls to #services
  - Category filter tabs → Filters service cards
  - "Show all N categories" → Expands all categories
  - Service list item button → Opens BookingModal with that specific service pre-selected
  - "Book this category" → Opens BookingModal with that category
  - "View N more" → Expands service list within a card
  - "Show less" → Collapses service list
  - "Track" (booking tracker) → Searches localStorage for matching booking
  - "Send my interest" → Saves worker application to localStorage, shows success message
  - "Email the team" → Opens mailto link
  - Footer links → Scroll to sections or open tel/mailto/whatsapp
  - "Team login" (footer) → Navigates to /admin
  - Mobile menu toggle → Opens/closes mobile menu
  - Mobile menu items → Close menu and scroll to section

### Page 2: Admin Dashboard (`/admin`)
- **Route/path:** `/admin`
- **Page purpose:** Internal operations dashboard for confirming bookings, reviewing worker applications, and editing service prices.
- **Who can access it:** Admin staff (password-protected with hardcoded password "admin123")
- **Header/navigation:** Admin header with "One Call Home Solution" label, "Operations dashboard" title, "View website" link, logout button
- **Hero section:** Login screen (if not logged in) or dashboard stats (if logged in)
- **Sections in order (top to bottom):**
  1. Login screen (if not authenticated) OR
  2. Admin header (if authenticated)
  3. Stat cards (Awaiting confirmation, Worker applications, Verified value)
  4. Tab navigation (Bookings, Worker interest, Service rates)
  5. Active tab content (Bookings list / Workers list / Service rates editor)
  6. Booking screenshot preview modal (when triggered)
- **Cards:** Admin stat cards, booking cards, worker cards, service rate cards, empty state panels
- **Buttons:** "Sign in securely", "View website", logout, tab buttons, "View proof", "Verify payment", "Decline offer", "Confirm booking", "Mark contacted", "Approve profile", "Decline", price edit buttons
- **Forms:** Login form (password field)
- **Images/icons:** LockKeyhole (login), LogOut (logout), ShieldCheck (empty states), Eye (view proof), Check (verify/confirm), X (decline), Pencil (edit price)
- **Text/headings:** "Team dashboard", "Operations dashboard", "Awaiting confirmation", etc.
- **Footer:** Not present on admin page
- **Responsive behavior:** Grid for stats (1-col mobile → 3-col sm), tabs horizontal scroll, booking/worker/service grids responsive
- **What happens when each important element is clicked:**
  - "Sign in securely" → Validates password "admin123", shows dashboard if correct
  - "View website" → Navigates to /
  - Logout → Returns to login screen
  - Tab buttons → Switches between bookings/workers/services views
  - "View proof" → Opens screenshot preview modal
  - "Verify payment" → Sets paymentStatus to "verified" in localStorage
  - "Decline offer" → Sets bookingStatus to "declined" in localStorage
  - "Confirm booking" → Sends POST to /api/notifications/booking-confirmed, sets bookingStatus to "confirmed", updates amount, SMS status
  - "Mark contacted" → Sets worker status to "contacted"
  - "Approve profile" → Sets worker status to "approved"
  - "Decline" (worker) → Sets worker status to "declined"
  - Price edit button → Switches to inline number input, saves on blur/Enter

### Page 3: Not Found / 404 (`*`)
- **Route/path:** `*` (catch-all)
- **Page purpose:** Displays a 404 error when a non-existent route is accessed.
- **Who can access it:** Public
- **Header/navigation:** None
- **Hero section:** Centered 404 message
- **Sections:** Single centered block
- **Cards:** None
- **Buttons:** None (uses a text link)
- **Forms:** None
- **Images/icons:** None
- **Text/headings:** "404", "Oops! Page not found", "Return to Home"
- **Footer:** None
- **Responsive behavior:** Centered on all screen sizes
- **What happens when "Return to Home" is clicked:** Navigates to `/`

---

## 3. Homepage

The homepage is implemented as a single React component (`Index` function in `client/pages/Index.tsx`) that renders all sections in one scroll. It is not split into separate route pages.

### Header
- **Emergency banner (topmost):** Full-width yellow bar (`#f8bd18`), text `text-[10px] font-black uppercase tracking-[0.16em] text-[#092e5b]`, responsive to `sm:text-xs`. Content: "24 × 7 emergency home assistance available · Nashik & nearby areas"
- **Main header:** `sticky top-0 z-40`, `border-b border-[#e1ebf2]`, `bg-white/95 backdrop-blur`. Max-width `max-w-7xl`, horizontal padding `px-5 sm:px-8 lg:px-10`, vertical padding `py-3`.
  - **Logo (left):** See Logo component below.
  - **Desktop nav (center, hidden on mobile):** `hidden items-center gap-8 md:flex`. Links: "Services", "Track booking", "How it works", "Join our team", "Contact" — all anchor links (`href="#..."`) with `nav-link` class.
  - **Desktop contact + CTA (right, hidden on mobile):** `hidden items-center gap-3 md:flex`. Phone link (`tel:+918446570223`) with icon and "84465 70223", and "Book a service" button (`rounded-full bg-[#092e5b]`).
  - **Mobile menu toggle (right, visible on mobile only):** `grid h-10 w-10 place-items-center rounded-full bg-[#eef5f9] md:hidden`. Shows Menu icon when closed, X icon when open. `aria-label="Toggle menu"`.
  - **Mobile menu (conditional):** When `mobileMenuOpen` is true, renders below header: `border-t border-[#e1ebf2] bg-white px-5 py-4 md:hidden`. Vertical flex column with same nav links (each closes menu on click), and "Book a service" button.

### Logo
- **Component:** `Logo()` function in Index.tsx
- **Structure:** `<Link to="/" className="flex items-center gap-3" aria-label="One call Home Solution home">`
  - **Icon:** `relative grid h-11 w-11 place-items-center rounded-2xl bg-[#f8ba16] text-[#072b55] shadow-[0_5px_12px_rgba(248,186,22,.3)]`. Contains `<Phone className="h-5 w-5 rotate-[-18deg]" strokeWidth={2.8} />`.
  - **Dot badge:** `absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-[#d9483d]`
  - **Text:** `leading-none`
    - Top line: `text-[10px] font-black uppercase tracking-[0.23em] text-[#e29b00]` — "One call"
    - Bottom line: `text-[17px] font-black tracking-[-0.04em] text-[#092e5b]` — "HOME SOLUTION"

### Hero
- **Container:** `relative overflow-hidden bg-[#082f59] px-5 pb-20 pt-14 sm:px-8 sm:pt-20 lg:px-10 lg:pb-28 lg:pt-24`
- **Background orbs:** Two absolutely positioned blurred circles:
  - Top-right: `absolute -right-32 -top-28 h-[420px] w-[420px] rounded-full bg-[#eeb20e]/10 blur-2xl`
  - Bottom-left: `absolute bottom-[-180px] left-[30%] h-[350px] w-[600px] rounded-full bg-[#2b78a7]/20 blur-3xl`
- **Content grid:** `relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.02fr_.98fr] lg:gap-20`
  - **Left column (text):**
    - **Kicker:** `mb-6 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-[#f8c32c]`. Contains a circular badge `grid h-6 w-6 place-items-center rounded-full bg-[#f8c32c] text-[#082f59]` with `<Sparkles className="h-3.5 w-3.5" />`. Text: "Trusted home help in Nashik"
    - **Headline:** `max-w-2xl text-[clamp(2.8rem,6vw,5.6rem)] font-black leading-[.94] tracking-[-0.075em] text-white`. Content: "One call." (line 1) + `<br />` + `<span className="text-[#f8bd18]">Every home need.</span>` (line 2)
    - **Subtext:** `mt-7 max-w-lg text-base leading-7 text-[#c8d9e7] sm:text-lg`. Content: "From a leaking tap to a last-minute airport drop, we send reliable, verified help to your doorstep."
    - **CTA buttons:** `mt-9 flex flex-col gap-3 sm:flex-row`
      - Primary: `flex items-center justify-center gap-2 rounded-full bg-[#f8bd18] px-6 py-4 text-sm font-black text-[#082f59] shadow-[0_8px_24px_rgba(248,189,24,.25)] transition hover:bg-[#ffd04a]`. Content: "Book help now" + `<ArrowRight className="h-4 w-4" />`. On click: `openBooking(SERVICE_CATEGORIES[0])` (opens booking modal with Home cleaning category).
      - Secondary: `flex items-center justify-center gap-2 rounded-full border border-white/25 px-6 py-4 text-sm font-black text-white transition hover:bg-white/10`. Content: `<Phone className="h-4 w-4 text-[#f8bd18]" />` + "Call 84465 70223". On click: `tel:+918446570223`.
    - **Trust badges:** `mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs font-bold text-[#b8d0df]`
      - `<BadgeCheck className="h-4 w-4 text-[#61c878]" />` + "Verified professionals"
      - `<Clock3 className="h-4 w-4 text-[#61c878]" />` + "Fast & on time"
      - `<ShieldCheck className="h-4 w-4 text-[#61c878]" />` + "Transparent pricing"
  - **Right column (service quick-pick card):**
    - **Wrapper:** `relative mx-auto w-full max-w-md lg:ml-auto`
    - **Border frame:** `absolute -inset-3 rotate-3 rounded-[30px] border border-[#f8bd18]/30`
    - **Card:** `relative rounded-[28px] bg-[#f6fbfe] p-5 shadow-[0_25px_70px_rgba(0,0,0,.22)] sm:p-7`
      - **Header:** `flex items-center justify-between border-b border-[#dce9f1] pb-5`
        - Left: `<p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#e29b00]">How can we help?</p>` + `<p className="mt-1 text-xl font-black tracking-[-0.04em] text-[#092e5b]">Start with a service</p>`
        - Right: `grid h-12 w-12 place-items-center rounded-2xl bg-[#e7f3fb] text-[#2465a5]` with `<Headphones className="h-6 w-6" />`
      - **Service buttons:** `mt-5 space-y-3`. Maps over `SERVICE_CATEGORIES.slice(0, 4)` (first 4 categories: Home cleaning, Repair & maintenance, Home appliance services, Home support). Each button:
        - `flex w-full items-center gap-3 rounded-2xl border border-[#dce9f1] bg-white p-3 text-left transition hover:border-[#f1bf36] hover:shadow-sm`
        - Left: `grid h-10 w-10 place-items-center rounded-xl text-white ${accentClasses[category.accent].icon}` with category icon
        - Center: `<span className="block text-sm font-black text-[#092e5b]">{category.title}</span>` + `<span className="block text-xs text-[#8295a4]">{category.services.length} ways we can help</span>`
        - Right: `<ArrowRight className="h-4 w-4 text-[#9db0bd]" />`
        - On click: `openBooking(category)`
      - **"See all services" button:** `mt-5 w-full rounded-2xl bg-[#092e5b] py-3 text-xs font-black uppercase tracking-[0.13em] text-white`. On click: `document.getElementById("services")?.scrollIntoView({ behavior: "smooth" })`
    - **Trust badge (bottom-left, hidden on mobile):** `absolute -bottom-5 -left-6 hidden rounded-2xl bg-white px-4 py-3 shadow-xl sm:flex sm:items-center sm:gap-3`. Contains `<Check className="h-4 w-4 text-[#299b51]" strokeWidth={3} />` + `<strong className="block text-xs text-[#092e5b]">One trusted solution</strong>` + `<span className="text-[10px] text-[#718696]">For every home need</span>`

### Stats Section
- **Container:** `border-b border-[#e2ebf1] bg-white px-5 py-8 sm:px-8 lg:px-10`
- **Grid:** `mx-auto grid max-w-7xl grid-cols-2 gap-6 sm:grid-cols-4`
- **Stat items (4):**
  1. `<strong>4.9/5</strong>` + `<span>Customer rating</span>`
  2. `<strong>100%</strong>` + `<span>Verified partners</span>`
  3. `<strong>₹99</strong>` + `<span>Services from</span>`
  4. `<strong>24×7</strong>` + `<span>Emergency support</span>`
- **Stat styling:** `stat` class — `flex flex-col items-center gap-1 text-center sm:border-r sm:border-[#e1ebf2] sm:last:border-0`. Strong: `text-xl font-black tracking-[-0.04em] text-[#092e5b] sm:text-2xl`. Span: `text-[11px] font-semibold text-[#7890a2]`.

### Booking Tracker Section
- **Component:** `BookingTracker()` function
- **Container:** `section id="track-booking" scroll-mt-20 bg-white px-5 py-16 sm:px-8 lg:px-10 lg:py-20`
- **Grid:** `mx-auto grid max-w-7xl items-start gap-8 lg:grid-cols-[.72fr_1.28fr]`
- **Left column:**
  - Kicker: `section-kicker` — "Customer booking tracking"
  - Title: `section-title mt-3` — "Know what's happening with your request."
  - Description: `mt-4 max-w-md text-base leading-7 text-[#6d8092]` — "Enter the booking ID from your confirmation message and the phone number used during booking."
  - Trust note: `mt-6 flex items-center gap-2 text-xs font-bold text-[#587186]` — `<ShieldCheck className="h-4 w-4 text-[#2465a5]" />` + "Offers are reviewed by our team before confirmation."
- **Right column (form card):** `rounded-[26px] border border-[#dbe6ef] bg-[#f7fafc] p-5 shadow-[0_10px_30px_rgba(20,58,91,.05)] sm:p-7`
  - **Form:** `grid gap-4 sm:grid-cols-[.8fr_1fr_auto] sm:items-end`
    - Booking ID field: `field-label` — "Booking ID" + `field-input` with placeholder "OC-123456"
    - Phone field: `field-label` — "Phone number" + `field-input` with `inputMode="numeric"` placeholder "10-digit mobile"
    - Track button: `flex h-[46px] items-center justify-center gap-2 rounded-xl bg-[#092e5b] px-5 text-sm font-black text-white transition hover:bg-[#124b82]` — `<Search className="h-4 w-4" />` + "Track"
  - **Error message:** `mt-4 rounded-xl bg-[#fff0ef] px-4 py-3 text-sm font-bold text-[#c33b38]` — "We couldn't find that booking. Check the booking ID and phone number and try again."
  - **Booking result (when found):** `mt-6 rounded-2xl border border-[#dbe6ef] bg-white p-5`
    - Status pill: `inline-flex rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.12em]` — color depends on status (confirmed=green, declined=red, requested=orange)
    - Service name: `mt-2 text-xl font-black tracking-[-0.04em] text-[#092e5b]`
    - Category/date/time: `mt-1 text-sm text-[#718696]`
    - Details grid: `mt-5 grid gap-3 border-t border-[#edf2f5] pt-4 text-sm sm:grid-cols-3`
      - "Customer offer" + value (₹X or "Starting price")
      - "Current price" + value (₹X or "Quote on inspection")
      - "Payment" + value (e.g. "cash · verified")

### Services Section
- **Container:** `section id="services" scroll-mt-20 px-5 py-16 sm:px-8 lg:px-10 lg:py-24`
- **Wrapper:** `mx-auto max-w-7xl`
- **Header:** `flex flex-col justify-between gap-7 md:flex-row md:items-end`
  - Left: Kicker "Our service rate card", title "Good help should be easy to find.", description "Pick a category to browse starting prices. We confirm the exact quote before any work begins."
  - Right: Category filter tabs — `flex flex-wrap gap-2`. First tab is "All services" (id="all"), then one tab per category. Active tab: `bg-[#092e5b] text-white`. Inactive: `bg-white text-[#587186] ring-1 ring-inset ring-[#dbe6ef] hover:ring-[#aac7d8]`.
- **Service cards grid:** `mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`
  - Renders `ServiceCard` component for each visible category
  - Initially shows first 4 categories; "Show all" button expands to all
- **Show all button:** `mt-8 text-center` — `rounded-full border border-[#b8cede] px-6 py-3 text-xs font-black uppercase tracking-[0.12em] text-[#2465a5] transition hover:border-[#e29b00] hover:text-[#e29b00]`. Text: "Show all N categories" or "Show fewer categories"

### Service Card Component
- **Component:** `ServiceCard({ category, onBook })` function
- **Container:** `group flex h-full flex-col rounded-[24px] border border-[#dbe6ef] bg-white p-5 shadow-[0_10px_30px_rgba(20,58,91,.05)] transition hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(20,58,91,.12)] sm:p-6`
- **Image:** `relative mb-5 h-28 overflow-hidden rounded-2xl bg-[#eaf3f8]` with `<img>` (lazy loading, `object-cover`, `group-hover:scale-105` transition 500ms) + gradient overlay `bg-gradient-to-t from-[#092e5bcc] via-transparent to-transparent` + title chip `absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-[#092e5b]`
- **Icon + chip row:** `mb-5 flex items-start justify-between gap-3`
  - Icon: `grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white ${colors.icon}` with category icon
  - Chip: `rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] ${colors.chip}` — "Starting rates"
- **Title:** `text-[19px] font-black tracking-[-0.03em] text-[#092e5b]` — category title
- **Eyebrow:** `mt-1 text-[13px] text-[#6d8092]` — category eyebrow text
- **Service list:** `mt-5 space-y-2.5`
  - Shows first 4 services by default; expands to all if `expanded` is true
  - Each service is a button: `flex w-full items-center justify-between gap-3 rounded-xl px-2 py-1.5 text-left transition hover:bg-[#f4f8fb]`
    - Left: `flex min-w-0 items-center gap-2 text-[13px] font-semibold text-[#39536c]` — dot + service name
    - Right: `shrink-0 text-[12px] font-black text-[#092e5b]` — formatted price
  - On click: `onBook(category, service.name)` (opens booking modal with specific service)
- **Expand/collapse button (if >4 services):** `mt-4 flex items-center gap-1 text-[12px] font-black uppercase tracking-[0.1em] text-[#e29b00]` — "View N more" or "Show less" + `<ChevronDown>` (rotates 180° when expanded)
- **Book category button:** `mt-auto pt-6 text-left text-[12px] font-black uppercase tracking-[0.12em] text-[#2465a5] hover:text-[#e29b00]` — "Book this category" + `<ArrowRight className="ml-1 inline h-3.5 w-3.5" />`. On click: `onBook(category)` (opens booking modal with category, no specific service)

### How-It-Works Section
- **Container:** `section id="how-it-works" scroll-mt-20 bg-[#eef6fb] px-5 py-16 sm:px-8 lg:px-10 lg:py-24`
- **Wrapper:** `mx-auto max-w-7xl`
- **Header:** `text-center` — Kicker "Simple from start to finish", title "One call. Three easy steps."
- **Steps grid:** `mt-12 grid gap-5 md:grid-cols-3`
  - Each step card: `relative rounded-[24px] bg-white p-7 shadow-[0_10px_25px_rgba(20,58,91,.05)]`
    - Step number: `text-5xl font-black tracking-[-0.08em] text-[#d9e9f3]` — "01", "02", "03"
    - Title: `mt-5 text-lg font-black text-[#092e5b]`
    - Text: `mt-2 text-sm leading-6 text-[#718696]`
  - **Step 1:** "Tell us what you need" — "Choose a service online or call our team. Tell us your location and preferred time."
  - **Step 2:** "We send the right help" — "A verified professional reaches your doorstep with clear pricing before starting."
  - **Step 3:** "Relax, it's handled" — "Pay by cash or UPI after confirmation and get support if you need us again."

### Worker Interest Section
- **Component:** `WorkerInterest()` function
- **Container:** `section id="join-us" scroll-mt-20 bg-[#092e5b] px-5 py-16 sm:px-8 lg:px-10 lg:py-24`
- **Grid:** `mx-auto grid max-w-7xl items-start gap-10 lg:grid-cols-[.75fr_1.25fr]`
- **Left column:**
  - Kicker: `section-kicker text-[#f8bd18]` — "Work with One Call"
  - Title: `mt-3 text-4xl font-black tracking-[-0.065em] text-white sm:text-5xl` — "Are you a skilled professional?"
  - Description: `mt-5 max-w-md text-base leading-7 text-[#b9d0df]` — "We're always looking for reliable electricians, cleaners, drivers, caregivers, technicians, and home-service experts in Nashik."
  - Benefits list: `mt-7 space-y-3 text-sm font-bold text-[#d5e5ee]`
    - `<Check className="h-4 w-4 text-[#f8bd18]" />` + "Get genuine local service requests"
    - `<Check className="h-4 w-4 text-[#f8bd18]" />` + "Choose the work you're comfortable with"
    - `<Check className="h-4 w-4 text-[#f8bd18]" />` + "Build trust with a growing local brand"
- **Right column:**
  - **Success state (when submitted):** `rounded-[26px] bg-white p-8 text-center sm:p-12`
    - Checkmark: `mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#e5f7e8] text-[#24924f]` with `<Check className="h-7 w-7" strokeWidth={3} />`
    - Title: `mt-5 text-2xl font-black tracking-[-0.04em] text-[#092e5b]` — "Thanks for your interest."
    - Description: `mx-auto mt-2 max-w-sm text-sm leading-6 text-[#718696]` — "Our team will call you after reviewing your skills and service area."
  - **Form (when not submitted):** `rounded-[26px] bg-white p-5 shadow-[0_18px_50px_rgba(0,0,0,.15)] sm:p-7`
    - Header: `mb-5 flex items-center gap-3` — icon `grid h-11 w-11 place-items-center rounded-2xl bg-[#eaf4fb] text-[#2465a5]` with `<BriefcaseBusiness className="h-5 w-5" />`, title "Tell us about yourself", subtitle "We'll contact you when there's a good match."
    - **Form fields (grid gap-4 sm:grid-cols-2):**
      - Full name *: `field-label` + `field-input` placeholder "Your name"
      - Phone number *: `field-label` + `field-input` with `inputMode="numeric"` placeholder "10-digit mobile"
      - Service area *: `field-label` + `field-input pl-9` with `<MapPin>` icon, placeholder "e.g. Gangapur Road"
      - Your skills *: `field-label` + `field-input` placeholder "e.g. Electrician, AC repair"
      - Experience (optional): `field-label` + `field-input` placeholder "e.g. 5 years"
      - Anything else? (optional): `field-label` + `field-input` placeholder "Availability, vehicle, tools"
    - **Error message:** `mt-4 rounded-xl bg-[#fff0ef] px-4 py-3 text-sm font-bold text-[#c33b38]`
    - **Submit button:** `mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#f8bd18] py-3.5 text-sm font-black text-[#092e5b] transition hover:bg-[#ffd04a]` — "Send my interest" + `<Send className="h-4 w-4" />`

### Contact Section
- **Container:** `section id="contact" scroll-mt-20 bg-[#f8bd18] px-5 py-12 sm:px-8 lg:px-10`
- **Wrapper:** `mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 md:flex-row md:items-center`
- **Left:**
  - Kicker: `text-[11px] font-black uppercase tracking-[0.2em] text-[#6b4e00]` — "Need help right now?"
  - Title: `mt-2 text-3xl font-black tracking-[-0.06em] text-[#092e5b]` — "One call is all it takes."
- **Right (button group):** `flex flex-col gap-3 sm:flex-row`
  - Phone button: `flex items-center justify-center gap-2 rounded-full bg-[#092e5b] px-6 py-4 text-sm font-black text-white` — `<Phone className="h-4 w-4" />` + "84465 70223". On click: `tel:+918446570223`
  - Email button: `rounded-full border-2 border-[#092e5b]/20 px-6 py-4 text-center text-sm font-black text-[#092e5b]` — "Email the team". On click: `mailto:onecallhomeservices08@gmail.com`

### Footer
- **Container:** `footer className="bg-[#062746] px-5 py-10 text-[#b9ccda] sm:px-8 lg:px-10"`
- **Wrapper:** `mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row`
- **Left:** Logo + tagline
  - Logo (same as header)
  - Tagline: `mt-4 max-w-xs text-sm leading-6 text-[#8ea8ba]` — "One trusted solution for all your home needs, serving Nashik and nearby areas."
- **Right (links grid):** `grid grid-cols-2 gap-x-12 gap-y-3 text-sm`
  - "Services" → `#services`
  - "Track booking" → `#track-booking`
  - "How it works" → `#how-it-works`
  - "Join our team" → `#join-us`
  - "Call us" → `tel:+918446570223`
  - "Team login" → `/admin` (via `<Link>`)
  - "Email us" → `mailto:onecallhomeservices08@gmail.com`
  - "WhatsApp" → `https://wa.me/918446570223` (opens in new tab, `rel="noreferrer"`)
- **Copyright:** `mx-auto mt-9 max-w-7xl border-t border-white/10 pt-5 text-[11px] text-[#7892a4]` — "© 2025 One Call Home Solution Services · Nashik, Maharashtra"

### Booking Modal
- **Component:** `BookingModal({ selectedService, onClose })` function
- **Trigger:** Rendered at root level of Index page: `<BookingModal selectedService={booking} onClose={() => setBooking(null)} />`. Opens when `booking` state is set (via `openBooking`).
- **Overlay:** `fixed inset-0 z-50 flex items-end justify-center bg-[#04254dcc] p-0 sm:items-center sm:p-5`
- **Container:** `max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]`
- **Header (sticky):** `sticky top-0 z-10 flex items-center justify-between border-b border-[#e4edf3] bg-white px-5 py-4 sm:px-7`
  - Left: `<p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#e29b00]">One call booking</p>` + `<h2 className="mt-1 text-xl font-black tracking-[-0.04em] text-[#092e5b]">Tell us what you need</h2>`
  - Right: Close button — `grid h-10 w-10 place-items-center rounded-full bg-[#f2f6f9] text-[#456278] transition hover:bg-[#e7eff5]` with `<X className="h-5 w-5" />`. `aria-label="Close booking form"`.
- **Success state (after submit):** `px-5 py-12 text-center sm:px-12`
  - Checkmark: `mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#e5f7e8] text-[#24924f]` with `<Check className="h-8 w-8" strokeWidth={3} />`
  - Kicker: `mt-6 text-[11px] font-black uppercase tracking-[0.2em] text-[#e29b00]` — "Booking request received"
  - Title: `mt-2 text-3xl font-black tracking-[-0.05em] text-[#092e5b]` — "We'll review your offer."
  - Description: `mx-auto mt-3 max-w-md text-sm leading-6 text-[#6d8092]` — "Your request <strong>{success.id}</strong> is saved. Our Nashik team will confirm your slot and final quote by phone."
  - Booking summary: `mx-auto mt-7 max-w-sm rounded-2xl bg-[#f5f8fa] p-4 text-left text-sm text-[#536b7f]`
    - "Service" + booking.service
    - "Payment" + booking.paymentMethod (capitalized)
  - Done button: `mt-7 rounded-full bg-[#092e5b] px-7 py-3 text-sm font-black text-white transition hover:bg-[#124b82]` — "Done"
- **Form (before submit):** `space-y-5 px-5 py-6 sm:px-7`
  - **Selected service summary:** `rounded-2xl bg-[#eef6fb] p-4`
    - `<p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#4e748f]">Selected service</p>`
    - `<div className="mt-2 flex items-center justify-between gap-3">` — `<strong className="text-base text-[#092e5b]">{activeCategory?.title}</strong>` + `<span className="text-sm font-black text-[#e29b00]">{effectiveService ? formatPrice(selectedPrice) : "Choose below"}</span>`
  - **Name + Phone (grid gap-4 sm:grid-cols-2):**
    - Name: `field-label` — "Your name *" + `field-input` placeholder "e.g. Sakshi Pagare"
    - Phone: `field-label` — "Mobile number *" + `field-input` with `inputMode="numeric"` placeholder "10-digit mobile number"
  - **Address:** `field-label` — "Home address / area *" + `field-input resize-none` textarea, `rows={2}`, placeholder "Flat, building, area in Nashik"
  - **Service + Time (grid gap-4 sm:grid-cols-2):**
    - Service: `field-label` — "Service *" + `field-input` select. Options: "Select a service" (empty) + one option per service in category, formatted as "{name} · {price}"
    - Time: `field-label` — "Preferred time *" + `field-input` select. Options: "Choose a slot", "9:00 AM – 12:00 PM", "12:00 PM – 3:00 PM", "3:00 PM – 6:00 PM", "6:00 PM – 9:00 PM"
  - **Date:** `field-label` — "Preferred date *" + `field-input` type="date", `min={today's date}`
  - **Notes:** `field-label` — "Anything we should know?" + `field-input resize-none` textarea, `rows={2}`, placeholder "Optional details, access instructions, or urgency"
  - **Offer section:** `rounded-2xl border border-[#f0d27a] bg-[#fffaf0] p-4`
    - Icon: `grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f8bd18] text-[#092e5b]` with `<BriefcaseBusiness className="h-4 w-4" />`
    - Text: `<p className="text-sm font-black text-[#092e5b]">Want a better price?</p>` + `<p className="mt-1 text-xs leading-5 text-[#7d6b3b]">Make an offer. Our team will review it and confirm the final price before assigning a professional.</p>`
    - Offer amount: `field-label` — "Your offer (₹)" + `field-input` type="number" min="1", placeholder = selectedPrice or "Your budget"
    - Negotiation note: `field-label` — "Why this price? (optional)" + `field-input` placeholder "e.g. regular customer, multiple services"
  - **Payment preference:** `field-label` — "Payment preference *"
    - Two option buttons in `grid gap-3 sm:grid-cols-2`:
      - Cash: `rounded-2xl border p-4 text-left transition` — `<CreditCard className="h-4 w-4 text-[#e29b00]" />` + "Cash on service" + `<span className="mt-1 block text-xs text-[#74889a]">Pay after the professional completes the work.</span>`
      - UPI: `rounded-2xl border p-4 text-left transition` — `<QrCode className="h-4 w-4 text-[#e29b00]" />` + "UPI transfer" + `<span className="mt-1 block text-xs text-[#74889a]">Upload your payment screenshot for verification.</span>`
    - Active option gets: `border-[#e7a900] bg-[#fff9e8]`
  - **UPI payment section (conditional, when paymentMethod === "upi"):** `rounded-2xl border border-dashed border-[#c5d5e1] bg-[#f8fbfd] p-4`
    - QR code image: `flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-black p-1` — `<img src="https://cdn.builder.io/api/v1/image/assets%2F7c9ad5cfbd234bc4b9021949f6a8b6f0%2F994fb20ee9c348ceb0abddb1d4287652?format=webp&width=800&height=1200" alt="PhonePe payment QR code for One Call Home Solution" className="h-full w-full object-contain" />`
    - UPI ID: `mt-2 inline-flex rounded-lg bg-[#fff8e6] px-2.5 py-1.5 text-sm font-black tracking-wide text-[#966b00]` — "8788250223@ibl"
    - Upload button: `mt-3 flex items-center gap-2 rounded-full bg-[#092e5b] px-4 py-2 text-xs font-black text-white` — `<Upload className="h-3.5 w-3.5" />` + "Choose screenshot"
    - File input: `hidden` type="file" accept="image/*"
    - Screenshot preview (when uploaded): `mt-4 flex items-center gap-3 rounded-xl bg-white p-2` — `<img src={screenshot} alt="UPI payment screenshot preview" className="h-16 w-16 rounded-lg object-cover" />` + `<span className="flex items-center gap-2 text-xs font-bold text-[#267b42]"><FileImage className="h-4 w-4" /> Screenshot ready for review</span>`
  - **Error message:** `rounded-xl bg-[#fff0ef] px-4 py-3 text-sm font-bold text-[#c33b38]`
  - **Submit button:** `flex w-full items-center justify-center gap-2 rounded-full bg-[#eeb20e] px-5 py-4 text-sm font-black text-[#092e5b] shadow-[0_8px_20px_rgba(238,178,14,.23)] transition hover:bg-[#f7c52f]` — "Request booking" + `<ArrowRight className="h-4 w-4" />`
  - **Footer note:** `text-center text-[11px] text-[#8ca0af]` — "No advance booking fee. We review offers and confirm the final price before assigning a professional."

### Animations / Hover Effects
- **Service cards:** On hover — `hover:-translate-y-1` (lift up), `hover:shadow-[0_18px_38px_rgba(20,58,91,.12)]` (shadow increase), image `group-hover:scale-105` (zoom in, 500ms transition)
- **Hero service quick-pick buttons:** `hover:border-[#f1bf36] hover:shadow-sm`
- **Hero CTA buttons:** `hover:bg-[#ffd04a]` (yellow), `hover:bg-white/10` (call button)
- **Nav links:** `transition hover:text-[#092e5b]`
- **Footer links:** `transition hover:text-[#f8bd18]`
- **Booking tracker form button:** `hover:bg-[#124b82]`
- **Booking modal submit:** `hover:bg-[#f7c52f]`
- **Worker form submit:** `hover:bg-[#ffd04a]`
- **Admin buttons:** Various hover states (color changes)
- **Smooth scroll:** "See all services" uses `scrollIntoView({ behavior: "smooth" })`
- **Modal backdrop:** Semi-transparent overlay `bg-[#04254dcc]`
- **Backdrop blur:** Header uses `backdrop-blur`
- **Chevron rotation:** Expand/collapse chevron rotates 180° when expanded

### Mobile Layout
- Emergency banner text scales from `text-[10px]` to `sm:text-xs`
- Header: mobile menu toggle replaces desktop nav; mobile menu is vertical flex column
- Hero: single column (text above, quick-pick card below); quick-pick card trust badge hidden on mobile (`hidden sm:flex`)
- Stats: 2 columns on mobile, 4 on sm+
- Booking tracker: single column on mobile, 2-column grid on lg+
- Services: 1 column on mobile, 2 on md, 3 on lg, 4 on xl
- How-it-works: 1 column on mobile, 3 columns on md
- Worker interest: 1 column on mobile, 2 columns on lg
- Contact: 1 column on mobile, 2 columns on md
- Footer: 1 column on mobile, 2 columns on md
- Booking modal: full-width bottom sheet on mobile (`items-end`), centered card on sm+
- Forms: single column on mobile, 2-column grid on sm+

---

## 4. Navigation

### Desktop Navigation
- **Location:** Header, visible on `md:flex` (≥768px)
- **Layout:** Horizontal flex row, `items-center gap-8`
- **Menu items (anchor links):**
  1. "Services" → `href="#services"`
  2. "Track booking" → `href="#track-booking"`
  3. "How it works" → `href="#how-it-works"`
  4. "Join our team" → `href="#join-us"`
  5. "Contact" → `href="#contact"`
- **Styling:** `nav-link` class — `text-sm font-bold text-[#587186] transition hover:text-[#092e5b]`
- **CTA button:** "Book a service" — `rounded-full bg-[#092e5b] px-5 py-3 text-xs font-black uppercase tracking-[0.11em] text-white transition hover:bg-[#124b82]`. On click: `openBooking(SERVICE_CATEGORIES[0])` (prevents default, opens booking modal)
- **Phone link:** `tel:+918446570223` — "84465 70223" with Phone icon
- **Active states:** Not explicitly implemented (no active link highlighting based on scroll). The `nav-link` class only has hover state.
- **Dropdowns:** None

### Mobile Navigation
- **Location:** Header, visible on `md:hidden` (<768px)
- **Menu toggle:** `grid h-10 w-10 place-items-center rounded-full bg-[#eef5f9] md:hidden` with Menu icon (closed) or X icon (open). `aria-label="Toggle menu"`.
- **Mobile menu panel (conditional):** When open, renders below header:
  - `border-t border-[#e1ebf2] bg-white px-5 py-4 md:hidden`
  - Vertical flex column, `gap-4`
  - Same 5 nav links (each with `onClick={() => setMobileMenuOpen(false)}` to close menu)
  - "Book a service" button (same styling as desktop, but without the phone link)
- **Behavior:** Clicking a nav link closes the mobile menu and scrolls to the section. Clicking "Book a service" opens the booking modal and closes the menu.

### Footer Navigation
- **Location:** Footer
- **Layout:** 2-column grid on mobile, 2-column on md+
- **Links:**
  - "Services" → `#services`
  - "Track booking" → `#track-booking`
  - "How it works" → `#how-it-works`
  - "Join our team" → `#join-us`
  - "Call us" → `tel:+918446570223`
  - "Team login" → `/admin` (via `<Link>`)
  - "Email us" → `mailto:onecallhomeservices08@gmail.com`
  - "WhatsApp" → `https://wa.me/918446570223` (new tab)
- **Styling:** `footer-link` class — `transition hover:text-[#f8bd18]`

### Admin Navigation
- **Location:** Admin page header
- **Layout:** `flex items-center justify-between`
- **Left:** "One Call Home Solution" label + "Operations dashboard" title
- **Right:** "View website" link (to `/`) + logout button
- **Tab navigation:** Horizontal scrollable tabs below header:
  - "Bookings" (with badge count if >0)
  - "Worker interest" (with badge count if >0)
  - "Service rates"
  - Active tab: `tab-button active` class — `border-[#e29b00] text-[#092e5b]`
  - Inactive tab: `tab-button` class — `text-[#8094a2] hover:text-[#092e5b]`
  - Badge: `tab-badge` class — `grid h-5 min-w-5 place-items-center rounded-full bg-[#fff0d9] px-1.5 text-[10px] text-[#b96718]`

---

## 5. Service Catalog

### Service Categories (8 total)

| # | ID | Title | Eyebrow | Icon | Accent | Image URL | Image Alt |
|---|---|---|---|---|---|---|---|
| 1 | cleaning | Home cleaning | A cleaner, calmer home | Sparkles | green | pexels.com/photos/6195274 | Professionals cleaning a bright living room |
| 2 | repair | Repair & maintenance | Skilled help, right at home | Wrench | blue | pexels.com/photos/17063686 | Home repair professional using tools |
| 3 | appliances | Home appliance services | Get your essentials working | Home | purple | pexels.com/photos/33671149 | Technician servicing a home air conditioner |
| 4 | support | Home support | Reliable support for every day | UserRound | rose | pexels.com/photos/6195893 | Home service professional arriving at a house |
| 5 | delivery | Delivery & assistance | Small errands, handled | Truck | orange | pexels.com/photos/6195893 | Local home service team arriving in a van |
| 6 | safety | Safety & security | Feel safer at home | ShieldCheck | blue | pexels.com/photos/17063686 | Professional handling a home repair task |
| 7 | outdoor | Outdoor services | Care beyond your front door | Leaf | green | pexels.com/photos/38936338 | Gardener trimming plants outdoors |
| 8 | vehicle | Vehicle assistance | Back on the road, quickly | CarFront | red | pexels.com/photos/36875808 | Mechanics repairing a motorcycle |

### All Individual Services (44 total)

**1. Home cleaning (green)**
| Service | Price |
|---|---|
| House cleaning | ₹999 |
| Deep cleaning | ₹1,999 |
| Bathroom cleaning | ₹299 |
| Kitchen cleaning | ₹499 |
| Sofa cleaning | ₹499 |
| Mattress cleaning | ₹249 |
| Carpet cleaning | ₹499 |
| Water tank cleaning | ₹999 |

**2. Repair & maintenance (blue)**
| Service | Price |
|---|---|
| Electrician visit | ₹299 |
| Plumber visit | ₹299 |
| Carpenter visit | ₹299 |
| Painter (per sq. ft.) | ₹499 |
| Handyman services | ₹299 |
| Furniture assembly | ₹299 |

**3. Home appliance services (purple)**
| Service | Price |
|---|---|
| AC service & repair | ₹499 |
| Refrigerator repair | ₹299 |
| Washing machine repair | ₹299 |
| Geyser repair | ₹299 |
| TV repair | ₹299 |
| Water purifier service | ₹299 |
| Computer / laptop repair | ₹299 |
| Mobile repair | ₹249 |

**4. Home support (rose)**
| Service | Price |
|---|---|
| Maid arrangement | ₹999 |
| Cook / home chef | ₹999 |
| Babysitter / child care | ₹499 |
| Elderly care | ₹499 |
| Pet care / dog walking | ₹349 |

**5. Delivery & assistance (orange)**
| Service | Price |
|---|---|
| Grocery delivery | ₹99 |
| Medicine delivery | ₹99 |
| Parcel pickup & drop | ₹99 |
| Document submission | ₹99 |
| Bill payment assistance | ₹99 |

**6. Safety & security (blue)**
| Service | Price |
|---|---|
| CCTV installation & repair | ₹999 |
| Lock & key service | ₹299 |
| Emergency home assistance | ₹299 |

**7. Outdoor services (green)**
| Service | Price |
|---|---|
| Gardening & plant care | ₹499 |
| Pest control | ₹999 |
| Packers & movers | Quote on inspection (null) |
| Driver on call | ₹499 |
| Airport / railway station pickup & drop | ₹1,999 |

**8. Vehicle assistance (red)**
| Service | Price |
|---|---|
| Bike breakdown assistance | ₹299 |
| Car breakdown assistance | ₹499 |
| Battery jump start | ₹299 |
| Tyre puncture assistance | ₹249 |

### How Services Are Displayed
- **Service catalog page:** Services are grouped by category. Each category is displayed as a `ServiceCard` component.
- **Service cards:** See Section 3 (Service Card Component) for full details.
- **Category filtering:** Tabs at top of services section. "All services" shows all 8 categories. Clicking a category tab filters to just that category.
- **Show all:** Initially shows first 4 categories. "Show all N categories" button expands to show all 8.
- **Service detail pages:** Not found. There are no individual service detail pages. Clicking a service name or "Book this category" opens the BookingModal directly.
- **Service selection in booking:** The booking modal has a `<select>` dropdown listing all services within the selected category, formatted as "{name} · {price}".

### Images / Icons
- Each category has a Pexels stock photo as its image.
- Each category has a Lucide icon (Sparkles, Wrench, Home, UserRound, Truck, ShieldCheck, Leaf, CarFront).
- Each service within a card has a colored dot indicator matching the category accent.

### Descriptions
- Each category has an "eyebrow" text (short description).
- Each service has a name and price.
- No individual service descriptions beyond name and price.

### Prices
- All prices are prefixed with "₹" and suffixed with " onwards" (via `formatPrice` function).
- "Packers & movers" has `null` price, displayed as "Quote on inspection".
- Prices can be overridden in the admin panel (stored in localStorage under `one-call-service-prices`).

### Buttons / Options
- Each service in a card is a button that opens the booking modal with that service pre-selected.
- "Book this category" button at the bottom of each card opens the booking modal with the category (no specific service).
- "View N more" / "Show less" button expands/collapses the service list within a card (only when >4 services).

### Filtering / Searching
- **Filtering:** Category tabs (All services + 8 category tabs). No search functionality.
- **Searching:** Not found. There is no search bar or search functionality.

### Category Navigation
- Category tabs at the top of the services section.
- Hero quick-pick buttons (first 4 categories) on the hero section.
- Clicking a category tab or quick-pick button filters the service cards or opens the booking modal.

### Service Detail Navigation
- Not found. There are no service detail pages. Services are booked directly from the service card or hero quick-pick.

---

## 6. Service Detail Pages

**Not found.** The old webapp does not have individual service detail pages. Services are displayed within category cards on the homepage, and booking is initiated directly from the service card (via the service list item button or "Book this category" button), which opens the BookingModal. There is no separate route or page for viewing a single service's details.

---

## 7. Booking Flow

The booking flow is implemented as a modal (`BookingModal` component) that overlays the homepage. It is not a multi-step wizard with separate pages; all fields are on a single form.

### How the User Starts Booking
1. Click "Book a service" in the header → opens modal with first category (Home cleaning)
2. Click "Book help now" in the hero → opens modal with first category (Home cleaning)
3. Click a service name in a ServiceCard → opens modal with that category and service pre-selected
4. Click "Book this category" in a ServiceCard → opens modal with that category (no specific service)
5. Click a category in the hero quick-pick → opens modal with that category
6. Visit URL with `?book=1` query param → opens modal with first category (Home cleaning)

### Fields (in order)
1. **Selected service summary** (read-only display): Shows category title and price (or "Choose below")
2. **Your name *** (text input) — placeholder: "e.g. Sakshi Pagare"
3. **Mobile number *** (text input, `inputMode="numeric"`) — placeholder: "10-digit mobile number"
4. **Home address / area *** (textarea, `rows={2}`) — placeholder: "Flat, building, area in Nashik"
5. **Service *** (select dropdown) — options: "Select a service" + all services in category formatted as "{name} · {price}"
6. **Preferred time *** (select dropdown) — options: "Choose a slot", "9:00 AM – 12:00 PM", "12:00 PM – 3:00 PM", "3:00 PM – 6:00 PM", "6:00 PM – 9:00 PM"
7. **Preferred date *** (date input) — `min` set to today's date
8. **Anything we should know?** (textarea, `rows={2}`, optional) — placeholder: "Optional details, access instructions, or urgency"
9. **Your offer (₹)** (number input, optional) — placeholder: selectedPrice or "Your budget", `min="1"`
10. **Why this price? (optional)** (text input) — placeholder: "e.g. regular customer, multiple services"
11. **Payment preference *** (radio-style button group):
    - "Cash on service" (with CreditCard icon) — "Pay after the professional completes the work."
    - "UPI transfer" (with QrCode icon) — "Upload your payment screenshot for verification."

### Required vs Optional Fields
- **Required (*):** Your name, Mobile number, Home address / area, Service, Preferred time, Preferred date, Payment preference
- **Optional:** Anything we should know?, Your offer (₹), Why this price?, UPI screenshot (only required if UPI is selected)

### Service Selection
- The service dropdown is populated from the selected category's services.
- If a specific service was pre-selected (from clicking a service name), it is the default selected option.
- If no specific service was selected (from "Book this category"), the dropdown defaults to "Select a service".

### Date/Time Selection
- **Date:** Native HTML date input. `min` attribute set to today's date (`new Date().toISOString().split("T")[0]`).
- **Time:** Select dropdown with 4 fixed slots:
  - 9:00 AM – 12:00 PM
  - 12:00 PM – 3:00 PM
  - 3:00 PM – 6:00 PM
  - 6:00 PM – 9:00 PM

### Address/Location Fields
- Single textarea field: "Home address / area *"
- Placeholder: "Flat, building, area in Nashik"
- Indicates the service is Nashik-focused.

### Phone/Email Fields
- **Phone:** "Mobile number *" — text input with `inputMode="numeric"`, placeholder "10-digit mobile number"
- **Email:** Not found. There is no email field in the booking form.

### Price/Offer Fields
- **Your offer (₹):** Number input, `min="1"`, optional. Placeholder is the selected service's price or "Your budget".
- **Why this price? (optional):** Text input for negotiation note.
- The offer is stored as `offerAmount` in the booking record.
- If no offer is made, the starting price is used.

### Additional Message/Details
- "Anything we should know?" textarea — optional notes field.

### Validation
- **Required fields check:** If any of (customerName, phone, address, effectiveService, date, time) is empty → error: "Please fill in all required details to request a booking."
- **Phone format:** Must match `/^[6-9]\d{9}$/` (after removing spaces) → error: "Enter a valid 10-digit Indian mobile number."
- **UPI screenshot:** If paymentMethod is "upi" and no screenshot is uploaded → error: "UPI bookings require a payment screenshot for verification."
- **Offer amount:** If offerAmount is not null and (≤ 0 or NaN) → error: "Enter a valid offer amount, or leave it blank to accept the starting price."

### Error Messages
1. "Please fill in all required details to request a booking."
2. "Enter a valid 10-digit Indian mobile number."
3. "UPI bookings require a payment screenshot for verification."
4. "Enter a valid offer amount, or leave it blank to accept the starting price."
- Error display: `rounded-xl bg-[#fff0ef] px-4 py-3 text-sm font-bold text-[#c33b38]`

### Confirmation Screen
- After successful submission, the form is replaced with a success view:
  - Green checkmark circle
  - "Booking request received" (kicker)
  - "We'll review your offer." (title)
  - "Your request {booking.id} is saved. Our Nashik team will confirm your slot and final quote by phone." (description)
  - Booking summary card (Service + Payment method)
  - "Done" button (closes modal)
- Booking ID format: `OC-{6 digits}` (last 6 digits of `Date.now()`)

### Order/Booking Receipt
- Not found. There is no email receipt or downloadable receipt. The confirmation is shown only in the modal success screen. The booking is saved to localStorage.

### Navigation Between Steps
- Not applicable. The booking flow is a single-form modal, not a multi-step wizard. There are no "next" or "back" buttons between steps.

### Cancel/Back Behavior
- **Cancel:** Click the X button in the modal header → closes the modal (`onClose`).
- **Back:** Not applicable (single form).
- **Done:** Click "Done" on the success screen → closes the modal.

### Mobile Behavior
- On mobile, the modal renders as a bottom sheet (`flex items-end`), full-width, with `rounded-t-[28px]` top corners.
- On sm+ screens, the modal is centered (`sm:items-center`) with `rounded-[28px]` all around.
- The form scrolls vertically if content exceeds `94vh` (`max-h-[94vh] overflow-y-auto`).
- Form fields stack to single column on mobile, 2-column grid on sm+.

---

## 8. Customer Features

### 1. Booking
- **UI:** BookingModal component (modal overlay)
- **Flow:** User clicks any "Book" trigger → modal opens → fills form → submits → sees success screen with booking ID → clicks "Done" to close
- **Data storage:** Booking saved to `localStorage` under key `one-call-bookings` (prepended to existing array)
- **Booking ID:** Auto-generated as `OC-{last 6 digits of Date.now()}`
- **Payment methods:** Cash (default) or UPI (requires screenshot)
- **Negotiation:** Optional offer amount + negotiation note
- **No backend dependency for booking creation** — all client-side localStorage

### 2. Booking Tracking
- **UI:** BookingTracker component (section on homepage)
- **Flow:** User enters booking ID + phone number → clicks "Track" → system searches localStorage for matching booking → displays booking details or error
- **Matching logic:** `item.id.toLowerCase() === bookingId.trim().toLowerCase()` AND `item.phone.replace(/\s/g, "") === phone.replace(/\s/g, "")`
- **Displayed info:** Status, service name, category, date, time, customer offer, current price, payment method + status
- **No backend dependency** — all client-side localStorage

### 3. Negotiation
- **UI:** "Want a better price?" section in BookingModal
- **Flow:** User enters an offer amount (₹) and optional reason → offer is saved with the booking → admin reviews and confirms/declines
- **Data:** `offerAmount` and `negotiationNote` fields in Booking type
- **No real-time negotiation** — it's a one-way offer submission

### 4. Counter Offers
- **Not found.** There is no counter-offer mechanism in the UI. The customer makes an offer, and the admin either confirms or declines. There is no UI for the admin to send a counter-offer back to the customer.

### 5. Alternative Slots
- **Not found.** There is no UI for suggesting or selecting alternative time slots. The customer selects one time slot from 4 fixed options.

### 6. Contact
- **Phone:** Clickable `tel:` link — "84465 70223" (appears in header, hero, contact section, footer)
- **Email:** Clickable `mailto:` link — "onecallhomeservices08@gmail.com" (appears in contact section, footer)
- **WhatsApp:** Clickable link — "https://wa.me/918446570223" (appears in footer)
- **No contact form** for general inquiries. The only forms are booking, booking tracking, and worker interest.

### 7. Email / Contact Forms
- **Not found.** There is no general contact form. The only forms are:
  - Booking form (in modal)
  - Booking tracker form
  - Worker interest form
- Email is only available via `mailto:` link.

### 8. Account / Login
- **Customer account:** Not found. There is no customer login or account system. Bookings are tracked via booking ID + phone number only.
- **Admin login:** Found. The admin page (`/admin`) has a password-protected login. Password is hardcoded as "admin123". No real authentication — just a client-side password check.
- **Worker account:** Not found. Workers apply via a form; no login system.

### 9. Other Customer Functionality
- **Emergency banner:** Static text "24 × 7 emergency home assistance available · Nashik & nearby areas"
- **Service browsing:** Category tabs + service cards with prices
- **Hero quick-pick:** First 4 categories as quick-access buttons
- **How-it-works:** 3-step explanation
- **Stats display:** 4.9/5 rating, 100% verified partners, ₹99 services from, 24×7 emergency support

---

## 9. Forms

### Form 1: Booking Form (BookingModal)
- **Location:** BookingModal component, triggered from homepage
- **Fields:**
  | Field | Type | Placeholder | Required | Validation |
  |---|---|---|---|---|
  | Your name | text input | "e.g. Sakshi Pagare" | Yes | Non-empty |
  | Mobile number | text input (inputMode=numeric) | "10-digit mobile number" | Yes | `/^[6-9]\d{9}$/` after removing spaces |
  | Home address / area | textarea (rows=2) | "Flat, building, area in Nashik" | Yes | Non-empty |
  | Service | select | "Select a service" | Yes | Non-empty |
  | Preferred time | select | "Choose a slot" | Yes | Non-empty |
  | Preferred date | date input | (native) | Yes | Non-empty, min=today |
  | Anything we should know? | textarea (rows=2) | "Optional details, access instructions, or urgency" | No | — |
  | Your offer (₹) | number input (min=1) | selectedPrice or "Your budget" | No | If filled: > 0 and not NaN |
  | Why this price? | text input | "e.g. regular customer, multiple services" | No | — |
  | Payment preference | button group (cash/upi) | — | Yes | Must select one |
  | UPI screenshot | file input (image/*) | — | Conditional | Required if UPI selected; must be image |
- **Submit button:** "Request booking" — `rounded-full bg-[#eeb20e]`
- **Success behavior:** Form replaced with success screen showing booking ID, service, payment method. Booking saved to localStorage.
- **Failure behavior:** Error message displayed in red box (`bg-[#fff0ef] text-[#c33b38]`). Form remains visible.

### Form 2: Booking Tracker Form (BookingTracker)
- **Location:** BookingTracker section on homepage (`#track-booking`)
- **Fields:**
  | Field | Type | Placeholder | Required | Validation |
  |---|---|---|---|---|
  | Booking ID | text input | "OC-123456" | Yes | Non-empty, must match a booking in localStorage |
  | Phone number | text input (inputMode=numeric) | "10-digit mobile" | Yes | Non-empty, must match booking's phone |
- **Submit button:** "Track" — `rounded-xl bg-[#092e5b]` with Search icon
- **Success behavior:** Displays booking details (status, service, category, date, time, offer, price, payment)
- **Failure behavior:** Error message: "We couldn't find that booking. Check the booking ID and phone number and try again."

### Form 3: Worker Interest Form (WorkerInterest)
- **Location:** WorkerInterest section on homepage (`#join-us`)
- **Fields:**
  | Field | Type | Placeholder | Required | Validation |
  |---|---|---|---|---|
  | Full name | text input | "Your name" | Yes | Non-empty |
  | Phone number | text input (inputMode=numeric) | "10-digit mobile" | Yes | `/^[6-9]\d{9}$/` after removing spaces |
  | Service area | text input (with MapPin icon) | "e.g. Gangapur Road" | Yes | Non-empty |
  | Your skills | text input | "e.g. Electrician, AC repair" | Yes | Non-empty |
  | Experience | text input | "e.g. 5 years" | No | — |
  | Anything else? | text input | "Availability, vehicle, tools" | No | — |
- **Submit button:** "Send my interest" — `rounded-full bg-[#f8bd18]` with Send icon
- **Success behavior:** Form replaced with success message: "Thanks for your interest." + "Our team will call you after reviewing your skills and service area." Application saved to localStorage.
- **Failure behavior:** Error message: "Please fill in your name, phone, area, and skills." + "Enter a valid 10-digit Indian mobile number."

### Form 4: Admin Login Form (Admin)
- **Location:** Admin page (`/admin`), shown when not logged in
- **Fields:**
  | Field | Type | Placeholder | Required | Validation |
  |---|---|---|---|---|
  | Admin password | password input | "Enter password" | Yes | Must equal "admin123" |
- **Submit button:** "Sign in securely" — `rounded-full bg-[#092e5b]`
- **Success behavior:** Shows dashboard (stats + tabs)
- **Failure behavior:** Error message: "Use the demo admin password to continue."
- **Note:** Password is hardcoded client-side. No real authentication.

### Form 5: Admin Service Price Edit (Admin)
- **Location:** Admin page, Services tab
- **Fields:** Inline number input (appears when editing a price)
  | Field | Type | Placeholder | Required | Validation |
  |---|---|---|---|---|
  | Price | number input (autoFocus) | (current value) | No | — |
- **Submit:** On blur or Enter key → saves to localStorage under `one-call-service-prices`
- **Cancel:** Not explicitly — editing ends on blur or Enter
- **Note:** This is an inline edit, not a traditional form.

---

## 10. Buttons and Actions

### Homepage Buttons

| Label | Location | Visual Style | On Click |
|---|---|---|---|
| Book a service | Header (desktop) | `rounded-full bg-[#092e5b] px-5 py-3 text-xs font-black uppercase text-white hover:bg-[#124b82]` | Opens BookingModal with first category |
| Book a service | Header (mobile menu) | Same as above | Opens BookingModal with first category |
| Book help now | Hero | `rounded-full bg-[#f8bd18] px-6 py-4 text-sm font-black text-[#082f59] shadow-[0_8px_24px_rgba(248,189,24,.25)] hover:bg-[#ffd04a]` | Opens BookingModal with first category |
| Call 84465 70223 | Hero | `rounded-full border border-white/25 px-6 py-4 text-sm font-black text-white hover:bg-white/10` | Opens tel: link |
| See all services | Hero quick-pick card | `rounded-2xl bg-[#092e5b] py-3 text-xs font-black uppercase text-white` | Smooth scroll to #services |
| Services (tab) | Services section filter | Active: `bg-[#092e5b] text-white`; Inactive: `bg-white text-[#587186] ring-1 ring-[#dbe6ef] hover:ring-[#aac7d8]` | Filters service cards |
| Show all N categories | Services section | `rounded-full border border-[#b8cede] px-6 py-3 text-xs font-black text-[#2465a5] hover:border-[#e29b00] hover:text-[#e29b00]` | Toggles showAll state |
| Show fewer categories | Services section | Same as above | Toggles showAll state |
| {service name} | ServiceCard service list | `flex w-full items-center justify-between gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-[#f4f8fb]` | Opens BookingModal with specific service |
| View N more | ServiceCard | `flex items-center gap-1 text-[12px] font-black uppercase text-[#e29b00]` | Expands service list |
| Show less | ServiceCard | Same as above | Collapses service list |
| Book this category | ServiceCard | `text-left text-[12px] font-black uppercase text-[#2465a5] hover:text-[#e29b00]` | Opens BookingModal with category |
| Track | BookingTracker | `flex h-[46px] items-center justify-center gap-2 rounded-xl bg-[#092e5b] px-5 text-sm font-black text-white hover:bg-[#124b82]` | Searches localStorage for booking |
| Send my interest | WorkerInterest | `rounded-full bg-[#f8bd18] py-3.5 text-sm font-black text-[#092e5b] hover:bg-[#ffd04a]` | Submits worker application |
| Phone (contact) | Contact section | `rounded-full bg-[#092e5b] px-6 py-4 text-sm font-black text-white` | Opens tel: link |
| Email the team | Contact section | `rounded-full border-2 border-[#092e5b]/20 px-6 py-4 text-sm font-black text-[#092e5b]` | Opens mailto: link |
| WhatsApp | Footer | `footer-link` class — `transition hover:text-[#f8bd18]` | Opens WhatsApp link in new tab |
| Team login | Footer | `footer-link` class — `transition hover:text-[#f8bd18]` | Navigates to /admin |
| Menu toggle | Header (mobile) | `grid h-10 w-10 place-items-center rounded-full bg-[#eef5f9] md:hidden` | Opens/closes mobile menu |
| Close (modal) | BookingModal header | `grid h-10 w-10 place-items-center rounded-full bg-[#f2f6f9] text-[#456278] hover:bg-[#e7eff5]` | Closes booking modal |
| Done | BookingModal success | `rounded-full bg-[#092e5b] px-7 py-3 text-sm font-black text-white hover:bg-[#124b82]` | Closes booking modal |
| Request booking | BookingModal form | `flex w-full items-center justify-center gap-2 rounded-full bg-[#eeb20e] px-5 py-4 text-sm font-black text-[#092e5b] shadow-[0_8px_20px_rgba(238,178,14,.23)] hover:bg-[#f7c52f]` | Submits booking form |
| Cash on service | BookingModal payment | `rounded-2xl border p-4 text-left` (active: `border-[#e7a900] bg-[#fff9e8]`) | Sets paymentMethod to "cash" |
| UPI transfer | BookingModal payment | `rounded-2xl border p-4 text-left` (active: `border-[#e7a900] bg-[#fff9e8]`) | Sets paymentMethod to "upi" |
| Choose screenshot | BookingModal UPI | `flex items-center gap-2 rounded-full bg-[#092e5b] px-4 py-2 text-xs font-black text-white` | Opens file picker |

### Admin Buttons

| Label | Location | Visual Style | On Click |
|---|---|---|---|
| Sign in securely | Admin login | `rounded-full bg-[#092e5b] py-3.5 text-sm font-black text-white` | Validates password, shows dashboard |
| View website | Admin header | `hidden rounded-full border border-[#c9d9e4] px-4 py-2 text-xs font-black text-[#4f6b7e] sm:block` | Navigates to / |
| Log out | Admin header | `grid h-9 w-9 place-items-center rounded-full bg-[#eef4f8] text-[#4f6b7e]` | Returns to login screen |
| Bookings (tab) | Admin tabs | `tab-button` (active: `border-[#e29b00] text-[#092e5b]`) | Switches to bookings view |
| Worker interest (tab) | Admin tabs | `tab-button` (active: `border-[#e29b00] text-[#092e5b]`) | Switches to workers view |
| Service rates (tab) | Admin tabs | `tab-button` (active: `border-[#e29b00] text-[#092e5b]`) | Switches to services view |
| View proof | Booking card | `flex items-center gap-2 rounded-full border border-[#c9d9e4] px-3 py-2 text-xs font-black text-[#2465a5]` | Opens screenshot preview modal |
| Verify payment | Booking card | `flex items-center gap-2 rounded-full border border-[#b9dfc3] px-3 py-2 text-xs font-black text-[#267b42]` | Sets paymentStatus to "verified" |
| Decline offer | Booking card | `flex items-center gap-2 rounded-full border border-[#f1caca] px-3 py-2 text-xs font-black text-[#c33b38]` | Sets bookingStatus to "declined" |
| Confirm booking | Booking card | `flex items-center gap-2 rounded-full bg-[#2b9953] px-3 py-2 text-xs font-black text-white disabled:opacity-60` | Sends SMS via API, sets bookingStatus to "confirmed" |
| Mark contacted | Worker card | `rounded-full border border-[#c9d9e4] px-3 py-2 text-xs font-black text-[#2465a5]` | Sets worker status to "contacted" |
| Approve profile | Worker card | `rounded-full bg-[#2b9953] px-3 py-2 text-xs font-black text-white` | Sets worker status to "approved" |
| Decline (worker) | Worker card | `rounded-full border border-[#f1caca] px-3 py-2 text-xs font-black text-[#c33b38]` | Sets worker status to "declined" |
| {service name} (price) | Admin services | `flex items-center gap-2 text-sm font-black text-[#092e5b] hover:text-[#2465a5]` | Switches to inline price edit |

### Button Loading / Success / Error States
- **Confirm booking (admin):** When clicked, button text changes to "Sending SMS..." and is disabled (`disabled={confirmingId === booking.id}`). No explicit loading spinner.
- **All other buttons:** No loading, success, or error states. They are simple click handlers.
- **Form submit buttons:** On validation error, the error message appears above the button. On success, the form is replaced with a success view.

---

## 11. Responsive Design

### Breakpoints
- **Mobile:** < 768px (from `use-mobile.tsx` `MOBILE_BREAKPOINT = 768`)
- **Tablet:** 768px – 1023px (Tailwind `md`)
- **Desktop:** ≥ 1024px (Tailwind `lg`)
- **Wide desktop:** ≥ 1280px (Tailwind `xl`)
- **Container max-width:** 1400px (Tailwind `2xl` in tailwind.config.ts)

### Desktop Behavior (≥1024px)
- Header: Full horizontal layout with logo, 5 nav links, phone link, "Book a service" button
- Hero: 2-column grid (text left, quick-pick card right)
- Stats: 4 columns
- Booking tracker: 2-column grid (form left, description right)
- Services: 4-column grid (xl), 3-column (lg)
- How-it-works: 3-column grid
- Worker interest: 2-column grid
- Contact: 2-column (text left, buttons right)
- Footer: 2-column (logo left, links right)
- Booking modal: Centered card with `rounded-[28px]`

### Tablet Behavior (768px – 1023px)
- Header: Desktop nav visible, phone link and "Book a service" visible
- Hero: Single column (text above, quick-pick card below)
- Stats: 4 columns
- Booking tracker: 2-column grid
- Services: 2-column grid
- How-it-works: 1 column (stacked)
- Worker interest: 1 column (stacked)
- Contact: 1 column (stacked)
- Footer: 1 column (stacked)
- Booking modal: Centered card

### Mobile Behavior (<768px)
- Header: Mobile menu toggle replaces desktop nav; emergency banner text is smaller
- Hero: Single column; quick-pick card trust badge hidden (`hidden sm:flex`)
- Stats: 2 columns
- Booking tracker: Single column
- Services: 1 column
- How-it-works: 1 column
- Worker interest: 1 column
- Contact: 1 column
- Footer: 1 column
- Booking modal: Bottom sheet (`items-end`), `rounded-t-[28px]`, full-width

### Grid Changes
- Service cards: `grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4` (1 col on mobile)
- Stats: `grid-cols-2 sm:grid-cols-4`
- How-it-works: `md:grid-cols-3` (1 col on mobile)
- Worker interest: `lg:grid-cols-[.75fr_1.25fr]` (1 col on mobile)
- Booking tracker: `lg:grid-cols-[.72fr_1.28fr]` (1 col on mobile)
- Admin stats: `sm:grid-cols-3` (1 col on mobile)
- Admin bookings/workers: `md:grid-cols-2` for workers (1 col on mobile)
- Admin services: `md:grid-cols-2` (1 col on mobile)

### Typography Changes
- Hero headline: `text-[clamp(2.8rem,6vw,5.6rem)]` (responsive clamp)
- Section title: `text-4xl sm:text-5xl`
- Emergency banner: `text-[10px] sm:text-xs`
- Footer copyright: `text-[11px]`

### Card Stacking
- Service cards stack vertically on mobile (1 per row), then 2 per row on md, 3 on lg, 4 on xl
- Admin stat cards stack vertically on mobile, 3 per row on sm
- Booking cards stack vertically on mobile
- Worker cards stack vertically on mobile, 2 per row on md

### Form Layout
- Booking modal form: Single column on mobile, 2-column grid (`sm:grid-cols-2`) on sm+
- Booking tracker form: Single column on mobile, 3-column grid (`sm:grid-cols-[.8fr_1fr_auto]`) on sm+
- Worker interest form: Single column on mobile, 2-column grid (`sm:grid-cols-2`) on sm+
- Admin login: Single column (max-w-md)

### Image Behavior
- Service card images: `h-28` fixed height, `object-cover`, lazy loading
- Hero quick-pick: `max-w-md` constrained width
- UPI QR code: Fixed `h-32 w-32`
- Screenshot preview: Fixed `h-16 w-16`
- Booking screenshot modal: `max-h-[82vh] object-contain`

### Button Behavior
- Primary CTAs: Full-width on mobile when in forms, fixed-width when standalone
- Form submit buttons: Full-width (`w-full`)
- Icon buttons: Fixed 10×10 or 9×9 grid

### Spacing Changes
- Horizontal padding: `px-5` (mobile) → `sm:px-8` → `lg:px-10`
- Section vertical padding: `py-16` (mobile) → `lg:py-24` (desktop)
- Hero padding: `pt-14 pb-20` (mobile) → `sm:pt-20 lg:pt-24 lg:pb-28` (desktop)
- Modal padding: `px-5 py-6` (mobile) → `sm:px-7` (desktop)

---

## 12. Components

### Component Inventory

| Component Name | File | Purpose | Where Used |
|---|---|---|---|
| App | client/App.tsx | Root app component, routing, providers | Entire app |
| Index | client/pages/Index.tsx | Homepage with all sections | Route `/` |
| Admin | client/pages/Admin.tsx | Admin dashboard | Route `/admin` |
| NotFound | client/pages/NotFound.tsx | 404 page | Route `*` |
| Logo | client/pages/Index.tsx (inline) | Logo with icon + text | Header, footer, admin login |
| ServiceCard | client/pages/Index.tsx (inline) | Category service card | Services section |
| BookingModal | client/pages/Index.tsx (inline) | Booking form modal | Triggered from homepage |
| BookingTracker | client/pages/Index.tsx (inline) | Booking tracking form + results | Homepage `#track-booking` |
| WorkerInterest | client/pages/Index.tsx (inline) | Worker application form | Homepage `#join-us` |
| Bookings | client/pages/Admin.tsx (inline) | Admin bookings list | Admin "Bookings" tab |
| Workers | client/pages/Admin.tsx (inline) | Admin workers list | Admin "Workers" tab |
| Services | client/pages/Admin.tsx (inline) | Admin service price editor | Admin "Services" tab |
| Toaster | client/components/ui/toaster.tsx | Toast notification container | App root |
| Sonner | client/components/ui/sonner.tsx | Sonner toast container | App root |
| TooltipProvider | client/components/ui/tooltip.tsx | Tooltip provider | App root |
| Toast | client/components/ui/toast.tsx | Toast primitive | Toaster component |
| useToast | client/hooks/use-toast.ts | Toast state management | Toaster component |
| useIsMobile | client/hooks/use-mobile.tsx | Mobile breakpoint detection | Not directly used in app (available) |
| cn | client/lib/utils.ts | Class name merging utility | Available, used by UI components |
| formatPrice | client/lib/services.ts | Price formatting (₹X onwards) | Service cards, booking modal, admin |
| getServiceKey | client/lib/services.ts | Service key generation for prices | Admin price editing |

### Detailed Component Descriptions

#### Logo (inline in Index.tsx)
- **Purpose:** Brand logo linking to homepage
- **Props:** None
- **Visual:** Yellow rounded square (11×11) with rotated blue Phone icon, red dot badge, "One call" + "HOME SOLUTION" text
- **Behavior:** Clicking navigates to `/`
- **Responsive:** Fixed size, no responsive changes

#### ServiceCard (inline in Index.tsx)
- **Purpose:** Display a service category with image, icon, services list, and booking action
- **Props:** `category: ServiceCategory`, `onBook: (category, service?) => void`
- **Visual:** White card, 24px rounded, shadow, image header, icon + chip, title, eyebrow, service list, expand button, book button
- **Behavior:**
  - Service list items are buttons that call `onBook(category, service.name)`
  - "View N more" / "Show less" toggles expanded state
  - "Book this category" calls `onBook(category)`
  - Hover: lifts up, shadow increases, image zooms
- **Responsive:** Padding `p-5` (mobile) → `sm:p-6` (desktop)

#### BookingModal (inline in Index.tsx)
- **Purpose:** Booking form modal with optional price negotiation and UPI payment
- **Props:** `selectedService: { category, service? } | null`, `onClose: () => void`
- **Visual:** Full-screen overlay on mobile, centered card on desktop, white bg, sticky header
- **Behavior:**
  - Shows form or success state based on `success` state
  - Form validation on submit
  - UPI screenshot upload with preview
  - Saves booking to localStorage on success
- **Responsive:** Bottom sheet on mobile, centered on sm+

#### BookingTracker (inline in Index.tsx)
- **Purpose:** Allow customers to track their booking by ID + phone
- **Props:** None
- **Visual:** Section with form card and results card
- **Behavior:**
  - Searches localStorage for matching booking
  - Displays booking details or error message
- **Responsive:** 2-column grid on lg+, single column on mobile

#### WorkerInterest (inline in Index.tsx)
- **Purpose:** Form for professionals to apply to join the team
- **Props:** None
- **Visual:** Dark blue section with form card (white) or success message
- **Behavior:**
  - Validates required fields and phone format
  - Saves application to localStorage on success
  - Shows success message after submission
- **Responsive:** 2-column grid on lg+, single column on mobile

#### Bookings (inline in Admin.tsx)
- **Purpose:** Display and manage booking requests in admin
- **Props:** `bookings: Booking[]`, `preview: (image) => void`, `updateBooking: (id, updates) => void`
- **Visual:** List of booking cards with status pills, action buttons
- **Behavior:**
  - "View proof" opens screenshot preview
  - "Verify payment" updates paymentStatus
  - "Decline offer" updates bookingStatus
  - "Confirm booking" sends SMS via API and updates booking
- **Responsive:** Single column on mobile

#### Workers (inline in Admin.tsx)
- **Purpose:** Display and manage worker applications
- **Props:** `workers: WorkerApplication[]`, `updateWorker: (id, status) => void`
- **Visual:** Grid of worker cards with status pills, action buttons
- **Behavior:** Status update buttons change worker status
- **Responsive:** 1 column on mobile, 2 on md

#### Services (inline in Admin.tsx)
- **Purpose:** Display and edit service prices
- **Props:** `prices: Record<string, number | null>`, `editing: string | null`, `setEditing: (key) => void`, `updatePrice: (category, name, value) => void`
- **Visual:** Grid of category sections with service price rows
- **Behavior:** Clicking a price switches to inline edit; blur/Enter saves
- **Responsive:** 1 column on mobile, 2 on md

---

## 13. Assets

### Images
| Asset | Source | Where Used |
|---|---|---|
| Hero quick-pick image | Not present (card has no image, just icon) | Hero section |
| Service category images (8) | Pexels stock photos (URLs in services.ts) | ServiceCard components |
| UPI QR code | `https://cdn.builder.io/api/v1/image/assets%2F7c9ad5cfbd234bc4b9021949f6a8b6f0%2F994fb20ee9c348ceb0abddb1d4287652?format=webp&width=800&height=1200` | BookingModal UPI section |
| Screenshot preview | User-uploaded (data URL from FileReader) | BookingModal, Admin preview modal |

### Logos
| Asset | Source | Where Used |
|---|---|---|
| One Call logo | Inline SVG/React component (Logo function) | Header, footer, admin login |
| favicon.ico | `public/favicon.ico` | HTML document head |

### Icons
All icons are from **Lucide React** (`lucide-react` package). Icons used:
- `ArrowRight` — CTA buttons, service list items
- `BadgeCheck` — Trust badges
- `BriefcaseBusiness` — Offer section, worker form header
- `CalendarDays` — Not used in visible code (imported but not rendered)
- `Check` — Success states, worker benefits, trust badge
- `ChevronDown` — Expand/collapse service list
- `Clock3` — Trust badges
- `CreditCard` — Cash payment option
- `FileImage` — Screenshot ready indicator
- `Headphones` — Hero quick-pick card
- `Menu` — Mobile menu toggle
- `MapPin` — Worker area field
- `Phone` — Logo, contact buttons
- `QrCode` — UPI payment option
- `Search` — Track button
- `Send` — Worker form submit
- `ShieldCheck` — Trust badges, booking tracker, admin empty states
- `Sparkles` — Hero kicker
- `Star` — Not used in visible code (imported but not rendered)
- `Upload` — UPI screenshot upload
- `UserRound` — Home support category icon
- `X` — Close buttons, decline actions
- `Zap` — Not used in visible code (imported but not rendered)

Additional icons from services.ts:
- `CarFront` — Vehicle assistance
- `ClipboardList` — Not used in visible code (in SERVICE_ICONS)
- `Home` — Home appliance services
- `Leaf` — Outdoor services
- `Package` — Not used in visible code (in SERVICE_ICONS)
- `Paintbrush` — Not used in visible code (in SERVICE_ICONS)
- `Wrench` — Repair & maintenance

Admin page icons:
- `Check` — Verify payment, confirm booking
- `Eye` — View proof
- `LockKeyhole` — Login screen
- `LogOut` — Logout
- `Pencil` — Edit price
- `ShieldCheck` — Empty states
- `X` — Decline, close preview

### SVGs
| Asset | Source | Where Used |
|---|---|---|
| placeholder.svg | `public/placeholder.svg` | Not referenced in code (static asset) |

### Fonts
| Font | Source | Where Used |
|---|---|---|
| DM Sans | Google Fonts (400, 500, 600, 700) | Body text (global.css) |
| Plus Jakarta Sans | Google Fonts (500, 600, 700, 800) | Headings (global.css) |

### Backgrounds
| Asset | Description | Where Used |
|---|---|---|
| Hero gradient orbs | Blurred circles (`bg-[#eeb20e]/10`, `bg-[#2b78a7]/20`) | Hero section |
| Section backgrounds | Various solid colors (#ffffff, #f7fafc, #eef6fb, #092e5b, #f8bd18, #062746) | Various sections |
| QR grid pattern | CSS radial-gradient pattern | Not used in visible code (defined in global.css `.qr-grid`) |

### Videos
- Not found. No video assets in the application.

### Other Visual Assets
- `favicon.ico` — Browser tab icon
- `robots.txt` — Search engine crawling rules
- `.env` — Environment variables (VITE_PUBLIC_BUILDER_KEY, PING_MESSAGE)

---

## 14. Styling

### CSS Files
- `client/global.css` — Main stylesheet with theme variables, base styles, and custom component classes
- `postcss.config.js` — PostCSS config with `@tailwindcss/postcss` plugin
- `tailwind.config.ts` — Tailwind configuration with theme extensions

### CSS Architecture
- **TailwindCSS 3** (via `@tailwindcss/postcss` v4.3.3)
- **Custom classes** defined in `@layer components` in `global.css`:
  - `.nav-link` — Navigation link styling
  - `.footer-link` — Footer link styling
  - `.section-kicker` — Section subtitle styling
  - `.section-title` — Section heading styling
  - `.stat` — Stats grid item
  - `.field-label` — Form field label
  - `.field-input` — Form field input/textarea/select
  - `.qr-grid`, `.qr-corner`, `.qr-dots` — QR code styling (not used in visible code)
  - `.admin-shell` — Admin page background
  - `.admin-stat` — Admin stat card
  - `.tab-button`, `.tab-button.active` — Admin tab buttons
  - `.tab-badge` — Admin tab badge
  - `.status-pill`, `.status-pill.pending/verified/rejected` — Status pills
  - `.empty-panel` — Admin empty state

### Theme Variables (HSL)
Defined in `:root` in `global.css`:
- `--background: 0 0% 100%` (light) / `222.2 84% 4.9%` (dark)
- `--foreground: 222.2 84% 4.9%` (light) / `210 40% 98%` (dark)
- `--card: 0 0% 100%` (light) / `222.2 84% 4.9%` (dark)
- `--card-foreground: 222.2 84% 4.9%` (light) / `210 40% 98%` (dark)
- `--popover: 0 0% 100%` (light) / `222.2 84% 4.9%` (dark)
- `--popover-foreground: 222.2 84% 4.9%` (light) / `210 40% 98%` (dark)
- `--primary: 222.2 47.4% 11.2%` (light) / `210 40% 98%` (dark)
- `--primary-foreground: 210 40% 98%` (light) / `222.2 47.4% 11.2%` (dark)
- `--secondary: 210 40% 96.1%` (light) / `217.2 32.6% 17.5%` (dark)
- `--secondary-foreground: 222.2 47.4% 11.2%` (light) / `210 40% 98%` (dark)
- `--muted: 210 40% 96.1%` (light) / `217.2 32.6% 17.5%` (dark)
- `--muted-foreground: 215.4 16.3% 46.9%` (light) / `215 20.2% 65.1%` (dark)
- `--accent: 210 40% 96.1%` (light) / `217.2 32.6% 17.5%` (dark)
- `--accent-foreground: 222.2 47.4% 11.2%` (light) / `210 40% 98%` (dark)
- `--destructive: 0 84.2% 60.2%` (light) / `0 62.8% 30.6%` (dark)
- `--destructive-foreground: 210 40% 98%` (both)
- `--border: 214.3 31.8% 91.4%` (light) / `217.2 32.6% 17.5%` (dark)
- `--input: 214.3 31.8% 91.4%` (light) / `217.2 32.6% 17.5%` (dark)
- `--ring: 222.2 84% 4.9%` (light) / `212.7 26.8% 83.9%` (dark)
- `--radius: 0.5rem`

### Tailwind Config Extensions
- **Colors:** `brand` namespace (navy, blue, yellow, orange, mist) + standard theme colors (background, foreground, primary, secondary, etc.)
- **Font families:** `sans: ["DM Sans", "sans-serif"]`, `display: ["Plus Jakarta Sans", "sans-serif"]`
- **Border radius:** `lg: var(--radius)`, `md: calc(var(--radius) - 2px)`, `sm: calc(var(--radius) - 4px)`
- **Animations:** `accordion-down` (0.2s ease-out), `accordion-up` (0.2s ease-out)
- **Dark mode:** Class-based (`["class"]`)
- **Container:** Centered, 2rem padding, 1400px max-width at 2xl

### Colors
- Primary: `#092e5b` (navy)
- Secondary: `#eef6fb` (light blue)
- Accent: `#f8bd18` (yellow)
- Destructive: `#ea580c` (orange-red, from Tailwind default)
- All other colors are hardcoded hex values in component classes

### Typography
- **Body:** DM Sans, `text-sm` to `text-base`, `font-normal` to `font-black`
- **Headings:** Plus Jakarta Sans, `text-3xl` to `text-5xl`, `font-black`
- **Tracking:** Various negative tracking on headings (`tracking-[-0.065em]`, `tracking-[-0.075em]`, etc.)
- **Uppercase:** Section kickers, field labels, status pills, button labels

### Spacing
- **Container padding:** `px-5` (mobile) → `sm:px-8` → `lg:px-10`
- **Section padding:** `py-16` → `lg:py-24`
- **Card padding:** `p-5` → `sm:p-6` / `sm:p-7`
- **Gap:** `gap-2` to `gap-12` depending on context

### Breakpoints
- `sm`: 640px
- `md`: 768px
- `lg`: 1024px
- `xl`: 1280px
- `2xl`: 1400px (container max-width)

### Animations
- **Accordion:** `accordion-down` (0.2s ease-out), `accordion-up` (0.2s ease-out) — defined in tailwind.config.ts but not visibly used in the app
- **Toast:** `animate-in fade-in-0 zoom-in-95` (enter), `animate-out fade-out-0 zoom-out-95` (exit) — from Radix Toast
- **Tooltip:** `animate-in fade-in-0 zoom-in-95` (enter), `animate-out fade-out-0 zoom-out-95` (exit) — from Radix Tooltip

### Transitions
- **Color:** `transition` (default 150ms) on most interactive elements
- **Transform:** `transition` on service card hover (lift + image zoom)
- **Shadow:** `transition` on service card hover (shadow increase)
- **Border:** `transition` on payment option buttons, hero quick-pick buttons
- **Opacity:** `transition` on various elements

### Hover States
- **Nav links:** `hover:text-[#092e5b]`
- **Footer links:** `hover:text-[#f8bd18]`
- **Service cards:** `hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(20,58,91,.12)]`
- **Service card images:** `group-hover:scale-105` (500ms duration)
- **Service list items:** `hover:bg-[#f4f8fb]`
- **Hero quick-pick buttons:** `hover:border-[#f1bf36] hover:shadow-sm`
- **Hero CTA buttons:** `hover:bg-[#ffd04a]` (yellow), `hover:bg-white/10` (call)
- **Booking tracker button:** `hover:bg-[#124b82]`
- **Booking modal submit:** `hover:bg-[#f7c52f]`
- **Worker form submit:** `hover:bg-[#ffd04a]`
- **Admin buttons:** Various color changes on hover
- **Category tabs:** `hover:ring-[#aac7d8]` (inactive), solid fill (active)
- **Show all button:** `hover:border-[#e29b00] hover:text-[#e29b00]`

### Focus States
- **Form inputs:** `focus:border-[#e4ac0a] focus:ring-2 focus:ring-[#f8bd18]/20` (from `.field-input` class)
- **Buttons:** No explicit focus ring styling (uses browser default)
- **Toast close:** `focus:opacity-100 focus:outline-hidden focus:ring-2 focus:ring-ring`

### Disabled States
- **Confirm booking button (admin):** `disabled:opacity-60` when `confirmingId === booking.id`
- **Other buttons:** No explicit disabled states

---

## 15. User Experience Flow

### Flow 1: Visitor → Browse Services
1. Visitor lands on homepage (`/`)
2. Sees emergency banner at top
3. Sees header with logo and navigation
4. Scrolls down to hero section
5. Sees hero headline "One call. Every home need."
6. Sees trust badges (Verified professionals, Fast & on time, Transparent pricing)
7. Sees hero quick-pick card with first 4 service categories
8. Clicks "See all services" or scrolls down to services section
9. Sees category filter tabs (All services + 8 categories)
10. Sees service cards with images, icons, service lists, and prices
11. Can filter by category or click "Show all categories"
12. Can expand service lists within cards ("View N more" / "Show less")

### Flow 2: Visitor → View Service
1. Visitor browses service cards on homepage
2. Clicks a service name in a card's service list
3. BookingModal opens with that category and service pre-selected
4. Sees the selected service summary at the top of the form
5. Can adjust the service selection via dropdown if needed
6. Fills in booking details and submits, or closes the modal

### Flow 3: Visitor → Book a Service
1. Visitor clicks any "Book" trigger (header button, hero CTA, service list item, "Book this category", hero quick-pick, or `?book=1` URL)
2. BookingModal opens
3. Sees selected service summary (category + price or "Choose below")
4. Fills in: name, phone, address, service (dropdown), time (dropdown), date, notes (optional)
5. Optionally enters an offer amount and negotiation note
6. Selects payment method: Cash or UPI
7. If UPI: sees QR code, UPI ID, uploads screenshot
8. Clicks "Request booking"
9. If validation fails: sees error message, form remains
10. If validation passes: sees success screen with booking ID
11. Clicks "Done" to close modal
12. Booking is saved to localStorage

### Flow 4: Customer → Track Booking
1. Customer scrolls to or clicks "Track booking" in nav
2. Sees BookingTracker section
3. Enters booking ID (format: OC-XXXXXX) and phone number
4. Clicks "Track"
5. If match found in localStorage: sees booking details (status, service, date/time, offer, price, payment)
6. If no match: sees error message

### Flow 5: Customer → Interact with Booking
- **Not found.** After booking, the customer can only track their booking. There is no UI for the customer to modify, cancel, or communicate about their booking. The admin handles confirmation and SMS notification.

### Flow 6: Customer → Contact the Business
1. Customer clicks phone link in header, hero, contact section, or footer
2. Phone dialer opens with +918446570223
3. Alternatively, customer clicks email link in contact section or footer
4. Email client opens with onecallhomeservices08@gmail.com
5. Alternatively, customer clicks WhatsApp link in footer
6. WhatsApp opens with pre-filled number

### Flow 7: Professional → Apply
1. Professional scrolls to or clicks "Join our team" in nav
2. Sees WorkerInterest section (dark blue background)
3. Reads about the opportunity and benefits
4. Fills in: name, phone, area, skills, experience (optional), message (optional)
5. Clicks "Send my interest"
6. If validation fails: sees error message
7. If validation passes: sees success message "Thanks for your interest."
8. Application is saved to localStorage

### Flow 8: Admin → Manage Bookings
1. Admin navigates to `/admin`
2. Sees login screen
3. Enters password "admin123"
4. Clicks "Sign in securely"
5. Sees dashboard with 3 stat cards
6. Clicks "Bookings" tab (default)
7. Sees list of booking requests
8. For each booking: can view proof, verify payment, decline offer, or confirm booking
9. Clicking "Confirm booking" sends SMS via Twilio API
10. Can click "View proof" to see UPI screenshot
11. Clicks logout to return to login

### Flow 9: Admin → Review Workers
1. Admin logs in (see above)
2. Clicks "Worker interest" tab
3. Sees list of worker applications
4. For each worker: can mark as contacted, approve, or decline
5. Status pills show current status

### Flow 10: Admin → Edit Service Prices
1. Admin logs in (see above)
2. Clicks "Service rates" tab
3. Sees all categories with service prices
4. Clicks a price to edit
5. Enters new price in inline input
6. Blurs or presses Enter to save
7. Price is saved to localStorage

---

## 16. Backend/API Dependencies Relevant to UI

### API Endpoint 1: GET /api/ping
- **Frontend feature:** Not directly used by any visible UI component. It is a demo endpoint.
- **HTTP method:** GET
- **Request data:** None
- **Response data:** `{ message: string }` (from `DemoResponse` type, but actually returns `{ message: ping }` where ping comes from `PING_MESSAGE` env var)
- **Error behavior:** Not handled in UI (not called from frontend)
- **Authentication:** Not required

### API Endpoint 2: GET /api/demo
- **Frontend feature:** Not directly used by any visible UI component. It is a demo endpoint.
- **HTTP method:** GET
- **Request data:** None
- **Response data:** `{ message: "Hello from Express server" }` (from `DemoResponse` type)
- **Error behavior:** Not handled in UI (not called from frontend)
- **Authentication:** Not required

### API Endpoint 3: POST /api/notifications/booking-confirmed
- **Frontend feature:** Admin "Confirm booking" action in the Bookings tab
- **HTTP method:** POST
- **Request data:** `BookingConfirmationSmsRequest` — `{ bookingId, phone, service, date, time, amount }`
- **Response data:** `BookingConfirmationSmsResponse` — `{ status: "sent" | "not_configured" | "failed", message: string, providerMessageId?: string }`
- **Error behavior:**
  - If request fails (network error): `{ status: "failed", message: "Could not reach the SMS notification service." }`
  - If Twilio not configured: `{ status: "not_configured", message: "SMS provider is not configured. Add Twilio credentials to enable delivery." }` (HTTP 503)
  - If Twilio rejects: `{ status: "failed", message: "The SMS provider rejected this notification." }` (HTTP 502)
  - If phone invalid: `{ status: "failed", message: "Booking confirmation SMS details are incomplete." }` (HTTP 400)
- **Authentication:** Not required (no auth middleware)
- **Backend implementation:** Uses Twilio API to send SMS. Requires `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_PHONE` env vars.
- **UI behavior on response:**
  - `smsStatus` is set to the response `status`
  - `smsMessage` is set to the response `message`
  - `smsSentAt` is set to current ISO timestamp if status is "sent"
  - A notice message is displayed: `{booking.id}: {smsResponse.message}`

### Data Storage (localStorage)
The following data is stored in localStorage (no backend database):
- **Bookings:** Key `one-call-bookings` — Array of Booking objects
- **Worker applications:** Key `one-call-worker-applications` — Array of WorkerApplication objects
- **Service prices:** Key `one-call-service-prices` — Record of service key → price (overrides default prices)

### Environment Variables
- `VITE_PUBLIC_BUILDER_KEY` — Builder.io public key (not used in visible code)
- `PING_MESSAGE` — Message for /api/ping endpoint (default: "ping")
- `TWILIO_ACCOUNT_SID` — Twilio account SID (for SMS)
- `TWILIO_AUTH_TOKEN` — Twilio auth token (for SMS)
- `TWILIO_FROM_PHONE` — Twilio sender phone number (for SMS)

---

## 17. Existing Functionality vs Visual/UI Functionality

### A. Visual/UI Features
- Emergency banner text
- Header with logo, nav links, phone link, CTA button
- Hero section with headline, subtext, CTAs, trust badges, quick-pick card
- Stats section with 4 stat cards
- Section kickers and titles throughout
- Service cards with images, icons, service lists, prices
- Category filter tabs
- How-it-works 3-step cards
- Worker interest section with benefits list
- Contact section with phone and email buttons
- Footer with logo, tagline, links, copyright
- Booking modal with form and success state
- Booking tracker with form and results
- Admin dashboard with stats, tabs, and lists
- Status pills (pending/verified/rejected)
- Hover effects (card lift, image zoom, color changes)
- Smooth scroll navigation
- Backdrop blur on header
- Gradient overlays on images
- Blurred background orbs in hero

### B. Client-Side Functionality
- **Routing:** React Router 6 SPA routing (3 routes: /, /admin, *)
- **Booking creation:** Form validation, localStorage save, success screen
- **Booking tracking:** localStorage search by ID + phone
- **Worker application:** Form validation, localStorage save, success screen
- **Admin login:** Client-side password check ("admin123")
- **Admin booking management:** Status updates, payment verification, SMS sending (via API)
- **Admin worker management:** Status updates
- **Admin price editing:** Inline edit, localStorage save
- **Service filtering:** Category tabs, show-all toggle
- **Service card expansion:** Show more/less services
- **Mobile menu:** Toggle open/close
- **URL query param:** `?book=1` opens booking modal
- **UPI screenshot upload:** FileReader preview
- **Date input:** Min set to today
- **Price formatting:** `formatPrice` function (₹X onwards / Quote on inspection)

### C. Backend-Dependent Functionality
- **SMS sending:** POST /api/notifications/booking-confirmed (Twilio integration)
  - Triggered when admin clicks "Confirm booking"
  - Sends SMS to customer's phone with booking confirmation
  - Requires Twilio credentials in environment
- **Ping/Demo endpoints:** GET /api/ping, GET /api/demo
  - Not used by any visible UI component
  - Exist as template/demo endpoints

### D. Features That Appear in the UI But Are Not Actually Functional
- **Stats values:** "4.9/5", "100%", "₹99", "24×7" — These are static hardcoded values, not fetched from any data source.
- **Trust badges:** "Verified professionals", "Fast & on time", "Transparent pricing" — Static text, not backed by real data.
- **How-it-works:** Static 3-step description, not an interactive flow.
- **Emergency banner:** Static text, not a real-time status indicator.
- **Admin "Verified value" stat:** Calculated from localStorage bookings, but the value is only meaningful if bookings have been confirmed with verified payments.
- **Booking ID format:** `OC-{6 digits}` — Generated from `Date.now()`, not a real database ID.
- **Booking tracking:** Searches localStorage only — if the user clears their browser data or uses a different device, they cannot track their booking.
- **Admin login:** Password "admin123" is hardcoded in client-side code — not secure authentication.
- **Service prices:** Can be overridden in admin, but overrides are stored in localStorage (not persistent across devices or browser clears).
- **UPI QR code:** Static image from Builder.io CDN — not a dynamic QR code.
- **UPI ID:** Static text "8788250223@ibl" — not dynamically generated.
- **SMS sending:** Only works if Twilio credentials are configured; otherwise returns "not_configured" status.

---

## 18. NON-NEGOTIABLE OLD UI/UX REQUIREMENTS

The following elements MUST be preserved when rebuilding the old frontend:

### Page Structure
- Single-page application with all homepage sections in one scroll (no separate route pages for services, tracking, etc.)
- Three routes only: `/` (homepage), `/admin` (admin dashboard), `*` (404 catch-all)
- Homepage sections in this exact order: emergency banner → header → hero → stats → booking tracker → services → how-it-works → worker interest → contact → footer
- Booking modal overlays the homepage (not a separate page)
- Admin dashboard has login screen → dashboard with tabs

### Navigation Structure
- Desktop header nav: Services, Track booking, How it works, Join our team, Contact (anchor links)
- Mobile menu: Same 5 links + "Book a service" button, vertical layout
- Footer: 2-column grid with 8 links (Services, Track booking, How it works, Join our team, Call us, Team login, Email us, WhatsApp)
- Admin tabs: Bookings, Worker interest, Service rates
- No dropdowns, no mega-menus

### Service Categories
- Exactly 8 categories with these exact IDs, titles, eyebrows, icons, and accent colors:
  1. Home cleaning (green, Sparkles)
  2. Repair & maintenance (blue, Wrench)
  3. Home appliance services (purple, Home)
  4. Home support (rose, UserRound)
  5. Delivery & assistance (orange, Truck)
  6. Safety & security (blue, ShieldCheck)
  7. Outdoor services (green, Leaf)
  8. Vehicle assistance (red, CarFront)

### Service Names
- All 44 service names must be preserved exactly as in `client/lib/services.ts`
- "Packers & movers" must display as "Quote on inspection" (null price)
- All other prices must display as "₹{price} onwards"

### Button Labels
- "Book a service" (header)
- "Book help now" (hero)
- "Call 84465 70223" (hero, contact)
- "See all services" (hero quick-pick)
- "Show all N categories" / "Show fewer categories" (services section)
- "View N more" / "Show less" (service card)
- "Book this category" (service card)
- "Track" (booking tracker)
- "Send my interest" (worker form)
- "Email the team" (contact)
- "Request booking" (booking modal)
- "Done" (booking success)
- "Sign in securely" (admin login)
- "View website" (admin header)
- "View proof" (admin booking)
- "Verify payment" (admin booking)
- "Decline offer" (admin booking)
- "Confirm booking" / "Sending SMS..." (admin booking)
- "Mark contacted" (admin worker)
- "Approve profile" (admin worker)
- "Decline" (admin worker)

### Forms
- Booking form: name, phone, address, service select, time select, date, notes, offer, negotiation note, payment preference (cash/upi), UPI screenshot
- Booking tracker form: booking ID, phone number
- Worker interest form: name, phone, area, skills, experience, message
- Admin login form: password
- Admin price edit: inline number input

### Color Palette
- Primary navy: `#092e5b`
- Primary yellow: `#f8bd18`
- Darker orange-yellow: `#e29b00`
- Hero dark navy: `#082f59`
- Footer dark navy: `#062746`
- All category accent colors (green, blue, purple, rose, orange, red)
- All status pill colors (pending orange, verified green, rejected red)
- All error/success/info background colors

### Typography
- Body font: DM Sans
- Heading font: Plus Jakarta Sans
- Section kicker: `text-[11px] font-black uppercase tracking-[0.2em]`
- Section title: `text-4xl font-black tracking-[-0.065em]` (scales to `sm:text-5xl`)
- Hero headline: `text-[clamp(2.8rem,6vw,5.6rem)] font-black`

### Card Design
- Service cards: 24px rounded, white bg, border `#dbe6ef`, shadow `0_10px_30px_rgba(20,58,91,.05)`, hover lift + shadow increase
- Booking tracker card: 26px rounded, `bg-[#f7fafc]`, border `#dbe6ef`
- Hero quick-pick card: 28px rounded, `bg-[#f6fbfe]`, shadow `0_25px_70px_rgba(0,0,0,.22)`
- Admin stat cards: 22px rounded, white bg, border `#dce8ef`, shadow `0_5px_20px_rgba(20,58,91,.04)`
- Booking modal: 28px rounded, white bg, `shadow-2xl`
- Worker form: 26px rounded, white bg, shadow `0_18px_50px_rgba(0,0,0,.15)`

### Layout
- Max-width: `max-w-7xl` (1280px)
- Horizontal padding: `px-5` (mobile) → `sm:px-8` → `lg:px-10`
- Section vertical padding: `py-16` → `lg:py-24`
- Grid columns: responsive (1-4 columns depending on screen size)
- Hero: 2-column grid on lg+

### Responsive Behavior
- Mobile breakpoint: 768px
- Mobile menu toggle replaces desktop nav
- Booking modal: bottom sheet on mobile, centered on sm+
- Forms: single column on mobile, 2-column grid on sm+
- Service cards: 1-col mobile → 2-col md → 3-col lg → 4-col xl
- Stats: 2-col mobile → 4-col sm

### User Flows
- Booking: Any "Book" trigger → modal → form → validation → success screen → Done
- Tracking: Enter ID + phone → search localStorage → display results
- Worker application: Fill form → validation → success message
- Admin: Login → dashboard → tabs → manage bookings/workers/prices
- Contact: Phone/email/WhatsApp links

### Data Storage
- Bookings in localStorage (`one-call-bookings`)
- Worker applications in localStorage (`one-call-worker-applications`)
- Service price overrides in localStorage (`one-call-service-prices`)
- Booking ID format: `OC-{6 digits}`
- Worker application ID format: `WK-{6 digits}`

### Validation Rules
- Phone: `/^[6-9]\d{9}$/` (10-digit Indian mobile, first digit 6-9)
- Required fields marked with `*`
- UPI screenshot required when UPI payment selected
- Offer amount must be > 0 if provided

### Error Messages
- "Please fill in all required details to request a booking."
- "Enter a valid 10-digit Indian mobile number."
- "UPI bookings require a payment screenshot for verification."
- "Enter a valid offer amount, or leave it blank to accept the starting price."
- "We couldn't find that booking. Check the booking ID and phone number and try again."
- "Please fill in your name, phone, area, and skills."
- "Use the demo admin password to continue."

### Contact Information
- Phone: 84465 70223 (`tel:+918446570223`)
- Email: onecallhomeservices08@gmail.com
- WhatsApp: https://wa.me/918446570223
- UPI ID: 8788250223@ibl
- Location: Nashik, Maharashtra, India

### Time Slots
- 9:00 AM – 12:00 PM
- 12:00 PM – 3:00 PM
- 3:00 PM – 6:00 PM
- 6:00 PM – 9:00 PM

### Admin Password
- Hardcoded: "admin123"

---

## 19. Migration Notes

### Parts of the Old Frontend That Can Be Preserved Directly
- **All visual/UI components:** Logo, service cards, hero section, stats, how-it-works, contact section, footer, booking modal, booking tracker, worker interest form, admin dashboard layout — these are pure UI and can be reused as-is.
- **All styling:** Tailwind classes, custom CSS classes in `global.css`, color palette, typography, spacing, breakpoints — all can be preserved.
- **All static content:** Section titles, descriptions, trust badges, how-it-works steps, benefits list, contact info, copyright text — all can be preserved.
- **All service data:** The 8 categories and 44 services in `client/lib/services.ts` can be preserved.
- **All form structures:** Field labels, placeholders, validation rules, error messages — all can be preserved.
- **All button labels and navigation structure:** Can be preserved.
- **The `cn()` utility, `formatPrice()`, `getServiceKey()` functions:** Can be preserved.
- **The `useIsMobile()` hook:** Can be preserved.
- **The `useToast` / `Toaster` / `Sonner` / `TooltipProvider` components:** Can be preserved (standard shadcn/ui).

### Parts Tightly Coupled to the Old Backend
- **Booking storage:** Currently uses `localStorage` with key `one-call-bookings`. A new backend would need to replace this with a real database.
- **Worker application storage:** Currently uses `localStorage` with key `one-call-worker-applications`. A new backend would need to replace this.
- **Service price overrides:** Currently uses `localStorage` with key `one-call-service-prices`. A new backend would need to replace this.
- **Booking ID generation:** Currently `OC-{last 6 digits of Date.now()}`. A new backend would likely use its own ID scheme.
- **Booking tracking:** Currently searches localStorage. A new backend would need an API endpoint to look up bookings by ID + phone.
- **Admin login:** Currently a hardcoded password "admin123" checked client-side. A new backend would need real authentication.
- **SMS sending:** Currently POST to `/api/notifications/booking-confirmed` using Twilio. A new backend would need its own SMS/notification system.
- **Booking confirmation:** Currently sets `bookingStatus` to "confirmed" and `paymentStatus` to "verified" in localStorage. A new backend would need to persist these state changes.

### API Calls That Would Need to Be Replaced
1. **POST /api/notifications/booking-confirmed** — Currently sends SMS via Twilio. A new backend would need its own notification endpoint. The request/response shape (`BookingConfirmationSmsRequest` / `BookingConfirmationSmsResponse` in `shared/api.ts`) would need to be updated.
2. **GET /api/ping** and **GET /api/demo** — Currently unused by the UI. Can be removed or replaced.
3. **Booking CRUD operations** — Currently all localStorage-based. Would need API endpoints for:
   - Creating a booking (POST)
   - Retrieving a booking by ID + phone (GET)
   - Updating booking status (PATCH/PUT)
   - Listing all bookings (GET, for admin)
4. **Worker application CRUD** — Would need API endpoints for:
   - Creating a worker application (POST)
   - Listing all applications (GET, for admin)
   - Updating worker status (PATCH/PUT)
5. **Service price management** — Would need API endpoints for:
   - Getting all service prices (GET)
   - Updating a service price (PATCH/PUT)
6. **Admin authentication** — Would need a real login endpoint (POST /api/auth/login or similar).

### UI Components That Should Remain Unchanged
- **Logo component** — Brand identity
- **ServiceCard component** — Core service browsing UI
- **BookingModal component** — Core booking flow
- **BookingTracker component** — Core tracking UI
- **WorkerInterest component** — Core worker application UI
- **Admin dashboard layout** — Stats, tabs, booking/worker/service management
- **All custom CSS classes** in `global.css` (`.nav-link`, `.footer-link`, `.section-kicker`, `.section-title`, `.stat`, `.field-label`, `.field-input`, `.admin-shell`, `.admin-stat`, `.tab-button`, `.tab-badge`, `.status-pill`, `.empty-panel`)
- **All color values** — The entire navy/yellow/gray palette
- **All typography** — DM Sans body, Plus Jakarta Sans headings
- **All spacing and layout** — max-w-7xl, px-5/8/10, py-16/24, grid columns

### Data That Should Come from the New Backend
- **Bookings:** All booking data (currently in localStorage)
- **Worker applications:** All worker data (currently in localStorage)
- **Service prices:** Price overrides (currently in localStorage); base prices could remain in code or move to backend
- **Admin authentication:** Real user credentials instead of hardcoded "admin123"
- **SMS notifications:** Real SMS provider integration instead of direct Twilio calls from the old backend
- **Booking status updates:** Confirmed/declined status changes should be persisted to the backend
- **Payment verification:** Payment status should be managed by the backend
- **SMS status:** Whether SMS was sent, failed, or not configured should come from the backend

### Potential Compatibility Issues
1. **localStorage dependency:** The entire app currently reads/writes localStorage directly. A new backend would require refactoring all data access to use API calls instead.
2. **Booking ID format:** The old format `OC-{6 digits}` is generated client-side. A new backend might use UUIDs or different formats. The tracking form and admin display would need to handle the new format.
3. **Phone number matching:** The old tracking logic does exact string matching after removing spaces. A new backend might normalize phone numbers differently.
4. **Admin password:** The hardcoded "admin123" is visible in client-side code. A new backend should use proper authentication.
5. **SMS response format:** The `BookingConfirmationSmsResponse` type has `status: "sent" | "not_configured" | "failed"`. A new backend might use different status values.
6. **Price override mechanism:** The old system uses `getServiceKey(category, name)` to generate keys like `"Home cleaning::House cleaning"`. A new backend might use different key formats.
7. **No real-time updates:** The old app has no WebSocket or polling. Bookings tracked by customers won't update in real-time if the admin changes status. A new backend might add real-time capabilities.
8. **No email system:** The old app has no email sending. A new backend might add email confirmations/receipts.
9. **No customer accounts:** The old app has no user accounts. A new backend might add authentication, which would change the booking tracking flow.
10. **Static content:** All text content is hardcoded in the React components. A new backend might want to make some content dynamic (e.g., service descriptions, pricing, contact info).

---

## 20. Final Summary

### Complete Page List
1. **Homepage** (`/`) — Landing page with all sections
2. **Admin Dashboard** (`/admin`) — Internal operations dashboard
3. **Not Found** (`*`) — 404 catch-all page

### Complete Feature List
1. Service browsing (8 categories, 44 services)
2. Service category filtering (tabs)
3. Service card expansion (show more/less)
4. Booking creation (modal form with validation)
5. Price negotiation (optional offer amount)
6. UPI payment with QR code and screenshot upload
7. Cash payment option
8. Booking tracking (by ID + phone)
9. Worker interest application (form)
10. Admin login (password-protected)
11. Admin booking management (confirm, decline, verify payment, view proof)
12. Admin worker management (mark contacted, approve, decline)
13. Admin service price editing (inline edit)
14. SMS notification on booking confirmation (via Twilio API)
15. Emergency banner
16. Hero section with trust badges
17. Stats display
18. How-it-works (3 steps)
19. Contact section (phone, email)
20. Footer with links
21. Mobile-responsive navigation
22. URL query param `?book=1` to auto-open booking modal

### Complete Service List
**8 categories, 44 services:**

1. **Home cleaning** (green): House cleaning (₹999), Deep cleaning (₹1,999), Bathroom cleaning (₹299), Kitchen cleaning (₹499), Sofa cleaning (₹499), Mattress cleaning (₹249), Carpet cleaning (₹499), Water tank cleaning (₹999)
2. **Repair & maintenance** (blue): Electrician visit (₹299), Plumber visit (₹299), Carpenter visit (₹299), Painter (per sq. ft.) (₹499), Handyman services (₹299), Furniture assembly (₹299)
3. **Home appliance services** (purple): AC service & repair (₹499), Refrigerator repair (₹299), Washing machine repair (₹299), Geyser repair (₹299), TV repair (₹299), Water purifier service (₹299), Computer / laptop repair (₹299), Mobile repair (₹249)
4. **Home support** (rose): Maid arrangement (₹999), Cook / home chef (₹999), Babysitter / child care (₹499), Elderly care (₹499), Pet care / dog walking (₹349)
5. **Delivery & assistance** (orange): Grocery delivery (₹99), Medicine delivery (₹99), Parcel pickup & drop (₹99), Document submission (₹99), Bill payment assistance (₹99)
6. **Safety & security** (blue): CCTV installation & repair (₹999), Lock & key service (₹299), Emergency home assistance (₹299)
7. **Outdoor services** (green): Gardening & plant care (₹499), Pest control (₹999), Packers & movers (Quote on inspection), Driver on call (₹499), Airport / railway station pickup & drop (₹1,999)
8. **Vehicle assistance** (red): Bike breakdown assistance (₹299), Car breakdown assistance (₹499), Battery jump start (₹299), Tyre puncture assistance (₹249)

### Complete Form List
1. **Booking Form** (BookingModal) — 11 fields (name, phone, address, service, time, date, notes, offer, negotiation note, payment method, UPI screenshot)
2. **Booking Tracker Form** (BookingTracker) — 2 fields (booking ID, phone)
3. **Worker Interest Form** (WorkerInterest) — 6 fields (name, phone, area, skills, experience, message)
4. **Admin Login Form** (Admin) — 1 field (password)
5. **Admin Price Edit** (Admin Services tab) — 1 inline field (price)

### Complete Component List
1. **App** (client/App.tsx) — Root component, routing, providers
2. **Index** (client/pages/Index.tsx) — Homepage
3. **Admin** (client/pages/Admin.tsx) — Admin dashboard
4. **NotFound** (client/pages/NotFound.tsx) — 404 page
5. **Logo** (inline in Index.tsx) — Brand logo
6. **ServiceCard** (inline in Index.tsx) — Category service card
7. **BookingModal** (inline in Index.tsx) — Booking form modal
8. **BookingTracker** (inline in Index.tsx) — Booking tracking section
9. **WorkerInterest** (inline in Index.tsx) — Worker application section
10. **Bookings** (inline in Admin.tsx) — Admin bookings list
11. **Workers** (inline in Admin.tsx) — Admin workers list
12. **Services** (inline in Admin.tsx) — Admin service price editor
13. **Toaster** (client/components/ui/toaster.tsx) — Toast container
14. **Sonner** (client/components/ui/sonner.tsx) — Sonner toast container
15. **TooltipProvider** (client/components/ui/tooltip.tsx) — Tooltip provider
16. **Toast** (client/components/ui/toast.tsx) — Toast primitive
17. **useToast** (client/hooks/use-toast.ts) — Toast state management
18. **useIsMobile** (client/hooks/use-mobile.tsx) — Mobile detection
19. **cn** (client/lib/utils.ts) — Class name utility
20. **formatPrice** (client/lib/services.ts) — Price formatting
21. **getServiceKey** (client/lib/services.ts) — Service key generation

### Most Important Visual Characteristics
1. **Navy and yellow color scheme** — `#092e5b` navy + `#f8bd18` yellow throughout
2. **Heavy rounded corners** — 22–28px on cards, 26px on sections, full-round on buttons
3. **Card-based layout** with white backgrounds, subtle borders, and soft shadows
4. **Uppercase section kickers** with letter tracking
5. **Bold, high-contrast typography** — Plus Jakarta Sans for headings, DM Sans for body
6. **Hover lift effects** on service cards (translate-y-1 + shadow increase + image zoom)
7. **Two-tone sections** — Dark blue hero, yellow contact, dark blue footer, light backgrounds elsewhere
8. **Consistent iconography** — Lucide React icons with colored circular backgrounds
9. **Form styling** — `field-label` + `field-input` custom classes with uppercase labels
10. **Status pills** — Rounded-full badges with color-coded statuses

### Most Important User Flows
1. **Booking flow:** Click any "Book" trigger → modal opens → fill form → validate → save to localStorage → success screen with booking ID
2. **Tracking flow:** Enter booking ID + phone → search localStorage → display booking details
3. **Worker application flow:** Fill form → validate → save to localStorage → success message
4. **Admin flow:** Login with "admin123" → view dashboard → manage bookings (confirm/decline/verify) → manage workers (approve/decline) → edit prices

### Biggest Frontend/Backend Dependencies
1. **SMS notification API** — `POST /api/notifications/booking-confirmed` (Twilio integration) — used only in admin "Confirm booking" action
2. **localStorage** — Used for all data persistence (bookings, workers, prices) — no other backend dependency
3. **Ping/Demo endpoints** — `GET /api/ping`, `GET /api/demo` — exist but not used by any UI component
4. **Twilio credentials** — `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_PHONE` — required for SMS functionality

---

## Verification Checklist

The following verification steps were performed against the source code:

- [x] **Inspected all relevant frontend source files:** `client/App.tsx`, `client/pages/Index.tsx`, `client/pages/Admin.tsx`, `client/pages/NotFound.tsx`, `client/lib/services.ts`, `client/lib/utils.ts`, `client/global.css`
- [x] **Inspected routing:** `client/App.tsx` — 3 routes (`/`, `/admin`, `*`)
- [x] **Inspected reusable components:** All inline components in Index.tsx and Admin.tsx, plus UI components in `client/components/ui/`
- [x] **Inspected CSS/theme files:** `client/global.css` (162 lines), `tailwind.config.ts` (102 lines)
- [x] **Inspected assets:** `public/favicon.ico`, `public/placeholder.svg`, `public/robots.txt`, Pexels image URLs in services.ts, Builder.io QR code URL in Index.tsx
- [x] **Inspected API calls:** `POST /api/notifications/booking-confirmed` in Admin.tsx, `GET /api/ping` and `GET /api/demo` in server/index.ts
- [x] **Inspected forms and validation:** BookingModal validation, BookingTracker search, WorkerInterest validation, Admin login
- [x] **Searched for hard-coded service names/content:** All 44 services in `client/lib/services.ts`, all text content in Index.tsx and Admin.tsx
- [x] **Searched for responsive styles:** Tailwind responsive prefixes (sm, md, lg, xl) throughout all components
- [x] **Searched for hidden/conditional UI:** Mobile menu, booking modal success state, UPI payment section, admin tabs, service card expansion, worker form success state, admin login screen
- [x] **Verified beyond homepage:** Admin page, 404 page, all components analyzed
