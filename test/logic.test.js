// Behaviour tests for the script's own logic, run by test/run.sh (never on its
// own — see test/env.js for how the file is put together). They call the very
// code that ships: settings validation, saving and loading, the cross-tab
// settings merge, chat-width clamping, the page and button text matchers, and
// the recent-errors log.
//
// What they can't tell you: anything about Kick's real markup, the player, or
// fullscreen. The manual tests in docs/manual-testing.md still cover those.

const say = typeof print === 'function' ? print : console.log;
let failures = 0;
let passed = 0;

function check(name, got, want) {
  const g = JSON.stringify(got);
  const w = JSON.stringify(want);
  if (g === w) { passed++; return; }
  failures++;
  say(`FAIL ${name}: got ${g}, want ${w}`);
}

function table(fnName, fn, cases) {
  for (const [args, want] of cases) {
    check(`${fnName}(${args.map((a) => JSON.stringify(a)).join(', ')})`, fn(...args), want);
  }
}

// ── settings state ─────────────────────────────────────────────────────────

// Every persisted setting, by the name saveSettings writes it under.
const settings = () => ({
  chatWidth, chatSide, overlayOpacity, autoHideOverlayChat, autoHideControls,
  openChatAsOverlay, restoreChatOnFullscreen, messagesOnly, idleDelayMs, muteAds,
  infoHidden, infoBgOpacity,
  ...infoParts, infoPosition, infoSize, infoStyle, debug: debugOn,
});
const DEFAULTS = settings();
const NON_DEFAULTS = {
  chatWidth: 520, chatSide: 'left', overlayOpacity: 80, autoHideOverlayChat: false,
  autoHideControls: false, openChatAsOverlay: true, restoreChatOnFullscreen: false,
  messagesOnly: true, idleDelayMs: 7000, muteAds: true, infoHidden: true, infoBgOpacity: 20,
  infoShowAvatar: false, infoShowName: false, infoShowFollowers: false,
  infoShowRank: false,
  infoShowViewers: false, infoShowUptime: false, infoShowTitle: false, infoShowCategory: false, infoShowTags: false, infoShowActions: false,
  infoPosition: 'bottom-right', infoSize: 'large', infoStyle: 'glass', debug: true,
};
const reset = () => {
  chatWidth = DEFAULTS.chatWidth;
  chatSide = DEFAULTS.chatSide;
  overlayOpacity = DEFAULTS.overlayOpacity;
  autoHideOverlayChat = DEFAULTS.autoHideOverlayChat;
  autoHideControls = DEFAULTS.autoHideControls;
  openChatAsOverlay = DEFAULTS.openChatAsOverlay;
  restoreChatOnFullscreen = DEFAULTS.restoreChatOnFullscreen;
  messagesOnly = DEFAULTS.messagesOnly;
  idleDelayMs = DEFAULTS.idleDelayMs;
  muteAds = DEFAULTS.muteAds;
  infoHidden = DEFAULTS.infoHidden;
  infoBgOpacity = DEFAULTS.infoBgOpacity;
  for (const [key] of INFO_PARTS) infoParts[key] = DEFAULTS[key];
  infoPosition = DEFAULTS.infoPosition;
  infoSize = DEFAULTS.infoSize;
  infoStyle = DEFAULTS.infoStyle;
  debugOn = DEFAULTS.debug;
  active = false;
  store = {};
  storageThrows = false;
  calls = [];
  cssVars = {};
  flushSettings();
  store = {};
};
const after = (patch) => { reset(); applySettings(patch); return settings(); };
const field = (key) => (patch) => after(patch)[key];

check('defaults', DEFAULTS, {
  chatWidth: 340, chatSide: 'right', overlayOpacity: 55, autoHideOverlayChat: true,
  autoHideControls: true, openChatAsOverlay: false, restoreChatOnFullscreen: true,
  messagesOnly: false, idleDelayMs: 4000, muteAds: false, infoHidden: false, infoBgOpacity: 60,
  infoShowAvatar: true, infoShowName: true, infoShowFollowers: false,
  infoShowRank: true,
  infoShowViewers: true, infoShowUptime: true, infoShowTitle: true, infoShowCategory: false, infoShowTags: false, infoShowActions: false,
  infoPosition: 'top-left', infoSize: 'medium', infoStyle: 'soft', debug: false,
});

// ── applySettings: validation ──────────────────────────────────────────────

for (const bad of [null, undefined, 'x', 42, true, [], {}]) {
  check(`applySettings(${JSON.stringify(bad)}) changes nothing`, after(bad), DEFAULTS);
}
check('every valid field applies', after(NON_DEFAULTS), NON_DEFAULTS);
check('a partial object changes only its fields',
  after({ muteAds: true }), Object.assign({}, DEFAULTS, { muteAds: true }));

// Wrong types leave the current value alone.
check('wrong types change nothing', after({
  chatWidth: '520', chatSide: 'top', overlayOpacity: '80', autoHideOverlayChat: 'false',
  autoHideControls: 0, openChatAsOverlay: 1, restoreChatOnFullscreen: null, messagesOnly: 'on',
  idleDelayMs: '7000', muteAds: 'yes', infoHidden: {}, infoBgOpacity: [20],
  infoShowActions: 'no', infoShowTags: null, infoShowAvatar: 0, infoShowTitle: 'yes',
  infoPosition: 'middle', infoSize: 2, infoStyle: 'constructor', debug: 'on',
}), DEFAULTS);

// chatWidth: static bounds only, never the viewport (see applySettings).
table('chatWidth', field('chatWidth'), [
  [[{ chatWidth: 500 }], 500],
  [[{ chatWidth: 100 }], 260],
  [[{ chatWidth: 5000 }], 640],
  [[{ chatWidth: NaN }], 340],
  [[{ chatWidth: Infinity }], 340],
  [[{ chatWidth: -Infinity }], 340],
]);
// A wide saved width survives a narrow window at load (0.x regression the
// applySettings comment describes: 640 in a 700px window became 420).
window.innerWidth = 700;
check('chatWidth ignores a narrow viewport at load', field('chatWidth')({ chatWidth: 640 }), 640);
window.innerWidth = 1920;

table('chatSide', field('chatSide'), [
  [[{ chatSide: 'left' }], 'left'],
  [[{ chatSide: 'right' }], 'right'],
  [[{ chatSide: 'LEFT' }], 'right'],
  [[{ chatSide: '' }], 'right'],
]);
table('overlayOpacity', field('overlayOpacity'), [
  [[{ overlayOpacity: 40 }], 40],
  [[{ overlayOpacity: 0 }], 25],
  [[{ overlayOpacity: 100 }], 90],
  // JSON.parse turns 1e999 into Infinity; it clamps rather than leaks through.
  [[{ overlayOpacity: JSON.parse('1e999') }], 90],
]);
table('idleDelayMs', field('idleDelayMs'), [
  [[{ idleDelayMs: 3000 }], 3000],
  [[{ idleDelayMs: 0 }], 2000],
  [[{ idleDelayMs: 60000 }], 8000],
]);
table('infoBgOpacity', field('infoBgOpacity'), [
  [[{ infoBgOpacity: 0 }], 0],
  [[{ infoBgOpacity: -5 }], 0],
  [[{ infoBgOpacity: 95 }], 90],
]);

// ── saving and loading ─────────────────────────────────────────────────────

reset();
applySettings(NON_DEFAULTS);
saveSettings();
check('saveSettings writes every setting', JSON.parse(store[SETTINGS_KEY]), { ...NON_DEFAULTS, look: LOOK });
{
  const saved = store[SETTINGS_KEY];
  reset();
  store[SETTINGS_KEY] = saved;
  loadSettings();
  check('save → load round-trips every setting', settings(), NON_DEFAULTS);
}

reset();
loadSettings();
check('loadSettings with nothing saved changes nothing', settings(), DEFAULTS);

reset();
store[SETTINGS_KEY] = '{"chatWidth": 500,';
loadSettings();
check('loadSettings with corrupt JSON changes nothing', settings(), DEFAULTS);

reset();
store[SETTINGS_KEY] = 'null';
loadSettings();
check('loadSettings with a saved null changes nothing', settings(), DEFAULTS);

reset();
store[SETTINGS_KEY] = JSON.stringify(NON_DEFAULTS);
storageThrows = true;
let threw = false;
try { loadSettings(); saveSettings(); persistSettings(); flushSettings(); } catch (_) { threw = true; }
check('disabled storage never throws', threw, false);
check('disabled storage changes nothing', settings(), DEFAULTS);

// persistSettings: one write 300 ms after the first call, however many calls.
reset();
let writes = 0;
{
  const setItem = localStorage.setItem;
  localStorage.setItem = function (k, v) { writes++; return setItem.call(this, k, v); };
  chatWidth = 400; persistSettings();
  chatWidth = 410; persistSettings();
  chatWidth = 420; persistSettings();
  advance(299);
  check('persistSettings waits 300 ms', writes, 0);
  advance(1);
  check('persistSettings writes once', writes, 1);
  check('persistSettings writes the latest value', JSON.parse(store[SETTINGS_KEY]).chatWidth, 420);

  // flushSettings writes a pending save now, and only once.
  writes = 0;
  muteAds = true; persistSettings();
  flushSettings();
  check('flushSettings writes immediately', writes, 1);
  check('flushSettings wrote the pending change', JSON.parse(store[SETTINGS_KEY]).muteAds, true);
  advance(1000);
  check('flushSettings cancels the timer', writes, 1);
  flushSettings();
  check('flushSettings with nothing pending writes nothing', writes, 1);
  localStorage.setItem = setItem;
}

// ── another tab's change (onSettingsStorage) ───────────────────────────────

const storageEvent = (oldValue, newValue, key = SETTINGS_KEY) => ({
  key,
  oldValue: oldValue === null ? null : JSON.stringify(oldValue),
  newValue: newValue === null ? null : JSON.stringify(newValue),
});

reset();
onSettingsStorage(storageEvent({}, NON_DEFAULTS, 'some-other-key'));
check('other storage keys are ignored', [settings(), calls], [DEFAULTS, []]);
onSettingsStorage(storageEvent({}, null));
check('a removed key is ignored', [settings(), calls], [DEFAULTS, []]);
onSettingsStorage({ key: SETTINGS_KEY, oldValue: null, newValue: '{oops' });
check('a corrupt value is ignored', [settings(), calls], [DEFAULTS, []]);
onSettingsStorage(storageEvent(DEFAULTS, DEFAULTS));
check('an unchanged value does nothing', calls, []);

// The case onSettingsStorage exists for: this tab widened the chat (save still
// pending), another tab flipped a switch. Only the switch comes across.
reset();
chatWidth = 520;
onSettingsStorage(storageEvent(
  Object.assign({}, DEFAULTS, { muteAds: false }),
  Object.assign({}, DEFAULTS, { muteAds: true }),
));
check('only the changed field is applied', [chatWidth, muteAds], [520, true]);
check('the page is refreshed', calls, ['updateAdMuteWatch', 'syncControlState']);
check('the chat width CSS variable is reapplied', cssVars['--kfc-chat-width'], '520px');

reset();
active = true;
onSettingsStorage(storageEvent(DEFAULTS, Object.assign({}, DEFAULTS, { chatWidth: 600 })));
check('a width change from another tab applies', chatWidth, 600);
check('the player is nudged while side chat is open', calls.includes('nudgePlayerResize'), true);

// No old value (first save ever in the other tab): everything is new.
reset();
onSettingsStorage(storageEvent(null, NON_DEFAULTS));
check('no old value applies everything', settings(), NON_DEFAULTS);

// Invalid values from another tab are validated like a load.
reset();
onSettingsStorage(storageEvent(DEFAULTS, Object.assign({}, DEFAULTS, { chatWidth: 9999, chatSide: 'top' })));
check('another tab\'s values are validated', [chatWidth, chatSide], [640, 'right']);
reset();

// ── chat width clamping ────────────────────────────────────────────────────

table('clampChatWidth', clampChatWidth, [
  [[400, 1920], 400],
  [[100, 1920], 260],
  [[900, 1920], 640],
  // 60% of the viewport caps it…
  [[500, 600], 360],
  // …but never below the minimum.
  [[500, 300], 260],
  // A fractional pointer (HiDPI, page zoom) gives whole pixels, so a drag
  // that lands a hair off a preset still matches it.
  [[455.5, 1920], 456],
  [[339.6, 1920], 340],
]);
window.innerWidth = 800;
check('clampChatWidth reads the window by default', clampChatWidth(600), 480);
window.innerWidth = 1920;

// ── page and text matchers ─────────────────────────────────────────────────

const atPath = (fn) => (pathname) => { location.pathname = pathname; return fn(); };
table('getCurrentChannelPath', atPath(getCurrentChannelPath), [
  [['/xqc'], '/xqc'],
  [['/xqc/'], '/xqc'],
  [['/xqc/videos/abc-123'], '/xqc'],
  [['/'], null],
  [[''], null],
  [['/favicon.ico'], null],
]);
table('isRecordingPage', atPath(isRecordingPage), [
  [['/xqc/videos/abc-123'], true],
  [['/xqc/clips/clip_01ABC'], true],
  [['/xqc'], false],
  [['/xqc/videos'], false],
  [['/xqc/about'], false],
]);
location.pathname = '/xqc';

table('VIEWER_COUNT_RE', (t) => VIEWER_COUNT_RE.test(t), [
  [['770 Viewers'], true],
  [['1 viewer'], true],
  [['1,250 viewers'], true],
  [['1.250 Zuschauer'], true],
  [['1 234 sledujících'], true],
  [['12 diváků'], true],
  [['3 412 зрителей'], true],
  [['3 412 глядачів'], true],
  [['2 глядачі'], true],
  [['88 spectateurs'], true],
  [['770 viewership'], false],
  [['Viewers'], false],
  [['770'], false],
]);

table('QUALITY_OPTION_RE', (t) => QUALITY_OPTION_RE.test(t), [
  [['Auto'], true],
  [['source'], true],
  [['Original'], true],
  [['1080p60'], true],
  [['1080p 60'], true],
  [['720p'], true],
  [['160p'], true],
  [['Autoplay'], false],
  [['1080p60fps'], false],
  [['5p'], false],
  [['Quality'], false],
]);

table('GO_LIVE_RE', (t) => GO_LIVE_RE.test(t), [
  [['Go to live'], true],
  [['Jump to Live'], true],
  [['back to live'], true],
  [['Skip to live'], true],
  [['GoLive'], true],
  [['Live'], false],
  [['Go to live now'], false],
]);

// ── recent page errors ─────────────────────────────────────────────────────

table('clip', clip, [
  [['abc', 5], 'abc'],
  [['abcde', 5], 'abcde'],
  [['abcdef', 5], 'abcde…'],
]);

const circular = {};
circular.self = circular;
table('describeErrorValue', describeErrorValue, [
  [[new TypeError('x is undefined')], 'TypeError: x is undefined'],
  [['plain text'], 'plain text'],
  [[{ a: 1 }], '{"a":1}'],
  [[42], '42'],
  [[null], 'null'],
  [[undefined], 'undefined'],
]);
check('describeErrorValue(circular object)', describeErrorValue(circular), '[object Object]');

recentErrors.length = 0;
clock = 1700000000000;
const boom = new Error('boom');
recordError('error', ['Uncaught', boom]);
advance(2500);
{
  const [entry] = formatRecentErrors();
  check('recorded error source', entry.source, 'error');
  check('recorded error message joins every value', entry.message, 'Uncaught Error: boom');
  check('recorded error keeps the stack', entry.stack, String(boom.stack || ''));
  check('recorded error age', entry.ago, '2.5s');
}

recentErrors.length = 0;
recordError('console.error', ['x'.repeat(2000)]);
check('long messages are clipped', recentErrors[0].message.length, ERROR_TEXT_MAX + 1);

recentErrors.length = 0;
for (let i = 1; i <= RECENT_ERRORS_MAX + 5; i++) recordError('error', [`e${i}`]);
check('the log keeps the newest entries', recentErrors.length, RECENT_ERRORS_MAX);
check('the oldest entries go first',
  [recentErrors[0].message, recentErrors[RECENT_ERRORS_MAX - 1].message],
  ['e6', `e${RECENT_ERRORS_MAX + 5}`]);

recentErrors.length = 0;
let recordThrew = false;
try { recordError('error', null); } catch (_) { recordThrew = true; }
check('recordError never throws', recordThrew, false);

// ── words in Kick's language (0.29.0) ──────────────────────────────────────

{
  const langs = Object.keys(UI_TEXT);
  const keys = Object.keys(UI_TEXT.en);
  // Both sliders make a surface more solid, so both take the language's word
  // for opacity. Eight languages said "transparency" on the first, which reads
  // backwards. Compared by a stem, since the word is inflected in some.
  check('both opacity sliders use the same word in every language',
    langs.filter((l) => !UI_TEXT[l].overlayOpacity.toLowerCase().includes(UI_TEXT[l].opacity.toLowerCase().replace(/^ال/, '').slice(0, 6))), []);
  check('all 28 Kick languages have a table (Ukrainian since the 2026-11-27 pass)', langs.length, 28);
  const gaps = [];
  for (const lang of langs) {
    for (const k of keys) {
      const v = UI_TEXT[lang][k];
      if (typeof v !== 'string' || !v.trim()) gaps.push(`${lang}.${k}`);
    }
    for (const k of Object.keys(UI_TEXT[lang])) if (!keys.includes(k)) gaps.push(`${lang}.${k}?`);
    if (!/\{v\}/.test(UI_TEXT[lang].duplicate) || !/\{running\}/.test(UI_TEXT[lang].duplicate) ||
        !/\{v\}/.test(UI_TEXT[lang].active)) gaps.push(`${lang} placeholders`);
  }
  check('every table has every word, and the placeholders', gaps, []);

  // The labels this script puts on buttons must never read like Kick's own chat
  // toggle (our Chat button is skipped by id, so only it may say "Show chat"),
  // and must never send kick-quality-saver to our gear instead of Kick's.
  const labelKeys = ['moreActions', 'fewerActions', 'showMore', 'showLess', 'chat', 'loadingVideo',
    'close', 'closeSettings', 'openSettings', 'layout'];
  const unsafe = [];
  for (const lang of langs) {
    for (const k of labelKeys) {
      const v = UI_TEXT[lang][k].trim().toLowerCase();
      if (CHAT_TOGGLE_RE.test(v) || SHOW_CHAT_RE.test(v)) unsafe.push(`${lang}.${k} toggle`);
      if ((v.includes('settings') || v.includes('quality')) && !v.includes('chat')) unsafe.push(`${lang}.${k} kqs`);
    }
  }
  check('no button label looks like Kick\'s chat toggle or gear', unsafe, []);
  check('English labels stay as they were',
    [UI_TEXT.en.closeSettings, UI_TEXT.en.openSettings, UI_TEXT.en.moreActions, UI_TEXT.en.loadingVideo],
    ['Close fullscreen chat settings', 'Open fullscreen chat settings', 'Show more chat actions', 'Loading video...']);

  const langAt = (lang) => { document.documentElement.lang = lang; return uiText(); };
  check('Kick in Czech', [langAt('cs').chat, langAt('cs').showChat, langAt('cs').reset],
    ['Chat', 'Zobrazit chat', 'Obnovit nastavení']);
  check('a region subtag picks the language', langAt('pt-BR').hideChat, 'Ocultar chat');
  check('an unknown language falls back to English', langAt('xx').hideChat, 'Hide chat');
  check('no lang falls back to English', langAt('').chat, 'Chat');
  check('a prototype name is not a language', langAt('constructor').chat, 'Chat');
  delete document.documentElement.lang;
}

// ── chat crash, in any language (0.29.2) ───────────────────────────────────

{
  const slot = (text, hasList) => ({
    textContent: text,
    querySelector: (sel) => (sel === '#chatroom-messages' && hasList ? {} : null),
  });
  resetChatCrashState();
  check('a chat still loading (no list seen yet) is not a crash', chatCrashState(slot('', false), 1000), null);
  check('a working chat is not a crash', chatCrashState(slot('hello', true), 2000), null);
  check('the list just went missing: wait', chatCrashState(slot('', false), 3000), 'pending');
  check('still missing before the wait is over', chatCrashState(slot('', false), 3000 + CHAT_LIST_GONE_MS - 1), 'pending');
  check('back within the wait (a quick remount): not a crash', chatCrashState(slot('hi', true), 3000 + CHAT_LIST_GONE_MS - 1), null);
  chatCrashState(slot('Něco se pokazilo. Zkus to znovu později.', false), 10000);
  check('gone for the whole wait, in Czech: a crash',
    chatCrashState(slot('Něco se pokazilo. Zkus to znovu později.', false), 10000 + CHAT_LIST_GONE_MS), 'message list gone');
  resetChatCrashState();
  check('the English text counts at once', chatCrashState(slot('We are sorry, but something went wrong. Please try again later.', false), 1), 'error text');
  resetChatCrashState();
  // 0.31.6: with the list in the slot the text is a chat message, not Kick's fallback.
  check('a chat message quoting the English text is not a crash',
    chatCrashState(slot('viewer: we are sorry but something went wrong', true), 1), null);
  check('nor on a later pass, while the message is still on screen',
    chatCrashState(slot('viewer: we are sorry but something went wrong', true), 1 + CHAT_LIST_GONE_MS), null);
  resetChatCrashState();
}

// ── reply thread (0.31.5) ──────────────────────────────────────────────────

{
  const box = (hasList, children = 1) => ({
    childElementCount: children,
    querySelector: (sel) => (sel === '#chatroom-messages' && hasList ? {} : null),
    querySelectorAll: () => [],
  });
  const chatParent = box(true);
  const thread = box(true);
  const emptied = box(false, 0);
  const other = box(false);
  check('only a box with a message list is a thread, never the chat\'s own wrapper',
    findThreadBoxes({ children: [thread, emptied, other, chatParent] }, chatParent).map((b) => b === thread), [true]);

  const a = { name: 'a' };
  const b = { name: 'b' };
  const picked = (...args) => pickThreadBox(...args)?.name ?? null;
  check('no thread open', picked([], null, new Set()), null);
  check('a thread opens', picked([a], null, new Set()), 'a');
  check('the open thread stays (its box is empty while shown)', picked([], a, new Set([a])), 'a');
  check('another thread replaces it', picked([b], a, new Set([a])), 'b');
  check('a box still sliding out does not come back', picked([a], b, new Set([a, b])), 'b');
  check('order in the column does not matter', picked([b, a], null, new Set([a])), 'b');
  check('reopened while sliding out: Kick reuses the box', picked([a], null, new Set([a, b])), 'a');

  threadBox = { style: { transform: 'translateY(100vh)' } };
  threadHost = { style: { transform: '' } };
  followThreadSlide();
  check('the panel slides with Kick\'s box', threadHost.style.transform, 'translateY(100vh)');
  threadBox = null;
  threadHost = null;
}

// ── "Go to live", in any language (0.29.2) ─────────────────────────────────

{
  const el = (tag, text = '') => ({ tagName: tag.toUpperCase(), textContent: text });
  const btn = (kids, { aria = null, inMenu = false } = {}) => ({
    children: kids,
    getAttribute: (n) => (n === 'aria-label' ? aria : null),
    closest: () => (inMenu ? {} : null),
  });
  table('liveStatusText', liveStatusText, [
    [[btn([el('svg'), el('span', 'Přejít na LIVE')])], 'Přejít na LIVE'],
    [[btn([el('svg'), el('span', 'Zum Live')])], 'Zum Live'],
    [[btn([el('svg'), el('span', '前往直播')])], '前往直播'],
    // At the live edge it reads the literal "LIVE": nothing reloads.
    [[btn([el('svg'), el('span', 'LIVE')])], null],
    // Kick's other player buttons carry an aria-label…
    [[btn([el('svg'), el('span', 'Kvalita')], { aria: 'Nastavení' })], null],
    // …and its menus' rows sit inside role="menu".
    [[btn([el('svg'), el('span', '720p60')], { inMenu: true })], null],
    // Any other shape is not the status button.
    [[btn([el('svg')])], null],
    [[btn([el('span', 'Je mi 18+')])], null],
    [[btn([el('svg'), el('span', 'x'), el('span', 'y')])], null],
    [[btn([el('svg'), el('span', '')])], null],
    [[btn([el('svg'), el('span', 'a much longer label than any status')])], null],
    [[null], null],
  ]);
}

// ── folded chat bar (0.31.0: always folded) ───────────────────────────────

{
  const kids = (list) => list;
  const node = (opts) => Object.assign({
    id: '', children: [],
    querySelector(sel) {
      if (sel === 'button, a') return this.hasControl ? {} : null;
      return null;
    },
  }, opts);
  const send = { id: 'send-message-button' };
  const right = node({ hasControl: true, children: [send] });
  const classes = new Set();
  const slot = { classList: { toggle(c, on) { on ? classes.add(c) : classes.delete(c); }, contains: (c) => classes.has(c), remove: (c) => classes.delete(c) } };
  const savedGet = document.getElementById;
  document.getElementById = () => null;
  const barWith = (left) => {
    const bar = node({ children: kids(left.concat(right)) });
    bar.querySelector = (sel) => (sel === ':scope > * > #send-message-button' ? send : null);
    send.parentElement = right;
    return bar;
  };

  const full = barWith([node({ hasControl: true })]);
  check('chatBarHasLeft: points and Kicks', chatBarHasLeft(full, right), true);
  check('chatBarHasLeft: an empty left group', chatBarHasLeft(barWith([node()]), right), false);
  check('chatBarHasLeft: no left group', chatBarHasLeft(barWith([]), right), false);
  check('chatBarHasLeft: our own button is not something to fold',
    chatBarHasLeft(barWith([node({ id: BAR_MORE_ID, hasControl: true })]), right), false);

  chatSlot = slot;
  chatBar = full;
  fitChatBar();
  check('fitChatBar folds a bar with points and Kicks, whatever its width', classes.has('kfc-bar-folded'), true);
  classes.add('kfc-bar-open');
  chatBar = barWith([node()]);
  fitChatBar();
  check('fitChatBar unfolds (and closes) a bar with nothing to fold',
    [classes.has('kfc-bar-folded'), classes.has('kfc-bar-open')], [false, false]);
  chatSlot = null;
  chatBar = null;
  document.getElementById = savedGet;
}

// ── stream info: the title is not a profile link (0.31.7) ──────────────────

{
  // A stand-in for querySelectorAll over a flat list of nodes. It knows only
  // the shapes these selectors use — a comma list of `tag`, `[attr]`,
  // `[attr="v"]`, `[attr*="v" i]` and `:not([attr="v"])` — and throws on any
  // other, so a selector it can't judge fails the run instead of passing.
  const attrMatches = (node, token) => {
    const m = /^\[([\w-]+)(?:(\*?=)"([^"]*)"(\s+i)?)?\]$/.exec(token);
    if (!m) throw new Error(`attribute shape the stand-in does not know: ${token}`);
    const got = node.attrs[m[1]];
    if (got == null) return false;
    if (!m[2]) return true;
    const a = m[4] ? got.toLowerCase() : got;
    const b = m[4] ? m[3].toLowerCase() : m[3];
    return m[2] === '=' ? a === b : a.includes(b);
  };
  const partMatches = (node, part) => {
    let rest = part.trim();
    const tag = /^[a-z][a-z0-9]*/i.exec(rest);
    if (tag) {
      if (node.tagName.toLowerCase() !== tag[0].toLowerCase()) return false;
      rest = rest.slice(tag[0].length);
    }
    while (rest) {
      const not = /^:not\((\[[^\]]+\])\)/.exec(rest);
      const attr = not ? null : /^\[[^\]]+\]/.exec(rest);
      if (not) {
        if (attrMatches(node, not[1])) return false;
      } else if (attr) {
        if (!attrMatches(node, attr[0])) return false;
      } else {
        throw new Error(`selector shape the stand-in does not know: ${part}`);
      }
      rest = rest.slice((not || attr)[0].length);
    }
    return true;
  };
  const node = (tag, attrs = {}, within = null) => ({
    tagName: tag.toUpperCase(),
    attrs,
    listens: [],
    dataset: {},
    style: { setProperty() {} },
    closest: () => within,
    querySelector: () => null,
    setAttribute(name, value) { this.attrs[name] = value; },
    addEventListener(type) { this.listens.push(type); },
  });
  const card = (nodes) => ({
    querySelectorAll: (sel) => nodes.filter((n) => sel.split(',').some((part) => partMatches(n, part))),
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
  });
  const TITLE = { 'data-testid': 'livestream-title' };

  const avatar = node('img');
  const name = node('h1');
  const title = node('h2', Object.assign({}, TITLE));
  const classedTitle = node('h2', Object.assign({ class: 'channel-name-ish' }, TITLE));
  const otherHeading = node('h2');
  const classedName = node('span', { class: 'Channel-Name_abc' });
  const plain = node('span', { class: 'text-sm' });
  makeProfileAffordancesClickable(card([avatar, name, title, classedTitle, otherHeading, classedName, plain]));
  check('the avatar, the name heading and name-shaped classes are profile links',
    [avatar, name, otherHeading, classedName].map((n) => [n.attrs.role, n.listens]),
    Array(4).fill(['link', ['click', 'keydown']]));
  check('the stream title is not a profile link, whatever its class',
    [title, classedTitle].map((n) => [n.attrs.role || null, n.attrs.tabindex || null, n.listens]),
    Array(2).fill([null, null, []]));
  check('nor is unrelated text', [plain.attrs.role || null, plain.listens], [null, []]);

  // Since the redesign the name's button is inside the heading. Left unwired it
  // counts as one of Kick's plain buttons, pressed without leaving fullscreen.
  const inner = node('button');
  const heading = Object.assign(node('h1'), { querySelector: () => inner });
  makeProfileAffordancesClickable(card([heading]));
  check('a name whose button is inside the heading is wired on the button',
    [inner.dataset.kfcNavWired, inner.listens, heading.listens], ['true', ['click', 'keydown'], []]);

  // A click that opens a page waits for fullscreen to end, and is dropped when
  // it doesn't: Kick would turn the page behind it into the channel's own.
  const saved = [document.fullscreenElement, document.exitFullscreen, setTimeout, Date.now, Promise.resolve];
  let clock = 0;
  let ran = 0;
  let stays = true;
  document.fullscreenElement = {};
  document.exitFullscreen = () => { if (!stays) document.fullscreenElement = null; };
  setTimeout = (fn, ms) => { clock += ms; fn(); };
  Date.now = () => clock;
  Promise.resolve = () => ({ then: (fn) => fn() });
  exitFullscreenBeforeAction(() => { ran++; });
  check('still in fullscreen, so the click is dropped', ran, 0);
  stays = false;
  exitFullscreenBeforeAction(() => { ran++; });
  check('out of fullscreen, so it goes on', ran, 1);
  exitFullscreenBeforeAction(() => { ran++; });
  check('and at once when there was no fullscreen', ran, 2);
  [document.fullscreenElement, document.exitFullscreen, setTimeout, Date.now, Promise.resolve] = saved;

  // The original a profile click is relayed to: the name's own link, not
  // whatever wraps the title that comes before it in the card.
  const nameLink = { link: 'name' };
  infoOverlaySource = card([
    node('h2', Object.assign({}, TITLE), { link: 'title' }),
    node('h1', {}, nameLink),
  ]);
  check('the native profile target is found from the name, past the title',
    findNativeProfileTarget(), nameLink);
  infoOverlaySource = null;
}

// ── an enable deferred across a reload (0.31.7) ───────────────────────────

{
  notices = [];

  // The stream's <video>, with the listeners the script puts on it. fire()
  // calls the ones present when the event starts, as a real dispatch does.
  const video = Object.assign(new Element(), {
    readyState: 0,
    listeners: {},
    closest: () => null,
    addEventListener(type, fn) {
      this.listeners[type] = (this.listeners[type] || []).filter((f) => f !== fn).concat(fn);
    },
    removeEventListener(type, fn) {
      this.listeners[type] = (this.listeners[type] || []).filter((f) => f !== fn);
    },
    fire(type) { (this.listeners[type] || []).slice().forEach((fn) => fn()); },
  });
  const fs = { querySelectorAll: (sel) => (sel === 'video' ? [video] : []) };
  document.fullscreenElement = fs;
  // The fake page has no chat, so an enable that gets past the video checks
  // ends at the "chat panel not found" notice: that is how these tests see it.
  const enableRan = () => notices.pop() === UI_TEXT.en.chatNotFound;
  const state = () => [pendingVideoEl === video, videoReloading, enableRan()];

  // Fullscreen entered before the player has a source, with auto-open on.
  startVideoLoadingMonitor(fs);
  enableSideChat(fs);
  check('no source yet: the enable waits for the video', state(), [true, false, false]);
  video.fire('loadstart');
  video.readyState = 4;
  video.fire('loadeddata');
  video.fire('canplay');
  check('ready, but inside the grace delay: still waiting', state(), [true, true, false]);
  advance(VIDEO_READY_GRACE_MS - 1);
  check('not a moment before the grace delay ends', state(), [true, true, false]);
  advance(1);
  check('the grace delay ends: the waiting enable runs', state(), [false, false, true]);
  enableSideChat(fs);
  check('a Chat click right afterwards is not swallowed by a stale wait', enableRan(), true);
  advance(10000);
  check('and nothing runs a second time', state(), [false, false, false]);

  // Where a quality change does reload the player, the chat comes back with it.
  const reload = (pickedAgo) => {
    qualityPickedAt = Date.now() - pickedAgo;
    active = true;
    teardownForReload('test');
    active = false; // what the teardown does when there is a layout
    video.fire('loadstart');
    video.fire('canplay');
    advance(VIDEO_READY_GRACE_MS);
    return enableRan();
  };
  const plainReload = () => {
    video.fire('loadstart');
    video.fire('canplay');
    advance(VIDEO_READY_GRACE_MS);
    return enableRan();
  };
  check('a reload right after a quality pick reopens the chat', reload(100), true);
  check('once', plainReload(), false);
  check('a reload long after the pick does not', reload(QUALITY_RELOAD_MS + 1), false);
  qualityPickedAt = 0;

  // The protection this must not weaken: a reload with nothing waiting (side
  // chat torn down for a live seek) opens nothing by itself.
  video.fire('loadstart');
  video.fire('canplay');
  advance(VIDEO_READY_GRACE_MS);
  check('a reload with nothing waiting opens nothing', state(), [false, false, false]);

  // A video that stopped being ready by the end of the grace delay.
  video.readyState = 0;
  enableSideChat(fs);
  video.fire('loadstart');
  video.readyState = 4;
  video.fire('canplay');
  video.readyState = 1;
  advance(VIDEO_READY_GRACE_MS);
  check('not ready when the grace delay ends: keeps waiting, flag stays up', state(), [true, true, false]);
  video.readyState = 4;
  video.fire('canplay');
  advance(VIDEO_READY_GRACE_MS);
  check('ready the next time round: runs', state(), [false, false, true]);

  // A second start while the layout is up would mount it twice.
  video.readyState = 0;
  enableSideChat(fs);
  video.fire('loadstart');
  video.readyState = 4;
  video.fire('canplay');
  active = true;
  advance(VIDEO_READY_GRACE_MS);
  check('side chat opened meanwhile: the wait is dropped, nothing runs', state(), [false, false, false]);
  active = false;

  clearPendingEnable();
  stopVideoLoadingMonitor();
  advance(10000);
  frames = [];
  delete document.fullscreenElement;
  delete document.createElement;
  document.body = null;
}

// ── stream info: a card that comes back later (0.31.7) ─────────────────────

{
  const attached = new Set();
  const savedAll = document.querySelectorAll;
  let liveCard = null;
  let liveViewer = null;
  let cardLookups = 0;
  let viewerLookups = 0;
  document.querySelectorAll = (sel) => {
    if (sel === STREAMER_INFO_SELECTORS[0]) { cardLookups++; return liveCard ? [liveCard] : []; }
    if (sel === VIEWER_COUNT_SELECTORS[0]) { viewerLookups++; return liveViewer ? [liveViewer] : []; }
    return [];
  };
  document.body = { contains: (n) => attached.has(n) };
  const mount = (name) => { const n = { name, getClientRects: () => [{}] }; attached.add(n); return n; };
  const shown = () => [infoOverlaySource && infoOverlaySource.name, infoViewerSource && infoViewerSource.name];

  // Kick takes the card (with the viewer count in it) away and mounts the
  // next one a few seconds later.
  infoOverlay = {};
  infoOverlaySource = mount('card A');
  infoViewerSource = mount('viewers A');
  attached.clear();
  refindInfoSources();
  check('the card left and nothing replaced it', shown(), [null, null]);
  frames = [];
  infoOverlayPending = false;
  for (let i = 0; i < 3; i++) advance(INFO_SOURCE_RETRY_MS);
  check('still nothing: the card is looked for once a second', [shown(), cardLookups], [[null, null], 4]);
  check('the viewer count is not polled for', viewerLookups, 1);
  liveCard = mount('card B');
  liveViewer = mount('viewers B');
  advance(INFO_SOURCE_RETRY_MS);
  check('the card that mounted later is picked up, and its viewer count', shown(), ['card B', 'viewers B']);
  check('the overlay is redrawn from it', [frames.length, infoOverlayPending], [1, true]);
  const lookups = [cardLookups, viewerLookups];
  for (let i = 0; i < 5; i++) advance(INFO_SOURCE_RETRY_MS);
  check('the search stops once the card is back', [cardLookups, viewerLookups], lookups);

  // The same-frame swap, as before: no waiting involved.
  attached.delete(liveCard);
  liveCard = mount('card C');
  refindInfoSources();
  check('a card swapped in the same frame is re-attached at once', shown(), ['card C', 'viewers B']);
  for (let i = 0; i < 5; i++) advance(INFO_SOURCE_RETRY_MS);
  check('with no search left running', cardLookups, lookups[0] + 1);

  // Only the viewer count gone: the card is there, so nothing polls.
  attached.delete(liveViewer);
  liveViewer = null;
  refindInfoSources();
  const afterViewerLoss = [cardLookups, viewerLookups];
  for (let i = 0; i < 5; i++) advance(INFO_SOURCE_RETRY_MS);
  check('a lost viewer count alone starts no search',
    [shown(), cardLookups, viewerLookups], [['card C', null], afterViewerLoss[0], afterViewerLoss[1]]);

  // Leaving fullscreen while the card is missing ends the search.
  attached.clear();
  liveCard = null;
  refindInfoSources();
  stopInfoSourceWatcher();
  const atStop = cardLookups;
  liveCard = mount('card D');
  for (let i = 0; i < 5; i++) advance(INFO_SOURCE_RETRY_MS);
  check('stopping the watcher ends the search', [cardLookups, infoOverlaySource], [atStop, null]);

  infoOverlay = null;
  infoOverlaySource = null;
  infoViewerSource = null;
  infoOverlayPending = false;
  frames = [];
  document.querySelectorAll = savedAll;
  document.body = null;
}

// ── chatter text is not a control or the viewer count (0.31.8) ────────────

{
  // An element inside whichever of Kick's containers `within` names; closest()
  // answers only for a selector list that names one of them.
  class Node extends Element {
    constructor(text, within = []) { super(); this.textContent = text; this.within = within; }
    closest(sel) {
      const parts = sel.split(',').map((x) => x.trim());
      return this.within.some((w) => parts.includes(w)) ? {} : null;
    }
  }
  const inCard = (t) => new Node(t, ['#user-identity']);
  const inChat = (t) => new Node(t, ['#channel-chatroom']);
  const free = (t) => new Node(t);

  table('isChatterText', isChatterText, [
    [[inCard('720p')], true],
    [[inChat('5 viewers')], true],
    [[free('720p')], false],
    [[null], false],
  ]);
  // The matcher alone still reads a username as a quality option, which is
  // why the click handler asks isChatterText first.
  check('a quality-looking username matches the text test', isQualityOptionClick(inCard('720p')), '720p');

  // Kick's menu shows the current rung on the entry that opens the list.
  check('the Quality entry is not a choice',
    isQualityOptionClick(new Node('480p', ['[role="menuitem"]'])), null);
  check('a rung in the list is',
    isQualityOptionClick(new Node('480p', ['[role="menuitemradio"]'])), '480p');

  const badge = free('1 234 viewers');
  check('a chat message is not the viewer count',
    pickViewerCountText([inChat('5 viewers'), badge]), badge);
  check('nor is the chatter card',
    pickViewerCountText([inCard('9 viewers'), inChat('5 viewers')]), null);
  check('the shortest real badge still wins',
    pickViewerCountText([free('12 345 viewers'), badge, free('9 viewers')]).textContent, '9 viewers');
}

// ── pointer movement only redraws when the idle state changes (0.31.9) ────

{
  reset();
  const move = () => onFsMouseMove({ isTrusted: true, target: null });
  const syncs = () => calls.filter((c) => c === 'syncControlState').length;
  idleFsEl = null;
  onFsMouseMove();
  check('an entry without an event always redraws', syncs(), 1);
  move(); move(); move();
  check('moves while the controls are up redraw nothing', syncs(), 1);
  advance(idleDelayMs);
  check('going idle redraws', [appliedIdleState, syncs()], ['controls-idle', 2]);
  move();
  check('the first move after idle redraws', [appliedIdleState, syncs()], ['awake', 3]);
  move();
  check('and the next one does not', syncs(), 3);
  advance(idleDelayMs - 1);
  move();
  advance(idleDelayMs - 1);
  check('each move still pushes the fade back', appliedIdleState, 'awake');
  advance(1);
  check('until the pointer rests', appliedIdleState, 'controls-idle');
  onFsMouseMove({ isTrusted: false, target: null });
  check('a synthetic keep-alive move is ignored', appliedIdleState, 'controls-idle');
  stopIdleTracking();
}

// ── The settings menu ──────────────────────────────────────────────────────
// The pages are plain lists of rows (createFamilyMenu draws them).
{
  reset();
  const labels = (page) => page().rows.filter(Boolean).filter((r) => !r.line).map((r) => r.head || r.label);
  const row = (page, label) => page().rows.filter(Boolean).find((r) => r.label === label);
  check('the first page: the layouts as pictures, the chat, the stream, then the rest', labels(layoutPage),
    ['Layout', 'Left', 'Right', 'Overlay', 'No chat', 'Chat', 'Compact', 'Default', 'Wide', 'Max', 'Chat width',
      'Open chat on fullscreen', 'Messages only', 'Stream info', 'Mute ads', 'More settings']);
  check('the other settings: one row per topic', labels(settingsPage),
    ['Overlay', 'Stream info', 'Controls']);
  check('each says what it is set to', settingsPage().rows.filter((r) => r && r.page).map((r) => r.value),
    ['55%', 'Top left', '4s']);
  check('Stream info: every choice on the one page, each under its name',
    labels(infoPage),
    ['Shown parts', 'Picture', 'Name', 'Followers', 'Rank', 'Viewers', 'Time live', 'Title', 'Category', 'Tags', 'Buttons',
      'Position', 'Top left', 'Top right', 'Bottom left', 'Bottom right',
      'Size', 'Small', 'Medium', 'Large', 'Backdrop', 'Solid', 'Soft', 'Glass', 'None', 'Opacity']);
  const partsBefore = infoPage().status;
  row(infoPage, 'Tags').flip();
  check('and the header counts the parts shown', [partsBefore, infoPage().status], ['6/10', '7/10']);
  check('a part changes its setting and nothing else',
    [infoParts.infoShowTags, infoParts.infoShowTitle, row(infoPage, 'Tags').on], [true, true, true]);
  check('which Reset can then undo', labels(settingsPage).pop(), 'Reset settings');
  const resetRow = row(settingsPage, 'Reset settings');
  check('and asks before it does', [resetRow.danger, resetRow.confirm, resetRow.cancel], [true, 'Confirm reset', 'Cancel']);
  resetRow.run();
  check('Reset puts every default back', settings(), DEFAULTS);
  const positions = () => infoPage().rows.filter((r) => r && r.pick).slice(0, 4);
  positions()[3].pick();
  check('a choice marks what is picked',
    [infoPosition, positions().map((r) => r.checked)], ['bottom-right', [false, false, false, true]]);
  infoStyle = 'solid';
  check('only a see-through backdrop has an opacity to set', labels(infoPage).includes('Opacity'), false);
  reset();
  check('the width presets, the current one marked',
    layoutPage().rows.filter((r) => r && r.pick && !r.pic).map((r) => [r.label, r.checked]),
    [['Compact', false], ['Default', true], ['Wide', false], ['Max', false]]);
  check('the slider sets any width between', [row(layoutPage, 'Chat width').slide(455), chatWidth], ['455px', 455]);
  check('a width between presets picks none, and reads in px',
    [layoutPage().rows.some((r) => r && r.pick && !r.pic && r.checked), row(layoutPage, 'Chat width').value], [false, '455px']);
  const chosen = () => layoutPage().rows.filter((r) => r && r.pic && r.checked).map((r) => r.label).join();
  check('no chat open: that is the layout', chosen(), 'No chat');
  active = true;
  check('open chat: the side it is on', chosen(), 'Right');
  row(layoutPage, 'Left').pick();
  check('a picture moves the chat, for the next time too', [chosen(), chatSide, openChatAsOverlay], ['Left', 'left', false]);
  row(layoutPage, 'Overlay').pick();
  check('over the video it keeps its side', [chosen(), chatSide, overlayMode, openChatAsOverlay], ['Overlay', 'left', true, true]);
  check('and only then the side is a switch of its own',
    [labels(overlayPage).includes('Dock chat on left'), (overlayMode = false, labels(overlayPage).includes('Dock chat on left'))], [true, false]);
  overlayMode = true;
  row(layoutPage, 'Right').pick();
  check('and comes back beside it', [chosen(), chatSide, overlayMode, openChatAsOverlay], ['Right', 'right', false, false]);
  document.documentElement.lang = 'cs';
  check('the menu follows Kick\'s language', labels(layoutPage)[2], 'Vpravo');
  delete document.documentElement.lang;
  reset();
}

// ── The new default look of the stream info ────────────────────────────────
{
  const old = { ...DEFAULTS };
  for (const [key] of INFO_PARTS) old[key] = true;
  const parts = (s) => INFO_PARTS.filter(([key]) => s[key]).map(([, part]) => part).join();
  check('never touched: the new default', parts(withNewLook(old)), 'avatar,name,rank,viewers,uptime,title');
  check('other settings stay', withNewLook({ ...old, chatWidth: 520 }).chatWidth, 520);
  check('one part turned off: kept as chosen',
    parts(withNewLook({ ...old, infoShowAvatar: false })), 'name,followers,rank,viewers,uptime,title,category,tags,actions');
  check('moved to another corner: kept', parts(withNewLook({ ...old, infoPosition: 'top-right' })), parts(old));
  check('only once: a saved look is left alone', parts(withNewLook({ ...old, look: LOOK })), parts(old));
  const second = { ...old, look: 2, infoStyle: 'soft' };
  delete second.infoShowRank;
  delete second.infoShowUptime;
  for (const key of Object.keys(second).filter((k) => /^infoShow/.test(k))) second[key] = ['infoShowName', 'infoShowViewers', 'infoShowTitle', 'infoShowCategory'].includes(key);
  check('the default of look 2: the new parts',
    [parts(withNewLook(second)), withNewLook(second).infoStyle], ['avatar,name,rank,viewers,uptime,title', 'soft']);
  check('parts chosen in it stay',
    [parts(withNewLook({ ...second, infoShowTags: true })), withNewLook({ ...second, infoShowTags: true }).infoStyle],
    ['name,viewers,title,category,tags', 'soft']);
  check('a backdrop that was picked stays', withNewLook({ ...second, infoStyle: 'glass' }).infoStyle, 'glass');
  const third = { ...old, look: 3, infoStyle: 'solid', infoShowTags: true, infoShowRank: false };
  check('the bar of look 3 becomes the gradient, its parts as chosen',
    [withNewLook(third).infoStyle, parts(withNewLook(third)) === parts(third)], ['soft', true]);
  check('another backdrop picked there stays', withNewLook({ ...third, infoStyle: 'none' }).infoStyle, 'none');
  check('the bar picked again is kept', withNewLook({ ...second, look: LOOK, infoStyle: 'solid' }).infoStyle, 'solid');
  check('the gradient picked is kept', withNewLook({ ...second, look: LOOK }).infoStyle, 'soft');
}

// ── Kick's December 2026 redesign: chat bar, stream info card ──────────────

{
  // A tree of stand-in nodes with a querySelector that knows the simple
  // selectors these lookups use (`tag`, `#id`, `[attr="v"]`, comma lists)
  // and throws on any other, so a selector it can't judge fails the run.
  const matchOne = (n, sel) => {
    sel = sel.trim();
    let m;
    if ((m = /^\[([\w-]+)="([^"]*)"\]$/.exec(sel))) return n.attrs[m[1]] === m[2];
    if ((m = /^#([\w-]+)$/.exec(sel))) return n.attrs.id === m[1];
    if (/^[a-z][a-z0-9]*$/.test(sel)) return n.tag === sel;
    throw new Error(`stand-in querySelector can't judge ${sel}`);
  };
  const t = (tag, attrs, kids = []) => {
    const n = { tag, attrs: attrs || {}, children: kids, parentElement: null };
    kids.forEach((k) => { k.parentElement = n; });
    n.querySelector = (sel) => {
      const walk = (x) => {
        for (const k of x.children) {
          if (sel.split(',').some((part) => matchOne(k, part))) return k;
          const hit = walk(k);
          if (hit) return hit;
        }
        return null;
      };
      return walk(n);
    };
    return n;
  };

  // Chat bar. Before the redesign: [points] [gear + send]. After it the
  // send button is in the message-input row and the bar is only
  // [points] [gear].
  const oldSend = t('button', { id: 'send-message-button' });
  const oldBar = t('div', {}, [t('div', {}, [t('button', { 'data-testid': 'channel-points-button' })]), t('div', {}, [t('button', {}), oldSend])]);
  check('chatBarFromSend: the old bar holds the send button', chatBarFromSend(oldSend) === oldBar, true);
  const newSend = t('button', { id: 'send-message-button' });
  const inputRow = t('div', {}, [t('div', {}, [t('div', { 'data-testid': 'chat-input', contenteditable: 'true' })]), newSend]);
  t('div', {}, [inputRow, t('div', {}, [t('div', {}), t('div', {})])]);
  check('chatBarFromSend: send beside the message box is no bar to fold', chatBarFromSend(newSend), null);
  check('chatBarFromSend: no send button', chatBarFromSend(null), null);

  // Stream info card, before: [card: avatar, name, title, category] [actions].
  const follow = () => t('button', { 'data-testid': 'follow-button' });
  const oldActions = t('div', {}, [t('div', {}, [follow()])]);
  const oldCard = t('div', {}, [t('div', {}, [t('img', {}), t('h1', {})]), oldActions]);
  check('findInfoActionColumn: the old card\'s second child', findInfoActionColumn(oldCard) === oldActions, true);
  // After: [row: [avatar, name] [more, follow]] [title card].
  const newActions = t('div', {}, [t('div', {}, [t('button', {})]), t('div', {}, [follow()])]);
  const row = t('div', {}, [t('div', {}, [t('div', { 'data-testid': 'channel-avatar' }), t('h1', { 'data-testid': 'channel-username' })]), newActions]);
  const newCard = t('div', {}, [row, t('div', {}, [t('div', { 'data-testid': 'title-card' })])]);
  check('findInfoActionColumn: the new card\'s action group, inside its first row', findInfoActionColumn(newCard) === newActions, true);
  check('findInfoActionColumn: its parent is the row that gets stacked', findInfoActionColumn(newCard).parentElement === row, true);
  check('findInfoActionColumn: a card with no follow button', findInfoActionColumn(t('div', {}, [t('h1', {})])), null);

  // withActionColumn: a card that already holds the follow button is the
  // whole card; its display: contents parent would clone to nothing.
  t('div', {}, [newCard]);
  check('withActionColumn: a card holding the follow button stays itself', withActionColumn(newCard, null) === newCard, true);
  // A wrapper between the card and the parent it shares with the buttons.
  const nested = t('div', {}, [t('div', { 'data-testid': 'channel-avatar' })]);
  const shared = t('div', {}, [t('div', {}, [nested]), t('div', {}, [follow()])]);
  shared.getBoundingClientRect = nested.parentElement.getBoundingClientRect = () => ({ height: 100 });
  shared.contains = (n) => n === 'player';
  nested.parentElement.contains = () => false;
  check('withActionColumn: looks past a wrapper', withActionColumn(nested, null) === shared, true);
  check('withActionColumn: never a box with the player in it', withActionColumn(nested, 'player') === nested, true);

  // The viewer count: the card's shown copy, not the hidden mobile copy
  // (which never updates) or the chip inside the player.
  const vc = (name, shown) => ({ name, getClientRects: () => (shown ? [{}] : []) });
  const chip = vc('player chip', true);
  const player = { contains: (n) => n === chip };
  const hidden = vc('mobile copy', false);
  const card = vc('card', true);
  check('pickViewerCountNode: skips the player chip and the hidden copy',
    pickViewerCountNode([chip, hidden, card], player).name, 'card');
  check('pickViewerCountNode: nothing shown outside the player', pickViewerCountNode([chip, hidden], player), null);

  // The title's translation toggle shares a box with the title; a tag pill
  // sits in the category row.
  const translate = t('button', {});
  t('div', {}, [t('div', {}, [t('h2', { 'data-testid': 'livestream-title' })]), translate]);
  check('isTitleControl: the translation toggle beside the title', isTitleControl(translate), true);
  const pill = t('button', {});
  t('div', {}, [t('a', {}), pill]);
  check('isTitleControl: a tag pill in the category row', isTitleControl(pill), false);

  // Kick's category row since the redesign: [category] [scroller: event pill
  // (its link inside a <span>), language badge]. Show tags hides them all.
  const node = (tag, text, kids = []) => {
    const n = {
      tag, textContent: text, children: kids, nextElementSibling: null, marked: false,
      classList: { add: (c) => { if (c === 'kfc-info-tag') n.marked = true; } },
      matches: (sel) => (sel === EVENT_PILL_SEL ? tag === 'event-link' : tag === sel),
    };
    kids.forEach((k, i) => { k.nextElementSibling = kids[i + 1] || null; });
    n.querySelector = (sel) => {
      const parts = sel.split(',').map((p) => p.trim());
      for (const k of kids) {
        const hit = parts.some((p) => k.matches(p)) ? k : k.querySelector(sel);
        if (hit) return hit;
      }
      return null;
    };
    return n;
  };
  const eventPill = node('span', 'GENK', [node('event-link', 'GENK', [node('svg', '')])]);
  const language = node('div', 'Czech', [node('span', 'Czech')]);
  const scroller = node('div', 'GENKCzech', [eventPill, language]);
  const category = node('a', 'Grand Theft Auto V');
  node('div', '', [category, scroller]);
  const lastTag = markTagPills(category);
  check('markTagPills: the event pill wrapped in a span, the language badge and their box',
    [eventPill.marked, language.marked, scroller.marked, lastTag === scroller], [true, true, true, true]);
  check('markTagPills: the category is no tag', category.marked, false);
}

// ── How long the stream has been live ──────────────────────────────────────
{
  const now = Date.parse('2026-12-24T23:15:45Z');
  const label = (text, startedAt) => ({ textContent: text,
    __reactFiber$x: { memoizedProps: {}, return: { memoizedProps: startedAt ? { startedAt } : null, return: null } } });
  const at = (iso) => Date.parse(iso);
  check('Kick\'s own start', startOf(label('04:55:08', '2026-12-24T18:20:37Z'), true, now), at('2026-12-24T18:20:37Z'));
  check('without it, counted back from the time shown', startOf(label('04:55:08'), true, now), at('2026-12-24T18:20:37Z'));
  check('a short one', startOf({ textContent: '12:05' }, true, now), at('2026-12-24T23:03:40Z'));
  check('not on a VOD, where it is the spot being watched', startOf(label('04:55:08'), false, now), 0);
  check('no time, no start', [startOf(label('Live', '2026-12-24T18:20:37Z'), true, now), startOf(label('720p'), true, now)], [0, 0]);
  check('a start in the future or unreadable is none',
    [startOf(label('0:01', '2027-01-01T00:00:00Z'), true, now), startOf(label('0:01', 'soon'), false, now)], [0, 0]);
  check('said in hours and minutes', [uptimeText(17708000), uptimeText(3600000), uptimeText(725000), uptimeText(5000)], ['4h 55m', '1h', '12m', '1m']);
  // A narrow "55 m" reads as metres in Czech (after 0.37.0).
  const kickSays = document.documentElement.lang;
  document.documentElement.lang = 'cs';
  check('and in Czech, with minutes as min', uptimeText(17708000).replace(/\s/g, ' '), '4 h 55 min');
  // Kick rings the picture of a live channel; the copy loses only the ring.
  const picture = (variant, ...inner) => ({
    variant,
    getAttribute() { return this.variant; },
    setAttribute(name, value) { this.variant = value; },
    querySelectorAll: () => inner.filter((el) => el.variant === 'live'),
  });
  const ringed = picture('live');
  const wrapped = picture(null, ringed, picture('offline'));
  dropLiveRing(wrapped);
  check('the ring goes from a picture inside the part', [wrapped.variant, ringed.variant], [null, 'default']);
  check('and from the part itself', dropLiveRing(picture('live')).variant, 'default');
  check('another variant stays', dropLiveRing(picture('offline')).variant, 'offline');
  check('no picture is fine', dropLiveRing(null), null);
  // Kick marks the language like any tag, so its word tells it.
  table('isLanguageName', isLanguageName, [
    [['Čeština'], true], [['Czech'], true], [['Angličtina'], true], [['Português (Brasil)'], true],
    [['日本語'], true], [['18+'], false], [['vanlife'], false], [[''], false],
  ]);
  document.documentElement.lang = kickSays;
  // Without a root it finds nothing, and the time was never counted back.
  check('the video is always looked for somewhere',
    readFile('kick-fullscreen-chat.user.js').includes('queryPlayerVideo()?'), false);
}

// ── The rank in the stream info ────────────────────────────────────────────
check('Kick\'s label: the place, and the words', rankOf('#4Top hourly gifted subs'), { place: '#4', words: 'Top hourly gifted subs' });
check('the words may come first', rankOf('Top gifted #12'), { place: '#12', words: 'Top gifted' });
check('no number, no rank', [rankOf('Top gifted'), rankOf(''), rankOf(undefined), rankOf('#20250101')], [null, null, null, null]);

// ── The stream info overlay's parts (0.34.0) ──────────────────────────────

{
  reset();
  check('the default overlay needs no reset', settingsAtDefaults(), true);
  const still = [];
  for (const patch of [
    ...INFO_PARTS.map(([key, , , on]) => ({ [key]: !on })),
    { infoPosition: 'top-right' }, { infoSize: 'small' }, { infoStyle: 'glass' },
  ]) {
    reset();
    applySettings(patch);
    if (settingsAtDefaults()) still.push(patch);
  }
  check('any change to it can be reset', still, []);
  reset();
}

{
  // markInfoParts() on Kick's December 2026 card, in stand-in nodes.
  const el = (tag, attrs = {}, kids = []) => {
    const n = { tag, attrs, children: kids, parentElement: null, marks: [] };
    kids.forEach((k) => { k.parentElement = n; });
    n.classList = { add: (c) => n.marks.push(c) };
    n.getAttribute = (a) => (a in attrs ? attrs[a] : null);
    n.contains = (x) => { for (; x; x = x.parentElement) if (x === n) return true; return false; };
    const hits = (x, sel) => sel.split(',').some((part) => {
      const [, base, not] = /^(.*?)(?::not\((.*)\))?$/.exec(part.trim());
      if (not && hits(x, not)) return false;
      part = base;
      const m = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(part);
      if (m) return m[1] in x.attrs && (m[2] === undefined || x.attrs[m[1]] === m[2]);
      if (/^\.[\w-]+$/.test(part)) return x.attrs.class === part.slice(1);
      return x.tag === part;
    });
    n.querySelectorAll = (sel) => kids.flatMap((k) => [...(hits(k, sel) ? [k] : []), ...k.querySelectorAll(sel)]);
    n.querySelector = (sel) => n.querySelectorAll(sel)[0] || null;
    return n;
  };
  const avatar = el('button', {}, [el('div', { 'data-testid': 'channel-avatar' }, [el('img')]), el('span')]);
  const name = el('div', {}, [el('h1', { 'data-testid': 'channel-username' }), el('button')]);
  const followers = el('span', {}, [el('span', {}, [el('span', { title: '380879' })])]);
  const viewers = el('span', { 'data-testid': 'viewer-count' });
  const actions = el('div', { class: 'kfc-info-actions' });
  const title = el('div', {}, [el('h2', { 'data-testid': 'livestream-title' }), el('button')]);
  const category = el('a', { class: 'kfc-info-category-inline' });
  const tag = el('div', { class: 'kfc-info-tag' });
  const card = el('div', {}, [
    el('div', {}, [el('div', {}, [avatar, el('div', {}, [name, el('span', {}, [followers, viewers])])]), actions]),
    el('div', {}, [el('div', { 'data-testid': 'title-card' }, [title, el('div', {}, [category, tag])])]),
  ]);
  markInfoParts(card);
  check('each part is marked on its own box, with what belongs to it',
    [avatar, name, followers, viewers, title, category, tag, actions].map((n) => n.marks.join()),
    ['kfc-info-avatar', 'kfc-info-name', 'kfc-info-followers', '', 'kfc-info-title', 'kfc-info-category', '', '']);
  const bare = el('div', {}, [el('div', {}, [el('h1', { 'data-testid': 'channel-username' })])]);
  markInfoParts(bare);
  check('a card with only a name marks nothing else, and not the card itself',
    [bare.marks, bare.children[0].marks], [[], ['kfc-info-name']]);
}

// ── The H key opens and closes the chat ────────────────────────────────────

{
  const savedFs = document.fullscreenElement;
  const field = (sel) => ({ isContentEditable: false, closest: (s) => (s === TYPING_SEL && sel ? {} : null) });
  const plain = field(false);
  const btn = { disabled: false };
  controls = { chat: { button: btn } };
  controlsHost = {};
  document.fullscreenElement = null; // toggleSideChat() stops there; preventDefault tells
  document.activeElement = plain;
  const press = (over = {}) => {
    let took = false;
    onChatShortcut({
      key: 'h', code: 'KeyH', isTrusted: true, target: plain,
      preventDefault: () => { took = true; }, ...over,
    });
    return took;
  };
  check('H toggles the chat', press(), true);
  check('…with Caps Lock too', press({ key: 'H' }), true);
  check('…and on a Cyrillic layout, by position', press({ key: 'р' }), true);
  check('a Latin layout with another letter there does not', press({ key: 'd' }), false);
  check('C is Kick\'s clip key', press({ key: 'c', code: 'KeyC' }), false);
  for (const mod of ['ctrlKey', 'metaKey', 'altKey', 'shiftKey', 'repeat', 'isComposing', 'defaultPrevented']) {
    check(`not with ${mod}`, press({ [mod]: true }), false);
  }
  check('not a scripted key press', press({ isTrusted: false }), false);
  check('not while typing in a field', press({ target: field(true) }), false);
  check('not in a contenteditable box', press({ target: { ...plain, isContentEditable: true } }), false);
  document.activeElement = field(true);
  check('not while a field has the focus', press(), false);
  document.activeElement = plain;
  btn.disabled = true;
  check('not while the player reloads', press(), false);
  btn.disabled = false;
  controlsHost = null;
  check('not outside fullscreen', press(), false);
  controls = null;
  document.fullscreenElement = savedFs;
  delete document.activeElement;
}

// ── the refocus guard and Safari's "focus" during a press (0.36.1) ─────────

{
  const at = (clientX, clientY) => ({ clientX, clientY });
  const left = { x: 100, y: 100, at: 1000 };
  check('a press is meant when the page was never left', isAimedPress(at(100, 100), null, 9000), true);
  check('…and somewhere else than the pointer was left', isAimedPress(at(300, 100), left, 9000), true);
  check('…but not where it was left', isAimedPress(at(102, 101), left, 9000), false);
  check('…unless the page was left only for a moment', isAimedPress(at(100, 100), left, 1200), true);

  const saved = [pressAimed, pointerParked, reactivationPending, focusRegainedAt];
  pointerParked = false;
  reactivationPending = false;
  focusRegainedAt = Date.now(); // Safari, one moment into the press
  pressAimed = true;
  check('a meant click works right after a focus event', controlsAcceptActivation(), true);
  pressAimed = false;
  check('…one that was not is still dropped', controlsAcceptActivation(), false);
  [pressAimed, pointerParked, reactivationPending, focusRegainedAt] = saved;
}

// ── when Kick renames things (0.35.0) ──────────────────────────────────────

{
  // A tree just deep enough for the chat lookups: `sels` are the selectors a
  // node answers to.
  const node = (sels, ...children) => {
    const n = Object.assign(new Element(), {
      sels, children, parentElement: null,
      rect: { width: 0, height: 0 },
      getBoundingClientRect() { return this.rect; },
      getClientRects: () => [1],
      matches(sel) { return sel.split(', ').some((s) => sels.includes(s)); },
      closest: () => null,
      contains(other) { return other === this || children.some((c) => c.contains(other)); },
      all() { return children.flatMap((c) => [c, ...c.all()]); },
      querySelectorAll(sel) { return this.all().filter((c) => c.matches(sel)); },
      querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
      getAttribute: () => null,
    });
    children.forEach((c) => { c.parentElement = n; });
    return n;
  };
  const saved = [document.querySelectorAll, document.querySelector, document.body, document.fullscreenElement];
  const page = (root) => {
    document.body = root;
    document.querySelectorAll = (sel) => root.querySelectorAll(sel);
    document.querySelector = (sel) => root.querySelector(sel);
  };
  document.fullscreenElement = null;

  const list = node(['#chatroom-messages']);
  const send = node(['#send-message-button']);
  const panel = node([], node([], list), node([], node([], send)));
  const video = node(['video']);
  const player = node([], video);
  page(node([], node(['div[class*="chatroom" i]'], player, node([], panel))));
  check('a renamed chat panel is found around its list and message box', findChat() === panel, true);

  const known = node(['#channel-chatroom'], panel);
  page(node([], player, known));
  check('Kick\'s own chat id still wins', findChat() === known, true);

  const small = node(['#send-message-button']);
  page(node([], node(['#chatroom'], player, small)));
  check('a box that holds the stream is never taken for the chat', findChat(), null);

  // The player's box without Kick's id: up from the biggest video while the
  // parent is no bigger than it.
  const preview = node(['video']);
  preview.rect = { width: 100, height: 50 };
  video.rect = { width: 800, height: 450 };
  const inner = node([], video);
  inner.rect = { width: 800, height: 450 };
  const column = node([], inner);
  column.rect = { width: 800, height: 900 };
  page(node([], preview, column));
  check('the player box without its id', findPlayerBox() === inner, true);

  [document.querySelectorAll, document.querySelector, document.body, document.fullscreenElement] = saved;
}

// ── the self-check (0.35.0) ────────────────────────────────────────────────

{
  let answer = false;
  const health = createKickHealth({
    part: () => answer,
    throws: () => { throw new Error('no'); },
  });
  let t = 1000000;
  const run = (n, page = '/a') => {
    for (let i = 0; i < n; i++) health.run(t += KICK_CHECK_MS, page);
    return health.broken().join();
  };
  check('a part missing for less than the grace period is not reported', run(4), '');
  check('…and is once it has passed; a check that throws never is', run(1), 'part');
  answer = null;
  check('"can\'t tell" keeps what was found', run(1), 'part');
  answer = true;
  check('seen working again: cleared', run(1), '');
  answer = false;
  run(3);
  answer = null;
  run(1);
  answer = false;
  check('"can\'t tell" restarts the grace period', run(4), '');
  run(2);
  check('another page starts over', run(1, '/b'), '');
  run(2, '/b');
  t += 3600000;
  check('a gap (sleep, hidden tab) restarts the grace period', run(1, '/b'), '');
}

// ── Overlay chat keeps the new design's fills (0.35.1) ────────────────────
// Kick's new design paints only cards, pop-ups, fields and bars in the chat, so
// the strip and the plain-input backing must not reach them.
{
  const css = readFile('kick-fullscreen-chat.user.js');
  const classic = ':where(html:not([data-theme="next"])) .kfc-chat-slot.kfc-overlay ';
  const lines = css.split('\n').map((line) => line.trim());
  const strips = lines.filter((line) => line.includes('.kfc-overlay *'));
  check('the background strip is there, once', strips.length, 1);
  check('it runs in the classic design only', strips.every((line) => line.startsWith(classic)), true);
  const fields = lines.filter((line) => /\.kfc-overlay (div:has\(> )?(textarea|input)/.test(line));
  check('the plain-field backing too', [fields.length, fields.every((line) => line.startsWith(classic))], [4, true]);
}

// ── Overlay chat's glass cards (0.35.2) ───────────────────────────────────
// Solid, without the slot's text shadow, and only in the new design: classic
// cards are stripped, so their text sits on the video and needs the shadow.
{
  const css = readFile('kick-fullscreen-chat.user.js');
  const next = 'html[data-theme="next"] .kfc-chat-slot.kfc-overlay ';
  const glass = css.split('\n').map((line) => line.trim())
    .filter((line) => line.includes('.kfc-overlay') && line.includes('--chat-glass-alpha'));
  check('the glass rules are there, in the new design only',
    [glass.length, glass.every((line) => line.startsWith(next))], [2, true]);
  check('the glass is made solid', css.includes('--chat-glass-alpha: 100% !important;'), true);
}

// ── Style cost (0.35.3) ───────────────────────────────────────────────────
// A :has() that can match anywhere in a big part of the page makes Chrome
// restyle or lay out that part on every change, chat messages included. Every
// one needs something small in front of it: an id, a tag, a class or attribute
// of a small box. The slot (all of chat) is not small.
{
  const css = readFile('kick-fullscreen-chat.user.js').replace(/\/\*[\s\S]*?\*\//g, '');
  const selectors = css.split('\n').map((line) => line.trim())
    .filter((line) => /[,{]$/.test(line) && line.includes(':has(') && !/['"`]\)|=>|\bif\b/.test(line));
  check('the :has() rules are found', selectors.length > 10, true);
  check('none starts bare', selectors.filter((line) => line.startsWith(':has(')), []);
  check('none runs over the whole chat slot',
    selectors.filter((line) => /\.kfc-chat-slot[^ ]* :has\(/.test(line)), []);
}

// ── Kick's viewer chip and the info overlay (0.35.3) ──────────────────────
{
  const classes = new Set();
  let count = true;
  let kickChip = { matches: (sel) => sel === VIEWER_CHIP_SEL };
  let writes = 0;
  const attrs = {};
  const own = {};
  const host = {
    getAttribute: (name) => (name in attrs ? attrs[name] : null),
    setAttribute: (name, value) => { attrs[name] = value; writes++; },
    querySelectorAll: () => [count && own, kickChip].filter(Boolean),
  };
  infoOverlay = {
    parentElement: host,
    classList: {
      contains: (name) => classes.has(name),
      toggle: (name, on) => { if (on) classes.add(name); else classes.delete(name); writes++; },
    },
    querySelector: () => (count ? own : null),
    contains: (el) => el === own,
  };
  const state = () => {
    syncInfoHost();
    return [attrs[INFO_HOST_ATTR], classes.has('kfc-info-below-chip')];
  };
  check('a count in the overlay hides the chip', state(), ['count', false]);
  writes = 0;
  syncInfoHost();
  check('nothing changed, nothing written', writes, 0);
  classes.add('kfc-idle');
  check('faded out, the chip is back', state(), ['', false]);
  classes.delete('kfc-idle');
  classes.add('kfc-hidden');
  check('hidden, the chip is back', state(), ['', false]);
  classes.delete('kfc-hidden');
  classes.add('kfc-info-no-viewers');
  check('viewers off: the chip stays, the overlay goes below it', state(), ['', true]);
  classes.delete('kfc-info-no-viewers');
  count = false;
  check('no count to show: the same', state(), ['', true]);
  kickChip = { matches: () => false };
  check('a chip that only says LIVE gives way', state(), ['count', false]);
  classes.add('kfc-info-right');
  check('LIVE stays when the overlay is in another corner', state(), ['', false]);
  classes.delete('kfc-info-right');
  classes.add('kfc-idle');
  check('LIVE is back when the overlay fades', state(), ['', false]);
  classes.delete('kfc-idle');
  kickChip = null;
  check('no chip either: nothing to make room for', state(), ['', false]);
  infoOverlay = null;
}

// ── Messages only: what it hides (0.35.3) ─────────────────────────────────
{
  const node = (name, children = []) => {
    const el = { name, children, parentElement: null, previousElementSibling: null };
    children.forEach((child, i) => {
      child.parentElement = el;
      child.previousElementSibling = children[i - 1] || null;
    });
    el.contains = (other) => other === el || children.some((child) => child.contains(other));
    return el;
  };
  const slotWith = (list, footer, pin, root) => {
    root.querySelector = (sel) => (sel === '#chatroom-footer' ? footer
      : sel === '#chatroom-messages' ? list : pin);
    return root;
  };
  const names = (slot) => Array.from(chatExtras(slot)).map((el) => el.name).sort();

  const list = node('list');
  const footer = node('footer');
  const pin = node('pin');
  const box = node('box', [node('pinned stack', [node('wrap', [pin])]), list, node('more messages')]);
  const body = node('body', [node('banner'), box, footer]);
  check('header, banners and pins go; list, footer and "more messages" are left out',
    names(slotWith(list, footer, pin, node('slot', [node('chat', [node('header'), body])]))),
    ['banner', 'header', 'pinned stack']);

  const list2 = node('list');
  const footer2 = node('footer');
  check('nothing around the list: nothing marked',
    names(slotWith(list2, footer2, null, node('slot', [node('body', [node('box', [list2]), footer2])]))), []);
  check('an empty chat marks nothing', names(slotWith(null, null, null, node('slot'))), []);
}

say(`${passed} passed, ${failures} failed`);
if (failures) throw new Error(`${failures} logic test(s) failed`);
say('all logic tests passed');
