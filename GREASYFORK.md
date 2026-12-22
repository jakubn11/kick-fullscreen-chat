# Kick Fullscreen Chat

Adds a Twitch-style **side chat** to the **fullscreen Kick player**: one click shrinks the video and docks the live chat beside it, with a **streamer-info overlay** on top.

## Latest changes

**0.35.5** — Clearer settings

- **Changed:** section titles in the settings are bigger and bold, with a line above each section. The icon buttons show their name when you rest the pointer on them.
- **Fixed:** the **Overlay opacity** slider was called transparency in eleven languages, the opposite of what it does.
- **Fixed:** stream info in a bottom corner no longer covers kick-vod-resume's toast and skip buttons on a VOD.
- **Fixed:** screen readers get the name of every slider and hear which chat width is picked.

Full history: [CHANGELOG.md](https://github.com/jakubn11/kick-fullscreen-chat/blob/main/CHANGELOG.md)

## Features

- **Chat button** in the top-right of the fullscreen player — docks chat on the right (340px wide by default), or on the left via a setting
- **Resizable chat** — drag the divider to set the width (260–640px, at most 60% of the screen); drag past the minimum and release to close chat in one gesture; on Kick's older chat layout, channel points, Kicks and drops fold behind a **Show more** button (Kick's redesigned chat already keeps that row short)
- **Overlay mode** — switch between side-by-side and chat floating semi-transparently over the full-width video
- **Stream-info overlay** — avatar, name, title, category, tags and viewer count in the corner you choose, with Kick's follow / subscribe / gift / share / report buttons under it, fading with Kick's own controls; Kick's buttons work right there in fullscreen, and the profile / category links take you to the page
- **Fullscreen settings** — a status line with the current layout and width, overlay and stream-info opacity, the stream info (each part on or off, its corner, size and background), width presets, hide delay, dock side, control and overlay auto-hide, default overlay mode, auto-open chat on fullscreen, messages-only chat, mute ads, reset to defaults
- **Messages only** — optional: the docked chat shows just the messages, with no header, leaderboard, pinned message, message box, or Reply button and highlight on hover; the **Chat** button stays to close it
- **Mute ads** — optional: the player goes silent while Kick plays an ad and the sound comes back after it (ads are part of the stream, so they can't be skipped)
- **Auto-fade** — the controls hide after 2–8s of mouse inactivity (default 4s) and come back as soon as you move the mouse
- **Player gestures kept** — click a paused stream to resume it, double-click to exit fullscreen
- **Safe around reloads** — the Chat button is disabled while the player reloads (quality change, live-stream seek, "go to live"), so a click can't trigger Kick's 404 page; seeking a VOD or clip keeps the chat open
- **Clean exit** — leaving fullscreen puts chat back exactly where it was
- **Chat crash recovery** — if Kick's chat breaks while docked, the side chat closes so you can reopen it with one click, and the console lists the errors that led up to the crash
- **In Kick's language** — the button, the settings panel, the control labels and the console follow the language Kick is shown in (28 languages), English otherwise
- A dark control set with green accents that matches the other kick-* userscripts

## How to use

Open any Kick channel and enter fullscreen with the player's fullscreen icon. The **Chat** button appears in the top-right corner.

| Action | Result |
|--------|--------|
| Click **Chat** | Video shrinks and chat docks beside it |
| Press **H** | Opens and closes the chat (not while you type) |
| Drag the divider | Resizes chat; the width is remembered |
| Double-click the divider | Resets chat width to 340px |
| Layout toggle (while chat is open) | Switches between side-by-side and overlay |
| Info toggle | Hides or shows the stream-info overlay |
| Kick's buttons in the stream info | Work as on Kick's page, without leaving fullscreen |
| Settings gear | Opens fullscreen settings |
| "Replying to …" line of a message in the side chat | Opens Kick's thread panel over the video, beside the chat |
| Kick's **Hide chat** | Closes the side chat and restores the fullscreen video |
| **Chat** with **Messages only** on | Closes the side chat (Kick's header with **Hide chat** is hidden) |

## Privacy & permissions

- `@grant none` and **no network requests**.
- Your preferences are stored in one `localStorage` key, `kfc-settings`, and never leave your machine. No analytics, no tracking.
- The page's last 15 errors are kept in memory for crash diagnostics (`console.error` calls only while side chat is open) — never stored or sent anywhere.

## Compatibility

Developed and tested on **Safari** with the [Userscripts](https://apps.apple.com/app/userscripts/id1463298887) extension. Tampermonkey, Violentmonkey, ScriptCat and other managers should work too.

## Links

- Source code, changelog and issues: [github.com/jakubn11/kick-fullscreen-chat](https://github.com/jakubn11/kick-fullscreen-chat)
- What's new: [CHANGELOG.md](https://github.com/jakubn11/kick-fullscreen-chat/blob/main/CHANGELOG.md)

Licensed under GPL-3.0.
