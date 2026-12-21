# Last Day: visual theme

Every diagram, gallery image, thumbnail, title card and end card uses these values. They are the app's own: Atlassian Design System tokens as
used in the handover map ([map.css](../app/static/handover-map/map.css)) and UI Kit. The app follows Jira's light and dark themes; pictures use light.

| Use | Hex | Token |
|---|---|---|
| Background | `#FFFFFF` | elevation.surface |
| Text, arrows | `#292A2E` | color.text |
| Secondary text | `#505258` | color.text.subtle |
| Main blue: buttons, active step, new owners | `#1868DB` | background.accent.blue.bolder |
| Ribbon: things on the move | `#CFE1FD` | background.accent.blue.subtler |
| Light blue: a person acts | `#E9F2FE` | background.selected |
| Neutral: borders, manual checks | `#DDDEE1` | background.accent.gray.subtler |
| Leaver, system dots | `#44546F` | background.neutral.bold |
| Done | `#BAF3DB` with `#1F845A` | background.accent.green |
| Needs a new owner (only for that) | `#FEDEC8` with `#C25100` | background.accent.orange |
| Not changed, failed (only for that) | `#FFD5D2` with `#C9372C` | background.accent.red |

- **Font:** `"Atlassian Sans", ui-sans-serif, -apple-system, "Segoe UI", sans-serif`. In Mermaid: `Atlassian Sans, Segoe UI, Helvetica Neue, Arial`, because Mermaid drops font lists
  that contain a hyphen. Weights 400 and 600, plus 700 for headings.
- **Corners:** 6 px on boxes and picture frames. Circles only for people.
- **Shape:** the handover ribbon, one leaver on the left flowing to the new owners on the right.
- **Do:** white background, one blue, thin neutral borders, sentence case, real screens unretouched except for hidden names.
- **Don't:** dark or gradient backgrounds, purple, drop shadows, tilted screenshots, a second typeface, colour without a meaning above.

**Rebuild everything:** `python3 submission/theme/render.py` (Google Chrome and mermaid-cli 11). It writes the theme into the Mermaid blocks in
README.md, SPEC.md and USAGE-E2E.md, then renders `diagrams/`, `devpost/` and `film-cards/`.
