# Agent Guide — ep_webrtc

WebRTC based audio/video chat to Etherpad.

<!-- BEGIN etherpad-shared-rules -->
## Shared Etherpad rules

This plugin follows Etherpad core's agent rules: https://github.com/ether/etherpad/blob/develop/AGENTS.md (section "Rules for plugin repositories"). The most important ones are copied below for agents that can't follow links. Don't edit this block here: change it in core (`bin/plugins/lib/agents-shared-rules.md`). CI fails when this copy differs from core's.

- **Name:** the project is "Etherpad". Never call it "etherpad-lite" in new text.
- **i18n:** every user-facing string (text, `title`, `aria-label`, `placeholder`, alt text, error messages) goes through i18n, e.g. `data-l10n-id` with the key in `locales/en.json`. Only edit `en.json`; other languages come from translatewiki. Don't put a hardcoded English `aria-label` next to a `data-l10n-id`.
- **Tests:** every bug fix ships with a regression test in the same commit. Never edit an existing test just to make it pass; fix the code instead.
- **UI changes:** a human clicks through the change on a running instance before the PR is opened, and the PR includes screenshots of the changed element.
- **Branches:** work on a feature branch and open a PR. Never push to the default branch.
- **PRs:** conventional title (`fix: …`, `feat: …`, `docs: …`) and a short, plain description. Say which AI tool wrote the code, and add its Co-Authored-By trailer to commits.
- **Node:** `engines.node` is `>=22`.
- **Compatibility:** don't break existing pads, export formats or settings. New features are off by default.
<!-- END etherpad-shared-rules -->

## Tech stack

* Etherpad plugin framework (hooks declared in `ep.json`)
* EJS templates rendered server-side via `eejsBlock_*` hooks
* html10n for i18n (`locales/<lang>.json`, `data-l10n-id` in templates)

## Project structure

```
ep_webrtc/
├── AGENTS.md
├── CONTRIBUTING.md
├── ep.json
├── index.js
├── locales/
│   ├── ar.json
│   ├── bn.json
│   ├── ca.json
│   ├── cs.json
│   ├── cy.json
│   ├── da.json
│   └── ...
├── package.json
├── static/
│   ├── css/
│   ├── fonts/
│   ├── js/
│   ├── tests/
├── templates/
│   ├── settings.ejs
│   ├── styles.html
```

## Helpers used

`ep_plugin_helpers` is a dependency. Adopted in the helpers-adoption sweep:

- **`template()`** — `eejsBlock_mySettings` and `eejsBlock_styles` render their templates via the factory (plugin-qualified paths, e.g. `ep_webrtc/templates/settings.ejs`) instead of hand-rolled `eejs.require(...)`.
- **`logger()`** — the pre-init fallback logger is a named log4js logger (`logger('ep_webrtc')`), later replaced by the per-plugin logger core supplies in `init_ep_webrtc`.


## Helpers NOT used

The plugin-specific server logic stays hand-rolled because the generic helpers don't fit:

- **`settings()`** — `clientVars` does per-pad ICE-server sharding (HMAC) plus ephemeral TURN credential fetching (coturn / xirsys), and `loadSettings` does a custom `_.mergeWith` array-replace + `disabled` validation. The generic relay only passes settings through verbatim.
- **`messageRelay()`** — `handleMessage` / `handleRTCMessage` route signalling messages P2P (broadcast vs. targeted unicast to a specific author) and meter STATS errors; the generic relay can't express that.


## Running tests locally

`ep_webrtc` runs inside Etherpad's test harness. From an etherpad checkout that has installed this plugin via `pnpm run plugins i --path ../ep_webrtc`:

```bash
# Backend (Mocha) — harness boots its own server
pnpm --filter ep_etherpad-lite run test

# Playwright — needs `pnpm run dev` in a second terminal
pnpm --filter ep_etherpad-lite run test-ui
```

## Standing rules for agent edits

* PRs target `main`. Linear commits, no merge commits.
* No nested interactive elements (no `<button>` inside `<a>`).

## Quick reference: hooks declared in `ep.json`

* Server: `clientVars`, `handleMessage`, `init_ep_webrtc`, `loadSettings`, `socketio`, `eejsBlock_mySettings`, `eejsBlock_styles`
* Client: `handleClientMessage_RTC_MESSAGE`, `postAceInit`, `userJoinOrUpdate`, `userLeave`

When adding a hook, register it in both `ep.json` *and* the matching `exports.<hook> = ...` in the JS file.
