---
name: "Kairos Digital Collections"
description: "Dark-first, high-contrast operational design system for the Kairos Digital Collections loan collection office web application."
---

## Overview

Kairos Digital Collections is a desktop-first operational web application built for loan collection office staff. The design system prioritizes clarity, high legibility, and calm authority in extended work sessions. Surfaces are deep forest-slate neutrals (`#0F1412` and `#1A211E`) with crisp `1px` borders (`#2A342F`) and zero white or light backgrounds anywhere. Actions use deep emerald (`#1F6B4F`) paired with crisp white text, while interactive links, focus states, and key icons use bright mint (`#5CC49A`).

## Colors

All colors are calibrated for dark-mode-only operation with high foreground-to-background contrast. No white or light surface backgrounds are permitted anywhere in the interface.

- **Primary (`#1F6B4F`)**: Main action buttons and active navigation or toggle states, paired with `#FFFFFF` text.
- **Accent (`#5CC49A`)**: Interactive links, icons, highlighted text, and input focus outlines.
- **Surfaces**: Page ground is `#0F1412`; cards, sidebars, panels, popups, and bottom sheets use `#1A211E` with a `1px` `#2A342F` border; form inputs sit recessed at `#121815` with a `#5F6F67` border.
- **Neutral Controls**: Secondary buttons and chips use `#2A342F` with `#ECF1EE` text.
- **Semantic Status**: Soft, readable dark-mode status pairs — Success (`#5CC49A` on `#163026`), Warning (`#FFC46B` on `#2E2414`), and Error (`#FF8A80` on `#2D1A1A`).

```yaml
colors:
  primary: "#1F6B4F"
  on-primary: "#FFFFFF"
  primary-hover: "#26805F"
  accent: "#5CC49A"
  on-accent: "#002115"
  surface: "#0F1412"
  on-surface: "#ECF1EE"
  surface-container-low: "#121815"
  on-surface-container-low: "#ECF1EE"
  surface-container: "#1A211E"
  on-surface-container: "#ECF1EE"
  surface-container-high: "#2A342F"
  on-surface-container-high: "#ECF1EE"
  on-surface-variant: "#9DABA4"
  outline: "#5F6F67"
  outline-variant: "#2A342F"
  success-container: "#163026"
  on-success-container: "#5CC49A"
  warning-container: "#2E2414"
  on-warning-container: "#FFC46B"
  error-container: "#2D1A1A"
  on-error-container: "#FF8A80"
```

## Typography

**Inter** is used across all display, headline, body, and label roles for clean geometric precision, generous x-height, and crisp `tabular-nums` alignment on numeric codes and account figures. Sizes are tuned for large, high-contrast desktop readability.

```yaml
typography:
  headline-lg:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.015em
  title-lg:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0em
  body-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0em
  label-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0em
  label-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.01em
  body-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0em
```

## Layout & Spacing

Desktop-first centered and grid-aligned layouts built on a strict `4px` / `8px` spacing scale. Form cards and operational panels maintain generous internal padding (`32px`) and clear vertical rhythm (`20px`–`24px` between field groups) so every control is effortless to scan and click.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  card-padding: 32px
  section: 40px
  page-margin: 32px
```

## Elevation & Depth

Depth is conveyed through **low-contrast tonal layering and 1px hairline borders** rather than drop shadows or glassmorphism. Page ground (`#0F1412`), cards (`#1A211E` with `1px` `#2A342F` border), and recessed inputs (`#121815` with `1px` `#5F6F67` border) establish three clear planes without visual noise.

## Shapes

Consistent `12px` rounded corners across cards, inputs, buttons, and status banners create a cohesive, modern operational feel.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and immediate (`150ms` ease-out for hover, focus outlines, and state toggles). No decorative animations or looping pulses.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone**: Direct, calm, and operational. No marketing fluff or buzzwords.
- **Capitalisation**: Sentence case for labels, hints, and error messages (`Office staff sign in`, `Enter the code from your authenticator app`).
- **Action Labels**: Specific verb phrases (`Sign in`).
- **Error Copy**: Clear, factual statements that tell staff what happened and what to do next (`Wrong password. 2 tries left.`, `Account locked. Contact an administrator.`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Alert** → `@components/alert.html` — `alert-info`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
