# Kick Fullscreen Chat — Agent Context

Browser userscript that adds a Twitch-style side-by-side fullscreen-with-chat mode to Kick.com.

This file holds the rules. The reasons behind them, the verification history and the full maps are in [docs/implementation-notes.md](docs/implementation-notes.md), and the full manual test steps are in [docs/manual-testing.md](docs/manual-testing.md). **Before changing a mechanism, read its section in the notes.**

This file is the map and the rules. **The reasoning behind a rule lives next to the code it guards** (the comments in `kick-fullscreen-chat.user.js`), and **the history of each fix lives in `CHANGELOG.md`** — read the relevant entry before changing anything a rule here protects. Many rules below look like simplifications waiting to happen; each one is there because the simpler version shipped and broke.

## Project Overview

**Type:** Single-file JavaScript userscript  
**Primary file:** `kick-fullscreen-chat.user.js`  
**Install docs:** `INSTALL.md`  
**Target:** Any userscript manager (Tampermonkey, Violentmonkey, Greasemonkey, ScriptCat, or other) on any browser; developed and tested on Safari + Userscripts  
**Git:** `git@github.com:jakubn11/kick-fullscreen-chat.git` (default branch: `main`).

## Commands

There is no package manager, build step, or linter. `test/run.sh` is the one entry point for the automated checks: the syntax check below, then `@version` / `VERSION` / top CHANGELOG entry agreeing, then the logic tests, then `test/family-style.js` (shared by all five kick-* repos; only its config block differs) checks that every colour in the script is a family colour or a listed exception with its reason, that `DESIGN.md` matches every sibling repo's copy and names every family colour. It exits non-zero on any failure.

The logic tests (`test/logic.test.js`) call the shipped code: settings validation (`applySettings`), save/load round-trips and the 300ms debounce (`saveSettings`, `loadSettings`, `persistSettings`, `flushSettings`), the cross-tab merge (`onSettingsStorage`), `clampChatWidth`, `getCurrentChannelPath`, `isRecordingPage`, `VIEWER_COUNT_RE`, `QUALITY_OPTION_RE`, `GO_LIVE_RE` and the recent-errors log. `test/run.sh` builds one file from `test/env.js` (a fake page: `localStorage`, a virtual clock, `location`, a stub `document`), every top-level `const` / `let` declaration of the script and the tests, and runs it with jsc. The IIFE's other top-level statements (listeners, boot) are left out, so nothing starts. A top-level `function` in `test/env.js` replaces the script's declaration of that name; that is how `syncControlState`, `updateAdMuteWatch`, `nudgePlayerResize` and `scheduleLiveResizeLayout` become call recorders. Keep top-level declarations at two-space indentation, and add a field to the tests' `settings()` / `NON_DEFAULTS` lists when you add a persisted setting. They also check every `UI_TEXT` table against the label contract (0.29.0), the language-free chat-crash state (`chatCrashState`) and the *Go to live* button shape (`liveStatusText`) (0.29.2). Kick's markup, the player and fullscreen are still covered only by the manual tests.

```bash
test/run.sh
```

There is no CI — don't add GitHub workflows. `test/run.sh` is the gate, run locally before every commit.

- Syntax check (also run by `test/run.sh`): `node --check kick-fullscreen-chat.user.js`. Without Node installed, macOS ships a JavaScript engine that can parse-check without executing (the file is an IIFE, so it must not be *run* to be checked):
  `/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc -e 'try { new Function(readFile("kick-fullscreen-chat.user.js")); print("syntax OK"); } catch (e) { print("SYNTAX ERROR: " + e); }'`
- No build step — the `.user.js` is shipped as-is.

Useful local checks:

```bash
sed -n '1,80p' kick-fullscreen-chat.user.js
wc -l kick-fullscreen-chat.user.js INSTALL.md
```

## Userscript Metadata

The userscript header controls permissions and host access. Keep it valid across all common userscript managers (Tampermonkey, Violentmonkey, Greasemonkey, ScriptCat, or other):

- `@match` should remain scoped to `https://kick.com/*` unless the target changes.
- `@grant none` — this userscript does not need any GM_* APIs. Do not add grants unless a feature actually requires one.
- `@updateURL` / `@downloadURL` point at the latest GitHub release's attached script, `https://github.com/jakubn11/kick-fullscreen-chat/releases/latest/download/kick-fullscreen-chat.user.js`. Pushing to `main` reaches no one; publishing a release ships it. **Every release must attach the script as exactly `kick-fullscreen-chat.user.js`** — a release without it breaks auto-update until the next one. If the repo moves, update both URLs.
- Bump `@version` when changing user-facing behavior or DOM logic. The `VERSION` constant near the top of the IIFE must be bumped to the **same** string in the same commit — it is what `KickFullscreenChat.version` reports.

Do not add `Co-Authored-By:` trailers to git commits.

## Implementation Map

`kick-fullscreen-chat.user.js`, in order. Full write-ups are under the same names in the notes.

- **Boot**: `UI_TEXT` / `kickLang()` / `uiText()`, single-instance guard (a DOM attribute), boot line, recent-errors capture (`recordError()`, `startConsoleErrorCapture()` / `stopConsoleErrorCapture()`).
- **Constants and selectors**: element ids, `CHAT_WIDTH` and bounds, control SVGs; `VIDEO_WRAPPER_SELECTORS`, `CHAT_SELECTORS`, `STREAMER_INFO_SELECTORS`, `VIEWER_COUNT_SELECTORS`.
- **Chat discovery**: `pick()`, `findChatByInput()`, `findChat()`. **Kick state**: `setKickDataChat()`.
- **Styles**: `injectStyles()`.
- **Split layout**: `enableSideChat()` / `disableSideChat()`; player-layer marking `refreshVideoRoots()` / `refreshVideoFrames()` / `refreshVideoOverlays()`.
- **Teardown handlers** (capture phase): `onDocClickCapture`, `onDocPointerDownCapture`, `onDocChatToggleClickCapture`; `isKickShowChatBtn` / `isKickHideChatBtn` / `findKickShowChatBtn()`.
- **Player gestures**: `onFsClick` (resume only), `onFsDblClick` (exit fullscreen), `isVideoSurfaceTarget()`, `canResumeByClick()`, surface cursor.
- **Controls**: `ensureButton()` builds `#kfc-toggle-wrap` (info, mode, settings, **Chat**) and `#kfc-settings-panel`; `wireControlButton()`; `controlsAcceptActivation()`; `blurOnPointerActivate()`.
- **Prefs**: `chatWidth`, `chatSide`, `overlayMode` (derived, not persisted), info-overlay prefs, `overlayOpacity`, auto-hide, `openChatAsOverlay`, `restoreChatOnFullscreen`, `messagesOnly`, `idleDelayMs`, `muteAds`, `debugOn`; cross-tab `onSettingsStorage`.
- **Features**: mute ads (`muteAdVideos()`, a poll), chat-width resize (`applyChatWidth()`, `clampChatWidth()`, drag-to-close), overlay chat mode, info overlay (`mountInfoOverlay()`, popup anchoring, hover relay), idle auto-hide (`setIdle()`), video monitor, popover portal, chat error recovery (`startChatErrorWatcher()`, `checkChatCrash()`).

Core idea: activating side chat **moves the chat node** into `.kfc-chat-slot` inside the fullscreen element. Kick's player nodes stay where they are and are only marked with attributes.

### Invariants: do not undo

- **Never re-parent Kick's player nodes** (the old wrapper design tripped React into its 404 page). Mark them in place.
- Overlays get width and `--kfc-video-shift` only. Strips shift through `left`, never a transform. A static wrapper stays zero height.
- The `console.error` wrapper is installed only while side chat is open. `recordError()` never throws.
- `findKickShowChatBtn()` matches the **show** direction only, since it clicks what it finds.
- Player gestures exist because the marked video has `pointer-events: none`. The click only resumes; don't restore Kick's play/pause toggle.
- **Refocus guard**: `controlsAcceptActivation()` has an untimed half (`pointerParked`) and a timed half (`CONTROLS_FOCUS_GUARD_MS`, latched on the way out). Keep both; route anything that must not fire on a refocus click through it. The panel applies it in capture without an `isTrusted` check.
- New panel controls use `blurOnPointerActivate()` (bound to the label for switches).
- **aria-labels are a contract**: every control label contains "chat" (kqs relies on it), but never right after the leading verb (Kick-toggle regexes would match).
- Loading prefs does not call `clampChatWidth()` (it would measure the windowed viewport and shrink the width for good).
- Cross-tab sync applies only fields that differ between `oldValue` and `newValue`.
- Mute ads is a poll, not an observer. It unmutes only what it muted and never touches `volume`.
- Resize moves schedule one rAF and never read layout. Drag-to-close fires on `pointerup`, not `pointercancel`.
- **Every info-overlay source lookup skips our own nodes** (`queryKickNode()`, `isKfcOwnedNode()`); the clone comes first in document order. Popups move with a CSS `translate`, never Kick's `transform`.
- Idle: the cluster is never clickable while invisible (`.kfc-unarmed` on idle→visible only). `CONTROLS_FADE_MS` matches the opacity transition.
- **Never move an original popover**; clone it (React's portal unmount would throw).
- Chat crash detection is language-free: `#chatroom-messages` gone from the slot for `CHAT_LIST_GONE_MS`. On a crash, dump recent errors and call `disableSideChat()`.
- Debugging "the panel opens by itself": log stacks on `DOMTokenList.prototype.toggle` for `kfc-settings-open` before blaming a guard.

## External APIs

None. This userscript does not perform any network requests and does not depend on third-party services. All work is DOM manipulation inside the Kick page.

## DOM And Routing Notes

Kick is an SPA and renames classes. **Add fallback selectors at the end; don't replace working ones.** Extend `findChat()`'s input-placeholder heuristic before matching class names. Details are in the notes.

- `STREAMER_INFO_SELECTORS` anchors must be rendered (`isRendered`); Kick renders the card twice.
- `VIEWER_COUNT_RE` ends with `(?!\p{L})` under `/u`, not `\b`.
- `data-chat` on a player ancestor drives Kick's chat visibility. The `data-chat` observer alone is **not** enough: `onDocChatToggleClickCapture` is required, not an optimisation.

After any selector or attribute change, test: entering fullscreen shows **Chat**; activating moves chat in and shrinks the video; Kick's **Hide chat** collapses it; re-activating shows chat content; exiting fullscreen puts chat back.

## Layout Notes

Full notes (measurements, version history, each CSS rule's reason) are in the notes.

- Marked layers get the shrink width, `height: 100%` and `transform: translateZ(0)`. `--kfc-chat-width` (default 340px) drives the slot and the shrink.
- **Control state never lives on a class on `fsEl`** (React rewrites it). Marker selectors are not scoped under `.kfc-active`; `videoRootObserver` re-marks swapped layers.
- `looksLikeFullscreenLayer` measures width against viewport minus chat while open.
- Find the stream with `queryPlayerVideo()` / `holdsPlayerVideo()`, never a bare `querySelector('video')`.
- Never force `min-width: 0` or `overflow-wrap: anywhere` on everything in the slot.
- **Messages only**: never match a label's words (translated), never match the reply icon alone, and `:has()` can't nest.
- Kick's chat action bar wraps instead of squeezing. Select via `#send-message-button` and `data-testid`s, never Tailwind classes; release the left group by position; don't change Kick's spacing. Keep `#kfc-bar-more` out of the left-group release rule. kick-chat-utils folds the same bar in normal view and relies on `.kfc-chat-slot`; keep the two buttons alike.
- The emote picker's `overflow-x: hidden` (for the grid's hover star) skips the tab strip, which is an `overflow-y-auto` box too and must keep scrolling sideways.
- Fading Kick's controls is opacity only, no layout changes.
- The search and observer are scoped to `videoRoots`, not `fsEl`.
- Nothing in the info overlay is clickable while `.kfc-idle` or `.kfc-unarmed`. The stream title is an `<h2>` (`STREAM_TITLE_SEL`).

## Reload-Resilience Notes

When Kick re-mounts the player (quality change, live seek, DVR exit, popstate), our layout can collide with React and land on Kick's 404 page. Full mechanism in the notes.

- Capture-phase handlers tear the layout down **synchronously, before Kick's onClick**, on quality items, the seekbar and **Go to live** (`isGoLiveClick()`, language-free). The seekbar is skipped on VOD and clip pages, where seeking doesn't re-mount.
- The video monitor clears `videoReloading` only for a genuinely new element.
- `enableSideChat()` bails without a `<video>` and defers (`pendingVideoEl`, 10 s) while reloading or `readyState < 2`.

## Security

### Rules — always follow these

- **Never use `innerHTML`, `outerHTML`, or `insertAdjacentHTML` with untrusted data.** The existing `innerHTML` uses write only the hardcoded SVG constants (`BTN_SVG`, `MODE_SVG`, `INFO_SVG`, `SETTINGS_SVG`) and the literal `<span>Chat</span>`. Any future markup must remain hardcoded — never interpolate DOM text, URL fragments, or user input.
- **Never use `eval`, `new Function(string)`, `setTimeout(string)`, or `setInterval(string)`.**
- **Do not introduce network requests** without explicit reason. There are currently no `fetch`, `XMLHttpRequest`, `GM_xmlhttpRequest`, or remote image loads. Adding one would require a `@connect` entry and a security review of the destination.
- **Persistence is limited to one `localStorage` key (`kfc-settings`)** holding UI preferences. All reads/writes are wrapped in `try/catch` (private mode / disabled storage) and every value — including values arriving from another tab — is validated/clamped by `applySettings()`. Do not store anything else, and never persist untrusted or sensitive data. No cookies.
- **Do not bypass `suppressObserver`** when mutating `data-chat` from script, or the observer tears down the layout we just enabled (flicker or loops).
- **Do not remove or weaken the `looksLikePlayer` check** in `onFullscreenChange` — it stops us from injecting the controls into unrelated fullscreen targets.

### Checks — run mentally before every commit

- Does any new code assign untrusted data to `innerHTML` or similar? → Fix it.
- Does any new code introduce a `fetch` or other remote request? → Add `@connect`, justify the domain, and document it.
- Does any new code introduce a `localStorage` key beyond `kfc-settings`? → Reconsider; preferences belong in the existing blob, read through `applySettings()`.
- Does any new code mutate `data-chat` without raising `suppressObserver` first? → Wrap the write.
- Does any new code use string-based dynamic execution (`eval`, etc.)? → Remove it.

### Existing security measures (do not remove or weaken)

- `looksLikePlayer` check in `onFullscreenChange`.
- Hardcoded SVG constants as the only `innerHTML` content.
- `suppressObserver` around our own `data-chat` writes.
- `isTrusted` checks on control activations and both player gestures — other scripts on the page can't drive our controls, start playback, or exit fullscreen.
- `@grant none` and zero network calls.
- `showToast()` (instead of `alert()`) for surfacing errors — avoids stealing focus and breaking fullscreen.

## UI Design System

The family spec is [DESIGN.md](DESIGN.md), identical in every kick-* repo and checked by `test/family-style.js`. Where it and this file disagree, DESIGN.md wins. Values and reference implementations are in the notes (*UI Design System*).

- Self-painted buttons are DESIGN.md's floating buttons (34px tall), styled in `injectStyles()`, never with Kick's classes. Disabled = `btn.disabled`. On/off = recolour or the pressed tint, never a new token. Per-button visibility is CSS; never hide the whole wrap.
- **`#kfc-toggle-wrap` is shared with kick-quality-saver.** `ensureButton()` re-appends the same wrap and keeps foreign children. Renaming `#kfc-toggle-wrap` / `.kfc-idle` / `.kfc-chat-open`, changing how the wrap moves, or changing control aria-labels breaks kqs. Change both together.
- The settings panel is the family card (in step with `.kqs-card` and `#kte-panel`), opens with fade + 8px drop (no scale), has no backdrop or blur, and is capped at `76vh` with the family scrollbar. **Check every new row at 720p.**
- Divider: 2px neutral, green on hover/drag. The toast is the family toast with no green.
- **No new self-painted tooltips, menus or popovers.** Own UI is limited to the cluster, one panel, the chat slot, the divider, one toast, the info overlay clone, popover clones and **Show more**.

## Code Style

The kick-* scripts share these conventions. Follow them in new and edited code; don't reformat whole files just to comply — existing code converges as it's touched.

- 2-space indent, no tabs, no trailing whitespace; semicolons; single-quoted strings, template literals when interpolating.
- `const` by default, `let` only when the binding is reassigned, never `var`; `===` / `!==` only.
- Named functions are `function` declarations (`function applyQuality() {…}`); arrow functions are for callbacks and short inline helpers.
- Injected CSS is one readable template literal, one declaration per line.
- Section dividers: `// ── Name ───…` — two box-drawing dashes, a space, the name, then a run of dashes.
- Log through the script's `log()` / `warn()` helpers, which carry the `[Name]` prefix.
- Comments say why, not what. History belongs in `CHANGELOG.md`, not in comments.

This script predates the function rule: its named functions are `const name = () => {…}` throughout. Keep new functions in that form so the file stays internally consistent, and don't convert existing ones piecemeal — a `const` arrow isn't hoisted, so moving between the two forms can change behaviour.

## Manual Testing

Run `test/run.sh` first. Everything else needs fullscreen on live Kick. The full steps are in [docs/manual-testing.md](docs/manual-testing.md):

- **1–7** install, **Chat** button, side chat in and out, Kick's **Hide chat**, quality change / seek / Go to live
- **8–12** divider and drag-to-close, overlay mode, info overlay, dock left, settings persistence and reset
- **13–17** panel keyboard focus, the refocus guard (repeat 15–16 about ten times)
- **18–24** narrow chat bar, two copies, with kick-quality-saver, click to resume, exit, wide width in a small window, two tabs
- **25–31** crash recovery and recent errors, chatter cards, ads, mute ads, messages only, console lines, keyboard in the panel

## Documentation

Update `INSTALL.md` when installation steps, supported browsers, troubleshooting guidance, or user-visible behavior changes.

`DESIGN.md` is the kick-* family design spec, shared word for word by all five repos: change it in every repo at once (the command is at its top), never in one.

**Troubleshooting rows live in `INSTALL.md` only.** A user-visible bug fix adds one row under **Fixed in a past release** (oldest first, "Update to **x.y.z+** — …"); general diagnostics go under **If something doesn't work**. `README.md` keeps a three-row summary that links there — don't copy rows into it, since two copies drifted apart before.

`GREASYFORK.md` is the Greasy Fork page description, written for people reading the listing: what the script does now, a **Latest changes** section for the newest version, and no installation steps. Keep its features, numbers, permissions and storage keys in step with the code, as for `README.md`.

Keep docs browser-agnostic. When mentioning installation steps, cover the general flow and call out manager-specific differences (Tampermonkey, Violentmonkey, Greasemonkey, ScriptCat, or other) where they matter.

Keep this file a map: when a fix needs explaining, put the explanation in the code comment at the site and in `CHANGELOG.md`, and add only the resulting rule here.

## Before Every Commit

Before committing any change, always:

1. **Run `test/run.sh`** (see **Commands**) — it must end with `all checks passed`.
2. **Bump `@version`** in the `kick-fullscreen-chat.user.js` metadata header using these rules:

   | Change | Bump | Example |
   |---|---|---|
   | New user-facing feature — new toggle, new layout, new keyboard shortcut | **minor** `x.+1.0` | `0.5.x → 0.6.0` |
   | Bug fix, selector tweak, refactor, internal change | **patch** `x.x.+1` | `0.5.x → 0.5.x+1` |
   | Breaking change or full rewrite | **major** `+1.0.0` | `0.x.x → 1.0.0` |

   Bump the `VERSION` constant inside the IIFE to the same value — it backs `KickFullscreenChat.version`. Verify both with:

   ```bash
   grep -n "@version\|const VERSION" kick-fullscreen-chat.user.js
   ```

3. **Update `CHANGELOG.md`** — add an entry under the new version with a short summary of what changed.
4. **Update `README.md`** if the change is user-facing: new or removed features, changed behaviour, new keyboard shortcuts, or changes to its short troubleshooting summary (bug-fix rows go in `INSTALL.md` — see **Documentation**). Internal refactors and bug fixes that don't change user-facing behaviour do not require a README update.
5. **Suggest a GitHub Release** after every commit if any of the following apply — say "this looks like a good point to publish a GitHub Release":
   - A security fix was made
   - A user-facing feature was added (new toggle, new layout, new keyboard shortcut)
   - A bug affecting core functionality was fixed (button missing in fullscreen, split layout broken, chat not rendering)

   Do NOT suggest a release for: docs-only changes, internal refactors, formatting, style tweaks the user won't notice.

   A release is what ships to users. Create it from the `vX.Y.Z` tag, attach `kick-fullscreen-chat.user.js` under exactly that name, and use notes from the `release-notes` skill. Publish it promptly after pushing a version: until then, auto-updating users stay on the previous release. Before tagging, refresh **Latest changes** in `GREASYFORK.md` (the `release-notes` skill does this). Once the [Greasy Fork](https://greasyfork.org/scripts/600115-kick-fullscreen-chat) listing's sync is set up (code from the latest-release URL above, page description from `GREASYFORK.md` on `main`, plus a GitHub webhook), publishing the release updates Greasy Fork too. Until then, upload the same version there by hand — Greasy Fork installs update only from Greasy Fork.

**Commit when a task is finished** and the checks above pass — one commit per finished task, in this repo's commit-message style. **Push only when the user asks.**
