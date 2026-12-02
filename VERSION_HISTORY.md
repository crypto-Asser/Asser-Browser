# Asser Version History

## 0.1.1 — Tabs, navigation, and search history

This release adds persistent tabs that keep each page and AI conversation separate, a working new-tab button, Back/Forward/Reload controls for the embedded page, and local Search History with clear-history support. The home page keeps the center clean by showing only the Google-style search field.

## 0.1.0 — Initial Intel MVP

- Independent Electron desktop app named Asser.
- Intel x64 macOS packaging target.
- Embedded web browsing with Google search normalization.
- Local encrypted OpenAI API-key storage through Electron `safeStorage`.
- AI page-context requests are sent from the Electron main process.
- Circular Asser logo with transparent corners.
- Google/Chrome-style home search and full-page embedded browsing layout.
- Integrated Ask Asser side panel.
- Remote UI config backend with an allowlisted data-only configuration.
- Electron updater wiring for a generic HTTPS update feed.

## Release policy

Source code is kept in this repository. Release `.zip` and `.dmg` assets should be attached to GitHub Releases, not committed to Git, because macOS application bundles are large. Signed and notarized releases require the maintainer's Apple Developer credentials stored as GitHub Actions secrets.

## Attribution

The repository maintainer remains the only project contributor. No external agent account is added to the repository, and no API key or signing credential is stored in source control.
