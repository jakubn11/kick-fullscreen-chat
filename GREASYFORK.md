# Kick Fullscreen Chat

Adds a Twitch-style **side chat** to the **fullscreen Kick player**: one click shrinks the video and docks the live chat beside it, with a **streamer-info overlay** on top.

## Latest changes

**0.39.0** — The chat stays open when you change the quality

- **Changed:** picking another quality in Kick's gear menu no longer closes the chat. If the player does reload, the chat closes for that moment and opens again by itself once the stream plays.

**0.38.2** — The chat stays open in the quality menu

- **Fixed:** in fullscreen, clicking the quality next to **Quality** in Kick's gear menu (such as `480p`) no longer closes the chat before you can choose one.
- **Changed:** the picture in the stream info has no green ring.

**0.38.1** — A tidier stream info row

- **Changed:** the parts under the stream's title have the same gap between them and no dots. The category, language, tags and followers have a green icon, like the viewers and the time.
- **Fixed:** a click on the streamer's name in the stream info leaves fullscreen and opens the channel's page. Before, it stayed in fullscreen and the title, category and language disappeared.

**0.38.0** — A new look

- **Changed:** menus are dark cards with a box for each subject, white titles and a green outline on what you chose. The chat's width, with a slider, and two chat switches are on the first page of the **Layout** menu.
- **Changed:** the stream info has no box: the picture, a bigger title, the name, viewers, how long the stream has been live and the channel's rank, on a soft gradient. The rank and the time can be turned off.
- **Changed:** the overlay chat is a rounded card.
- **Fixed:** the stream title is no longer cut off after a few words, and Kick's LIVE label no longer shows behind the stream info.
- **Fixed:** the player's buttons no longer look switched off with the stream info in a bottom corner.
- **Fixed:** less work in fullscreen while the chat is busy.

**0.37.0** — Pick the layout from pictures

- **Changed:** two buttons in fullscreen instead of four: **Chat** and **Layout**. Layout shows where the chat can go as four pictures: left, right, overlay and no chat. The chat moves as soon as you click one.
- **Changed:** the stream info and mute ads are switches on the same page. Everything else is under **More settings**.

**0.36.3** — The settings menu opens in its place

- **Fixed:** the buttons no longer jump to the corner of the player when the pointer leaves it.
- **Fixed:** the settings menu no longer hangs too high above its button.

**0.36.2** — The settings menu opens next to other scripts

- **Fixed:** with some other scripts or extensions on the page, the settings menu opened as an empty line.

**0.36.1** — Buttons work in Safari

- **Fixed:** in Safari, a click on the buttons in Kick's control bar could do nothing, so the settings menu didn't open.

**0.36.0** — The new look

- **Changed:** the **Chat**, layout, stream info and settings buttons moved into Kick's own control bar, beside Kick's gear, and come and go with it. A button that is on has a green icon.
- **Changed:** settings are a menu instead of a card, with a page each for the chat, the overlay, the stream info and the controls. Every setting is still there.
- **Changed:** the stream info is two lines of text on a soft gradient, and the overlay chat is a gradient instead of a box. The picture, followers, tags and Kick's buttons start turned off unless you had customised the stream info; turn them on in the settings.
- **Changed:** notices are one line above the seek bar. When Kick's chat crashes, the notice has a button that opens the side chat again.

Full history: [CHANGELOG.md](https://github.com/jakubn11/kick-fullscreen-chat/blob/main/CHANGELOG.md)

## Features

- **Chat button** in the fullscreen player's own control bar, beside Kick's gear — docks chat on the right (340px wide by default), or on the left via a setting
- **Resizable chat** — drag the divider to set the width (260–640px, at most 60% of the screen); drag past the minimum and release to close chat in one gesture; on Kick's older chat layout, channel points, Kicks and drops fold behind a **Show more** button (Kick's redesigned chat already keeps that row short)
- **Overlay mode** — the chat floats over the full-width video as a see-through card
- **Stream info** — the picture, title, channel, viewers, time live and rank in the corner you choose, fading with Kick's own controls. Add the category, followers, tags or Kick's follow / subscribe / gift / share / report buttons if you like; Kick's buttons work right there in fullscreen, and the profile / category links take you to the page
- **Layout menu** — four pictures for where the chat goes (left, right, overlay, no chat), the chat's width (presets or exact), open with fullscreen, messages only, switches for the stream info and mute ads, and **More settings**: the overlay, the stream info (each part on or off, its corner, size and backdrop), the controls (auto-hide, hide delay) and reset to defaults
- **Messages only** — optional: the docked chat shows just the messages, with no header, leaderboard, pinned message, message box, or Reply button and highlight on hover; the **Chat** button closes it
- **Mute ads** — optional: the player goes silent while Kick plays an ad and the sound comes back after it (ads are part of the stream, so they can't be skipped)
- **Auto-fade** — the controls hide after 2–8s of mouse inactivity (default 4s) and come back as soon as you move the mouse
- **Player gestures kept** — click a paused stream to resume it, double-click to exit fullscreen
- **Safe around reloads** — the Chat button is disabled while the player reloads (live-stream seek, "go to live"), so a click can't trigger Kick's 404 page; changing the quality or seeking a VOD or clip keeps the chat open
- **Clean exit** — leaving fullscreen puts chat back exactly where it was
- **Chat crash recovery** — if Kick's chat breaks while docked, the side chat closes so you can reopen it with one click, and the console lists the errors that led up to the crash
- **In Kick's language** — the buttons, the settings, the notices and the console follow the language Kick is shown in (28 languages), English otherwise
- One look with the other kick-* userscripts: dark cards with a box for each subject, white titles, and green for icons and what you chose

## How to use

Open any Kick channel and enter fullscreen with the player's fullscreen icon. The **Chat** button is in the player's control bar, beside Kick's gear.

| Action | Result |
|--------|--------|
| Click **Chat** | Video shrinks and chat docks beside it |
| Press **H** | Opens and closes the chat (not while you type) |
| Drag the divider | Resizes chat; the width is remembered |
| Double-click the divider | Resets chat width to 340px |
| Click **Layout** | Opens the menu: where the chat goes, the stream info, mute ads and **More settings** |
| Kick's buttons in the stream info | Work as on Kick's page, without leaving fullscreen |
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
