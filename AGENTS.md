# Kick Fullscreen Chat — Agent Context

Browser userscript that adds a Twitch-style side-by-side fullscreen-with-chat mode to Kick.com.

This file is the map and the rules. The long form (reasons, verification history, full maps, the test harness, release steps) is in [docs/implementation-notes.md](docs/implementation-notes.md) under the same section names; the manual test steps are in [docs/manual-testing.md](docs/manual-testing.md); each fix's history is in `CHANGELOG.md` and the comment at its site. **Before changing a mechanism, read its section in the notes.** Many rules below look like simplifications waiting to happen; each one is there because the simpler version shipped and broke.

## Project Overview

- **Type:** single-file JavaScript userscript, `kick-fullscreen-chat.user.js`, shipped as-is: no package manager, build step or linter. Install docs: `INSTALL.md`.
- **Target:** any userscript manager (Tampermonkey, Violentmonkey, Greasemonkey, ScriptCat, or other) on any browser; developed and tested on Safari + Userscripts.
- **Git:** `git@github.com:jakubn11/kick-fullscreen-chat.git` (default branch: `main`).

## Commands

```bash
test/run.sh
```

The one gate, run locally before every commit; it must end with `all checks passed`. It syntax-checks the script with macOS's `jsc`, checks that `@version`, `VERSION` and the top CHANGELOG entry agree, runs `test/logic.test.js` against the shipped code, then `test/family-style.js` (family colours and their alphas, `DESIGN.md` identical across the kick-* repos). Kick's markup, the player and fullscreen are covered only by the manual tests. How the test bundle is built and what the tests cover is in the notes (*Commands*).

- Keep the script's top-level declarations at two-space indentation; the test bundler depends on it.
- When you add a persisted setting, add it to the tests' `settings()` / `NON_DEFAULTS` lists.
- There is no CI — don't add GitHub workflows.

## Userscript Metadata

Keep the header valid across all common userscript managers.

- `@match` stays scoped to `https://kick.com/*`. `@grant none`: add a grant only if a feature actually requires one.
- `@updateURL` / `@downloadURL` point at `https://github.com/jakubn11/kick-fullscreen-chat/releases/latest/download/kick-fullscreen-chat.user.js`. Pushing to `main` reaches no one; publishing a release ships it. **Every release must attach the script as exactly `kick-fullscreen-chat.user.js`**, or auto-update breaks until the next one. If the repo moves, update both URLs.
- `@version` and the `VERSION` constant near the top of the IIFE (what `KickFullscreenChat.version` reports) change together, to the same string, in the same commit — only the `Release x.y.z` commit `./bump-version.sh` makes.
- Do not add `Co-Authored-By:` trailers to git commits.

## Implementation Map

The area-by-area map of `kick-fullscreen-chat.user.js` (boot, selectors, chat discovery, styles, split layout, teardown handlers, player gestures, controls, prefs, features) is in the notes (*Implementation Map*); `grep -n '// ──' kick-fullscreen-chat.user.js` lists the section dividers.

Core idea: activating side chat **moves the chat node** into `.kfc-chat-slot` inside the fullscreen element. Kick's player nodes stay where they are and are only marked with attributes.

### Invariants: do not undo

- **Self-check** (`createKickHealth()`, the same in every kick-* script): a check answers `false` only with evidence that the part should be there, never for a missing element alone (offline, signed out, closed menu, slow load), and has to do so for `KICK_CHECK_GRACE_MS`. Can't tell is `null`. Nothing is stored or sent. A new thing taken from Kick's page gets a backup way to find it and, where there is evidence to go by, a check.
- **Chat lookup** (`findChat()`): Kick's ids, then the box around the message list and message box, then class names, then the input. Every candidate goes through `isMovableChat()`: a box holding the stream is never the chat.
- **Never re-parent Kick's player nodes** (the old wrapper design tripped React into its 404 page). Mark them in place.
- Overlays get width and `--kfc-video-shift` only. Strips shift through `left`, never a transform. A static wrapper stays zero height.
- The `console.error` wrapper is installed only while side chat is open. `recordError()` never throws.
- `findKickShowChatBtn()` matches the **show** direction only, since it clicks what it finds.
- Player gestures exist because the marked video has `pointer-events: none`. The click only resumes; don't restore Kick's play/pause toggle.
- **Refocus guard**: `controlsAcceptActivation()` has an untimed half (`pointerParked`) and a timed half (`CONTROLS_FOCUS_GUARD_MS`, latched on the way out), and lets a press through that was aimed (`isAimedPress()`: not where the pointer was when the page was left), because Safari says "focus" during ordinary presses. Keep all three; route anything that must not fire on a refocus click through it. Every bar button of ours goes through it (`barButton()` in `buildControls()`), on top of the shared code's own `isTrusted` and refocus checks.
- The chat shortcut is `H` (`onChatShortcut()`), never `C`: Kick's player opens **Create clip** on it. It must stay off while typing (`isTypingTarget()`), and while the **Chat** button is missing or disabled.
- Menu rows are described, not built: a page returns rows and the shared `createFamilyMenu()` draws them. New settings go through `flipRow()`, `pickRows()` or a `slide` row, so they save and refresh by themselves.
- **aria-labels are a contract**: every control label contains "chat" (kqs skips such labels when it looks for Kick's gear), but never right after the leading verb (Kick-toggle regexes would match).
- Loading prefs does not call `clampChatWidth()` (it would measure the windowed viewport and shrink the width for good).
- Cross-tab sync applies only fields that differ between `oldValue` and `newValue`.
- Mute ads is a poll, not an observer. It unmutes only what it muted and never touches `volume`.
- Resize moves schedule one rAF and never read layout. Drag-to-close fires on `pointerup`, not `pointercancel`.
- **Every info-overlay source lookup skips our own nodes** (`queryKickNode()`, `isKfcOwnedNode()`); the clone comes first in document order. Popups move with a CSS `translate`, never Kick's `transform`.
- The overlay's settings are classes on its wrapper, set only in `applyInfoOverlayPrefs()`. Parts off by default: category, followers, tags, Kick's buttons (`INFO_PARTS`). Scale it with `transform`, never `zoom`.
- Kick's channel page and stream page share one address, and a click on the name switches them. Never pass that click on while still in fullscreen (`exitFullscreenBeforeAction()`): the channel page's card has no title, category or tags (`keepInfo()` holds the last ones).
- Idle: the stream info is never clickable while invisible (`.kfc-unarmed` on idle→visible only). `CONTROLS_FADE_MS` matches the opacity transition. The buttons need no fade of ours: they live in Kick's bar, which Kick removes.
- **Never move an original popover**; clone it (React's portal unmount would throw). The reply thread has to stay usable, so only the panel *inside* Kick's box moves (`#kfc-thread`), never the box, and never into the chat slot.
- Chat crash detection is language-free: `#chatroom-messages` gone from the slot for `CHAT_LIST_GONE_MS`. Never read the slot's text while the list is in it: that text is chat, which any viewer writes. On a crash, dump recent errors and call `disableSideChat()`.
- Debugging "the menu opens by itself": log a stack in the settings button's action (`controls.menu.toggle`) before blaming a guard.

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
- **Overlay mode strips Kick's chat backgrounds only in the classic design.** In the new one (`data-theme="next"`) every fill belongs to a card, pop-up or field, so nothing is stripped; don't widen the rule to it. There, Kick's glass cards (`--chat-glass-alpha`) are made solid and lose the slot's text shadow.
- **Messages only**: never match a label's words (translated), never match the reply icon alone. `chatExtras()` finds what it hides and marks it with an attribute.
- **Never write a wide `:has()`** (bare, or straight after `.kfc-chat-slot` or the fullscreen element): Chrome then lays out the page on every chat message, and keeps doing so until a reload. Put a small box in front of it (`#chatroom-footer :has(…)`), or set an attribute from JS (`syncInfoHost()`, `chatExtras()`). A logic test holds it.
- Kick's chat action bar wraps instead of squeezing. Select via `#send-message-button` and `data-testid`s, never Tailwind classes; release the left group by position; don't change Kick's spacing. Keep `#kfc-bar-more` out of the left-group release rule. kick-chat-utils folds the same bar in normal view and relies on `.kfc-chat-slot`; keep the two buttons alike.
- The emote picker's `overflow-x: hidden` (for the grid's hover star) skips the tab strip, which is an `overflow-y-auto` box too and must keep scrolling sideways.
- Fading Kick's controls is opacity only, no layout changes.
- The search and observer are scoped to `videoRoots`, not `fsEl`.
- Kick's own bar row follows `--kfc-control-inset` / `--kfc-control-shift`, and notices follow `--kfc-video-shift` + `--kfc-control-shift` in every kick-* script (the shared `familyNoticeStyles()`). Renaming one means changing all five.
- Nothing in the info overlay is clickable while `.kfc-idle` or `.kfc-unarmed`. The stream title is an `<h2>` (`STREAM_TITLE_SEL`): find the channel name with `PROFILE_NAME_SEL`, never a bare `h1, h2, h3`.

## Reload-Resilience Notes

When Kick re-mounts the player (live seek, DVR exit, popstate), our layout can collide with React and land on Kick's 404 page. Full mechanism in the notes.

- Capture-phase handlers tear the layout down **synchronously, before Kick's onClick**, on the seekbar and **Go to live** (`isGoLiveClick()`, language-free). The seekbar is skipped on VOD and clip pages, where seeking doesn't re-mount. A quality pick tears nothing down: it is only noted (`qualityPickedAt`), and if the video reloads after it, `reopenChat()` brings the chat back after the grace delay.
- The video monitor clears `videoReloading` only for a genuinely new element.
- `enableSideChat()` bails without a `<video>` and defers (`pendingVideoEl`, 10 s) while reloading or `readyState < 2`. The grace callback that clears `videoReloading` must call `retryPendingEnable()`: the deferred enable's own events fire before the flag clears.

## Security

The full rules, pre-commit checks and list of existing measures are in the notes (*Security*).

- **Never use `innerHTML`, `outerHTML` or `insertAdjacentHTML` with untrusted data.** The script writes no markup: icons are built with `createElementNS` from path data (`familyIcon()`), words with `textContent`. Keep it that way.
- Never use `eval`, `new Function(string)`, or string `setTimeout` / `setInterval`.
- **No network requests and no third-party services.** Adding one needs a `@connect` entry, a justified and documented domain, and a security review.
- **Persistence is one `localStorage` key, `kfc-settings`** (UI preferences only). Every access is in `try/catch`; every value, including one from another tab, goes through `applySettings()`. No other keys, no cookies, nothing untrusted or sensitive.
- Raise `suppressObserver` around every script write to `data-chat`, or the observer tears down the layout just enabled.
- Never remove or weaken: the `looksLikePlayer` check in `onFullscreenChange`; the `isTrusted` checks on control activations and both player gestures; `@grant none`; `showNotice()` instead of `alert()` (which steals focus and breaks fullscreen).

## UI Design System

The family spec is [DESIGN.md](DESIGN.md), identical in every kick-* repo and checked by `test/family-style.js`. Where it and this file disagree, DESIGN.md wins. Values and reference implementations are in the notes (*UI Design System*).

- **The two buttons are DESIGN.md's bar buttons** in Kick's control bar: `createFamilyBar({ side: 'right' })` with `order` 40 chat, 50 **Layout** (kick-quality-saver is 10). Kick rebuilds its bar whenever it fades in, and the shared code puts them back; never cache the bar. Disabled = `button.disabled`; on = green icon.
- **Settings are the family menu** (`createFamilyMenu()`): `layoutPage` (the four pictures, the chat's width (presets and slider) and switches, then **Stream info** and **Mute ads**) → **More settings**, `settingsPage` → Overlay · Stream info (its parts first) · Controls, then **Reset settings** (only when something differs). `setLayout()` is what a picture does: it sets `chatSide` and `openChatAsOverlay` and opens the chat; **No chat** changes neither, so the **Chat** button brings back the last layout. Docking on the left in overlay mode is a switch on the Overlay page. A logic test holds the order. **Check a new page at 720p.**
- The code between `── Family: …` and `── End of family` is identical in all five scripts: change it everywhere at once. `test/family-style.js` compares the copies.
- Never hand words to `append()` / `replaceChildren()` and the like: use `familyNode()`, `familyAppend()` or a text node. Another script or extension may have wrapped them, and one in Safari throws on a string, which left every menu empty.
- Divider: 2px neutral, green on hover/drag. Notices are the family notice (`showNotice()`), with an action only after a chat crash.
- The stream info has no box (`layoutInfoLines()`: picture, title over name, viewers, time live and rank, Kick's buttons in a row under it), on the soft gradient. All parts under the title share one flex row (`.kfc-info-row`; the boxes in it are `display: contents`), so one gap: no dots, no margins of their own, and every part but the name is an icon and words (`putIcon()`). The rank is Kick's label, moved (`takeRank()`), and the count is Kick's node with its words hidden in CSS: its digits roll, so never rebuild them. The time live is ours: `startOf()` reads Kick's `startedAt`, else counts back from Kick's clock, on a live stream only (on a VOD that clock is the spot being watched). The overlay chat is a rounded card, clipped inside its slot, which keeps its size. The other backdrops are options.
- **No new self-painted tooltips, menus or popovers.** Own UI is limited to the two bar buttons, one menu, the chat slot, the divider, one notice, the info overlay clone, popover clones, the host for Kick's thread panel and **Show more**.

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
- **13–17** menu keyboard focus, the refocus guard (repeat 15–16 about ten times)
- **18–24** narrow chat bar, two copies, with kick-quality-saver, click to resume, exit, wide width in a small window, two tabs
- **25–33** crash recovery and recent errors, chatter cards, ads, mute ads, messages only, console lines, keyboard in the menu, reply threads, fullscreen entered before the video loads

## Documentation

- Update `INSTALL.md` when installation steps, supported browsers, troubleshooting guidance or user-visible behaviour change. **Troubleshooting rows live in `INSTALL.md` only**: a user-visible bug fix adds one row under **Fixed in a past release** (oldest first, "Update to **x.y.z+** — …"); general diagnostics go under **If something doesn't work**. `README.md` keeps a three-row summary that links there; never copy rows into it.
- `DESIGN.md` is the kick-* family spec, shared word for word by all five repos: change it in every repo at once (the command is at its top), never in one.
- `GREASYFORK.md` is the Greasy Fork page description: what the script does now, a **Latest changes** section for the newest version, no installation steps. Keep its features, numbers, permissions and storage keys in step with the code, as for `README.md`.
- Keep docs browser-agnostic; call out manager-specific differences only where they matter.
- Keep this file a map: a fix's explanation goes in the code comment at the site and in `CHANGELOG.md`; add only the resulting rule here.

## Before Every Commit

1. `test/run.sh` passes.
2. Add a `CHANGELOG.md` entry under `## [Unreleased]`.
3. Leave `@version` and `VERSION` alone: they change only in the `Release x.y.z` commit that `./bump-version.sh x.y.z` makes. It moves `[Unreleased]` under `## [x.y.z] - <date>`, sets both, runs `test/run.sh`, commits and creates the annotated tag `vx.y.z`; it pushes nothing. Pick the number by what has landed since the last release: **minor** for a new user-facing feature, **patch** for a bug fix, style tweak, refactor or internal change, **major** for a breaking change or full rewrite.
4. Update `README.md` if the change is user-facing (features, behaviour, shortcuts, its troubleshooting summary); not for internal refactors or fixes users won't see.
5. Say "this looks like a good point to publish a GitHub Release" after a commit with a security fix, a user-facing feature, or a fix to core functionality (button missing in fullscreen, split layout broken, chat not rendering). Not for docs, internal refactors, formatting or unnoticeable style tweaks. How to publish (tag, attached file, `release-notes`, `GREASYFORK.md`, Greasy Fork) is in the notes (*Before Every Commit*).

**Commit when a task is finished** and the checks above pass — one commit per finished task, in this repo's commit-message style. **Push only when the user asks.**
