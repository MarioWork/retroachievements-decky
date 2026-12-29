# Development notes

[← Back to the README](../README.md)

## Setup

Requires **Node 22+**. Docker is not needed at all. Python 3.11 (plus `pip install ruff pytest`) is
only needed to run the backend's lint and tests — the plugin itself is standard-library only, so
there is nothing to install on the Deck.

```bash
yarn install       # Yarn 4
yarn dev           # browser dev harness
yarn test          # frontend unit tests
yarn test:py       # backend tests
yarn build         # produces dist/index.js
yarn check         # everything: types, lint, format, both test suites, build
```

> Yarn 4 is vendored: `.yarn/releases/yarn-4.18.0.cjs` is committed and `.yarnrc.yml` points
> `yarnPath` at it, so any `yarn` on your PATH (even Yarn 1) hands off to the right version. No
> corepack needed — which matters on Windows, where `corepack enable` needs an elevated shell to
> write into the Node install directory.
>
> `.yarnrc.yml` also sets `nodeLinker: node-modules`. Yarn's default PnP linker breaks rollup, vite
> and pyright, all of which resolve modules by walking `node_modules` on disk.

### The dev harness

`yarn dev` starts Vite and renders the **real** views, hooks, parsers and components in your
browser against your real RetroAchievements data. `vite.config.ts` aliases `@decky/ui` and
`@decky/api` to stand-ins under `src/dev/mocks/`, and proxies `/API/*` to retroachievements.org so
the browser's CORS check does not apply. No shipping file contains an `if (dev)` branch.

It covers layout, data fetching, parsing, and the loading / error / empty / loaded states. It
**cannot** cover exact Steam styling, gamepad focus order, Steam's CSP behaviour for remote
images, or `main.py` itself. Those are Deck-only — see the deploy step.

### Tests and checks

| Concern            | Tool                   | Command             |
| ------------------ | ---------------------- | ------------------- |
| TS types           | `tsc --noEmit`, strict | `yarn typecheck`    |
| TS lint            | ESLint, type-aware     | `yarn lint`         |
| Formatting         | Prettier               | `yarn format:check` |
| **Frontend tests** | **Vitest**             | `yarn test`         |
| **Python types**   | **pyright** (via npm)  | `yarn typecheck:py` |
| **Python lint**    | **ruff**               | `yarn lint:py`      |
| **Python format**  | **ruff format**        | `yarn format:py`    |
| **Python tests**   | **pytest**             | `yarn test:py`      |

`yarn check` runs all of them, and the same set runs in GitHub Actions
(`.github/workflows/ci.yml`).

The Python tools need Python 3.11 on your PATH plus `pip install ruff pytest`. pyright is the
exception — it ships its own stdlib stubs and type-checks the backend with no interpreter at all.

**Frontend tests (100)** live beside the code as `src/services/*.test.ts` and cover the parsing
layer — where the real risk is. RA's API is inconsistent about casing and about whether numbers
arrive as `34` or `"34"`, and the per-game endpoint returns achievements as an object keyed by id.
The suite pins down the unlocked-vs-locked determination (driven by the presence of `DateEarned`),
hardcore vs softcore, unlocked-first sorting, the `{ok, data|error}` envelope unwrapping, error-kind
mapping, and in-flight request de-duplication.

**Backend tests (73, 1 skipped on Windows)** are pytest under `tests/`, covering the disk cache's TTL and corruption
handling, the settings store's 0600 permissions and its guarantee that the API key never leaves the
backend, and the client's caching, auth-error mapping and parameter clamping.

## Deploying to your Deck

One-time SSH setup, in Desktop Mode on the Deck:

```bash
passwd                            # set a password for the deck user if you have not
sudo systemctl enable --now sshd
ip addr show | grep 'inet '       # note the LAN IP
```

Then, on your machine:

```bash
cp deploy.env.example deploy.env  # put your Deck's IP in it
./scripts/deploy.ps1              # Windows
./scripts/deploy.sh               # Git Bash / WSL / Linux
```

The script builds, copies only what Decky loads (`dist/`, `main.py`, `py_modules/`, the manifests)
and restarts `plugin_loader`. The restart prompts for your Deck password.

## Building the zip yourself

```bash
yarn install && yarn build
mkdir -p out/retroachievements
cp -r dist main.py py_modules plugin.json package.json LICENSE README.md out/retroachievements/
cd out && zip -r ../retroachievements.zip retroachievements
```

The archive must contain a **single top-level folder** holding `plugin.json`, `dist/`, `main.py`
and `py_modules/`. That folder becomes the install directory under `~/homebrew/plugins/`; the name
shown in Decky comes from `plugin.json`, not from the folder.

To place it by hand instead, copy that folder to `~/homebrew/plugins/` on the Deck and restart the
loader:

```bash
sudo systemctl restart plugin_loader
```

## Architecture

```
main.py                RPC adapter -- lifecycle + one 2-line method per route. No logic.
py_modules/ra/         the backend proper: settings, cache, http, client
    │
    │  {ok, data|error} envelope over Decky's Unix-socket RPC
    ▼
src/services/          callable() bindings, parsers, media URLs   (no React)
src/hooks/             loading/error state as a discriminated union
src/views/             one screen each
src/components/        presentational only
```

Dependencies flow one way. Components never fetch, views never build request params, services never
import React.

**The backend is deliberately thin.** In order of how much it actually justifies itself:

1. **Unlock notifications.** A plugin's React content mounts only when it is the _active_ plugin
   and either the panel is open or it sets `alwaysRender`, so a timer inside a component dies as
   soon as you back out. A timer in the `definePlugin` closure would survive that, since Decky
   calls each plugin's default export once at loader startup — so this is a strong preference, not
   an absolute. The backend wins because its process outlives a SharedJSContext reload, and the
   seen-unlock set persists to disk without a second storage mechanism.
2. **The HTTP call and disk cache.** Injecting `y=<key>` server-side sidesteps CORS and keeps the
   key out of the browser context; the cache survives a Steam restart, and serves stale data with
   its age when RetroAchievements is unreachable.
3. **Credential storage** at `DECKY_PLUGIN_SETTINGS_DIR/settings.json`, `chmod 0600`.
   `get_settings()` returns `{username, has_key}` and never the key.

> **On that last point, stated accurately:** `0600` does _not_ protect the key from other Decky
> plugins. Decky setuids every plugin to the same host user unless it carries the `root` flag, so
> another plugin can read this file exactly as it could read `localStorage`. The narrower benefit
> is that the key never enters Steam's SharedJSContext, and so is not exposed via CEF remote
> debugging — which Decky serves over the network on port 8081 while developer mode is on.
>
> An earlier version of this README claimed the file was protected from other plugins. That was
> wrong.

Everything else — parsing, validation, normalisation, sorting, all typing — is TypeScript. That is
why the dev harness is worth having: it exercises the real logic instead of a reimplementation.
`py_modules/ra/` never imports `decky` (the logger and directories are injected by `main.py`), which
is what makes the backend unit-testable in CI with no Decky runtime present.

### How authentication works

There is no login. The RetroAchievements Web API is not session-based; every request carries two
independent query parameters:

- `y=<web api key>` — identifies you as an API consumer
- `u=<username>` — selects whose data is being read

So "the logged-in user" is just the username you enter once. `API_GetGameInfoAndUserProgress`
returns every achievement for a game, with `DateEarned` present only on the ones that user has
unlocked — that field is what drives the unlocked-vs-locked rendering.

## Troubleshooting

- **Logs:** `~/homebrew/logs/retroachievements/` on the Deck.
- **Frontend debugging:** the CEF debugger at `http://<deck-ip>:8081` (Decky developer mode on).
- **"Check your username and API key"** means RetroAchievements rejected the credentials — the key
  is wrong, or it was regenerated. Re-enter it from Account settings.
- **"Could not reach RetroAchievements"** carries the backend's own wording in brackets, which is
  what tells the causes apart: a timeout, a DNS failure, an RA outage, or
  `certificate verify failed: unable to get local issuer certificate`. The last one is a trust-store
  problem, not a network one — Decky runs plugin backends under its PyInstaller interpreter, whose
  built-in certificate path does not exist on SteamOS, so `ra/tls.py` falls back to the CA bundle
  the system actually ships.
- **A blank panel** is a bug; every state should render something. Check the logs.
- **Badge images not loading** points at Steam's CSP. All image URLs go through
  `getExternalResourceURL`; if you see broken tiles, that is where to look.
