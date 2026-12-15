---
version: alpha
name: PresensiKu Horizon (myITS × shadcn Bootstrap 5)
description: Clean monochrome SaaS console inspired by myITS Academics and shadcn/ui, engineered natively on Bootstrap 5.3 with Light/Dark theme and 7 accent colors.
colors:
  primary: "#0ea5e9"
  primary-soft: "#e0f2fe"
  ink: "#09090b"
  muted-text: "#64748b"
  surface: "#ffffff"
  background: "#f8fafc"
  border: "#e4e4e7"
  dark-surface: "#111827"
  dark-background: "#09090b"
  dark-border: "#27272a"
  success: "#16a34a"
  warning: "#d97706"
  danger: "#dc2626"
typography:
  headline-lg:
    fontFamily: "Plus Jakarta Sans, Inter, sans-serif"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: -0.025em
  body-md:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.55
  label-sm:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.3
rounded:
  sm: 6px
  md: 10px
  lg: 14px
  full: 9999px
spacing:
  sm: 8px
  md: 16px
  lg: 24px
components:
  sidebar-pill-active:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    padding: 10px
  card-clean:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: 20px
---

# PresensiKu Design System

## Overview
Visual language combines the airy sidebar clarity of **myITS Academics** (soft accent active pill, clear section groups, mini-map attendance card popover, Personalisasi appearance panel) with crisp **shadcn/ui** cards (`1px` subtle Zinc border, zero heavy drop shadows) built strictly on **Bootstrap 5.3**.

## Colors
- Light theme surfaces default to `#f8fafc` canvas + `#ffffff` elevated cards with `#e4e4e7` borders.
- Dark theme adapts cleanly via `[data-bs-theme="dark"]` with `#09090b` canvas, `#111827` cards, and `#27272a` borders.
- Users can dynamically switch between 7 accent hues (`blue`, `zinc`, `violet`, `rose`, `amber`, `emerald`, `teal`) persisted in `localStorage`.

## Typography
- Clean geometric sans (`Inter` / system UI) with crisp tabular numerals (`font-variant-numeric: tabular-nums`) on live clocks, durations, coordinates, and distances.

## Layout
- Desktop (`>= 992px`): Sticky left sidebar (`256px`) + full-width `container-fluid` content workspace (`width: 100%` right to left, no awkward narrow center cap).
- Mobile & Tablet (`< 992px`): Native Bootstrap 5 `offcanvas-start` slide-over drawer toggled from topbar hamburger button; zero horizontal overflow across viewports.

## Elevation & Depth
- Flat structural hierarchy driven by hairline borders (`1px solid var(--pk-border)`) and subtle hover lifts on interactive cards.

## Shapes
- Generous modern card radii (`14px`) matching `mia.its.ac.id`, paired with `8px–10px` form inputs, map containers, and modal popovers.

## Components
- **Attendance Record Detail Card / Popover**: Displays Recorder, Date/Time, Method + Coordinates, Interactive OpenStreetMap Leaflet Mini-Map, IP Address, User Agent, and Suspicious GPS flag.
- **OpenStreetMap Location Card**: Live GPS status pill, radius circle (`WFO`), user marker, and explicit **"Ambil Ulang Lokasi"** refresh button.

## Do's and Don'ts
- **Do** strictly enforce mandatory GPS location availability before enabling Clock-In/Out for all roles including Admin.
- **Do** respect Bootstrap 5 grid & utilities without jQuery or SB Admin 2 Bootstrap 4 patterns.
- **Don't** cap main desktop workspace at a cramped max-width; keep KPI grids and monitoring tables fluid across wide screens.
