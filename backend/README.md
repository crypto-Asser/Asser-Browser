# Asser Update Backend

This small Node service provides two safe update channels:

- `GET /api/ui-config` returns allowlisted Remote UI values consumed by the app.
- `PUT /api/ui-config` updates those values when the caller sends `Authorization: Bearer $ASSER_ADMIN_TOKEN`.
- `GET /api/latest` returns the latest desktop release manifest.
- `PUT /api/latest` updates the release manifest with the same admin token.
- `/updates/*` serves signed Electron update assets such as `latest-mac.yml` and the `.zip` artifact.

Run locally:

```bash
ASSER_ADMIN_TOKEN="change-me" npm run backend
```

The production backend must use HTTPS. Never put `ASSER_ADMIN_TOKEN` in the desktop app or in the renderer.
Remote UI changes are data-only; the app never executes JavaScript received from the backend.
