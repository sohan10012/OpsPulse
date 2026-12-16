---
version: alpha
name: OpsPulse Design System
description: Dark-mode-first cloud incident and service monitoring design system inspired by Grafana, Linear, and Vercel.
---

# OpsPulse Design System

OpsPulse uses a high-contrast, dark-mode-first visual language tailored for SREs and platform engineers. Deep navy-charcoal surfaces minimize eye strain during incident response, while a single emerald-teal primary accent guides interactive focus and semantic status colors communicate service health unambiguously.

## Colors

```yaml
colors:
  background: "#0B0F17"
  surface: "#111827"
  surfaceElevated: "#161E2E"
  surfaceHover: "#1C2538"
  border: "#1F2937"
  borderStrong: "#334155"
  textPrimary: "#F8FAFC"
  textSecondary: "#94A3B8"
  textMuted: "#64748B"
  primary: "#10B981"
  primaryHover: "#059669"
  primarySubtle: "#064E3B"
  statusOperational: "#22C55E"
  statusDegraded: "#F59E0B"
  statusDown: "#EF4444"
  statusPaused: "#64748B"
```

## Typography

Inter is used for all UI labels, headings, and prose, paired with JetBrains Mono for latencies, HTTP status codes, timestamps, endpoints, and IDs.

```yaml
typography:
  h1:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.02em
  h2:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.015em
  h3:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: -0.01em
  body:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.4
  mono:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
```

## Spacing & Radius

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
rounded:
  sm: 4px
  md: 6px
  lg: 8px
  full: 9999px
```
