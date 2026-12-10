# Whisper Room: Theming

*Phase 3: Design · 10 December 2026*

## Decision

The UI supports switchable visual themes.

| Theme | Status |
| :--- | :--- |
| Claymorphism | First, ships with the MVP (default) |
| Neumorphism | Later |
| Glassmorphism | Later |

Adding a theme must not require changing components.

## How it works

1. **Semantic tokens.** Components use role based tokens only (`--surface-card`, `--shadow-raised`, `--shadow-pressed`, `--radius-card`, `--color-accent`, `--backdrop`), never raw colours, shadows or radii.
2. **One file per theme.** Each theme sets every token on `[data-theme="<name>"]`. Switching theme changes one attribute on `<html>`: no reload, no re-render.
3. **Tailwind maps to tokens.** Classes such as `bg-surface-card`, `shadow-raised` and `rounded-card` read the CSS variables.
4. **Theme decorations.** Extras that are more than values (clay blobs and 3D clay objects, a glass background gradient) are optional components each theme registers for fixed slots: page background, hero object, status art. A theme without one renders nothing.
5. **Motion tokens.** Hover, press and transition effects come from tokens, so each theme keeps its own feel (clay lifts and squashes, neu sinks in).
6. **Theme choice** is a small switcher that sets `data-theme`; the choice may be remembered in `localStorage`. It is a display preference, not chat data.

## Token groups

| Group | Examples |
| :--- | :--- |
| Surfaces | `--surface-page`, `--surface-card`, `--surface-sunken`, `--surface-accent` |
| Text | `--text-primary`, `--text-secondary`, `--text-on-accent`, `--text-disabled` |
| Colour roles | `--color-accent`, `--color-danger`, `--color-online`, `--color-offline`, `--focus-ring` |
| Depth | `--shadow-raised`, `--shadow-hover`, `--shadow-pressed`, `--shadow-sunken`, `--backdrop` |
| Shape | `--radius-card`, `--radius-control`, `--radius-bubble`, `--radius-pill` |
| Type | `--font-body`, `--font-heading`, `--weight-heading` |
| Motion | `--motion-hover-lift`, `--motion-press-scale`, `--motion-duration`, `--motion-easing` |

## Rules for every theme

* Defines every token (checked by a TypeScript list of token names).
* Meets WCAG AA contrast and has a visible focus ring.
* Passes a screenshot test of every screen.
