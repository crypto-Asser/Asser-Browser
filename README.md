# Asser Browser

Asser Browser is an independent, Intel-ready desktop workspace inspired by the idea of an AI-assisted browser. It is not ChatGPT Atlas and does not reuse OpenAI binaries, private frameworks, signatures, or internal assets.

The project now includes an Electron desktop shell. In the desktop build, web pages are loaded inside Asser Browser with Electron webviews instead of being sent to another browser. Typing a domain opens that site; typing ordinary words turns them into a Google search. The Settings panel stores the user’s OpenAI API key locally through Electron `safeStorage`, and prompts are sent directly from the main process to the official OpenAI API. The key is never exposed to the renderer and is not embedded in the project.

## Web Preview

```bash
npm install
npm run dev -- --port 3000
```

The web Preview demonstrates the interface. Browser embedding and encrypted key storage are enabled in the desktop shell.

## Desktop development

Run the Vite server first, then launch Electron in another terminal:

```bash
npm run dev -- --port 3000
npm run desktop
```

## macOS Intel package

Build the production renderer, then run the packaging command on a macOS build environment:

```bash
npm run desktop:dist
```

The configured x64 target creates an Intel `.dmg` and `.zip` package. Signing and notarization require the builder’s own Apple Developer credentials; none are embedded here.

## Remote UI and application updates

Asser now includes `backend/server.cjs`, a small HTTPS-ready service for two update channels. `GET /api/ui-config` returns allowlisted UI data such as the headline, search placeholder, accent color, and assistant visibility. The desktop app reads this data through its secure preload bridge; it never executes JavaScript received from the backend. Protect `PUT /api/ui-config` and `PUT /api/latest` with `ASSER_ADMIN_TOKEN`.

Run the backend locally with:

```bash
ASSER_ADMIN_TOKEN="change-me" npm run backend
```

Set `ASSER_BACKEND_URL` to the deployed HTTPS URL when building Asser. The Electron shell is configured for `electron-updater` and checks the generic `/updates/` feed. Publish the generated `latest-mac.yml` and Intel `.zip` asset into `backend/updates/`, then update `backend/data/latest.json`. Automatic installation on macOS requires an Apple Developer-signed and notarized build; unsigned test builds can still use the Remote UI channel and manual downloads.
