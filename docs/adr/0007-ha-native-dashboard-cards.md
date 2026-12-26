---
status: accepted
---

# Keep bundled dashboard cards Home Assistant native

Bundled Unraid dashboard cards must follow Home Assistant frontend design guidelines.
Each card wraps its content in `ha-card`, uses Home Assistant theme CSS variables, fits the 12-column Sections grid, and exposes persistent options through `ha-form`.
Cards keep persistent preferences in Home Assistant card configuration rather than browser `localStorage`.
Bundled cards do not ship custom color themes, Panel-only navigation shells, uploaded server case or banner images, or entity-registry mutations.

Community cards such as SpaceinvaderOne's mobile dashboard show strong demand for richer Unraid controls, search, sorting, protection, and health summaries.
However, bundling a standalone mobile-app skin inside the integration would fight the user's Home Assistant theme, break Sections layout composability, and inflate the frontend bundle.
Keeping bundled cards native gives users a consistent Home Assistant experience while companion Marketplace cards remain free to offer opinionated full-screen skins.

## Considered options

- Ship selectable card themes and a Panel-only mobile shell inside the integration. We rejected this option because Home Assistant custom card guidelines expect cards to inherit the active theme and work inside Sections views.
- Store persistent user preferences such as pinned items or icon toggles in browser `localStorage`. We rejected this option because browser-local state does not sync between desktop browsers and the Home Assistant Companion App.
- Allow cards to enable disabled Home Assistant entities directly from the dashboard UI. We rejected this option because entity lifecycle belongs in Home Assistant device settings, not inside dashboard views.

## Consequences

New card features must inherit Home Assistant theme tokens and work across Sections column widths.
Every persistent card option must appear in the visual `ha-form` editor or fail cleanly to YAML if unsupported.
Users who want custom visual skins, case artwork, or Panel-only mobile navigation can install a third-party Marketplace card alongside this integration.

## Related files

- [card theme tokens](../../frontend/src/styles.ts)
- [base dashboard card](../../frontend/src/dashboard-cards-base.ts)
- [card visual editor](../../frontend/src/dashboard-cards-editor.ts)
- [unified dashboard card](../../frontend/src/dashboard-card.ts)
