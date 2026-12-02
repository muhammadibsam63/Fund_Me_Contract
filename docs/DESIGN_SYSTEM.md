# Design system

FundFlow is styled as a financial product, not a generic crypto dashboard: generous white space, a restrained
blue palette, clear typographic hierarchy and quiet motion. Purple, neon, rainbow gradients and glow effects are
specifically excluded.

---

## 1. Colour tokens

Colours are CSS variables on `:root` / `.dark`, exposed to Tailwind as `rgb(var(--token) / <alpha-value>)`.
Themes therefore swap one variable block rather than duplicating every utility class.

### Light (default)

| Token | Hex | Usage |
| --- | --- | --- |
| `bg` | `#FFFFFF` | Page background |
| `surface` | `#FFFFFF` | Cards, menus, inputs |
| `subtle` | `#F0F7FF` | Section bands, secondary panels |
| `border` | `#E2E8F0` | Card and table borders |
| `text` | `#172554` | Headings and primary copy |
| `muted` | `#64748B` | Labels, descriptions, metadata |
| `primary` | `#2563EB` | Buttons, links, progress, active nav |
| `primary-hover` | `#1D4ED8` | Hover state |
| `primary-soft` | `#DBEAFE` | Tinted badges and panels |
| `on-primary` | `#FFFFFF` | Text on blue |
| `success` | `#059669` | Verified states |
| `warning` | `#B45309` | Wrong network, minimum warnings |
| `danger` | `#DC2626` | Reverts and errors |

### Dark

| Token | Hex |
| --- | --- |
| `bg` | `#0B1220` |
| `surface` | `#111C30` |
| `subtle` | `#0E1829` |
| `border` | `#253550` |
| `text` | `#F8FAFC` |
| `muted` | `#94A3B8` |
| `primary` | `#60A5FA` |
| `primary-hover` | `#93C5FD` |
| `primary-soft` | `#172A46` |
| `on-primary` | `#0B1220` |

Dark mode is designed, not inverted: elevated cards use `#111C30` on a `#0B1220` page, borders stay visible at
`#253550`, and the primary blue lightens to `#60A5FA` with navy text on filled buttons for contrast.

Preference is stored under `fundflow-theme`; a tiny inline script in `index.html` applies it before first paint
so there is no flash. Light is the default and the UI does not follow the OS setting unless the user chooses dark.

---

## 2. Typography

- **Interface:** Inter (400/500/600/700/800), loaded from Google Fonts with `display=swap`.
- **Monospace:** JetBrains Mono for addresses, hashes, function signatures and code.
- **Numerals:** `tabular-nums` on every metric so values do not shift while refreshing.
- **Scale:** hero 40–56 px, page title 30 px, section title 26–28 px, card title 16 px, body 14 px, metadata
  11–12 px.
- **Tracking:** tight (`-0.02em`) on headings, wide (`0.16em`) uppercase eyebrows.

---

## 3. Shape, depth and spacing

- Radius: 12 px controls, 16 px cards, 24 px CTA panel, full for pills.
- Borders: 1 px `border` on every card; shadows are subtle (`0 1px 2px`, plus a wide low-opacity blur) and never
  glow.
- Section rhythm: 40–80 px vertical spacing; page gutters 20/24/32 px through `.container-page`.
- Grids: 4-up stat rows, 2-up detail panels, single column below 640 px.

---

## 4. Components

| Class / component | Notes |
| --- | --- |
| `.btn-primary` | Blue fill, white text (navy in dark), 40–48 px heights |
| `.btn-secondary` | Surface fill with border, used for navigation and secondary actions |
| `.btn-ghost` | Text-only, menus and dismissals |
| `.card` | `rounded-2xl border bg-surface shadow-card` |
| `.input` | 1 px border, blue focus ring at 20 % opacity |
| `.badge` | Pill with dot, used for network and status |
| `.table-head` / `.table-row` | Uppercase headers, hover tint, tabular figures |
| `StatCard` | Label + icon, large value, contextual hint, optional accent |
| `ProgressBar` | 10 px track with `role="progressbar"` and numeric ARIA value |
| `Alert` | info / success / warning / error tones with matching icon |
| `EmptyState` | Icon, title, description, optional action |
| `TableSkeleton` | Pulsing rows while chain reads resolve |
| `DeploymentNotice` | Documents the missing deployment instead of faking data |

---

## 5. Motion

Framer Motion is limited to:

- hero entrance (14 px rise, 450 ms),
- section reveal on scroll (16 px rise, once),
- transaction status transitions (8 px fade).

The global stylesheet disables animation and smooth scrolling under `prefers-reduced-motion: reduce`.

---

## 6. Accessibility

- Semantic landmarks: `header`, `nav`, `main`, `footer`; skip link to `#main-content`.
- Every icon-only button has an `aria-label`; decorative icons are `aria-hidden`.
- Inputs have visible labels, `aria-describedby` hints and `aria-invalid` on range errors.
- Focus is always visible via a 3 px blue ring; the ring respects the active theme.
- Status changes (transaction pending/success/error) use live regions through the `Alert` role.
- Colour is never the only signal: network problems pair amber with text, errors pair red with an icon and copy.

---

## 7. Responsive behaviour

| Breakpoint | Changes |
| --- | --- |
| `< 640 px` | Single-column stacks, hamburger navigation, condensed wallet chip, tables scroll horizontally |
| `640–1024 px` | Two-column stat grids, stacked detail panels |
| `≥ 1024 px` | Full navigation, two-column hero and form layouts, four-column metrics |

Tables keep a minimum width and scroll inside their card so no column is silently dropped; the transaction hash
and Etherscan link remain reachable on mobile.

---

## 8. Content rules

- Numbers always carry a unit (`ETH`, `USD`) and a source hint (live price, lifetime events, current round).
- No “success” message is shown before a receipt with `status === 1`.
- Missing on-chain data is labelled “Unavailable” or replaced by a deployment panel — never by sample values.
- Copy is short and operational: what happened, what it means, what to do next.
