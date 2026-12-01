# Design System: Cigar Lounge Inventory & POS (雪茄吧进销存系统)

## 1. Visual Theme & Atmosphere
A quiet, architectural luxury cigar lounge management system ("Daily App Balanced" density 6, "Offset Asymmetric" variance 4, "Fluid CSS" motion 5). The atmosphere evokes a private cedarwood humidor and brass-trimmed tasting room: deep roasted espresso surfaces, warm ivory typography, and burnished amber-brass accents without neon glows or visual clutter.

## 2. Color Palette & Roles
- **Espresso Obsidian** (#110E0C) — Primary canvas background
- **Humidor Cedar** (#1B1613) — Elevated card, sidebar, and drawer surface
- **Mahogany Slate** (#251E1A) — Interactive row hover, input fill, and secondary surface
- **Warm Ivory** (#F5EFE6) — Primary text, headings, and active labels
- **Tobacco Ash** (#A3988C) — Secondary metadata, helper text, and table headers
- **Burnished Brass** (#C9975B) — Single primary accent for primary CTAs, active tabs, and focus rings
- **Hairline Brass** (rgba(201, 151, 91, 0.16)) — 1px structural borders and dividers
- **Sage Leaf** (#5E9E76) — In-stock status, cash/member settlement success
- **Aged Amber** (#D49B4B) — Low-stock humidor warning, member tab (挂账) indicator
- **Crimson Wax** (#C45C5C) — Out-of-stock alert, destructive action, overdue credit

## 3. Typography Rules
- **Display:** Geist — Track-tight (`-0.02em`), weight-driven hierarchy (`600`/`700`), no decorative serifs in operational POS/ERP views
- **Body:** Geist — Relaxed leading (`1.5`), clear Chinese + English legibility
- **Mono:** JetBrains Mono — Mandatory `tabular-nums` for all prices, discounts, stock quantities, ring gauges, and member balances
- **Banned:** Inter, generic system serifs, pure `#000000` black

## 4. Component Stylings
- **Buttons:** Flat tactile surface, `8px` radius, subtle `-1px` active press. Primary CTA uses Burnished Brass (#C9975B) with Espresso Obsidian (#110E0C) text; secondary actions use Mahogany Slate (#251E1A) with Hairline Brass border.
- **Cards & Tables:** `8px`–`12px` radius, `1px` Hairline Brass border, no heavy drop shadows or neon glows. High-density inventory tables use clean horizontal hairline dividers.
- **Inputs & Selectors:** Label above field, Mahogany Slate (#251E1A) fill, Hairline Brass border, `44px` minimum touch target on mobile.
- **Badges & Pills:** Subtle tinted backgrounds (12% opacity) with crisp 1px border for payment modes (现金结账 / 会员扣款 / 会员挂账 / 赠送) and stock status.

## 5. Layout & Responsive Principles
- **Web Desktop:** Left fixed navigation rail (`240px`) + fluid main workspace (`max-width: 1440px`). POS Cashier uses a split 65% catalog / 35% order & settlement drawer layout.
- **Mobile (< 768px):** Single-column layout, bottom navigation bar with 4 core tabs (收银台 / 库存 / 入库 / 会员), `44px+` touch targets, sticky bottom checkout summary bar, zero horizontal scroll.

## 6. Anti-Patterns (Never Do)
- No emojis anywhere in UI chrome
- No pure black (`#000000`) or neon purple/blue gradients
- No overlapping text or floating clutter
- No fabricated fake uptime/SLA metrics
