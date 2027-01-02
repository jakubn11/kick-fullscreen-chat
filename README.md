<div align="center">

<img src="icon.svg" width="108" height="108" alt="Kick Fullscreen Chat">

<h1>Kick Fullscreen Chat</h1>

<p>
  Twitch-style side-by-side fullscreen-with-chat for Kick.com.<br>
  Clean overlay button · Auto teardown · Zero network requests.
</p>

<p>
  <img alt="Userscript" src="https://img.shields.io/badge/Userscript-Any%20Manager-22c55e?style=flat-square&labelColor=101013">
  &nbsp;
  <img alt="License GPLv3" src="https://img.shields.io/badge/license-GPLv3-55d2ce?style=flat-square&labelColor=555555">
  &nbsp;
  <img alt="Tested on Safari" src="https://img.shields.io/badge/Tested%20on-Safari-22c55e?style=flat-square&logo=safari&logoColor=fff&labelColor=101013">
  &nbsp;
  <img alt="No network" src="https://img.shields.io/badge/Network-None-22c55e?style=flat-square&labelColor=101013">
  &nbsp;
  <img alt="Single file" src="https://img.shields.io/badge/Footprint-Single%20file-22c55e?style=flat-square&labelColor=101013">
</p>

</div>

## Features

- Adds a **Chat** button to the fullscreen Kick player's own control bar, beside Kick's gear, together with a **Layout** button for where the chat goes, the stream info and the settings
- Twitch-style stream info in a corner of the fullscreen player (top-left unless you pick another): the picture, the title, and under it the channel's name, the viewers, how long the stream has been live and the channel's rank in Kick's gift leaderboards (when it has one), on a soft gradient. Each part has a switch; the category, followers, tags and Kick's follow / subscribe / gift / share / report buttons can be added in the settings, and the backdrop can be solid, glass or none instead. It fades in and out with Kick's own controls; its text is selectable; Kick's buttons in it work without leaving fullscreen (their menus, dialogs and tooltips open over the player), and the profile / category links leave fullscreen and open the page
- Click the button to shrink the video and dock the chat panel on the right, or the left per the dock-side setting (340px wide by default)
- **Resizable chat:** drag the divider between the video and chat to set the panel width — drag well past the minimum and release to close the side chat in one gesture (the slot dims while the close is armed)
- **Dock left or right:** a picture in the **Layout** menu moves the chat panel (and divider) to either edge; the video, controls, and stream-info overlay shift to clear it
- **Overlay mode:** another picture lets the chat float over the full-width video as a see-through card, Twitch-style
- **Show/hide stream info:** a switch in the same menu hides or shows the streamer-info overlay for a cleaner picture
- **Layout menu:** two buttons in fullscreen, **Chat** and **Layout**. Layout shows where the chat can go as four pictures, with switches for the stream info and muting ads, and **More settings** for the rest: the chat (width with four presets and a slider, opening with fullscreen, messages only), the overlay (opacity, auto-hide), the stream info (corner, size, backdrop and its opacity, which parts it shows), the controls (auto-hide, hide delay) and resetting to defaults (a second click confirms)
- **Messages only (optional):** a setting strips the docked chat down to the messages and nothing else — no chat header, leaderboard, pinned message or message box, and no Reply button or highlight when you hover a message. The **Chat** button still closes the chat
- **Mute ads (optional):** while Kick plays an ad, the player is muted, and the sound comes back when the ad ends. Off by default; Kick's ads are part of the stream, so they can't be skipped
- **Settings persist:** preferences are saved to `localStorage`, restored on the next page load, and kept in step across every open Kick tab (no network, no `GM_*` grants)
- The same look as the sibling kick-quality-saver, [kick-third-party-emotes](https://github.com/jakubn11/kick-third-party-emotes), kick-chat-utils, and kick-vod-resume userscripts: dark cards with a box for each subject, white titles, and green for icons and what you chose
- Closes from either end: the **Chat** button, or Kick's own **Hide chat** button inside the chat panel
- Comes and goes with Kick's own controls, after a configurable delay of mouse inactivity (2–8s, default 4s); back as soon as you move the mouse
- Auto-teardown: clicking Kick's native **Hide chat** restores the fullscreen video; the **Chat** button opens the chat again
- Disables the **Chat** button while the player is reloading (live-stream seek, "go to live") with a short grace period after the video reports ready, so a click can never land mid-reload and trigger Kick's 404 page
- Leaves Kick's player nodes parented to the fullscreen element and shrinks them with a CSS marker, so background React refreshes (e.g. while the stream plays on a background macOS Space) can reconcile without 404-ing the page
- Forces a containing block on the marked player layers so Kick's `position: fixed` video and timeline / controls stay inside the shrunken video area instead of overlapping the chat
- **Player gestures kept working:** clicking a paused stream resumes it and double-clicking exits fullscreen, both of which Kick handles on the `<video>` element that the side layout has to make click-through. The click is one-way — it never pauses a playing stream — and the pointer cursor appears only while a click would actually resume
- Restores the original DOM on exit — chat returns to its original location, no leftover wrappers
- **In Kick's language** — the buttons, the settings, the notices and the console follow the language Kick is shown in (the same 28 languages as the sibling scripts), English otherwise
- **Console hook** — a persisted `KickFullscreenChat.debug()` switch, the running version as `KickFullscreenChat.version`, and `KickFullscreenChat.lastErrors()` — the page's recent errors, also printed automatically when Kick's chat crashes in side chat
- No network requests and no `GM_*` permissions — the only persistence is a single `localStorage` key (`kfc-settings`) holding your UI preferences and that switch

## Requirements

The script works with any userscript manager (Tampermonkey, Violentmonkey, Greasemonkey, ScriptCat or other) but is developed and tested on **Safari + Userscripts** only. Other browsers and managers may work but are untested.

**Recommended setup:**
- macOS with Safari
- [Userscripts](https://apps.apple.com/app/userscripts/id1463298887) extension (free, by Justin Wasack)

## Installation

See [INSTALL.md](INSTALL.md) for step-by-step instructions.

**Quick install:** open the script on **[Greasy Fork](https://greasyfork.org/scripts/600115-kick-fullscreen-chat)** and use the install button if your userscript manager supports web installs.

**Safari (recommended):**
1. Install the **[Userscripts](https://apps.apple.com/app/userscripts/id1463298887)** extension from the Mac App Store
2. Configure a scripts folder in the extension settings
3. Copy `kick-fullscreen-chat.user.js` into that folder

**Other browsers (untested):**
1. Install [Tampermonkey](https://www.tampermonkey.net), [Violentmonkey](https://violentmonkey.github.io), [Greasemonkey](https://www.greasespot.net), [ScriptCat](https://scriptcat.org) or other
2. Open `kick-fullscreen-chat.user.js` and paste it into a new script, or drag the file into the extension dashboard

**Updates:** The script carries `@updateURL` / `@downloadURL` pointing at this repo's latest GitHub release, so managers that support remote updates (Tampermonkey, Violentmonkey, ScriptCat, …) pick up each new release automatically — no reinstall needed. Safari's Userscripts extension runs from a local folder and does **not** auto-update; re-copy the latest `kick-fullscreen-chat.user.js` to update there.

See [INSTALL.md](INSTALL.md) for full per-manager steps.

## Usage

Open any Kick channel and enter fullscreen with the player's fullscreen icon. The **Chat** button is in the player's control bar, beside Kick's gear.

| Action | Result |
|--------|--------|
| Click **Chat** | Video shrinks, chat panel docks on the right (340px) — or on the left, per the dock-side setting |
| Press **H** | Opens and closes the side chat, as the **Chat** button does. Ignored while you type in the chat or another field |
| Drag the divider between video and chat | Resizes the chat panel (260–640px, capped at 60% of the screen); width is saved and restored on the next visit |
| Drag the divider past the minimum width and release | Closes the side chat (slot dims while the close is armed; pull back above the threshold to cancel) |
| Double-click the divider | Resets chat width to 340px |
| Click the video | Resumes a paused stream. Clicking a playing stream does nothing — the click can only ever start playback, never pause it |
| Double-click the video | Exits fullscreen, as it does without the side chat (the script provides both gestures, since the side layout blocks Kick's own handlers on the `<video>`) |
| Click Kick's follow / bell / subscribe / gift subs / share / report button in the stream info | Works as on Kick's page, without leaving fullscreen: the heart follows / unfollows, menus open next to the button, dialogs open over the player. Hovering shows Kick's tooltip. The avatar, name and category leave fullscreen and open the page |
| Click **Layout** (last in the group) | Opens the **Layout** menu above it. The first page has four pictures: chat on the **Left**, on the **Right**, as an **Overlay** on the video, or **No chat**. Under them are the chat's width (four presets, and a slider for any other), **Open chat on fullscreen** and **Messages only**, then the switches for **Stream info** and **Mute ads**. **More settings** has a page each for the **Overlay** (opacity, auto-hide, dock on the left), the **Stream info** (the parts it shows: picture, name, followers, rank, viewers, time live, title, category, tags, Kick's buttons; corner, size, soft / solid / glass / no backdrop and its opacity) and the **Controls** (auto-hide, hide delay). **Reset settings** is at the bottom once something differs from the defaults; it asks you to confirm. Close the menu with ✕, Esc, the button, or a click outside |
| Click a chatter's name in the side chat | Kick's user card opens beside the chat, above the stream info — on the chat's left when it's docked right, and on its right when it's docked left |
| Click the "Replying to …" line of a message in the side chat | Kick's **Thread** panel opens over the video, beside the chat |
| Click Kick's native **Hide chat** inside the chat panel | Split layout tears down, fullscreen video restored |
| Change stream quality | Side chat stays open. If the player reloads, it closes for that moment and comes back once the stream plays |
| Seek a live stream / "Go to live" | Side chat tears down automatically; **Chat** button is disabled until the player finishes reloading |
| Seek a VOD or clip | Side chat stays open; the chat replay follows |
| Exit fullscreen | DOM restored to its original state — chat returns to its original location |

A couple of things are available from the browser console:

```js
KickFullscreenChat.debug(true);     // persisted verbose logging (no argument toggles it)
KickFullscreenChat.version;         // the running version
KickFullscreenChat.lastErrors();    // recent page errors, oldest first (memory only)
```

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Button never appears in fullscreen | Open DevTools → Console and look for `[KickFullscreenChat]` log lines — the first is `[KickFullscreenChat] v<version> active`. If absent, check that the userscript is enabled for `kick.com` and that `@match https://kick.com/*` is present in the metadata block. |
| Button appears, clicking it does nothing | Kick has probably changed its chat markup: a "chat panel not found" notice appears and the console logs `chat container not found` with lookup diagnostics. Open an issue with them. |
| Something else misbehaves | Most past problems — settings opening on their own, Kick 404s, a setting reverting, the chat going black — were fixed in a specific release. Run `KickFullscreenChat.version` in the console, update if you're behind, then check the full list in [INSTALL.md → Troubleshooting](INSTALL.md#troubleshooting). |

## How it works

When Kick's player goes fullscreen, the script adds its buttons to Kick's own control bar, and puts them back each time Kick rebuilds the bar. Opening chat **moves Kick's own chat node** into a fixed slot beside the video and marks Kick's full-coverage player layers so CSS shrinks them to the remaining width — the player nodes themselves are never re-parented, so React can keep reconciling them (wrapping them is what used to send Kick to its 404 page). A quality change, live-stream seek or "Go to live" is caught in the capture phase, before Kick handles it, and tears the layout down first; the **Chat** button then stays disabled until the new stream has loaded. The stream-info overlay is a copy of Kick's channel card; its buttons press Kick's own, and since Kick renders its menus, dialogs and tooltips inside the fullscreen player, the script only has to move the ones tied to a button next to the overlay's copy. Leaving fullscreen puts the chat back exactly where it came from and removes everything the script added. Preferences live in one `localStorage` key, `kfc-settings`, and the script makes **no network requests** (`@grant none`).

## License

Licensed under the GNU General Public License v3.0. See [LICENSE](LICENSE).
