// ==UserScript==
// @name         Kick Fullscreen Chat
// @namespace    https://github.com/jakubn11/kick-fullscreen-chat
// @version      0.38.2
// @description  Adds a Twitch-style "side chat" toggle button when watching a Kick stream in fullscreen
// @author       jakubn11
// @license      GPL-3.0-only
// @icon         https://raw.githubusercontent.com/jakubn11/kick-fullscreen-chat/main/icon.svg
// @match        https://kick.com/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://github.com/jakubn11/kick-fullscreen-chat/releases/latest/download/kick-fullscreen-chat.user.js
// @downloadURL  https://github.com/jakubn11/kick-fullscreen-chat/releases/latest/download/kick-fullscreen-chat.user.js
// ==/UserScript==

(function () {
  'use strict';

  // Bumped on every release, exposed as KickFullscreenChat.version so the
  // actually-running build is easy to confirm from the console. Must match
  // the `@version` in the metadata header above — if the two drift, the
  // console API reports a build the user isn't running, which is the one
  // thing it exists to rule out.
  const VERSION = '0.38.2';

  // ── Words in Kick's language (0.29.0) ──────────────────────────────────
  // Every word the script shows — the Chat button, the settings menu, the
  // control and action-bar labels, notices and the console — in Kick's
  // language, English for any other: the same 28 languages as the other kick-*
  // scripts. Kick sets <html lang> from the viewer's language ("cs", "pt", …);
  // the primary subtag picks the table. Up here, before the single-instance
  // guard, whose warning uses it. Read each time something is drawn, so a
  // language change shows on the next pass. {v} and {running} are filled in by
  // the caller. The debug log and error warnings stay English, for bug reports.
  // No translated button label may read like Kick's own chat toggle
  // (CHAT_TOGGLE_RE / SHOW_CHAT_RE test other buttons' labels) or contain
  // "settings" / "quality" without "chat" (Kick Quality Saver finds Kick's
  // gear by those words) — the tests check every table.
  const UI_TEXT = Object.freeze({
    en: Object.freeze({
      duplicate: 'v{v} is standing down: v{running} is already running on this page. Two copies share the same DOM ids and fight over the controls — disable or uninstall the duplicate.',
      active: 'v{v} active',
      debugOn: 'debug logging on',
      debugOff: 'debug logging off',
      chatErrored: 'Kick chat errored. Click Chat to reopen.',
      chatNotFound: 'Kick Fullscreen Chat: chat panel not found. Kick may have changed its layout; check the console diagnostics.',
      moreActions: 'Show more chat actions',
      fewerActions: 'Show fewer chat actions',
      showMore: 'Show more',
      showLess: 'Show less',
      chat: 'Chat',
      showChat: 'Show chat',
      hideChat: 'Hide chat',
      loadingVideo: 'Loading video...',
      close: 'Close',
      closeSettings: 'Close fullscreen chat settings',
      openSettings: 'Open fullscreen chat settings',
      shownParts: 'Shown parts',
      overlayOpacity: 'Overlay opacity',
      backdrop: 'Backdrop',
      hideDelay: 'Hide delay',
      chatWidth: 'Chat width',
      compact: 'Compact',
      default: 'Default',
      wide: 'Wide',
      max: 'Max',
      groupChat: 'Chat',
      layout: 'Layout',
      atLeft: 'Left',
      atRight: 'Right',
      noChat: 'No chat',
      moreSettings: 'More settings',
      dockLeft: 'Dock chat on left',
      openOnFullscreen: 'Open chat on fullscreen',
      messagesOnly: 'Messages only',
      groupOverlay: 'Overlay',
      autoHideOverlay: 'Auto-hide overlay chat',
      groupInfo: 'Stream info',
      infoPosition: 'Position',
      infoSize: 'Size',
      opacity: 'Opacity',
      topLeft: 'Top left',
      topRight: 'Top right',
      bottomLeft: 'Bottom left',
      bottomRight: 'Bottom right',
      styleSoft: 'Soft',
      styleSolid: 'Solid',
      styleGlass: 'Glass',
      styleNone: 'None',
      partPicture: 'Picture',
      partName: 'Name',
      partFollowers: 'Followers',
      partViewers: 'Viewers',
      partRank: 'Rank',
      partUptime: 'Time live',
      partTitle: 'Title',
      partCategory: 'Category',
      partTags: 'Tags',
      partActions: 'Buttons',
      small: 'Small',
      medium: 'Medium',
      large: 'Large',
      groupControls: 'Controls',
      autoHideControls: 'Auto-hide controls',
      groupAds: 'Ads',
      muteAds: 'Mute ads',
      reset: 'Reset settings',
      confirmReset: 'Confirm reset',
      cancel: 'Cancel',
      kickChanged: 'Kick changed something',
      kickBroken: 'Not working: {list}. An update of this script may fix it.',
    }),
    ar: Object.freeze({
      duplicate: 'v{v} يتوقف: v{running} يعمل بالفعل في هذه الصفحة. النسختان تتشاركان المعرّفات نفسها وتتنازعان على الأزرار — عطّل النسخة المكررة أو أزلها.',
      active: 'v{v} يعمل',
      debugOn: 'سجل التصحيح مفعّل',
      debugOff: 'سجل التصحيح متوقف',
      chatErrored: 'حدث خطأ في دردشة Kick. انقر «الدردشة» لإعادة فتحها.',
      chatNotFound: 'Kick Fullscreen Chat: لم يُعثر على لوحة الدردشة. ربما غيّر Kick تصميمه؛ راجع التشخيص في وحدة التحكم.',
      moreActions: 'عرض المزيد من أدوات الدردشة',
      fewerActions: 'عرض أدوات دردشة أقل',
      showMore: 'عرض المزيد',
      showLess: 'عرض أقل',
      chat: 'الدردشة',
      showChat: 'إظهار الدردشة',
      hideChat: 'إخفاء الدردشة',
      loadingVideo: 'جارٍ تحميل الفيديو…',
      close: 'إغلاق',
      closeSettings: 'إغلاق إعدادات الدردشة بملء الشاشة',
      openSettings: 'فتح إعدادات الدردشة بملء الشاشة',
      shownParts: 'الأجزاء الظاهرة',
      overlayOpacity: 'عتامة الطبقة',
      backdrop: 'الخلفية',
      hideDelay: 'مهلة الإخفاء',
      chatWidth: 'عرض الدردشة',
      compact: 'مضغوط',
      default: 'افتراضي',
      wide: 'عريض',
      max: 'أقصى',
      groupChat: 'الدردشة',
      layout: 'التخطيط',
      atLeft: 'يسار',
      atRight: 'يمين',
      noChat: 'دون دردشة',
      moreSettings: 'إعدادات أخرى',
      dockLeft: 'تثبيت الدردشة على اليسار',
      openOnFullscreen: 'فتح الدردشة عند ملء الشاشة',
      messagesOnly: 'الرسائل فقط',
      groupOverlay: 'الطبقة',
      autoHideOverlay: 'إخفاء دردشة الطبقة تلقائيًا',
      groupInfo: 'معلومات البث',
      infoPosition: 'الموضع',
      infoSize: 'الحجم',
      opacity: 'العتامة',
      topLeft: 'أعلى اليسار',
      topRight: 'أعلى اليمين',
      bottomLeft: 'أسفل اليسار',
      bottomRight: 'أسفل اليمين',
      styleSoft: 'ناعمة',
      styleSolid: 'صلبة',
      styleGlass: 'زجاجية',
      styleNone: 'بدون',
      partPicture: 'الصورة',
      partName: 'الاسم',
      partFollowers: 'المتابعون',
      partViewers: 'المشاهدون',
      partRank: 'الترتيب',
      partUptime: 'مدة البث',
      partTitle: 'العنوان',
      partCategory: 'الفئة',
      partTags: 'الوسوم',
      partActions: 'الأزرار',
      small: 'صغير',
      medium: 'متوسط',
      large: 'كبير',
      groupControls: 'أدوات التحكم',
      autoHideControls: 'إخفاء أدوات التحكم تلقائيًا',
      groupAds: 'الإعلانات',
      muteAds: 'كتم الإعلانات',
      reset: 'إعادة ضبط الإعدادات',
      confirmReset: 'تأكيد',
      cancel: 'إلغاء',
      kickChanged: 'غيّر Kick شيئًا ما',
      kickBroken: 'لا يعمل: {list}. قد يصلحه تحديث لهذا السكربت.',
    }),
    bg: Object.freeze({
      duplicate: 'v{v} се спира: v{running} вече работи на тази страница. Двете копия споделят едни и същи DOM id-та и се борят за бутоните — изключи или премахни дубликата.',
      active: 'v{v} е активен',
      debugOn: 'отладъчният лог е включен',
      debugOff: 'отладъчният лог е изключен',
      chatErrored: 'Чатът на Kick даде грешка. Натисни „Чат“, за да го отвориш отново.',
      chatNotFound: 'Kick Fullscreen Chat: панелът на чата не е намерен. Kick може да е сменил оформлението си; виж диагностиката в конзолата.',
      moreActions: 'Още действия в чата',
      fewerActions: 'По-малко действия в чата',
      showMore: 'Още',
      showLess: 'По-малко',
      chat: 'Чат',
      showChat: 'Покажи чата',
      hideChat: 'Скрий чата',
      loadingVideo: 'Видеото се зарежда…',
      close: 'Затвори',
      closeSettings: 'Затвори настройките на чата на цял екран',
      openSettings: 'Отвори настройките на чата на цял екран',
      shownParts: 'Показани части',
      overlayOpacity: 'Плътност на слоя',
      backdrop: 'Фон',
      hideDelay: 'Забавяне на скриването',
      chatWidth: 'Ширина на чата',
      compact: 'Тесен',
      default: 'Стандартен',
      wide: 'Широк',
      max: 'Макс.',
      groupChat: 'Чат',
      layout: 'Подредба',
      atLeft: 'Вляво',
      atRight: 'Вдясно',
      noChat: 'Без чат',
      moreSettings: 'Още настройки',
      dockLeft: 'Чат отляво',
      openOnFullscreen: 'Отваряй чата на цял екран',
      messagesOnly: 'Само съобщения',
      groupOverlay: 'Слой',
      autoHideOverlay: 'Автоскриване на чата',
      groupInfo: 'Информация за стрийма',
      infoPosition: 'Позиция',
      infoSize: 'Размер',
      opacity: 'Плътност',
      topLeft: 'Горе вляво',
      topRight: 'Горе вдясно',
      bottomLeft: 'Долу вляво',
      bottomRight: 'Долу вдясно',
      styleSoft: 'Мек',
      styleSolid: 'Плътен',
      styleGlass: 'Стъкло',
      styleNone: 'Без',
      partPicture: 'Снимка',
      partName: 'Име',
      partFollowers: 'Последователи',
      partViewers: 'Зрители',
      partRank: 'Място',
      partUptime: 'Време на живо',
      partTitle: 'Заглавие',
      partCategory: 'Категория',
      partTags: 'Тагове',
      partActions: 'Бутони',
      small: 'Малък',
      medium: 'Среден',
      large: 'Голям',
      groupControls: 'Контроли',
      autoHideControls: 'Автоскриване на контролите',
      groupAds: 'Реклами',
      muteAds: 'Заглуши рекламите',
      reset: 'Нулирай настройките',
      confirmReset: 'Потвърди',
      cancel: 'Отказ',
      kickChanged: 'Kick промени нещо',
      kickBroken: 'Не работи: {list}. Обновяване на скрипта може да го поправи.',
    }),
    cs: Object.freeze({
      duplicate: 'v{v} se vypíná: na této stránce už běží v{running}. Dvě kopie sdílejí stejná DOM id a přetahují se o ovládání — vypni nebo odinstaluj duplikát.',
      active: 'v{v} běží',
      debugOn: 'ladicí výpis zapnut',
      debugOff: 'ladicí výpis vypnut',
      chatErrored: 'Chat Kicku spadl. Klikni na Chat a otevři ho znovu.',
      chatNotFound: 'Kick Fullscreen Chat: panel chatu nenalezen. Kick možná změnil rozložení; podívej se do diagnostiky v konzoli.',
      moreActions: 'Další akce chatu',
      fewerActions: 'Méně akcí chatu',
      showMore: 'Více',
      showLess: 'Méně',
      chat: 'Chat',
      showChat: 'Zobrazit chat',
      hideChat: 'Skrýt chat',
      loadingVideo: 'Načítání videa…',
      close: 'Zavřít',
      closeSettings: 'Zavřít nastavení chatu na celé obrazovce',
      openSettings: 'Otevřít nastavení chatu na celé obrazovce',
      shownParts: 'Zobrazené části',
      overlayOpacity: 'Krytí překryvu',
      backdrop: 'Pozadí',
      hideDelay: 'Prodleva skrytí',
      chatWidth: 'Šířka chatu',
      compact: 'Úzký',
      default: 'Výchozí',
      wide: 'Široký',
      max: 'Max.',
      groupChat: 'Chat',
      layout: 'Rozložení',
      atLeft: 'Vlevo',
      atRight: 'Vpravo',
      noChat: 'Bez chatu',
      moreSettings: 'Další nastavení',
      dockLeft: 'Chat vlevo',
      openOnFullscreen: 'Otevřít chat na celé obrazovce',
      messagesOnly: 'Jen zprávy',
      groupOverlay: 'Překryv',
      autoHideOverlay: 'Automaticky skrývat chat',
      groupInfo: 'Info o streamu',
      infoPosition: 'Umístění',
      infoSize: 'Velikost',
      opacity: 'Krytí',
      topLeft: 'Vlevo nahoře',
      topRight: 'Vpravo nahoře',
      bottomLeft: 'Vlevo dole',
      bottomRight: 'Vpravo dole',
      styleSoft: 'Jemné',
      styleSolid: 'Plné',
      styleGlass: 'Sklo',
      styleNone: 'Žádné',
      partPicture: 'Obrázek',
      partName: 'Jméno',
      partFollowers: 'Sledující',
      partViewers: 'Diváci',
      partRank: 'Pořadí',
      partUptime: 'Doba vysílání',
      partTitle: 'Název',
      partCategory: 'Kategorie',
      partTags: 'Štítky',
      partActions: 'Tlačítka',
      small: 'Malé',
      medium: 'Střední',
      large: 'Velké',
      groupControls: 'Ovládání',
      autoHideControls: 'Automaticky skrývat ovládání',
      groupAds: 'Reklamy',
      muteAds: 'Ztlumit reklamy',
      reset: 'Obnovit nastavení',
      confirmReset: 'Potvrdit',
      cancel: 'Zrušit',
      kickChanged: 'Kick něco změnil',
      kickBroken: 'Nefunguje: {list}. Může pomoct aktualizace skriptu.',
    }),
    da: Object.freeze({
      duplicate: 'v{v} trækker sig: v{running} kører allerede på siden. To kopier deler de samme DOM-id’er og kæmper om knapperne — slå dubletten fra eller afinstaller den.',
      active: 'v{v} aktiv',
      debugOn: 'fejlfindingslog til',
      debugOff: 'fejlfindingslog fra',
      chatErrored: 'Kick-chatten fejlede. Klik på Chat for at åbne den igen.',
      chatNotFound: 'Kick Fullscreen Chat: chatpanelet blev ikke fundet. Kick har måske ændret sit layout; se diagnosen i konsollen.',
      moreActions: 'Vis flere chathandlinger',
      fewerActions: 'Vis færre chathandlinger',
      showMore: 'Vis mere',
      showLess: 'Vis mindre',
      chat: 'Chat',
      showChat: 'Vis chat',
      hideChat: 'Skjul chat',
      loadingVideo: 'Indlæser video…',
      close: 'Luk',
      closeSettings: 'Luk indstillinger for fuldskærmschat',
      openSettings: 'Åbn indstillinger for fuldskærmschat',
      shownParts: 'Viste dele',
      overlayOpacity: 'Overlejringens dækkraft',
      backdrop: 'Baggrund',
      hideDelay: 'Skjul efter',
      chatWidth: 'Chatbredde',
      compact: 'Smal',
      default: 'Standard',
      wide: 'Bred',
      max: 'Maks.',
      groupChat: 'Chat',
      layout: 'Layout',
      atLeft: 'Venstre',
      atRight: 'Højre',
      noChat: 'Ingen chat',
      moreSettings: 'Flere indstillinger',
      dockLeft: 'Chat til venstre',
      openOnFullscreen: 'Åbn chat i fuld skærm',
      messagesOnly: 'Kun beskeder',
      groupOverlay: 'Overlejring',
      autoHideOverlay: 'Skjul chatten automatisk',
      groupInfo: 'Streaminfo',
      infoPosition: 'Placering',
      infoSize: 'Størrelse',
      opacity: 'Dækkraft',
      topLeft: 'Øverst til venstre',
      topRight: 'Øverst til højre',
      bottomLeft: 'Nederst til venstre',
      bottomRight: 'Nederst til højre',
      styleSoft: 'Blød',
      styleSolid: 'Massiv',
      styleGlass: 'Glas',
      styleNone: 'Ingen',
      partPicture: 'Billede',
      partName: 'Navn',
      partFollowers: 'Følgere',
      partViewers: 'Seere',
      partRank: 'Placering',
      partUptime: 'Tid live',
      partTitle: 'Titel',
      partCategory: 'Kategori',
      partTags: 'Tags',
      partActions: 'Knapper',
      small: 'Lille',
      medium: 'Mellem',
      large: 'Stor',
      groupControls: 'Knapper',
      autoHideControls: 'Skjul knapper automatisk',
      groupAds: 'Reklamer',
      muteAds: 'Slå lyden fra under reklamer',
      reset: 'Nulstil indstillinger',
      confirmReset: 'Bekræft',
      cancel: 'Annuller',
      kickChanged: 'Kick har ændret noget',
      kickBroken: 'Virker ikke: {list}. En opdatering af scriptet kan måske løse det.',
    }),
    de: Object.freeze({
      duplicate: 'v{v} hält an: v{running} läuft bereits auf dieser Seite. Zwei Kopien teilen dieselben DOM-IDs und streiten um die Bedienelemente — deaktiviere oder deinstalliere das Duplikat.',
      active: 'v{v} aktiv',
      debugOn: 'Debug-Log an',
      debugOff: 'Debug-Log aus',
      chatErrored: 'Der Kick-Chat hat einen Fehler. Klicke auf Chat, um ihn neu zu öffnen.',
      chatNotFound: 'Kick Fullscreen Chat: Chat-Bereich nicht gefunden. Kick hat vielleicht sein Layout geändert; sieh dir die Diagnose in der Konsole an.',
      moreActions: 'Mehr Chat-Aktionen zeigen',
      fewerActions: 'Weniger Chat-Aktionen zeigen',
      showMore: 'Mehr',
      showLess: 'Weniger',
      chat: 'Chat',
      showChat: 'Chat zeigen',
      hideChat: 'Chat ausblenden',
      loadingVideo: 'Video lädt…',
      close: 'Schließen',
      closeSettings: 'Vollbild-Chat-Einstellungen schließen',
      openSettings: 'Vollbild-Chat-Einstellungen öffnen',
      shownParts: 'Angezeigte Teile',
      overlayOpacity: 'Overlay-Deckkraft',
      backdrop: 'Hintergrund',
      hideDelay: 'Ausblenden nach',
      chatWidth: 'Chat-Breite',
      compact: 'Schmal',
      default: 'Standard',
      wide: 'Breit',
      max: 'Max.',
      groupChat: 'Chat',
      layout: 'Layout',
      atLeft: 'Links',
      atRight: 'Rechts',
      noChat: 'Kein Chat',
      moreSettings: 'Weitere Einstellungen',
      dockLeft: 'Chat links andocken',
      openOnFullscreen: 'Chat im Vollbild öffnen',
      messagesOnly: 'Nur Nachrichten',
      groupOverlay: 'Overlay',
      autoHideOverlay: 'Chat automatisch ausblenden',
      groupInfo: 'Stream-Infos',
      infoPosition: 'Position',
      infoSize: 'Größe',
      opacity: 'Deckkraft',
      topLeft: 'Oben links',
      topRight: 'Oben rechts',
      bottomLeft: 'Unten links',
      bottomRight: 'Unten rechts',
      styleSoft: 'Weich',
      styleSolid: 'Deckend',
      styleGlass: 'Glas',
      styleNone: 'Keiner',
      partPicture: 'Bild',
      partName: 'Name',
      partFollowers: 'Follower',
      partViewers: 'Zuschauer',
      partRank: 'Rang',
      partUptime: 'Live seit',
      partTitle: 'Titel',
      partCategory: 'Kategorie',
      partTags: 'Tags',
      partActions: 'Buttons',
      small: 'Klein',
      medium: 'Mittel',
      large: 'Groß',
      groupControls: 'Steuerung',
      autoHideControls: 'Automatisch ausblenden',
      groupAds: 'Werbung',
      muteAds: 'Werbung stummschalten',
      reset: 'Einstellungen zurücksetzen',
      confirmReset: 'Bestätigen',
      cancel: 'Abbrechen',
      kickChanged: 'Kick hat etwas geändert',
      kickBroken: 'Funktioniert nicht: {list}. Ein Update des Skripts könnte helfen.',
    }),
    el: Object.freeze({
      duplicate: 'Το v{v} σταματά: το v{running} τρέχει ήδη σε αυτή τη σελίδα. Δύο αντίγραφα μοιράζονται τα ίδια DOM id και μάχονται για τα κουμπιά — απενεργοποίησε ή απεγκατέστησε το διπλό.',
      active: 'v{v} ενεργό',
      debugOn: 'καταγραφή αποσφαλμάτωσης ενεργή',
      debugOff: 'καταγραφή αποσφαλμάτωσης ανενεργή',
      chatErrored: 'Η συνομιλία του Kick παρουσίασε σφάλμα. Πάτησε Συνομιλία για να ανοίξει ξανά.',
      chatNotFound: 'Kick Fullscreen Chat: δεν βρέθηκε το πλαίσιο συνομιλίας. Ίσως το Kick άλλαξε τη διάταξή του· δες τη διάγνωση στην κονσόλα.',
      moreActions: 'Περισσότερες ενέργειες συνομιλίας',
      fewerActions: 'Λιγότερες ενέργειες συνομιλίας',
      showMore: 'Περισσότερα',
      showLess: 'Λιγότερα',
      chat: 'Συνομιλία',
      showChat: 'Εμφάνιση συνομιλίας',
      hideChat: 'Απόκρυψη συνομιλίας',
      loadingVideo: 'Φόρτωση βίντεο…',
      close: 'Κλείσιμο',
      closeSettings: 'Κλείσιμο ρυθμίσεων συνομιλίας πλήρους οθόνης',
      openSettings: 'Άνοιγμα ρυθμίσεων συνομιλίας πλήρους οθόνης',
      shownParts: 'Στοιχεία που φαίνονται',
      overlayOpacity: 'Αδιαφάνεια επικάλυψης',
      backdrop: 'Φόντο',
      hideDelay: 'Καθυστέρηση απόκρυψης',
      chatWidth: 'Πλάτος συνομιλίας',
      compact: 'Στενό',
      default: 'Προεπιλογή',
      wide: 'Φαρδύ',
      max: 'Μέγ.',
      groupChat: 'Συνομιλία',
      layout: 'Διάταξη',
      atLeft: 'Αριστερά',
      atRight: 'Δεξιά',
      noChat: 'Χωρίς chat',
      moreSettings: 'Περισσότερες ρυθμίσεις',
      dockLeft: 'Συνομιλία αριστερά',
      openOnFullscreen: 'Συνομιλία σε πλήρη οθόνη',
      messagesOnly: 'Μόνο μηνύματα',
      groupOverlay: 'Επικάλυψη',
      autoHideOverlay: 'Αυτόματη απόκρυψη συνομιλίας',
      groupInfo: 'Πληροφορίες ροής',
      infoPosition: 'Θέση',
      infoSize: 'Μέγεθος',
      opacity: 'Αδιαφάνεια',
      topLeft: 'Πάνω αριστερά',
      topRight: 'Πάνω δεξιά',
      bottomLeft: 'Κάτω αριστερά',
      bottomRight: 'Κάτω δεξιά',
      styleSoft: 'Απαλό',
      styleSolid: 'Συμπαγές',
      styleGlass: 'Γυαλί',
      styleNone: 'Κανένα',
      partPicture: 'Εικόνα',
      partName: 'Όνομα',
      partFollowers: 'Ακόλουθοι',
      partViewers: 'Θεατές',
      partRank: 'Κατάταξη',
      partUptime: 'Διάρκεια μετάδοσης',
      partTitle: 'Τίτλος',
      partCategory: 'Κατηγορία',
      partTags: 'Ετικέτες',
      partActions: 'Κουμπιά',
      small: 'Μικρό',
      medium: 'Μεσαίο',
      large: 'Μεγάλο',
      groupControls: 'Χειριστήρια',
      autoHideControls: 'Αυτόματη απόκρυψη',
      groupAds: 'Διαφημίσεις',
      muteAds: 'Σίγαση διαφημίσεων',
      reset: 'Επαναφορά ρυθμίσεων',
      confirmReset: 'Επιβεβαίωση',
      cancel: 'Άκυρο',
      kickChanged: 'Το Kick άλλαξε κάτι',
      kickBroken: 'Δεν λειτουργεί: {list}. Ίσως το διορθώσει μια ενημέρωση του script.',
    }),
    es: Object.freeze({
      duplicate: 'v{v} se detiene: v{running} ya se está ejecutando en esta página. Dos copias comparten los mismos id del DOM y se pelean por los controles: desactiva o desinstala el duplicado.',
      active: 'v{v} activo',
      debugOn: 'registro de depuración activado',
      debugOff: 'registro de depuración desactivado',
      chatErrored: 'El chat de Kick falló. Haz clic en Chat para volver a abrirlo.',
      chatNotFound: 'Kick Fullscreen Chat: no se encontró el panel del chat. Puede que Kick haya cambiado su diseño; revisa el diagnóstico en la consola.',
      moreActions: 'Más acciones del chat',
      fewerActions: 'Menos acciones del chat',
      showMore: 'Ver más',
      showLess: 'Ver menos',
      chat: 'Chat',
      showChat: 'Mostrar chat',
      hideChat: 'Ocultar chat',
      loadingVideo: 'Cargando vídeo…',
      close: 'Cerrar',
      closeSettings: 'Cerrar ajustes del chat en pantalla completa',
      openSettings: 'Abrir ajustes del chat en pantalla completa',
      shownParts: 'Partes visibles',
      overlayOpacity: 'Opacidad de la capa',
      backdrop: 'Fondo',
      hideDelay: 'Retraso al ocultar',
      chatWidth: 'Ancho del chat',
      compact: 'Compacto',
      default: 'Normal',
      wide: 'Ancho',
      max: 'Máx.',
      groupChat: 'Chat',
      layout: 'Diseño',
      atLeft: 'Izquierda',
      atRight: 'Derecha',
      noChat: 'Sin chat',
      moreSettings: 'Más ajustes',
      dockLeft: 'Chat a la izquierda',
      openOnFullscreen: 'Abrir chat en pantalla completa',
      messagesOnly: 'Solo mensajes',
      groupOverlay: 'Capa',
      autoHideOverlay: 'Ocultar el chat en capa',
      groupInfo: 'Info del directo',
      infoPosition: 'Posición',
      infoSize: 'Tamaño',
      opacity: 'Opacidad',
      topLeft: 'Arriba izquierda',
      topRight: 'Arriba derecha',
      bottomLeft: 'Abajo izquierda',
      bottomRight: 'Abajo derecha',
      styleSoft: 'Suave',
      styleSolid: 'Sólido',
      styleGlass: 'Cristal',
      styleNone: 'Ninguno',
      partPicture: 'Imagen',
      partName: 'Nombre',
      partFollowers: 'Seguidores',
      partViewers: 'Espectadores',
      partRank: 'Puesto',
      partUptime: 'Tiempo en directo',
      partTitle: 'Título',
      partCategory: 'Categoría',
      partTags: 'Etiquetas',
      partActions: 'Botones',
      small: 'Pequeño',
      medium: 'Mediano',
      large: 'Grande',
      groupControls: 'Controles',
      autoHideControls: 'Ocultar los controles',
      groupAds: 'Anuncios',
      muteAds: 'Silenciar anuncios',
      reset: 'Restablecer ajustes',
      confirmReset: 'Confirmar',
      cancel: 'Cancelar',
      kickChanged: 'Kick ha cambiado algo',
      kickBroken: 'No funciona: {list}. Puede que una actualización del script lo arregle.',
    }),
    fi: Object.freeze({
      duplicate: 'v{v} väistyy: v{running} on jo käynnissä tällä sivulla. Kaksi kopiota käyttää samoja DOM-tunnisteita ja kilpailee painikkeista — poista kaksoiskappale käytöstä tai asennuksesta.',
      active: 'v{v} käytössä',
      debugOn: 'virheenjäljitysloki päällä',
      debugOff: 'virheenjäljitysloki pois',
      chatErrored: 'Kickin chat kaatui. Avaa se uudelleen Chat-painikkeesta.',
      chatNotFound: 'Kick Fullscreen Chat: chat-paneelia ei löytynyt. Kick on ehkä muuttanut asetteluaan; katso diagnostiikka konsolista.',
      moreActions: 'Lisää chat-toimintoja',
      fewerActions: 'Vähemmän chat-toimintoja',
      showMore: 'Lisää',
      showLess: 'Vähemmän',
      chat: 'Chat',
      showChat: 'Näytä chat',
      hideChat: 'Piilota chat',
      loadingVideo: 'Video latautuu…',
      close: 'Sulje',
      closeSettings: 'Sulje koko näytön chatin asetukset',
      openSettings: 'Avaa koko näytön chatin asetukset',
      shownParts: 'Näytettävät osat',
      overlayOpacity: 'Peittokuvan peittävyys',
      backdrop: 'Tausta',
      hideDelay: 'Piilotusviive',
      chatWidth: 'Chatin leveys',
      compact: 'Kapea',
      default: 'Oletus',
      wide: 'Leveä',
      max: 'Maks.',
      groupChat: 'Chat',
      layout: 'Asettelu',
      atLeft: 'Vasen',
      atRight: 'Oikea',
      noChat: 'Ei chattia',
      moreSettings: 'Lisää asetuksia',
      dockLeft: 'Chat vasemmalla',
      openOnFullscreen: 'Avaa chat koko näytössä',
      messagesOnly: 'Vain viestit',
      groupOverlay: 'Peittokuva',
      autoHideOverlay: 'Piilota videon päällä oleva chat',
      groupInfo: 'Striimin tiedot',
      infoPosition: 'Sijainti',
      infoSize: 'Koko',
      opacity: 'Peittävyys',
      topLeft: 'Ylävasen',
      topRight: 'Yläoikea',
      bottomLeft: 'Alavasen',
      bottomRight: 'Alaoikea',
      styleSoft: 'Pehmeä',
      styleSolid: 'Peittävä',
      styleGlass: 'Lasi',
      styleNone: 'Ei mitään',
      partPicture: 'Kuva',
      partName: 'Nimi',
      partFollowers: 'Seuraajat',
      partViewers: 'Katsojat',
      partRank: 'Sijoitus',
      partUptime: 'Lähetyksen kesto',
      partTitle: 'Otsikko',
      partCategory: 'Kategoria',
      partTags: 'Tunnisteet',
      partActions: 'Painikkeet',
      small: 'Pieni',
      medium: 'Keskikoko',
      large: 'Suuri',
      groupControls: 'Säätimet',
      autoHideControls: 'Piilota säätimet automaattisesti',
      groupAds: 'Mainokset',
      muteAds: 'Mykistä mainokset',
      reset: 'Palauta asetukset',
      confirmReset: 'Vahvista',
      cancel: 'Peruuta',
      kickChanged: 'Kick muutti jotain',
      kickBroken: 'Ei toimi: {list}. Skriptin päivitys voi korjata tämän.',
    }),
    fr: Object.freeze({
      duplicate: 'v{v} s’arrête : v{running} tourne déjà sur cette page. Deux copies partagent les mêmes id du DOM et se disputent les contrôles — désactivez ou désinstallez le doublon.',
      active: 'v{v} actif',
      debugOn: 'journal de débogage activé',
      debugOff: 'journal de débogage désactivé',
      chatErrored: 'Le chat de Kick a planté. Cliquez sur Chat pour le rouvrir.',
      chatNotFound: 'Kick Fullscreen Chat : panneau du chat introuvable. Kick a peut-être changé sa mise en page ; consultez le diagnostic dans la console.',
      moreActions: 'Plus d’actions du chat',
      fewerActions: 'Moins d’actions du chat',
      showMore: 'Plus',
      showLess: 'Moins',
      chat: 'Chat',
      showChat: 'Afficher le chat',
      hideChat: 'Masquer le chat',
      loadingVideo: 'Chargement de la vidéo…',
      close: 'Fermer',
      closeSettings: 'Fermer les réglages du chat plein écran',
      openSettings: 'Ouvrir les réglages du chat plein écran',
      shownParts: 'Éléments affichés',
      overlayOpacity: 'Opacité de la superposition',
      backdrop: 'Fond',
      hideDelay: 'Délai de masquage',
      chatWidth: 'Largeur du chat',
      compact: 'Compact',
      default: 'Normal',
      wide: 'Large',
      max: 'Max',
      groupChat: 'Chat',
      layout: 'Disposition',
      atLeft: 'Gauche',
      atRight: 'Droite',
      noChat: 'Sans chat',
      moreSettings: 'Plus de réglages',
      dockLeft: 'Chat à gauche',
      openOnFullscreen: 'Ouvrir le chat en plein écran',
      messagesOnly: 'Messages seuls',
      groupOverlay: 'Superposition',
      autoHideOverlay: 'Masquer le chat superposé',
      groupInfo: 'Infos du stream',
      infoPosition: 'Position',
      infoSize: 'Taille',
      opacity: 'Opacité',
      topLeft: 'En haut à gauche',
      topRight: 'En haut à droite',
      bottomLeft: 'En bas à gauche',
      bottomRight: 'En bas à droite',
      styleSoft: 'Doux',
      styleSolid: 'Plein',
      styleGlass: 'Verre',
      styleNone: 'Aucun',
      partPicture: 'Image',
      partName: 'Nom',
      partFollowers: 'Abonnés',
      partViewers: 'Spectateurs',
      partRank: 'Rang',
      partUptime: 'Durée du direct',
      partTitle: 'Titre',
      partCategory: 'Catégorie',
      partTags: 'Tags',
      partActions: 'Boutons',
      small: 'Petite',
      medium: 'Moyenne',
      large: 'Grande',
      groupControls: 'Contrôles',
      autoHideControls: 'Masquer les contrôles',
      groupAds: 'Pubs',
      muteAds: 'Couper le son des pubs',
      reset: 'Réinitialiser les réglages',
      confirmReset: 'Confirmer',
      cancel: 'Annuler',
      kickChanged: 'Kick a changé quelque chose',
      kickBroken: 'Ne fonctionne pas : {list}. Une mise à jour du script pourrait corriger le problème.',
    }),
    hu: Object.freeze({
      duplicate: 'A v{v} leáll: a v{running} már fut ezen az oldalon. A két példány ugyanazokat a DOM-azonosítókat használja és a vezérlőkön veszekszik — kapcsold ki vagy távolítsd el a duplikátumot.',
      active: 'v{v} aktív',
      debugOn: 'hibakereső napló be',
      debugOff: 'hibakereső napló ki',
      chatErrored: 'A Kick chat hibára futott. Kattints a Chat gombra az újranyitáshoz.',
      chatNotFound: 'Kick Fullscreen Chat: a chatpanel nem található. A Kick talán megváltoztatta az elrendezést; nézd meg a diagnosztikát a konzolban.',
      moreActions: 'Több chatművelet',
      fewerActions: 'Kevesebb chatművelet',
      showMore: 'Több',
      showLess: 'Kevesebb',
      chat: 'Chat',
      showChat: 'Chat megjelenítése',
      hideChat: 'Chat elrejtése',
      loadingVideo: 'Videó betöltése…',
      close: 'Bezárás',
      closeSettings: 'Teljes képernyős chat beállításainak bezárása',
      openSettings: 'Teljes képernyős chat beállításainak megnyitása',
      shownParts: 'Megjelenített részek',
      overlayOpacity: 'Fedőréteg fedettsége',
      backdrop: 'Háttér',
      hideDelay: 'Elrejtés késleltetése',
      chatWidth: 'Chat szélessége',
      compact: 'Keskeny',
      default: 'Alap',
      wide: 'Széles',
      max: 'Max.',
      groupChat: 'Chat',
      layout: 'Elrendezés',
      atLeft: 'Balra',
      atRight: 'Jobbra',
      noChat: 'Nincs chat',
      moreSettings: 'További beállítások',
      dockLeft: 'Chat balra',
      openOnFullscreen: 'Chat teljes képernyőn',
      messagesOnly: 'Csak üzenetek',
      groupOverlay: 'Fedőréteg',
      autoHideOverlay: 'Fedő chat automatikus elrejtése',
      groupInfo: 'Streaminfó',
      infoPosition: 'Elhelyezés',
      infoSize: 'Méret',
      opacity: 'Fedettség',
      topLeft: 'Bal felső',
      topRight: 'Jobb felső',
      bottomLeft: 'Bal alsó',
      bottomRight: 'Jobb alsó',
      styleSoft: 'Lágy',
      styleSolid: 'Tömör',
      styleGlass: 'Üveg',
      styleNone: 'Nincs',
      partPicture: 'Kép',
      partName: 'Név',
      partFollowers: 'Követők',
      partViewers: 'Nézők',
      partRank: 'Helyezés',
      partUptime: 'Adás hossza',
      partTitle: 'Cím',
      partCategory: 'Kategória',
      partTags: 'Címkék',
      partActions: 'Gombok',
      small: 'Kicsi',
      medium: 'Közepes',
      large: 'Nagy',
      groupControls: 'Vezérlők',
      autoHideControls: 'Vezérlők automatikus elrejtése',
      groupAds: 'Reklámok',
      muteAds: 'Reklámok némítása',
      reset: 'Beállítások visszaállítása',
      confirmReset: 'Megerősítés',
      cancel: 'Mégse',
      kickChanged: 'A Kick megváltoztatott valamit',
      kickBroken: 'Nem működik: {list}. A szkript frissítése megoldhatja.',
    }),
    id: Object.freeze({
      duplicate: 'v{v} berhenti: v{running} sudah berjalan di halaman ini. Dua salinan memakai id DOM yang sama dan berebut kontrol — nonaktifkan atau hapus duplikatnya.',
      active: 'v{v} aktif',
      debugOn: 'log debug aktif',
      debugOff: 'log debug mati',
      chatErrored: 'Chat Kick error. Klik Chat untuk membukanya lagi.',
      chatNotFound: 'Kick Fullscreen Chat: panel chat tidak ditemukan. Mungkin Kick mengubah tata letaknya; lihat diagnostik di konsol.',
      moreActions: 'Lebih banyak aksi chat',
      fewerActions: 'Lebih sedikit aksi chat',
      showMore: 'Lebih banyak',
      showLess: 'Lebih sedikit',
      chat: 'Chat',
      showChat: 'Tampilkan chat',
      hideChat: 'Sembunyikan chat',
      loadingVideo: 'Memuat video…',
      close: 'Tutup',
      closeSettings: 'Tutup pengaturan chat layar penuh',
      openSettings: 'Buka pengaturan chat layar penuh',
      shownParts: 'Bagian yang tampil',
      overlayOpacity: 'Opasitas overlay',
      backdrop: 'Latar',
      hideDelay: 'Jeda sembunyi',
      chatWidth: 'Lebar chat',
      compact: 'Ringkas',
      default: 'Default',
      wide: 'Lebar',
      max: 'Maks',
      groupChat: 'Chat',
      layout: 'Tata letak',
      atLeft: 'Kiri',
      atRight: 'Kanan',
      noChat: 'Tanpa chat',
      moreSettings: 'Pengaturan lain',
      dockLeft: 'Chat di kiri',
      openOnFullscreen: 'Buka chat saat layar penuh',
      messagesOnly: 'Hanya pesan',
      groupOverlay: 'Overlay',
      autoHideOverlay: 'Sembunyikan chat otomatis',
      groupInfo: 'Info stream',
      infoPosition: 'Posisi',
      infoSize: 'Ukuran',
      opacity: 'Opasitas',
      topLeft: 'Kiri atas',
      topRight: 'Kanan atas',
      bottomLeft: 'Kiri bawah',
      bottomRight: 'Kanan bawah',
      styleSoft: 'Lembut',
      styleSolid: 'Solid',
      styleGlass: 'Kaca',
      styleNone: 'Tidak ada',
      partPicture: 'Gambar',
      partName: 'Nama',
      partFollowers: 'Pengikut',
      partViewers: 'Penonton',
      partRank: 'Peringkat',
      partUptime: 'Lama siaran',
      partTitle: 'Judul',
      partCategory: 'Kategori',
      partTags: 'Tag',
      partActions: 'Tombol',
      small: 'Kecil',
      medium: 'Sedang',
      large: 'Besar',
      groupControls: 'Kontrol',
      autoHideControls: 'Sembunyikan kontrol otomatis',
      groupAds: 'Iklan',
      muteAds: 'Bisukan iklan',
      reset: 'Atur ulang pengaturan',
      confirmReset: 'Konfirmasi',
      cancel: 'Batal',
      kickChanged: 'Kick mengubah sesuatu',
      kickBroken: 'Tidak berfungsi: {list}. Pembaruan skrip ini mungkin memperbaikinya.',
    }),
    it: Object.freeze({
      duplicate: 'v{v} si ferma: v{running} è già in esecuzione su questa pagina. Due copie condividono gli stessi id del DOM e si contendono i controlli: disattiva o disinstalla il duplicato.',
      active: 'v{v} attivo',
      debugOn: 'log di debug attivo',
      debugOff: 'log di debug disattivato',
      chatErrored: 'La chat di Kick si è bloccata. Fai clic su Chat per riaprirla.',
      chatNotFound: 'Kick Fullscreen Chat: pannello della chat non trovato. Kick potrebbe aver cambiato layout; controlla la diagnostica nella console.',
      moreActions: 'Altre azioni della chat',
      fewerActions: 'Meno azioni della chat',
      showMore: 'Altro',
      showLess: 'Meno',
      chat: 'Chat',
      showChat: 'Mostra chat',
      hideChat: 'Nascondi chat',
      loadingVideo: 'Caricamento video…',
      close: 'Chiudi',
      closeSettings: 'Chiudi impostazioni della chat a schermo intero',
      openSettings: 'Apri impostazioni della chat a schermo intero',
      shownParts: 'Parti visibili',
      overlayOpacity: 'Opacità sovrapposizione',
      backdrop: 'Sfondo',
      hideDelay: 'Ritardo di scomparsa',
      chatWidth: 'Larghezza chat',
      compact: 'Compatta',
      default: 'Predefinita',
      wide: 'Larga',
      max: 'Max',
      groupChat: 'Chat',
      layout: 'Layout',
      atLeft: 'Sinistra',
      atRight: 'Destra',
      noChat: 'Senza chat',
      moreSettings: 'Altre impostazioni',
      dockLeft: 'Chat a sinistra',
      openOnFullscreen: 'Apri la chat a schermo intero',
      messagesOnly: 'Solo messaggi',
      groupOverlay: 'Sovrapposizione',
      autoHideOverlay: 'Chat a scomparsa',
      groupInfo: 'Info della live',
      infoPosition: 'Posizione',
      infoSize: 'Dimensione',
      opacity: 'Opacità',
      topLeft: 'In alto a sinistra',
      topRight: 'In alto a destra',
      bottomLeft: 'In basso a sinistra',
      bottomRight: 'In basso a destra',
      styleSoft: 'Morbido',
      styleSolid: 'Pieno',
      styleGlass: 'Vetro',
      styleNone: 'Nessuno',
      partPicture: 'Immagine',
      partName: 'Nome',
      partFollowers: 'Follower',
      partViewers: 'Spettatori',
      partRank: 'Posizione in classifica',
      partUptime: 'Durata della diretta',
      partTitle: 'Titolo',
      partCategory: 'Categoria',
      partTags: 'Tag',
      partActions: 'Pulsanti',
      small: 'Piccola',
      medium: 'Media',
      large: 'Grande',
      groupControls: 'Controlli',
      autoHideControls: 'Nascondi i controlli',
      groupAds: 'Pubblicità',
      muteAds: 'Silenzia pubblicità',
      reset: 'Ripristina impostazioni',
      confirmReset: 'Conferma',
      cancel: 'Annulla',
      kickChanged: 'Kick ha cambiato qualcosa',
      kickBroken: 'Non funziona: {list}. Un aggiornamento dello script potrebbe risolvere.',
    }),
    ja: Object.freeze({
      duplicate: 'v{v} は停止します: このページではすでに v{running} が動作しています。2 つのコピーが同じ DOM id を使い操作を奪い合うので、重複を無効にするか削除してください。',
      active: 'v{v} 動作中',
      debugOn: 'デバッグログ オン',
      debugOff: 'デバッグログ オフ',
      chatErrored: 'Kick のチャットでエラーが発生しました。「チャット」をクリックして開き直してください。',
      chatNotFound: 'Kick Fullscreen Chat: チャットパネルが見つかりません。Kick のレイアウトが変わった可能性があります。コンソールの診断を確認してください。',
      moreActions: 'チャット操作をもっと表示',
      fewerActions: 'チャット操作を減らす',
      showMore: 'もっと見る',
      showLess: '閉じる',
      chat: 'チャット',
      showChat: 'チャットを表示',
      hideChat: 'チャットを隠す',
      loadingVideo: '動画を読み込み中…',
      close: '閉じる',
      closeSettings: '全画面チャットの設定を閉じる',
      openSettings: '全画面チャットの設定を開く',
      shownParts: '表示する項目',
      overlayOpacity: 'オーバーレイの不透明度',
      backdrop: '背景',
      hideDelay: '非表示までの時間',
      chatWidth: 'チャットの幅',
      compact: '狭い',
      default: '標準',
      wide: '広い',
      max: '最大',
      groupChat: 'チャット',
      layout: 'レイアウト',
      atLeft: '左',
      atRight: '右',
      noChat: 'チャットなし',
      moreSettings: 'その他の設定',
      dockLeft: 'チャットを左に配置',
      openOnFullscreen: '全画面でチャットを開く',
      messagesOnly: 'メッセージのみ',
      groupOverlay: 'オーバーレイ',
      autoHideOverlay: 'オーバーレイチャットを自動で隠す',
      groupInfo: '配信情報',
      infoPosition: '位置',
      infoSize: 'サイズ',
      opacity: '不透明度',
      topLeft: '左上',
      topRight: '右上',
      bottomLeft: '左下',
      bottomRight: '右下',
      styleSoft: 'ソフト',
      styleSolid: '単色',
      styleGlass: 'ガラス',
      styleNone: 'なし',
      partPicture: '画像',
      partName: '名前',
      partFollowers: 'フォロワー',
      partViewers: '視聴者数',
      partRank: '順位',
      partUptime: '配信時間',
      partTitle: 'タイトル',
      partCategory: 'カテゴリー',
      partTags: 'タグ',
      partActions: 'ボタン',
      small: '小',
      medium: '中',
      large: '大',
      groupControls: 'コントロール',
      autoHideControls: 'コントロールを自動で隠す',
      groupAds: '広告',
      muteAds: '広告をミュート',
      reset: '設定をリセット',
      confirmReset: '確認',
      cancel: 'キャンセル',
      kickChanged: 'Kickの仕様が変わりました',
      kickBroken: '動作していません: {list}。スクリプトの更新で直る可能性があります。',
    }),
    ko: Object.freeze({
      duplicate: 'v{v} 중지: 이 페이지에서 이미 v{running}이(가) 실행 중입니다. 두 사본이 같은 DOM id를 쓰며 컨트롤을 두고 다투므로 중복을 끄거나 제거하세요.',
      active: 'v{v} 실행 중',
      debugOn: '디버그 로그 켜짐',
      debugOff: '디버그 로그 꺼짐',
      chatErrored: 'Kick 채팅에 오류가 났습니다. 채팅을 눌러 다시 여세요.',
      chatNotFound: 'Kick Fullscreen Chat: 채팅 패널을 찾을 수 없습니다. Kick 레이아웃이 바뀌었을 수 있으니 콘솔 진단을 확인하세요.',
      moreActions: '채팅 동작 더 보기',
      fewerActions: '채팅 동작 줄이기',
      showMore: '더 보기',
      showLess: '접기',
      chat: '채팅',
      showChat: '채팅 보기',
      hideChat: '채팅 숨기기',
      loadingVideo: '동영상 불러오는 중…',
      close: '닫기',
      closeSettings: '전체 화면 채팅 설정 닫기',
      openSettings: '전체 화면 채팅 설정 열기',
      shownParts: '표시할 항목',
      overlayOpacity: '오버레이 불투명도',
      backdrop: '배경',
      hideDelay: '숨김 지연',
      chatWidth: '채팅 너비',
      compact: '좁게',
      default: '기본',
      wide: '넓게',
      max: '최대',
      groupChat: '채팅',
      layout: '레이아웃',
      atLeft: '왼쪽',
      atRight: '오른쪽',
      noChat: '채팅 없음',
      moreSettings: '설정 더 보기',
      dockLeft: '채팅을 왼쪽에',
      openOnFullscreen: '전체 화면에서 채팅 열기',
      messagesOnly: '메시지만',
      groupOverlay: '오버레이',
      autoHideOverlay: '오버레이 채팅 자동 숨김',
      groupInfo: '방송 정보',
      infoPosition: '위치',
      infoSize: '크기',
      opacity: '불투명도',
      topLeft: '왼쪽 위',
      topRight: '오른쪽 위',
      bottomLeft: '왼쪽 아래',
      bottomRight: '오른쪽 아래',
      styleSoft: '부드럽게',
      styleSolid: '단색',
      styleGlass: '유리',
      styleNone: '없음',
      partPicture: '사진',
      partName: '이름',
      partFollowers: '팔로워',
      partViewers: '시청자',
      partRank: '순위',
      partUptime: '방송 시간',
      partTitle: '제목',
      partCategory: '카테고리',
      partTags: '태그',
      partActions: '버튼',
      small: '작게',
      medium: '보통',
      large: '크게',
      groupControls: '컨트롤',
      autoHideControls: '컨트롤 자동 숨김',
      groupAds: '광고',
      muteAds: '광고 음소거',
      reset: '설정 초기화',
      confirmReset: '확인',
      cancel: '취소',
      kickChanged: 'Kick에서 무언가 변경되었습니다',
      kickBroken: '작동하지 않음: {list}. 스크립트를 업데이트하면 해결될 수 있습니다.',
    }),
    nl: Object.freeze({
      duplicate: 'v{v} stopt: v{running} draait al op deze pagina. Twee kopieën delen dezelfde DOM-id’s en vechten om de knoppen — schakel het duplicaat uit of verwijder het.',
      active: 'v{v} actief',
      debugOn: 'debuglog aan',
      debugOff: 'debuglog uit',
      chatErrored: 'De Kick-chat gaf een fout. Klik op Chat om hem opnieuw te openen.',
      chatNotFound: 'Kick Fullscreen Chat: chatpaneel niet gevonden. Kick heeft misschien de lay-out veranderd; bekijk de diagnose in de console.',
      moreActions: 'Meer chatacties',
      fewerActions: 'Minder chatacties',
      showMore: 'Meer',
      showLess: 'Minder',
      chat: 'Chat',
      showChat: 'Chat tonen',
      hideChat: 'Chat verbergen',
      loadingVideo: 'Video laden…',
      close: 'Sluiten',
      closeSettings: 'Instellingen volledig-schermchat sluiten',
      openSettings: 'Instellingen volledig-schermchat openen',
      shownParts: 'Getoonde onderdelen',
      overlayOpacity: 'Dekking overlay',
      backdrop: 'Achtergrond',
      hideDelay: 'Verbergen na',
      chatWidth: 'Chatbreedte',
      compact: 'Smal',
      default: 'Standaard',
      wide: 'Breed',
      max: 'Max.',
      groupChat: 'Chat',
      layout: 'Indeling',
      atLeft: 'Links',
      atRight: 'Rechts',
      noChat: 'Geen chat',
      moreSettings: 'Meer instellingen',
      dockLeft: 'Chat links',
      openOnFullscreen: 'Chat openen in volledig scherm',
      messagesOnly: 'Alleen berichten',
      groupOverlay: 'Overlay',
      autoHideOverlay: 'Chat automatisch verbergen',
      groupInfo: 'Streaminfo',
      infoPosition: 'Positie',
      infoSize: 'Grootte',
      opacity: 'Dekking',
      topLeft: 'Linksboven',
      topRight: 'Rechtsboven',
      bottomLeft: 'Linksonder',
      bottomRight: 'Rechtsonder',
      styleSoft: 'Zacht',
      styleSolid: 'Effen',
      styleGlass: 'Glas',
      styleNone: 'Geen',
      partPicture: 'Afbeelding',
      partName: 'Naam',
      partFollowers: 'Volgers',
      partViewers: 'Kijkers',
      partRank: 'Rang',
      partUptime: 'Tijd live',
      partTitle: 'Titel',
      partCategory: 'Categorie',
      partTags: 'Tags',
      partActions: 'Knoppen',
      small: 'Klein',
      medium: 'Middel',
      large: 'Groot',
      groupControls: 'Bediening',
      autoHideControls: 'Automatisch verbergen',
      groupAds: 'Advertenties',
      muteAds: 'Advertenties dempen',
      reset: 'Instellingen herstellen',
      confirmReset: 'Bevestigen',
      cancel: 'Annuleren',
      kickChanged: 'Kick heeft iets veranderd',
      kickBroken: 'Werkt niet: {list}. Een update van het script kan dit oplossen.',
    }),
    no: Object.freeze({
      duplicate: 'v{v} trekker seg: v{running} kjører allerede på siden. To kopier deler de samme DOM-id-ene og kjemper om knappene — slå av eller avinstaller duplikatet.',
      active: 'v{v} aktiv',
      debugOn: 'feilsøkingslogg på',
      debugOff: 'feilsøkingslogg av',
      chatErrored: 'Kick-chatten feilet. Klikk Chat for å åpne den igjen.',
      chatNotFound: 'Kick Fullscreen Chat: fant ikke chatpanelet. Kick kan ha endret oppsettet; se diagnosen i konsollen.',
      moreActions: 'Vis flere chathandlinger',
      fewerActions: 'Vis færre chathandlinger',
      showMore: 'Vis mer',
      showLess: 'Vis mindre',
      chat: 'Chat',
      showChat: 'Vis chat',
      hideChat: 'Skjul chat',
      loadingVideo: 'Laster video…',
      close: 'Lukk',
      closeSettings: 'Lukk innstillinger for fullskjermchat',
      openSettings: 'Åpne innstillinger for fullskjermchat',
      shownParts: 'Viste deler',
      overlayOpacity: 'Overleggets dekkevne',
      backdrop: 'Bakgrunn',
      hideDelay: 'Skjul etter',
      chatWidth: 'Chatbredde',
      compact: 'Smal',
      default: 'Standard',
      wide: 'Bred',
      max: 'Maks',
      groupChat: 'Chat',
      layout: 'Oppsett',
      atLeft: 'Venstre',
      atRight: 'Høyre',
      noChat: 'Ingen chat',
      moreSettings: 'Flere innstillinger',
      dockLeft: 'Chat til venstre',
      openOnFullscreen: 'Åpne chat i fullskjerm',
      messagesOnly: 'Bare meldinger',
      groupOverlay: 'Overlegg',
      autoHideOverlay: 'Skjul overleggschat automatisk',
      groupInfo: 'Strøminfo',
      infoPosition: 'Plassering',
      infoSize: 'Størrelse',
      opacity: 'Dekkevne',
      topLeft: 'Øverst til venstre',
      topRight: 'Øverst til høyre',
      bottomLeft: 'Nederst til venstre',
      bottomRight: 'Nederst til høyre',
      styleSoft: 'Myk',
      styleSolid: 'Heldekkende',
      styleGlass: 'Glass',
      styleNone: 'Ingen',
      partPicture: 'Bilde',
      partName: 'Navn',
      partFollowers: 'Følgere',
      partViewers: 'Seere',
      partRank: 'Plassering',
      partUptime: 'Tid live',
      partTitle: 'Tittel',
      partCategory: 'Kategori',
      partTags: 'Tagger',
      partActions: 'Knapper',
      small: 'Liten',
      medium: 'Middels',
      large: 'Stor',
      groupControls: 'Kontroller',
      autoHideControls: 'Skjul kontroller automatisk',
      groupAds: 'Reklame',
      muteAds: 'Demp reklame',
      reset: 'Tilbakestill innstillinger',
      confirmReset: 'Bekreft',
      cancel: 'Avbryt',
      kickChanged: 'Kick har endret noe',
      kickBroken: 'Fungerer ikke: {list}. En oppdatering av skriptet kan løse det.',
    }),
    pl: Object.freeze({
      duplicate: 'v{v} wyłącza się: na tej stronie działa już v{running}. Dwie kopie dzielą te same id w DOM i walczą o przyciski — wyłącz lub odinstaluj duplikat.',
      active: 'v{v} działa',
      debugOn: 'log debugowania włączony',
      debugOff: 'log debugowania wyłączony',
      chatErrored: 'Czat Kick się wysypał. Kliknij Czat, aby otworzyć go ponownie.',
      chatNotFound: 'Kick Fullscreen Chat: nie znaleziono panelu czatu. Kick mógł zmienić układ; sprawdź diagnostykę w konsoli.',
      moreActions: 'Więcej akcji czatu',
      fewerActions: 'Mniej akcji czatu',
      showMore: 'Więcej',
      showLess: 'Mniej',
      chat: 'Czat',
      showChat: 'Pokaż czat',
      hideChat: 'Ukryj czat',
      loadingVideo: 'Wczytywanie wideo…',
      close: 'Zamknij',
      closeSettings: 'Zamknij ustawienia czatu pełnoekranowego',
      openSettings: 'Otwórz ustawienia czatu pełnoekranowego',
      shownParts: 'Widoczne elementy',
      overlayOpacity: 'Krycie nakładki',
      backdrop: 'Tło',
      hideDelay: 'Opóźnienie ukrycia',
      chatWidth: 'Szerokość czatu',
      compact: 'Wąski',
      default: 'Domyślny',
      wide: 'Szeroki',
      max: 'Maks.',
      groupChat: 'Czat',
      layout: 'Układ',
      atLeft: 'Lewo',
      atRight: 'Prawo',
      noChat: 'Bez czatu',
      moreSettings: 'Więcej ustawień',
      dockLeft: 'Czat po lewej',
      openOnFullscreen: 'Otwieraj czat na pełnym ekranie',
      messagesOnly: 'Tylko wiadomości',
      groupOverlay: 'Nakładka',
      autoHideOverlay: 'Autoukrywanie czatu na wideo',
      groupInfo: 'Info o transmisji',
      infoPosition: 'Położenie',
      infoSize: 'Rozmiar',
      opacity: 'Krycie',
      topLeft: 'Lewy górny róg',
      topRight: 'Prawy górny róg',
      bottomLeft: 'Lewy dolny róg',
      bottomRight: 'Prawy dolny róg',
      styleSoft: 'Miękkie',
      styleSolid: 'Pełne',
      styleGlass: 'Szkło',
      styleNone: 'Brak',
      partPicture: 'Zdjęcie',
      partName: 'Nazwa',
      partFollowers: 'Obserwujący',
      partViewers: 'Widzowie',
      partRank: 'Miejsce',
      partUptime: 'Czas transmisji',
      partTitle: 'Tytuł',
      partCategory: 'Kategoria',
      partTags: 'Tagi',
      partActions: 'Przyciski',
      small: 'Małe',
      medium: 'Średnie',
      large: 'Duże',
      groupControls: 'Sterowanie',
      autoHideControls: 'Autoukrywanie sterowania',
      groupAds: 'Reklamy',
      muteAds: 'Wycisz reklamy',
      reset: 'Przywróć ustawienia',
      confirmReset: 'Potwierdź',
      cancel: 'Anuluj',
      kickChanged: 'Kick coś zmienił',
      kickBroken: 'Nie działa: {list}. Może pomóc aktualizacja skryptu.',
    }),
    pt: Object.freeze({
      duplicate: 'v{v} vai parar: v{running} já está rodando nesta página. Duas cópias usam os mesmos ids do DOM e disputam os controles — desative ou desinstale a duplicata.',
      active: 'v{v} ativo',
      debugOn: 'log de depuração ligado',
      debugOff: 'log de depuração desligado',
      chatErrored: 'O chat do Kick deu erro. Clique em Chat para reabrir.',
      chatNotFound: 'Kick Fullscreen Chat: painel do chat não encontrado. O Kick pode ter mudado o layout; veja o diagnóstico no console.',
      moreActions: 'Mais ações do chat',
      fewerActions: 'Menos ações do chat',
      showMore: 'Ver mais',
      showLess: 'Ver menos',
      chat: 'Chat',
      showChat: 'Mostrar chat',
      hideChat: 'Ocultar chat',
      loadingVideo: 'Carregando vídeo…',
      close: 'Fechar',
      closeSettings: 'Fechar ajustes do chat em tela cheia',
      openSettings: 'Abrir ajustes do chat em tela cheia',
      shownParts: 'Partes visíveis',
      overlayOpacity: 'Opacidade da sobreposição',
      backdrop: 'Fundo',
      hideDelay: 'Atraso para ocultar',
      chatWidth: 'Largura do chat',
      compact: 'Compacto',
      default: 'Padrão',
      wide: 'Largo',
      max: 'Máx.',
      groupChat: 'Chat',
      layout: 'Layout',
      atLeft: 'Esquerda',
      atRight: 'Direita',
      noChat: 'Sem chat',
      moreSettings: 'Mais ajustes',
      dockLeft: 'Chat à esquerda',
      openOnFullscreen: 'Abrir chat em tela cheia',
      messagesOnly: 'Só mensagens',
      groupOverlay: 'Sobreposição',
      autoHideOverlay: 'Ocultar chat sobreposto',
      groupInfo: 'Info da live',
      infoPosition: 'Posição',
      infoSize: 'Tamanho',
      opacity: 'Opacidade',
      topLeft: 'Superior esquerdo',
      topRight: 'Superior direito',
      bottomLeft: 'Inferior esquerdo',
      bottomRight: 'Inferior direito',
      styleSoft: 'Suave',
      styleSolid: 'Sólido',
      styleGlass: 'Vidro',
      styleNone: 'Nenhum',
      partPicture: 'Imagem',
      partName: 'Nome',
      partFollowers: 'Seguidores',
      partViewers: 'Espectadores',
      partRank: 'Posição no ranking',
      partUptime: 'Tempo ao vivo',
      partTitle: 'Título',
      partCategory: 'Categoria',
      partTags: 'Tags',
      partActions: 'Botões',
      small: 'Pequeno',
      medium: 'Médio',
      large: 'Grande',
      groupControls: 'Controles',
      autoHideControls: 'Ocultar controles',
      groupAds: 'Anúncios',
      muteAds: 'Silenciar anúncios',
      reset: 'Redefinir ajustes',
      confirmReset: 'Confirmar',
      cancel: 'Cancelar',
      kickChanged: 'O Kick mudou alguma coisa',
      kickBroken: 'Não funciona: {list}. Uma atualização do script pode resolver.',
    }),
    ro: Object.freeze({
      duplicate: 'v{v} se oprește: v{running} rulează deja pe această pagină. Două copii folosesc aceleași id-uri DOM și se luptă pe butoane — dezactivează sau dezinstalează duplicatul.',
      active: 'v{v} activ',
      debugOn: 'jurnal de depanare pornit',
      debugOff: 'jurnal de depanare oprit',
      chatErrored: 'Chatul Kick a dat eroare. Apasă Chat ca să-l redeschizi.',
      chatNotFound: 'Kick Fullscreen Chat: panoul de chat nu a fost găsit. Poate Kick și-a schimbat aspectul; vezi diagnosticul din consolă.',
      moreActions: 'Mai multe acțiuni de chat',
      fewerActions: 'Mai puține acțiuni de chat',
      showMore: 'Mai mult',
      showLess: 'Mai puțin',
      chat: 'Chat',
      showChat: 'Arată chatul',
      hideChat: 'Ascunde chatul',
      loadingVideo: 'Se încarcă video…',
      close: 'Închide',
      closeSettings: 'Închide setările chatului pe ecran complet',
      openSettings: 'Deschide setările chatului pe ecran complet',
      shownParts: 'Părți afișate',
      overlayOpacity: 'Opacitatea suprapunerii',
      backdrop: 'Fundal',
      hideDelay: 'Întârziere ascundere',
      chatWidth: 'Lățime chat',
      compact: 'Îngust',
      default: 'Implicit',
      wide: 'Lat',
      max: 'Max.',
      groupChat: 'Chat',
      layout: 'Aspect',
      atLeft: 'Stânga',
      atRight: 'Dreapta',
      noChat: 'Fără chat',
      moreSettings: 'Mai multe setări',
      dockLeft: 'Chat în stânga',
      openOnFullscreen: 'Chat pe ecran complet',
      messagesOnly: 'Doar mesaje',
      groupOverlay: 'Suprapunere',
      autoHideOverlay: 'Ascunde automat chatul',
      groupInfo: 'Info despre stream',
      infoPosition: 'Poziție',
      infoSize: 'Mărime',
      opacity: 'Opacitate',
      topLeft: 'Stânga sus',
      topRight: 'Dreapta sus',
      bottomLeft: 'Stânga jos',
      bottomRight: 'Dreapta jos',
      styleSoft: 'Estompat',
      styleSolid: 'Plin',
      styleGlass: 'Sticlă',
      styleNone: 'Fără',
      partPicture: 'Imagine',
      partName: 'Nume',
      partFollowers: 'Urmăritori',
      partViewers: 'Spectatori',
      partRank: 'Loc',
      partUptime: 'Durata transmisiunii',
      partTitle: 'Titlu',
      partCategory: 'Categorie',
      partTags: 'Etichete',
      partActions: 'Butoane',
      small: 'Mică',
      medium: 'Medie',
      large: 'Mare',
      groupControls: 'Controale',
      autoHideControls: 'Ascunde automat controalele',
      groupAds: 'Reclame',
      muteAds: 'Dezactivează sunetul reclamelor',
      reset: 'Resetează setările',
      confirmReset: 'Confirmă',
      cancel: 'Renunță',
      kickChanged: 'Kick a schimbat ceva',
      kickBroken: 'Nu funcționează: {list}. O actualizare a scriptului ar putea rezolva problema.',
    }),
    ru: Object.freeze({
      duplicate: 'v{v} отключается: на этой странице уже работает v{running}. Две копии делят одни и те же id в DOM и спорят за кнопки — отключите или удалите дубликат.',
      active: 'v{v} работает',
      debugOn: 'отладочный лог включён',
      debugOff: 'отладочный лог выключен',
      chatErrored: 'Чат Kick упал. Нажмите «Чат», чтобы открыть его снова.',
      chatNotFound: 'Kick Fullscreen Chat: панель чата не найдена. Возможно, Kick изменил разметку; смотрите диагностику в консоли.',
      moreActions: 'Больше действий чата',
      fewerActions: 'Меньше действий чата',
      showMore: 'Ещё',
      showLess: 'Меньше',
      chat: 'Чат',
      showChat: 'Показать чат',
      hideChat: 'Скрыть чат',
      loadingVideo: 'Видео загружается…',
      close: 'Закрыть',
      closeSettings: 'Закрыть настройки полноэкранного чата',
      openSettings: 'Открыть настройки полноэкранного чата',
      shownParts: 'Видимые элементы',
      overlayOpacity: 'Непрозрачность оверлея',
      backdrop: 'Фон',
      hideDelay: 'Задержка скрытия',
      chatWidth: 'Ширина чата',
      compact: 'Узкий',
      default: 'Обычный',
      wide: 'Широкий',
      max: 'Макс.',
      groupChat: 'Чат',
      layout: 'Вид',
      atLeft: 'Слева',
      atRight: 'Справа',
      noChat: 'Без чата',
      moreSettings: 'Другие настройки',
      dockLeft: 'Чат слева',
      openOnFullscreen: 'Чат в полноэкранном режиме',
      messagesOnly: 'Только сообщения',
      groupOverlay: 'Оверлей',
      autoHideOverlay: 'Автоскрытие чата',
      groupInfo: 'Инфо о стриме',
      infoPosition: 'Положение',
      infoSize: 'Размер',
      opacity: 'Непрозрачность',
      topLeft: 'Слева сверху',
      topRight: 'Справа сверху',
      bottomLeft: 'Слева снизу',
      bottomRight: 'Справа снизу',
      styleSoft: 'Мягкий',
      styleSolid: 'Сплошной',
      styleGlass: 'Стекло',
      styleNone: 'Нет',
      partPicture: 'Фото',
      partName: 'Имя',
      partFollowers: 'Подписчики',
      partViewers: 'Зрители',
      partRank: 'Место',
      partUptime: 'Время в эфире',
      partTitle: 'Название',
      partCategory: 'Категория',
      partTags: 'Теги',
      partActions: 'Кнопки',
      small: 'Маленький',
      medium: 'Средний',
      large: 'Большой',
      groupControls: 'Управление',
      autoHideControls: 'Автоскрытие управления',
      groupAds: 'Реклама',
      muteAds: 'Выключать звук рекламы',
      reset: 'Сбросить настройки',
      confirmReset: 'Подтвердить',
      cancel: 'Отмена',
      kickChanged: 'Kick что-то изменил',
      kickBroken: 'Не работает: {list}. Возможно, поможет обновление скрипта.',
    }),
    sk: Object.freeze({
      duplicate: 'v{v} sa vypína: na tejto stránke už beží v{running}. Dve kópie zdieľajú rovnaké DOM id a preťahujú sa o ovládanie — vypni alebo odinštaluj duplikát.',
      active: 'v{v} beží',
      debugOn: 'ladiaci výpis zapnutý',
      debugOff: 'ladiaci výpis vypnutý',
      chatErrored: 'Chat Kicku spadol. Klikni na Chat a otvor ho znova.',
      chatNotFound: 'Kick Fullscreen Chat: panel chatu sa nenašiel. Kick možno zmenil rozloženie; pozri diagnostiku v konzole.',
      moreActions: 'Ďalšie akcie chatu',
      fewerActions: 'Menej akcií chatu',
      showMore: 'Viac',
      showLess: 'Menej',
      chat: 'Chat',
      showChat: 'Zobraziť chat',
      hideChat: 'Skryť chat',
      loadingVideo: 'Načítava sa video…',
      close: 'Zavrieť',
      closeSettings: 'Zavrieť nastavenia chatu na celej obrazovke',
      openSettings: 'Otvoriť nastavenia chatu na celej obrazovke',
      shownParts: 'Zobrazené časti',
      overlayOpacity: 'Krytie prekrytia',
      backdrop: 'Pozadie',
      hideDelay: 'Oneskorenie skrytia',
      chatWidth: 'Šírka chatu',
      compact: 'Úzky',
      default: 'Predvolený',
      wide: 'Široký',
      max: 'Max.',
      groupChat: 'Chat',
      layout: 'Rozloženie',
      atLeft: 'Vľavo',
      atRight: 'Vpravo',
      noChat: 'Bez chatu',
      moreSettings: 'Ďalšie nastavenia',
      dockLeft: 'Chat vľavo',
      openOnFullscreen: 'Otvoriť chat na celej obrazovke',
      messagesOnly: 'Iba správy',
      groupOverlay: 'Prekrytie',
      autoHideOverlay: 'Automaticky skrývať chat',
      groupInfo: 'Info o streame',
      infoPosition: 'Umiestnenie',
      infoSize: 'Veľkosť',
      opacity: 'Krytie',
      topLeft: 'Vľavo hore',
      topRight: 'Vpravo hore',
      bottomLeft: 'Vľavo dole',
      bottomRight: 'Vpravo dole',
      styleSoft: 'Jemné',
      styleSolid: 'Plné',
      styleGlass: 'Sklo',
      styleNone: 'Žiadne',
      partPicture: 'Obrázok',
      partName: 'Meno',
      partFollowers: 'Sledujúci',
      partViewers: 'Diváci',
      partRank: 'Poradie',
      partUptime: 'Dĺžka vysielania',
      partTitle: 'Názov',
      partCategory: 'Kategória',
      partTags: 'Štítky',
      partActions: 'Tlačidlá',
      small: 'Malé',
      medium: 'Stredné',
      large: 'Veľké',
      groupControls: 'Ovládanie',
      autoHideControls: 'Automaticky skrývať ovládanie',
      groupAds: 'Reklamy',
      muteAds: 'Stlmiť reklamy',
      reset: 'Obnoviť nastavenia',
      confirmReset: 'Potvrdiť',
      cancel: 'Zrušiť',
      kickChanged: 'Kick niečo zmenil',
      kickBroken: 'Nefunguje: {list}. Môže pomôcť aktualizácia skriptu.',
    }),
    sv: Object.freeze({
      duplicate: 'v{v} kliver åt sidan: v{running} körs redan på sidan. Två kopior delar samma DOM-id och slåss om knapparna — stäng av eller avinstallera dubbletten.',
      active: 'v{v} aktiv',
      debugOn: 'felsökningslogg på',
      debugOff: 'felsökningslogg av',
      chatErrored: 'Kick-chatten kraschade. Klicka på Chat för att öppna den igen.',
      chatNotFound: 'Kick Fullscreen Chat: chattpanelen hittades inte. Kick kan ha ändrat layouten; se diagnosen i konsolen.',
      moreActions: 'Visa fler chattåtgärder',
      fewerActions: 'Visa färre chattåtgärder',
      showMore: 'Visa mer',
      showLess: 'Visa mindre',
      chat: 'Chat',
      showChat: 'Visa chatt',
      hideChat: 'Dölj chatt',
      loadingVideo: 'Läser in video…',
      close: 'Stäng',
      closeSettings: 'Stäng inställningar för helskärmschatt',
      openSettings: 'Öppna inställningar för helskärmschatt',
      shownParts: 'Visade delar',
      overlayOpacity: 'Överläggets opacitet',
      backdrop: 'Bakgrund',
      hideDelay: 'Dölj efter',
      chatWidth: 'Chattbredd',
      compact: 'Smal',
      default: 'Standard',
      wide: 'Bred',
      max: 'Max',
      groupChat: 'Chatt',
      layout: 'Layout',
      atLeft: 'Vänster',
      atRight: 'Höger',
      noChat: 'Ingen chatt',
      moreSettings: 'Fler inställningar',
      dockLeft: 'Chatt till vänster',
      openOnFullscreen: 'Öppna chatt i helskärm',
      messagesOnly: 'Bara meddelanden',
      groupOverlay: 'Överlägg',
      autoHideOverlay: 'Dölj överläggschatt automatiskt',
      groupInfo: 'Streaminfo',
      infoPosition: 'Placering',
      infoSize: 'Storlek',
      opacity: 'Opacitet',
      topLeft: 'Uppe till vänster',
      topRight: 'Uppe till höger',
      bottomLeft: 'Nere till vänster',
      bottomRight: 'Nere till höger',
      styleSoft: 'Mjuk',
      styleSolid: 'Solid',
      styleGlass: 'Glas',
      styleNone: 'Ingen',
      partPicture: 'Bild',
      partName: 'Namn',
      partFollowers: 'Följare',
      partViewers: 'Tittare',
      partRank: 'Placering',
      partUptime: 'Tid live',
      partTitle: 'Titel',
      partCategory: 'Kategori',
      partTags: 'Taggar',
      partActions: 'Knappar',
      small: 'Liten',
      medium: 'Mellan',
      large: 'Stor',
      groupControls: 'Kontroller',
      autoHideControls: 'Dölj kontroller automatiskt',
      groupAds: 'Annonser',
      muteAds: 'Stäng av ljud för annonser',
      reset: 'Återställ inställningar',
      confirmReset: 'Bekräfta',
      cancel: 'Avbryt',
      kickChanged: 'Kick har ändrat något',
      kickBroken: 'Fungerar inte: {list}. En uppdatering av skriptet kan lösa det.',
    }),
    th: Object.freeze({
      duplicate: 'v{v} หยุดทำงาน: หน้านี้มี v{running} ทำงานอยู่แล้ว สองสำเนาใช้ DOM id เดียวกันและแย่งปุ่มกัน ปิดหรือถอนการติดตั้งสำเนาที่ซ้ำ',
      active: 'v{v} ทำงานอยู่',
      debugOn: 'บันทึกดีบักเปิด',
      debugOff: 'บันทึกดีบักปิด',
      chatErrored: 'แชท Kick เกิดข้อผิดพลาด คลิก แชท เพื่อเปิดใหม่',
      chatNotFound: 'Kick Fullscreen Chat: ไม่พบแผงแชท Kick อาจเปลี่ยนเลย์เอาต์ ดูการวินิจฉัยในคอนโซล',
      moreActions: 'แสดงการทำงานของแชทเพิ่ม',
      fewerActions: 'แสดงการทำงานของแชทน้อยลง',
      showMore: 'เพิ่มเติม',
      showLess: 'น้อยลง',
      chat: 'แชท',
      showChat: 'แสดงแชท',
      hideChat: 'ซ่อนแชท',
      loadingVideo: 'กำลังโหลดวิดีโอ…',
      close: 'ปิด',
      closeSettings: 'ปิดการตั้งค่าแชทแบบเต็มจอ',
      openSettings: 'เปิดการตั้งค่าแชทแบบเต็มจอ',
      shownParts: 'ส่วนที่แสดง',
      overlayOpacity: 'ความทึบของชั้นซ้อน',
      backdrop: 'พื้นหลัง',
      hideDelay: 'หน่วงก่อนซ่อน',
      chatWidth: 'ความกว้างแชท',
      compact: 'แคบ',
      default: 'ปกติ',
      wide: 'กว้าง',
      max: 'สูงสุด',
      groupChat: 'แชท',
      layout: 'เลย์เอาต์',
      atLeft: 'ซ้าย',
      atRight: 'ขวา',
      noChat: 'ไม่มีแชท',
      moreSettings: 'การตั้งค่าเพิ่มเติม',
      dockLeft: 'แชทชิดซ้าย',
      openOnFullscreen: 'เปิดแชทเมื่อเต็มจอ',
      messagesOnly: 'ข้อความเท่านั้น',
      groupOverlay: 'ชั้นซ้อน',
      autoHideOverlay: 'ซ่อนแชทซ้อนอัตโนมัติ',
      groupInfo: 'ข้อมูลสตรีม',
      infoPosition: 'ตำแหน่ง',
      infoSize: 'ขนาด',
      opacity: 'ความทึบ',
      topLeft: 'ซ้ายบน',
      topRight: 'ขวาบน',
      bottomLeft: 'ซ้ายล่าง',
      bottomRight: 'ขวาล่าง',
      styleSoft: 'นุ่ม',
      styleSolid: 'ทึบ',
      styleGlass: 'กระจก',
      styleNone: 'ไม่มี',
      partPicture: 'รูปภาพ',
      partName: 'ชื่อ',
      partFollowers: 'ผู้ติดตาม',
      partViewers: 'ผู้ชม',
      partRank: 'อันดับ',
      partUptime: 'เวลาที่ถ่ายทอดสด',
      partTitle: 'ชื่อสตรีม',
      partCategory: 'หมวดหมู่',
      partTags: 'แท็ก',
      partActions: 'ปุ่ม',
      small: 'เล็ก',
      medium: 'กลาง',
      large: 'ใหญ่',
      groupControls: 'ปุ่มควบคุม',
      autoHideControls: 'ซ่อนปุ่มควบคุมอัตโนมัติ',
      groupAds: 'โฆษณา',
      muteAds: 'ปิดเสียงโฆษณา',
      reset: 'รีเซ็ตการตั้งค่า',
      confirmReset: 'ยืนยัน',
      cancel: 'ยกเลิก',
      kickChanged: 'Kick มีการเปลี่ยนแปลงบางอย่าง',
      kickBroken: 'ใช้งานไม่ได้: {list} การอัปเดตสคริปต์อาจช่วยแก้ไขได้',
    }),
    tr: Object.freeze({
      duplicate: 'v{v} devre dışı kalıyor: bu sayfada zaten v{running} çalışıyor. İki kopya aynı DOM kimliklerini kullanıp kontroller için çekişir — yinelenen kopyayı kapat veya kaldır.',
      active: 'v{v} etkin',
      debugOn: 'hata ayıklama günlüğü açık',
      debugOff: 'hata ayıklama günlüğü kapalı',
      chatErrored: 'Kick sohbeti hata verdi. Yeniden açmak için Sohbet’e tıkla.',
      chatNotFound: 'Kick Fullscreen Chat: sohbet paneli bulunamadı. Kick düzenini değiştirmiş olabilir; konsoldaki tanılamaya bak.',
      moreActions: 'Daha fazla sohbet eylemi',
      fewerActions: 'Daha az sohbet eylemi',
      showMore: 'Daha fazla',
      showLess: 'Daha az',
      chat: 'Sohbet',
      showChat: 'Sohbeti göster',
      hideChat: 'Sohbeti gizle',
      loadingVideo: 'Video yükleniyor…',
      close: 'Kapat',
      closeSettings: 'Tam ekran sohbet ayarlarını kapat',
      openSettings: 'Tam ekran sohbet ayarlarını aç',
      shownParts: 'Gösterilen bölümler',
      overlayOpacity: 'Katman opaklığı',
      backdrop: 'Arka plan',
      hideDelay: 'Gizleme gecikmesi',
      chatWidth: 'Sohbet genişliği',
      compact: 'Dar',
      default: 'Varsayılan',
      wide: 'Geniş',
      max: 'Maks.',
      groupChat: 'Sohbet',
      layout: 'Düzen',
      atLeft: 'Sol',
      atRight: 'Sağ',
      noChat: 'Sohbetsiz',
      moreSettings: 'Diğer ayarlar',
      dockLeft: 'Sohbet solda',
      openOnFullscreen: 'Tam ekranda sohbeti aç',
      messagesOnly: 'Yalnızca mesajlar',
      groupOverlay: 'Katman',
      autoHideOverlay: 'Katman sohbetini otomatik gizle',
      groupInfo: 'Yayın bilgisi',
      infoPosition: 'Konum',
      infoSize: 'Boyut',
      opacity: 'Opaklık',
      topLeft: 'Sol üst',
      topRight: 'Sağ üst',
      bottomLeft: 'Sol alt',
      bottomRight: 'Sağ alt',
      styleSoft: 'Yumuşak',
      styleSolid: 'Düz',
      styleGlass: 'Cam',
      styleNone: 'Yok',
      partPicture: 'Resim',
      partName: 'Ad',
      partFollowers: 'Takipçiler',
      partViewers: 'İzleyiciler',
      partRank: 'Sıra',
      partUptime: 'Yayın süresi',
      partTitle: 'Başlık',
      partCategory: 'Kategori',
      partTags: 'Etiketler',
      partActions: 'Düğmeler',
      small: 'Küçük',
      medium: 'Orta',
      large: 'Büyük',
      groupControls: 'Kontroller',
      autoHideControls: 'Kontrolleri otomatik gizle',
      groupAds: 'Reklamlar',
      muteAds: 'Reklamları sessize al',
      reset: 'Ayarları sıfırla',
      confirmReset: 'Onayla',
      cancel: 'İptal',
      kickChanged: 'Kick bir şeyi değiştirdi',
      kickBroken: 'Çalışmıyor: {list}. Betiğin güncellenmesi bunu düzeltebilir.',
    }),
    uk: Object.freeze({
      duplicate: 'v{v} вимикається: на цій сторінці вже працює v{running}. Дві копії ділять ті самі id у DOM і змагаються за кнопки — вимкніть або видаліть дублікат.',
      active: 'v{v} працює',
      debugOn: 'журнал налагодження увімкнено',
      debugOff: 'журнал налагодження вимкнено',
      chatErrored: 'Чат Kick впав. Натисніть «Чат», щоб відкрити його знову.',
      chatNotFound: 'Kick Fullscreen Chat: панель чату не знайдено. Можливо, Kick змінив розмітку; перегляньте діагностику в консолі.',
      moreActions: 'Більше дій чату',
      fewerActions: 'Менше дій чату',
      showMore: 'Ще',
      showLess: 'Менше',
      chat: 'Чат',
      showChat: 'Показати чат',
      hideChat: 'Сховати чат',
      loadingVideo: 'Відео завантажується…',
      close: 'Закрити',
      closeSettings: 'Закрити налаштування повноекранного чату',
      openSettings: 'Відкрити налаштування повноекранного чату',
      shownParts: 'Видимі елементи',
      overlayOpacity: 'Непрозорість оверлею',
      backdrop: 'Фон',
      hideDelay: 'Затримка приховування',
      chatWidth: 'Ширина чату',
      compact: 'Вузький',
      default: 'Звичайний',
      wide: 'Широкий',
      max: 'Макс.',
      groupChat: 'Чат',
      layout: 'Вигляд',
      atLeft: 'Ліворуч',
      atRight: 'Праворуч',
      noChat: 'Без чату',
      moreSettings: 'Інші налаштування',
      dockLeft: 'Чат ліворуч',
      openOnFullscreen: 'Чат у повноекранному режимі',
      messagesOnly: 'Лише повідомлення',
      groupOverlay: 'Оверлей',
      autoHideOverlay: 'Автоприховування чату',
      groupInfo: 'Інфо про стрим',
      infoPosition: 'Розташування',
      infoSize: 'Розмір',
      opacity: 'Непрозорість',
      topLeft: 'Зліва вгорі',
      topRight: 'Справа вгорі',
      bottomLeft: 'Зліва внизу',
      bottomRight: 'Справа внизу',
      styleSoft: 'М’який',
      styleSolid: 'Суцільний',
      styleGlass: 'Скло',
      styleNone: 'Немає',
      partPicture: 'Фото',
      partName: 'Ім’я',
      partFollowers: 'Підписники',
      partViewers: 'Глядачі',
      partRank: 'Місце',
      partUptime: 'Час в ефірі',
      partTitle: 'Назва',
      partCategory: 'Категорія',
      partTags: 'Теги',
      partActions: 'Кнопки',
      small: 'Малий',
      medium: 'Середній',
      large: 'Великий',
      groupControls: 'Керування',
      autoHideControls: 'Автоприховування керування',
      groupAds: 'Реклама',
      muteAds: 'Вимикати звук реклами',
      reset: 'Скинути налаштування',
      confirmReset: 'Підтвердити',
      cancel: 'Скасувати',
      kickChanged: 'Kick щось змінив',
      kickBroken: 'Не працює: {list}. Можливо, допоможе оновлення скрипту.',
    }),
    vi: Object.freeze({
      duplicate: 'v{v} dừng lại: v{running} đã chạy trên trang này. Hai bản dùng chung id DOM và tranh nhau nút điều khiển — tắt hoặc gỡ bản trùng.',
      active: 'v{v} đang chạy',
      debugOn: 'nhật ký gỡ lỗi bật',
      debugOff: 'nhật ký gỡ lỗi tắt',
      chatErrored: 'Chat Kick bị lỗi. Bấm Chat để mở lại.',
      chatNotFound: 'Kick Fullscreen Chat: không tìm thấy khung chat. Có thể Kick đã đổi bố cục; xem phần chẩn đoán trong console.',
      moreActions: 'Thêm thao tác chat',
      fewerActions: 'Bớt thao tác chat',
      showMore: 'Xem thêm',
      showLess: 'Thu gọn',
      chat: 'Chat',
      showChat: 'Hiện chat',
      hideChat: 'Ẩn chat',
      loadingVideo: 'Đang tải video…',
      close: 'Đóng',
      closeSettings: 'Đóng cài đặt chat toàn màn hình',
      openSettings: 'Mở cài đặt chat toàn màn hình',
      shownParts: 'Phần hiển thị',
      overlayOpacity: 'Độ mờ đục lớp phủ',
      backdrop: 'Nền',
      hideDelay: 'Độ trễ ẩn',
      chatWidth: 'Độ rộng chat',
      compact: 'Hẹp',
      default: 'Mặc định',
      wide: 'Rộng',
      max: 'Tối đa',
      groupChat: 'Chat',
      layout: 'Bố cục',
      atLeft: 'Trái',
      atRight: 'Phải',
      noChat: 'Không chat',
      moreSettings: 'Cài đặt khác',
      dockLeft: 'Chat bên trái',
      openOnFullscreen: 'Mở chat khi toàn màn hình',
      messagesOnly: 'Chỉ tin nhắn',
      groupOverlay: 'Lớp phủ',
      autoHideOverlay: 'Tự ẩn chat lớp phủ',
      groupInfo: 'Thông tin stream',
      infoPosition: 'Vị trí',
      infoSize: 'Kích thước',
      opacity: 'Độ mờ đục',
      topLeft: 'Trên bên trái',
      topRight: 'Trên bên phải',
      bottomLeft: 'Dưới bên trái',
      bottomRight: 'Dưới bên phải',
      styleSoft: 'Dịu',
      styleSolid: 'Đặc',
      styleGlass: 'Kính',
      styleNone: 'Không có',
      partPicture: 'Ảnh',
      partName: 'Tên',
      partFollowers: 'Người theo dõi',
      partViewers: 'Người xem',
      partRank: 'Thứ hạng',
      partUptime: 'Thời gian phát trực tiếp',
      partTitle: 'Tiêu đề',
      partCategory: 'Danh mục',
      partTags: 'Thẻ',
      partActions: 'Nút',
      small: 'Nhỏ',
      medium: 'Vừa',
      large: 'Lớn',
      groupControls: 'Điều khiển',
      autoHideControls: 'Tự ẩn điều khiển',
      groupAds: 'Quảng cáo',
      muteAds: 'Tắt tiếng quảng cáo',
      reset: 'Đặt lại cài đặt',
      confirmReset: 'Xác nhận',
      cancel: 'Hủy',
      kickChanged: 'Kick đã thay đổi điều gì đó',
      kickBroken: 'Không hoạt động: {list}. Bản cập nhật script có thể khắc phục.',
    }),
    zh: Object.freeze({
      duplicate: 'v{v} 停止运行：此页面已在运行 v{running}。两个副本共用相同的 DOM id 并争夺控件——请停用或卸载重复的副本。',
      active: 'v{v} 已启用',
      debugOn: '调试日志已开启',
      debugOff: '调试日志已关闭',
      chatErrored: 'Kick 聊天出错了。点击“聊天”重新打开。',
      chatNotFound: 'Kick Fullscreen Chat：找不到聊天面板。Kick 可能改了页面布局；请查看控制台中的诊断信息。',
      moreActions: '更多聊天操作',
      fewerActions: '更少聊天操作',
      showMore: '更多',
      showLess: '收起',
      chat: '聊天',
      showChat: '显示聊天',
      hideChat: '隐藏聊天',
      loadingVideo: '视频加载中…',
      close: '关闭',
      closeSettings: '关闭全屏聊天设置',
      openSettings: '打开全屏聊天设置',
      shownParts: '显示的内容',
      overlayOpacity: '浮层不透明度',
      backdrop: '背景',
      hideDelay: '隐藏延迟',
      chatWidth: '聊天宽度',
      compact: '紧凑',
      default: '默认',
      wide: '宽',
      max: '最大',
      groupChat: '聊天',
      layout: '布局',
      atLeft: '左侧',
      atRight: '右侧',
      noChat: '无聊天',
      moreSettings: '更多设置',
      dockLeft: '聊天停靠在左侧',
      openOnFullscreen: '全屏时打开聊天',
      messagesOnly: '仅消息',
      groupOverlay: '浮层',
      autoHideOverlay: '自动隐藏浮层聊天',
      groupInfo: '直播信息',
      infoPosition: '位置',
      infoSize: '大小',
      opacity: '不透明度',
      topLeft: '左上',
      topRight: '右上',
      bottomLeft: '左下',
      bottomRight: '右下',
      styleSoft: '柔和',
      styleSolid: '纯色',
      styleGlass: '玻璃',
      styleNone: '无',
      partPicture: '头像',
      partName: '名称',
      partFollowers: '关注者',
      partViewers: '观众',
      partRank: '排名',
      partUptime: '已直播时长',
      partTitle: '标题',
      partCategory: '分类',
      partTags: '标签',
      partActions: '按钮',
      small: '小',
      medium: '中',
      large: '大',
      groupControls: '控件',
      autoHideControls: '自动隐藏控件',
      groupAds: '广告',
      muteAds: '广告静音',
      reset: '重置设置',
      confirmReset: '确认',
      cancel: '取消',
      kickChanged: 'Kick 做了改动',
      kickBroken: '无法使用：{list}。更新此脚本或可解决。',
    }),
  });
  const kickLang = () => {
    const lang = (document.documentElement && document.documentElement.lang) || '';
    return String(lang).toLowerCase().split('-')[0];
  };
  const uiText = () => {
    const lang = kickLang();
    return Object.prototype.hasOwnProperty.call(UI_TEXT, lang) ? UI_TEXT[lang] : UI_TEXT.en;
  };

  // ── Single instance ────────────────────────────────────────────────────
  // Two copies of the script on one page (a manual install left alongside the
  // auto-updating one, or two managers both enabled) do not run side by side —
  // they fight. Every node we own is addressed by a fixed id, so the second
  // instance adopts the *first* instance's buttons and stream info
  // instead of building its own, and from then on both write their own state
  // onto the same element: each `syncControlState()` rewrites
  // `kfc-settings-open` from its own `settingsOpen` flag, so an open settings
  // menu is slammed shut by whichever instance ran last and re-opened by the
  // other on the next mousemove or idle tick. The menu visibly flickers open
  // and closed for as long as the pointer keeps moving.
  //
  // The marker lives on `<html>` rather than on `window` because managers
  // disagree on whether userscripts share a JS context (`@grant none` runs in
  // the page context, sandboxed grants do not) — but they always share the DOM.
  // React never rewrites attributes on the root element, so the marker sticks
  // (the script already keeps its own classes and CSS variables there).
  const INSTANCE_ATTR = 'data-kfc-running';
  const alreadyRunning = document.documentElement.getAttribute(INSTANCE_ATTR);
  if (alreadyRunning) {
    console.warn(
      '[KickFullscreenChat] ' +
        uiText().duplicate.replace('{v}', VERSION).replace('{running}', alreadyRunning)
    );
    return;
  }
  document.documentElement.setAttribute(INSTANCE_ATTR, VERSION);
  // Logged once at boot, always — not gated by debug mode — like every kick-*
  // script, so the running build shows in the console without asking for it.
  console.info('[KickFullscreenChat] ' + uiText().active.replace('{v}', VERSION));

  // Verbose console logging. Toggle at runtime with KickFullscreenChat.debug()
  // — the choice is persisted with the rest of the settings.
  let debugOn = false;

  const BTN_ID = 'kfc-toggle-btn';
  const SETTINGS_BTN_ID = 'kfc-settings-btn';
  const SETTINGS_PANEL_ID = 'kfc-settings-panel';
  const RESIZE_ID = 'kfc-resize-handle';
  const THREAD_ID = 'kfc-thread';
  const NOTICE_ID = 'kfc-notice';
  const STYLE_ID = 'kfc-style';
  const INFO_ID = 'kfc-info-overlay';
  const BAR_MORE_ID = 'kfc-bar-more';
  const BAR_MORE_ICON = ['M7 9.5l5 5 5-5'];
  const VIDEO_ROOT_ATTR = 'data-kfc-video-root';
  const VIDEO_FRAME_ATTR = 'data-kfc-video-frame';
  const VIDEO_EL_ATTR = 'data-kfc-video-el';
  const VIDEO_OVERLAY_ATTR = 'data-kfc-video-overlay';
  const VIDEO_STRIP_ATTR = 'data-kfc-video-strip';
  // On the element that holds the info overlay; "count" while Kick's corner chip
  // has to give way to it (see syncInfoHost).
  const INFO_HOST_ATTR = 'data-kfc-info-host';
  // The parts of Kick's chat that "Messages only" hides (see chatExtras).
  const CHAT_EXTRA_ATTR = 'data-kfc-chat-extra';
  // Kick's viewer-count chip, and the overlay's copy of it.
  const VIEWER_CHIP_SEL = '[data-testid="viewer-count"]';
  // The chip in the player's corner. On a channel whose count Kick doesn't
  // give, the same box says "LIVE" and has no test id.
  const CORNER_CHIP_SEL = `:is(${VIEWER_CHIP_SEL}, [data-nosnippet].z-controls, [class*="next:top-4"][class*="next:left-4"])`;
  const CHAT_WIDTH = '340px';
  // Bounds for the draggable chat-width divider (px). Min keeps chat usable;
  // max is also capped to 60vw at drag time so chat never dominates.
  const CHAT_WIDTH_MIN = 260;
  const CHAT_WIDTH_MAX = 640;
  // While dragging the resize divider, if the raw (unclamped) pointer width
  // drops below this many px past the minimum, releasing closes the side
  // chat instead of clamping. The slot dims mid-drag so the user sees the
  // close arming before committing.
  const CHAT_WIDTH_CLOSE_THRESHOLD = 180;
  const INFO_MAX_WIDTH = '760px';

  // UI preferences. Persisted to localStorage (see loadSettings/saveSettings)
  // so they survive a page reload, and kept in memory across open/close and
  // fullscreen toggles within a session.
  let chatWidth = parseInt(CHAT_WIDTH, 10); // current chat-panel width in px
  let chatSide = 'right';                   // which edge the chat docks to: 'right' | 'left'
  let overlayMode = false;                  // chat floats over video vs. shrinks it
  let infoHidden = false;                   // streamer-info overlay hidden by the user
  let infoBgOpacity = 60;                   // streamer-info overlay backdrop opacity, 0..90 (%)
  // The stream info's parts: the name each is saved under, its class, its word,
  // and whether it shows unless the user says otherwise ("actions" is Kick's
  // follow / sub / share buttons). The first of each list below is the default.
  const INFO_PARTS = [
    ['infoShowAvatar', 'avatar', 'partPicture', true],
    ['infoShowName', 'name', 'partName', true],
    ['infoShowFollowers', 'followers', 'partFollowers', false],
    ['infoShowRank', 'rank', 'partRank', true],
    ['infoShowViewers', 'viewers', 'partViewers', true],
    ['infoShowUptime', 'uptime', 'partUptime', true],
    ['infoShowTitle', 'title', 'partTitle', true],
    ['infoShowCategory', 'category', 'partCategory', false],
    ['infoShowTags', 'tags', 'partTags', false],
    ['infoShowActions', 'actions', 'partActions', false],
  ];
  const INFO_POSITIONS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
  const INFO_SIZES = ['medium', 'small', 'large'];
  const INFO_STYLES = ['soft', 'solid', 'glass', 'none'];
  const infoParts = Object.fromEntries(INFO_PARTS.map(([key, , , on]) => [key, on]));
  let infoPosition = INFO_POSITIONS[0];
  let infoSize = INFO_SIZES[0];
  let infoStyle = INFO_STYLES[0];
  let overlayOpacity = 55;                  // overlay chat opacity, 25..90 (%)
  let autoHideOverlayChat = true;           // fade overlay chat while player is idle
  let autoHideControls = true;              // fade Kick's control bar and the stream info
  let openChatAsOverlay = false;            // default layout when the Chat button opens chat
  let restoreChatOnFullscreen = true;       // auto-open side chat whenever entering fullscreen
  let messagesOnly = false;                 // hide Kick's chat header, banners, pinned messages and composer
  let idleDelayMs = 4000;                   // delay before our fullscreen UI fades
  let muteAds = false;                      // mute the player while Kick plays an ad (opt-in)
  let settingsOpen = false;

  // ── Family: part of Kick ───────────────────────────────────────────────────
  // The two ways the kick-* scripts show anything: a button in the control bar
  // of Kick's player, and a menu that opens from it, both in the family's own
  // look (DESIGN.md). Everything
  // from here to "End of family" is the same in every script that has it;
  // test/family-style.js compares the copies. Change them all together.

  const FAMILY_SVG_NS = 'http://www.w3.org/2000/svg';
  // Line icons on a 24 grid, in the strokes of Kick's own.
  const FAMILY_ICONS = {
    back: ['M15 5l-7 7 7 7'],
    next: ['M9 5l7 7-7 7'],
    close: ['M6 6l12 12', 'M18 6L6 18'],
    pin: ['M9 4h6l-1 6 4 3v2H6v-2l4-3z', 'M12 15v5'],
  };

  // The one word the menu adds to the scripts' own tables, in the same languages.
  const FAMILY_BACK = {
    en: 'Back', ar: 'رجوع', bg: 'Назад', cs: 'Zpět',
    da: 'Tilbage', de: 'Zurück', el: 'Πίσω', es: 'Atrás',
    fi: 'Takaisin', fr: 'Retour', hu: 'Vissza', id: 'Kembali',
    it: 'Indietro', ja: '戻る', ko: '뒤로', nl: 'Terug',
    no: 'Tilbake', pl: 'Wstecz', pt: 'Voltar', ro: 'Înapoi',
    ru: 'Назад', sk: 'Späť', sv: 'Tillbaka', th: 'ย้อนกลับ',
    tr: 'Geri', uk: 'Назад', vi: 'Quay lại', zh: '返回',
  };

  function familyIcon(paths, size = 24, stroke = 2) {
    const svg = document.createElementNS(FAMILY_SVG_NS, 'svg');
    const attrs = {
      viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor',
      'stroke-width': stroke, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      'aria-hidden': 'true', focusable: 'false',
    };
    for (const [name, value] of Object.entries(attrs)) svg.setAttribute(name, String(value));
    for (const d of paths) {
      const path = document.createElementNS(FAMILY_SVG_NS, 'path');
      path.setAttribute('d', d);
      svg.append(path);
    }
    return svg;
  }

  function familyNode(tag, className, ...children) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (tag === 'button') node.type = 'button';
    familyAppend(node, ...children);
    return node;
  }

  // Words go in as text nodes, one child a call: another script or extension on
  // the page may have wrapped append(), and one seen in Safari throws on a string.
  function familyAppend(node, ...children) {
    for (const child of children) {
      if (child === null || child === undefined || child === '') continue;
      node.appendChild(typeof child === 'object' ? child : document.createTextNode(String(child)));
    }
  }

  // ── Family: the player's control bar ───────────────────────────────────────

  const FAMILY_PLAYER_SEL = '#injected-channel-player';
  const FAMILY_GEAR_SEL = 'button svg[data-ds-icon="Settings"], button svg path[d^="M25.7,17.3"]';
  const FAMILY_SLOT_ATTR = 'data-kick-family-bar';
  const FAMILY_BAR_WAIT_MS = 1500;
  const FAMILY_BAR_ACTIVE_MS = 3000;
  const FAMILY_BAR_FLOAT_MS = 4000;
  // The click that brings a window back to the front lands on whatever the
  // pointer was left over, so one this soon after, in that very place, was not
  // aimed at our button. The place decides: Safari says "focus" on ordinary
  // presses too, and a click aimed at a button has to work the first time.
  const FAMILY_REFOCUS_MS = 350;
  const FAMILY_AWAY_MS = 500;
  const FAMILY_PARKED_PX = 4;
  let familyFocusAt = -Infinity;
  let familyPointer = null;
  let familyLeft = null;

  function familyRefocusClick(press, left, focusAt, now) {
    if (!left || now - focusAt >= FAMILY_REFOCUS_MS || focusAt - left.at < FAMILY_AWAY_MS) return false;
    return Math.hypot(press.clientX - left.x, press.clientY - left.y) <= FAMILY_PARKED_PX;
  }

  // Kick keeps the pages you came from in the document, hidden, so the player is
  // the one that has a size.
  function familyPlayer() {
    for (const player of document.querySelectorAll(FAMILY_PLAYER_SEL)) {
      if (player.getBoundingClientRect().width > 0) return player;
    }
    return null;
  }

  // The child of the row that holds `node`: climbs while its parent has nothing
  // else in it, so a button Kick wraps for a tooltip or a menu counts as one.
  function familyBarCell(node, player) {
    let cell = node;
    while (cell.parentElement && cell.parentElement !== player &&
      Array.from(cell.parentElement.children).every((el) => el === cell || el.hasAttribute(FAMILY_SLOT_ATTR))) {
      cell = cell.parentElement;
    }
    return cell;
  }

  // Kick's gear is the anchor: its row is the bar's right-hand group. The gear in
  // the chat has the same icon, but is never inside the player.
  function familyBarGear(player) {
    const chat = '#channel-chatroom, #chatroom, .kfc-chat-slot, [role="menu"], [role="dialog"]';
    for (const icon of player.querySelectorAll(FAMILY_GEAR_SEL)) {
      const gear = icon.closest('button');
      if (!gear.closest(chat) && !gear.closest(`[${FAMILY_SLOT_ATTR}]`) && gear.offsetWidth > 0) return gear;
    }
    return null;
  }

  // The bar itself: up from the gear to the first box that also holds the group
  // on the other side, whose first button is Kick's play button.
  function familyBarPlay(player, gear) {
    let box = familyBarCell(gear, player).parentElement;
    while (box && box !== player) {
      const first = Array.from(box.querySelectorAll('button')).find((el) => !el.closest(`[${FAMILY_SLOT_ATTR}]`));
      const next = box.parentElement;
      // Either way round: the bar is mirrored in a right-to-left language.
      if (first && first !== gear && Math.abs(gear.getBoundingClientRect().left - first.getBoundingClientRect().left) >
        player.getBoundingClientRect().width / 2) return first;
      box = next;
    }
    return null;
  }

  // Whether the pointer has moved over the player for long enough without a bar.
  function familyBarIsGone(missingSince, lastPointerAt) {
    return lastPointerAt - missingSince >= FAMILY_BAR_FLOAT_MS;
  }

  // Keeps `buttons` in Kick's control bar. Kick takes the bar out of the page
  // when it fades and builds a new one when it returns, so they are put back each
  // time. `side` is "right" (before Kick's gear) or "left" (after its play
  // button); every script shares the one slot per side, and `order` sorts them.
  // Without a bar to sit in (an ad, or Kick renamed something), they float in the
  // player's corner while the pointer moves over it. Only movement tells that
  // from a bar that has faded: Kick's comes back at the first move.
  //
  // `wanted()` says whether they belong on this page at all.
  function createFamilyBar({ side, buttons, wanted, onPlace = () => {} }) {
    let observer = null;
    let watched = null;
    let missingSince = 0;
    let lastPointerAt = 0;
    let checkTimer = 0;
    let queued = false;

    const remove = () => {
      const slot = buttons[0].parentElement;
      buttons.forEach((button) => button.remove());
      if (slot && !slot.firstElementChild) slot.remove();
    };
    const slotIn = (parent, before, floating) => {
      let slot = Array.from(parent.children)
        .find((el) => el.getAttribute(FAMILY_SLOT_ATTR) === (floating ? 'float' : side));
      if (!slot) {
        slot = familyNode('div', '');
        slot.setAttribute(FAMILY_SLOT_ATTR, floating ? 'float' : side);
        parent.insertBefore(slot, before);
      }
      return slot;
    };
    // Kick's own classes, so size, hover and focus are Kick's.
    const dress = (gear) => {
      const kick = gear ? gear.getAttribute('class') || '' : '';
      for (const button of buttons) {
        if (button.dataset.familyDress === kick) continue;
        button.dataset.familyDress = kick;
        button.className = kick;
      }
    };
    const put = (slot) => {
      if (buttons.every((button) => button.parentElement === slot)) return;
      remove();
      // A sibling script's slot can have been emptied and dropped by remove().
      if (!slot.isConnected) return;
      slot.append(...buttons);
    };

    const place = () => {
      queued = false;
      const player = wanted() ? familyPlayer() : null;
      watch(player);
      if (!player) {
        remove();
        missingSince = 0;
        return;
      }
      const gear = familyBarGear(player);
      const mark = gear && side === 'left' ? familyBarPlay(player, gear) : gear;
      if (mark) {
        missingSince = 0;
        const cell = familyBarCell(mark, player);
        dress(gear);
        put(slotIn(cell.parentElement, side === 'left' ? cell.nextSibling : cell, false));
        onPlace(true);
        return;
      }
      // The bar has faded, or this page has none to be found.
      const now = Date.now();
      if (now - lastPointerAt > FAMILY_BAR_ACTIVE_MS) {
        missingSince = 0;
        remove();
      } else {
        missingSince = missingSince || now;
        if (familyBarIsGone(missingSince, lastPointerAt)) {
          dress(null);
          put(slotIn(player, null, true));
          onPlace(true);
        }
        clearTimeout(checkTimer);
        checkTimer = setTimeout(place, FAMILY_BAR_WAIT_MS);
      }
      if (!buttons[0].isConnected) onPlace(false);
    };
    const queue = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(place);
    };
    const onPointer = (e) => {
      if (!e.isTrusted) return;
      const now = Date.now();
      // Moving again after a rest: Kick gets its time to bring the bar back.
      if (now - lastPointerAt > FAMILY_BAR_ACTIVE_MS) missingSince = 0;
      lastPointerAt = now;
      if (!buttons[0].isConnected) queue();
    };
    // Kick's bar goes with the pointer, and so do buttons that float.
    const onPointerLeave = () => {
      lastPointerAt = 0;
      queue();
    };
    // Chat messages land in the player's box while kick-fullscreen-chat holds the
    // chat, so a batch costs one check of whether the buttons are still there.
    const onMutations = () => {
      if (!buttons[0].isConnected || buttons[0].parentElement.getAttribute(FAMILY_SLOT_ATTR) === 'float') queue();
    };
    const watch = (player) => {
      if (player === watched) return;
      observer?.disconnect();
      watched?.removeEventListener('pointermove', onPointer, true);
      watched?.removeEventListener('pointerleave', onPointerLeave);
      watched = player;
      if (!player) return;
      observer = observer || new MutationObserver(onMutations);
      observer.observe(player, { childList: true, subtree: true });
      player.addEventListener('pointermove', onPointer, true);
      player.addEventListener('pointerleave', onPointerLeave);
    };
    window.addEventListener('pointermove', (e) => {
      if (e.isTrusted) familyPointer = { x: e.clientX, y: e.clientY };
    }, { capture: true, passive: true });
    window.addEventListener('blur', () => {
      familyLeft = familyPointer && { ...familyPointer, at: Date.now() };
    });
    window.addEventListener('focus', () => { familyFocusAt = Date.now(); });
    familyBarStyles();
    return { place, remove: () => { watch(null); remove(); } };
  }

  // A button for the bar: an icon, and optionally a word beside it.
  function familyBarButton({ icon, label, order, onActivate }) {
    const text = familyNode('span', '');
    const button = familyNode('button', '', icon, text);
    button.style.order = String(order);
    const set = (next) => {
      if (next.label !== undefined && button.getAttribute('aria-label') !== next.label) {
        button.setAttribute('aria-label', next.label);
        button.title = next.title || next.label;
      }
      if (next.text !== undefined && text.textContent !== next.text) text.textContent = next.text;
      if (next.on !== undefined) button.setAttribute('aria-pressed', String(next.on));
      if (next.open !== undefined) button.setAttribute('aria-expanded', String(next.open));
      if (next.hidden !== undefined) button.hidden = next.hidden;
      if (next.icon) button.firstElementChild.replaceWith(next.icon);
    };
    set({ label });
    // Kick's player takes clicks and keys anywhere inside it.
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick', 'keydown', 'keyup']) {
      button.addEventListener(type, (e) => {
        if (!type.startsWith('key') || e.key === ' ' || e.key === 'Enter') e.stopPropagation();
      });
    }
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      // Only a real press: other scripts click their way through the player's
      // controls, and must not open ours.
      if (!e.isTrusted) return;
      if (e.detail) button.blur();
      if (e.detail && familyRefocusClick(e, familyLeft, familyFocusAt, Date.now())) return;
      onActivate(e);
    });
    return { button, set };
  }

  function familyBarStyles() {
    if (document.getElementById('kick-family-bar-style')) return;
    const style = document.createElement('style');
    style.id = 'kick-family-bar-style';
    style.textContent = `
      [${FAMILY_SLOT_ATTR}] {
        display: flex;
        gap: 2px;
        flex: none;
        align-items: center;
        box-sizing: border-box;
        height: 40px;
        margin: 0 6px;
        padding: 2px;
        border-radius: 14px;
        background: rgba(18,20,23,.94);
        box-shadow: inset 0 0 0 1px rgba(255,255,255,.08);
        pointer-events: auto;
      }
      [${FAMILY_SLOT_ATTR}]:not(:has(> button:not([hidden]))) {
        display: none;
      }
      [${FAMILY_SLOT_ATTR}] > button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        flex: none;
        box-sizing: border-box;
        width: auto;
        min-width: 40px;
        height: 36px;
        padding: 0 10px;
        border-radius: 11px;
        color: #fff;
        font: 600 14px/1.2 Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", sans-serif;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        cursor: pointer;
        transition: background-color .12s ease, color .12s ease;
      }
      [${FAMILY_SLOT_ATTR}] > button[hidden],
      [${FAMILY_SLOT_ATTR}] > button > span:empty {
        display: none;
      }
      [${FAMILY_SLOT_ATTR}] > button > svg {
        flex: none;
        width: 20px;
        height: 20px;
      }
      [${FAMILY_SLOT_ATTR}] > button:hover,
      [${FAMILY_SLOT_ATTR}] > button:focus-visible {
        background: rgba(255,255,255,.08);
      }
      [${FAMILY_SLOT_ATTR}] > button:focus-visible {
        outline: 2px solid #22c55e;
        outline-offset: -2px;
      }
      [${FAMILY_SLOT_ATTR}] > button[aria-pressed="true"] {
        color: #22c55e;
      }
      [${FAMILY_SLOT_ATTR}] > button[aria-expanded="true"] {
        background: rgba(34,197,94,.18);
      }
      [${FAMILY_SLOT_ATTR}] > button[aria-expanded="true"] > svg {
        color: #4ade80;
      }
      [${FAMILY_SLOT_ATTR}] > button:disabled {
        opacity: .3;
        pointer-events: none;
      }
      [${FAMILY_SLOT_ATTR}="float"] {
        position: absolute;
        top: 12px;
        right: 12px;
        z-index: 300;
        margin: 0;
        background: #121417;
      }
    `;
    (document.head || document.documentElement).append(style);
  }

  // ── Family: notice ─────────────────────────────────────────────────────────
  // One line above the seek bar, with an icon and at most one button. It goes by itself after
  // `ms`, and waits while it is pointed at.

  const FAMILY_NOTICES_ATTR = 'data-kick-family-notices';

  function familyNotice({ id, text, icon = null, action = '', onAction = () => {}, ms = 8000, box: fallback = () => null }) {
    const host = document.fullscreenElement || document.webkitFullscreenElement || familyPlayer() || fallback();
    if (!host || host instanceof HTMLMediaElement) return null;
    familyNoticeStyles();
    document.getElementById(id)?.remove();
    let box = Array.from(host.children).find((el) => el.hasAttribute(FAMILY_NOTICES_ATTR));
    if (!box) {
      box = familyNode('div', '');
      box.setAttribute(FAMILY_NOTICES_ATTR, '');
      host.append(box);
    }
    const node = familyNode('div', '', icon ? familyIcon(icon, 18) : null, familyNode('span', '', text));
    node.id = id;
    node.setAttribute('role', 'status');
    let timer = 0;
    const close = () => {
      clearTimeout(timer);
      node.remove();
      if (!box.firstElementChild) box.remove();
    };
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(close, ms);
    };
    if (action) {
      const button = familyNode('button', '', action);
      for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick']) {
        button.addEventListener(type, (e) => e.stopPropagation());
      }
      button.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!e.isTrusted) return;
        close();
        onAction(e);
      });
      node.append(button);
    }
    node.addEventListener('pointerenter', () => clearTimeout(timer));
    node.addEventListener('pointerleave', wait);
    box.append(node);
    wait();
    return { node, close };
  }

  function familyNoticeStyles() {
    if (document.getElementById('kick-family-notice-style')) return;
    const style = document.createElement('style');
    style.id = 'kick-family-notice-style';
    // The two offsets are kick-fullscreen-chat's, for a chat docked on the left.
    style.textContent = `
      [${FAMILY_NOTICES_ATTR}] {
        position: absolute;
        bottom: 88px;
        left: calc(24px + var(--kfc-video-shift, 0px) + var(--kfc-control-shift, 0px));
        z-index: 300;
        display: grid;
        justify-items: start;
        gap: 6px;
        max-width: min(560px, calc(100% - 48px));
        color: #fff;
        font: 500 14px/1.4 Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", sans-serif;
        text-align: start;
        pointer-events: none;
      }
      body > [${FAMILY_NOTICES_ATTR}] {
        position: fixed;
        bottom: 24px;
      }
      [${FAMILY_NOTICES_ATTR}] > div {
        display: flex;
        align-items: center;
        gap: 12px;
        box-sizing: border-box;
        min-height: 46px;
        padding: 5px 16px;
        border-radius: 16px;
        background: rgba(18,20,23,.94);
        box-shadow: inset 0 0 0 1px rgba(255,255,255,.08), 0 8px 28px rgba(0,0,0,.4);
        pointer-events: auto;
        animation: kick-family-notice-in .2s ease;
      }
      [${FAMILY_NOTICES_ATTR}] > div > svg {
        flex: none;
        margin-inline-end: -2px;
        color: #22c55e;
      }
      [${FAMILY_NOTICES_ATTR}] button {
        flex: none;
        margin: 0;
        margin-inline-end: -11px;
        min-height: 36px;
        padding: 0 14px;
        border: 0;
        border-radius: 11px;
        background: rgba(255,255,255,.08);
        color: #fff;
        font: inherit;
        font-weight: 600;
        cursor: pointer;
      }
      [${FAMILY_NOTICES_ATTR}] button:hover {
        background: rgba(255,255,255,.14);
      }
      [${FAMILY_NOTICES_ATTR}] button:focus-visible {
        outline: 2px solid #22c55e;
        outline-offset: -2px;
      }
      @keyframes kick-family-notice-in {
        from { opacity: 0; }
      }
      @media (prefers-reduced-motion: reduce) {
        [${FAMILY_NOTICES_ATTR}] > div { animation: none; }
      }
    `;
    (document.head || document.documentElement).append(style);
  }

  // ── Family: menu ───────────────────────────────────────────────────────────
  // A card with a header (an icon, a title and a line saying what is set now) and
  // boxes of rows. `page` functions return `{ title, icon, status, more, rows }`
  // and are called again on every refresh, so a row never has to be kept in step
  // by hand. Rows:
  //   { head, tag, columns }                      starts a box: its name, a value beside it,
  //                                               how many choices go side by side
  //   { line }                                    ends the box: what follows stands apart
  //   { page, label, value, icon }                opens another page
  //   { pick, label, checked }                    neighbours share a grid, the chosen one
  //                                               outlined in green
  //   … with { pic }                              a picture (a node) over the label
  //   … with { wide }                             the last one: a whole line rather than
  //                                               alone at the start of one
  //   { flip, label, on, icon }                   a switch
  //   … with { chip, colour }                     a choice that goes on and off by itself
  //   { slide, label, value, min, max, step, now }
  //   { run, label, danger, confirm, cancel }     a button; confirm: asks once more
  //   { label, value } text   { note }   { node }
  //   { warn, text }                              "Kick changed something"
  //   { remove, label, value, removeLabel }       an entry in a list
  // A page can be `{ title, strip }` instead: one row (a node) with no header.

  // The part of the stream that is in view: the biggest video, as the page also
  // holds previews and hidden ones. Null when too little of it shows.
  function familyStream() {
    let best = null;
    for (const video of document.querySelectorAll('video')) {
      const r = video.getBoundingClientRect();
      const box = { left: Math.max(0, r.left), top: Math.max(0, r.top), right: Math.min(innerWidth, r.right), bottom: Math.min(innerHeight, r.bottom) };
      const size = (box.right - box.left) * (box.bottom - box.top);
      if (box.right - box.left >= 320 && box.bottom - box.top >= 180 && !(best && best.size >= size)) best = { ...box, size };
    }
    return best;
  }

  // `over`: a window in the middle of the stream instead of a menu at its button.
  // `home`: what gets the keyboard's focus back when no button opened it.
  function createFamilyMenu({ id, words, host, anchor = () => null, over = false, home = () => null, keepOpen = () => false, onToggle = () => {}, onRefresh = () => {} }) {
    let card = null;
    let body = null;
    let stack = [];
    let armed = null;
    let opener = null;
    let geometry = null;

    const backWord = () => FAMILY_BACK[kickLang()] || FAMILY_BACK.en;
    const label = (row) => familyNode('span', 'fm-label', row.label);
    const value = (row) => (row.value === undefined ? null : familyNode('span', 'fm-value', String(row.value)));
    const act = (fn) => () => {
      armed = null;
      fn();
      refresh();
    };
    const button = (row, onClick, ...children) => {
      const node = familyNode('button', 'fm-row', ...children);
      node.addEventListener('click', onClick);
      return node;
    };

    const renderRow = (row) => {
      if (row.node) return row.node;
      if (row.note) return familyNode('div', 'fm-note', row.note);
      if (row.warn) {
        const node = familyNode('div', 'fm-warn', familyNode('b', '', row.warn), familyNode('span', '', row.text));
        node.setAttribute('role', 'status');
        return node;
      }
      if (row.page) {
        return button(row, () => { armed = null; stack.push(row.page); refresh(true); },
          row.icon ? familyIcon(row.icon, 20) : null, label(row), familyNode('span', 'fm-value', String(row.value ?? '')), familyIcon(FAMILY_ICONS.next, 16));
      }
      if (row.pick || row.chip) {
        const node = button(row, act(row.pick || row.flip), row.pic || null, label(row));
        node.classList.add('fm-chip');
        if (row.pic) node.classList.add('fm-pic');
        if (row.colour) node.style.setProperty('--fm-colour', row.colour);
        node.setAttribute('aria-pressed', String(!!(row.pick ? row.checked : row.on)));
        return node;
      }
      if (row.flip) {
        const node = button(row, act(row.flip), row.icon ? familyIcon(row.icon, 20) : null, label(row), familyNode('span', 'fm-switch', familyNode('i')));
        node.setAttribute('role', 'switch');
        node.setAttribute('aria-checked', String(!!row.on));
        return node;
      }
      if (row.slide) {
        const shown = value(row);
        const input = document.createElement('input');
        Object.assign(input, { type: 'range', min: row.min, max: row.max, step: row.step || 1, value: row.now });
        input.setAttribute('aria-label', row.label);
        const fill = () => input.style.setProperty('--fm-at', `${((input.value - row.min) / (row.max - row.min)) * 100}%`);
        fill();
        input.addEventListener('input', () => {
          shown.textContent = String(row.slide(Number(input.value)));
          fill();
        });
        input.addEventListener('change', () => refresh());
        return familyNode('div', 'fm-slide', familyNode('div', 'fm-head', label(row), shown), input);
      }
      if (row.remove) {
        const x = familyNode('button', 'fm-icon', familyIcon(FAMILY_ICONS.close, 16));
        x.title = row.removeLabel;
        x.setAttribute('aria-label', row.removeLabel);
        x.addEventListener('click', act(row.remove));
        return familyNode('div', 'fm-row fm-static', label(row), value(row), x);
      }
      if (row.run) {
        const isArmed = armed === row.label;
        const node = button(row, () => {
          if (!row.confirm || isArmed) { act(row.run)(); return; }
          armed = row.label;
          refresh();
        }, familyNode('span', 'fm-label', isArmed ? row.confirm : row.label));
        node.classList.add('fm-chip');
        if (row.danger) node.classList.add('fm-danger');
        if (!isArmed) return node;
        node.classList.add('fm-armed');
        const cancel = button(row, act(() => {}), familyNode('span', 'fm-label', row.cancel));
        cancel.classList.add('fm-chip');
        return familyNode('div', 'fm-two', node, cancel);
      }
      return familyNode('div', 'fm-row fm-static', label(row), value(row));
    };

    // Boxes of rows. What needs no box (a warning, a list, a button on its own)
    // stands between them.
    let grids = [];
    const renderRows = (rows) => {
      const nodes = [];
      let box = null;
      let head = {};
      let cells = null;
      const startBox = (row) => {
        head = row;
        box = familyNode('div', 'fm-box', row.head
          ? familyNode('div', 'fm-group', familyNode('span', 'fm-label', row.head), row.tag ? familyNode('span', 'fm-tag', row.tag) : null)
          : null);
        nodes.push(box);
      };
      for (const row of rows.filter(Boolean)) {
        const chip = row.pick || row.chip;
        if (!chip || row.head) cells = null;
        if (row.line) { box = null; continue; }
        if (row.head) { startBox(row); continue; }
        if (!box && (row.warn || row.node || row.note || row.run)) {
          nodes.push(renderRow(row));
          continue;
        }
        if (!box) startBox({});
        if (chip && !cells) {
          cells = familyNode('div', 'fm-grid');
          cells.setAttribute('role', 'group');
          if (head.head) cells.setAttribute('aria-label', head.head);
          grids.push({ node: cells, columns: head.columns || 0, wide: false });
          box.appendChild(cells);
        }
        if (row.wide) grids[grids.length - 1].wide = true;
        (cells || box).appendChild(renderRow(row));
      }
      return nodes;
    };
    // As many choices side by side as asked for, or as few as their words need in
    // the language Kick is shown in.
    const fit = () => {
      for (const { node, columns, wide } of grids) {
        const cells = Array.from(node.children);
        const most = columns || (cells.length > 4 ? 3 : cells.length);
        const last = cells[cells.length - 1];
        for (const n of [most, 3, 2, 1].filter((k, i) => !i || (k < most && !(k === 3 && cells.length === 4)))) {
          node.style.gridTemplateColumns = `repeat(${n}, minmax(min-content, 1fr))`;
          last.style.gridColumn = wide && n > 1 && cells.length % n === 1 ? '1 / -1' : '';
          if (!(node.scrollWidth > node.clientWidth)) break;
        }
      }
    };

    const place = () => {
      if (!card) return;
      const el = anchor();
      card.style.left = '';
      const stream = over ? familyStream() : null;
      if (stream) {
        // Sized before it is measured, so it never hangs out of the window.
        card.classList.remove('fm-centred');
        card.style.right = card.style.bottom = '';
        card.style.maxHeight = `${Math.min(640, innerHeight - 24, Math.max(360, stream.bottom - stream.top - 24))}px`;
        const within = (at, size, all) => Math.round(Math.max(12, Math.min(at - size / 2, all - size - 12)));
        card.style.left = `${within((stream.left + stream.right) / 2, card.offsetWidth, innerWidth)}px`;
        card.style.top = `${within((stream.top + stream.bottom) / 2, card.offsetHeight, innerHeight)}px`;
        return;
      }
      if (over) {
        geometry = null;
      } else if (el && el.isConnected && el.getClientRects().length) {
        const r = el.getBoundingClientRect();
        const below = r.top < innerHeight / 2;
        // Above the control bar the seek bar lies between.
        // From a button on the bar's left the menu opens to the right, over the picture.
        const right = el.closest(`[${FAMILY_SLOT_ATTR}="left"]`) ? innerWidth - r.left - card.offsetWidth : innerWidth - r.right;
        geometry = {
          right: Math.max(12, Math.min(right, innerWidth - card.offsetWidth - 12)),
          y: below ? r.bottom + 8 : innerHeight - r.top + 28,
          below,
        };
      }
      const g = geometry;
      card.classList.toggle('fm-centred', !g);
      card.style.right = g ? `${g.right}px` : '';
      card.style.top = g && g.below ? `${g.y}px` : '';
      card.style.bottom = g && !g.below ? `${g.y}px` : '';
      card.style.maxHeight = g ? `min(640px, ${innerHeight - g.y - 12}px)` : '';
    };

    // The menu stays with its button: Kick's bar comes back, a banner above the
    // player opens or closes, and none of that is a scroll or a resize.
    const follow = (shown, seen) => {
      if (!card || card !== shown) return;
      const el = over ? null : anchor();
      const r = over ? familyStream() : el && el.isConnected && el.getClientRects().length ? el.getBoundingClientRect() : null;
      const at = r ? [r.left, r.top, r.right, r.bottom].map(Math.round).join() : seen;
      if (at !== seen) place();
      requestAnimationFrame(() => follow(shown, at));
    };

    const focusables = () => Array.from(card.querySelectorAll('button, input, a[href]'))
      .filter((el) => !el.disabled && el.getClientRects().length > 0);

    const goBack = () => {
      armed = null;
      stack.pop();
      refresh(true);
    };
    // `fresh`: another page, so it starts at the top with its first control.
    const refresh = (fresh = false) => {
      if (!card) return;
      const before = focusables().indexOf(document.activeElement);
      const scroll = fresh ? 0 : body.scrollTop;
      const page = stack[stack.length - 1]();
      card.classList.toggle('fm-strip', !!page.strip);
      const status = page.status || page.more ? familyNode('div', 'fm-status',
        page.status ? familyNode('b', '', String(page.status)) : null, page.status && page.more ? ' · ' : null, page.more) : null;
      const title = familyNode('div', 'fm-names', familyNode('div', 'fm-title', page.title), status);
      const head = familyNode('div', 'fm-bar');
      const inner = stack.length > 1;
      if (inner || page.back) {
        const back = familyNode('button', 'fm-icon', familyIcon(FAMILY_ICONS.back, 18));
        back.setAttribute('aria-label', backWord());
        back.title = backWord();
        back.addEventListener('click', () => {
          if (inner) goBack();
          else { close(); page.back(); }
        });
        head.append(back);
      } else if (page.icon) {
        head.append(familyNode('span', 'fm-mark', Array.isArray(page.icon) ? familyIcon(page.icon, 20) : page.icon));
      }
      const x = familyNode('button', 'fm-icon', familyIcon(FAMILY_ICONS.close, 18));
      x.setAttribute('aria-label', words().close);
      x.title = words().close;
      x.addEventListener('click', () => close());
      head.append(title, x);
      grids = [];
      body = familyNode('div', 'fm-body', ...(page.strip ? [page.strip] : renderRows(page.rows)));
      card.setAttribute('aria-label', page.title);
      card.replaceChildren(...(page.strip ? [body] : [head, body]));
      fit();
      body.scrollTop = scroll;
      if (before >= 0) {
        const list = focusables();
        (fresh ? list[0] : list[Math.min(before, list.length - 1)])?.focus({ preventScroll: true });
      }
      place();
      onRefresh();
    };

    const onKeydown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (armed !== null) { armed = null; refresh(); } else close();
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const active = document.activeElement;
      const inside = card.contains(active);
      // Someone writing in the chat keeps their keys.
      if (!inside && active?.closest?.('input, textarea, [contenteditable]:not([contenteditable="false"])')) return;
      const strip = card.classList.contains('fm-strip'); // one row, so its neighbours are left and right
      if (!strip && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        if (inside && active.type === 'range') return;
        // Kick's player would seek the stream behind the open menu.
        e.preventDefault();
        e.stopPropagation();
        const backKey = getComputedStyle(card).direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
        if (e.key === backKey && stack.length > 1) goBack();
        return;
      }
      if (!['Tab', 'ArrowDown', 'ArrowUp', ...(strip ? ['ArrowLeft', 'ArrowRight'] : [])].includes(e.key)) return;
      const list = focusables();
      const at = list.indexOf(document.activeElement);
      const back = e.shiftKey || e.key === 'ArrowUp' || e.key === 'ArrowLeft';
      e.preventDefault();
      e.stopPropagation();
      const next = at < 0 ? (back ? list.length - 1 : 0) : (at + (back ? -1 : 1) + list.length) % list.length;
      list[next]?.focus();
    };
    // Only a real press: other scripts work Kick's controls with synthetic ones.
    const onOutside = (e) => {
      if (!e.isTrusted) return;
      if (card.contains(e.target) || (opener && opener.contains(e.target)) || keepOpen(e.target)) return;
      close();
    };

    function open(page, { from = null } = {}) {
      const fresh = !card;
      if (!card) {
        familyMenuStyles(id);
        opener = from;
        card = familyNode('div', '');
        card.id = id;
        card.setAttribute('role', 'dialog');
        card.setAttribute('data-kick-family-menu', '');
        // Kick's player and page take clicks and keys; none of ours are for them.
        for (const type of ['click', 'dblclick', 'pointerdown', 'mousedown', 'pointerup', 'mouseup', 'wheel', 'keydown', 'keyup', 'keypress']) {
          card.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
        }
        // A control left focused by the mouse would take the player's Space.
        card.addEventListener('click', (e) => { if (e.detail) document.activeElement?.blur?.(); }, true);
        body = card;
        geometry = null;
        host().append(card);
        document.addEventListener('keydown', onKeydown, true);
        document.addEventListener('pointerdown', onOutside, true);
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, { capture: true, passive: true });
      }
      stack = [page];
      armed = null;
      refresh(true);
      if (fresh) requestAnimationFrame(() => follow(card, ''));
      onToggle(true);
    }
    function close() {
      if (!card) return;
      const hadFocus = card.contains(document.activeElement);
      card.remove();
      card = null;
      document.removeEventListener('keydown', onKeydown, true);
      document.removeEventListener('pointerdown', onOutside, true);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, { capture: true });
      if (hadFocus) (opener || home())?.focus?.();
      opener = null;
      onToggle(false);
    }
    return {
      open,
      close,
      refresh: () => refresh(),
      go: (page) => { if (card) { stack.push(page); refresh(true); } },
      toggle: (page, options) => { if (card) close(); else open(page, options); },
      isOpen: () => !!card,
      contains: (el) => !!card && card.contains(el),
    };
  }

  function familyMenuStyles(id) {
    const styleId = `${id}-style`;
    if (document.getElementById(styleId)) return;
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = familyMenuCss(`#${id}`);
    (document.head || document.documentElement).append(style);
  }

  function familyMenuCss(root) {
    return `
      :where(${root}, ${root} *) {
        word-break: normal;
        overflow-wrap: break-word;
        box-sizing: border-box;
      }
      ${root} {
        position: fixed;
        z-index: 2147483647;
        display: grid;
        grid-template-rows: auto minmax(0, 1fr);
        width: min(348px, calc(100vw - 24px));
        max-height: 76vh;
        overflow: hidden;
        border: 1px solid rgba(255,255,255,.08);
        border-radius: 20px;
        background: #121417;
        box-shadow: 0 20px 60px rgba(0,0,0,.5);
        color: #fff;
        font: 500 14px/1.4 Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", sans-serif;
        text-align: start;
        animation: fm-in .12s ease-out;
      }
      ${root}.fm-centred {
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
      }
      ${root} button {
        margin: 0;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        text-align: inherit;
        cursor: pointer;
      }
      ${root} button:focus-visible,
      ${root} input:focus-visible {
        outline: 2px solid #22c55e;
        outline-offset: -2px;
      }
      ${root} .fm-bar {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 16px 16px 12px;
      }
      ${root} .fm-mark {
        display: grid;
        flex: none;
        place-items: center;
        width: 40px;
        height: 40px;
        border-radius: 12px;
        background: rgba(34,197,94,.14);
        color: #22c55e;
      }
      ${root} .fm-mark > svg {
        width: 20px;
        height: 20px;
      }
      ${root} .fm-names {
        flex: 1;
        min-width: 0;
      }
      ${root} .fm-title {
        font: 600 17px/1.25 Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", sans-serif;
        letter-spacing: -.2px;
      }
      ${root} .fm-status {
        overflow: hidden;
        color: #a9adb5;
        font-size: 13px;
        font-variant-numeric: tabular-nums;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      ${root} .fm-status > b {
        color: #4ade80;
        font-weight: 600;
      }
      ${root} .fm-icon {
        display: grid;
        flex: none;
        place-items: center;
        width: 36px;
        height: 36px;
        padding: 0;
        border-radius: 12px;
      }
      ${root} .fm-icon:hover,
      ${root} .fm-icon:focus-visible,
      ${root} .fm-bar > .fm-icon {
        background-color: rgba(255,255,255,.08);
      }
      ${root} .fm-bar > .fm-icon:hover,
      ${root} .fm-bar > .fm-icon:focus-visible {
        background-color: rgba(255,255,255,.14);
      }
      ${root} .fm-body {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        align-content: start;
        gap: 10px;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 0 16px 16px;
        scrollbar-width: thin;
        scrollbar-color: rgba(255,255,255,.14) transparent;
      }
      ${root}.fm-strip {
        display: block;
        width: max-content;
        max-width: calc(100vw - 24px);
        overflow: visible;
        border-radius: 14px;
      }
      ${root}.fm-strip .fm-body {
        display: block;
        overflow: visible;
        padding: 3px;
      }
      ${root} .fm-box {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        padding: 8px 14px;
        border-radius: 14px;
        background: rgba(255,255,255,.05);
      }
      ${root} .fm-group {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 36px;
        font-weight: 600;
      }
      ${root} .fm-tag,
      ${root} .fm-head > .fm-value {
        flex: none;
        max-width: 60%;
        overflow: hidden;
        padding: 3px 8px;
        border-radius: 8px;
        background: rgba(34,197,94,.14);
        color: #4ade80;
        font: 600 12px/1.4 Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", sans-serif;
        font-variant-numeric: tabular-nums;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      ${root} .fm-row {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        min-height: 40px;
        padding: 4px 8px;
        border-radius: 11px;
      }
      /* The wash of a row pointed at reaches past its words, which line up with
         the box's name. */
      ${root} .fm-box > .fm-row:not(.fm-chip) {
        width: calc(100% + 16px);
        margin-inline: -8px;
      }
      ${root} button.fm-row:hover,
      ${root} button.fm-row:focus-visible {
        background-color: rgba(255,255,255,.05);
      }
      ${root} .fm-row > svg:first-child {
        color: #22c55e;
      }
      ${root} .fm-label {
        flex: 1;
        min-width: 0;
      }
      ${root} .fm-row > .fm-value {
        flex: none;
        max-width: 50%;
        color: #a9adb5;
        font-variant-numeric: tabular-nums;
      }
      ${root} .fm-row > svg {
        flex: none;
      }
      ${root} .fm-value + svg {
        margin-inline-start: -8px;
        color: #a9adb5;
      }
      ${root} .fm-static {
        cursor: default;
      }
      ${root} .fm-static > .fm-value {
        padding: 4px 8px;
        border-radius: 8px;
        background: rgba(255,255,255,.08);
        color: #fff;
        font-size: 13px;
        font-weight: 600;
      }
      ${root} .fm-static > .fm-icon {
        margin: -2px -8px;
        color: #a9adb5;
      }
      ${root} .fm-grid {
        display: grid;
        gap: 8px;
        padding: 4px 0 6px;
      }
      ${root} button.fm-chip {
        justify-content: center;
        padding: 4px 6px;
        border: 1.5px solid transparent;
        background-color: rgba(255,255,255,.08);
        font: 600 13px/1.25 Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", sans-serif;
        font-variant-numeric: tabular-nums;
        text-align: center;
      }
      ${root} button.fm-chip:hover,
      ${root} button.fm-chip:focus-visible {
        background-color: rgba(255,255,255,.14);
      }
      ${root} button.fm-chip[aria-pressed="true"] {
        border-color: var(--fm-colour, #22c55e);
        background-color: rgba(34,197,94,.14);
      }
      ${root} button.fm-chip[aria-pressed="true"]:hover {
        background-color: rgba(34,197,94,.18);
      }
      ${root} button.fm-chip[style*="--fm-colour"][aria-pressed="true"] {
        background-color: color-mix(in srgb, var(--fm-colour) 14%, transparent);
      }
      ${root} button.fm-pic {
        flex-direction: column;
        justify-content: flex-start;
        gap: 6px;
        padding: 9px 4px 8px;
      }
      ${root} .fm-pic > svg:first-child {
        width: 100%;
        max-width: 60px;
        height: auto;
        color: #a9adb5;
      }
      ${root} .fm-pic[aria-pressed="true"] > svg:first-child {
        color: #22c55e;
      }
      ${root} .fm-pic .fm-label {
        flex: none;
        max-width: 100%;
      }
      ${root} .fm-box > .fm-chip,
      ${root} .fm-box > .fm-two {
        margin: 2px 0 6px;
      }
      ${root} .fm-two {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      ${root} .fm-danger {
        color: #fca5a5;
      }
      ${root} .fm-two > button.fm-armed {
        background-color: rgba(248,113,113,.18);
      }
      ${root} .fm-switch {
        position: relative;
        flex: none;
        width: 42px;
        height: 24px;
        border-radius: 999px;
        background: rgba(255,255,255,.18);
        transition: background .18s ease;
      }
      ${root} .fm-switch > i {
        position: absolute;
        top: 3px;
        left: 3px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #fff;
        transition: transform .18s cubic-bezier(.2,.8,.2,1);
      }
      ${root} [aria-checked="true"] > .fm-switch {
        background: #22c55e;
      }
      ${root} [aria-checked="true"] > .fm-switch > i {
        transform: translateX(18px);
      }
      ${root} .fm-slide {
        padding: 6px 0 10px;
      }
      ${root} .fm-head {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 8px;
      }
      ${root} input[type="range"] {
        display: block;
        width: 100%;
        height: 24px;
        margin: 0;
        border-radius: 8px;
        background: linear-gradient(#22c55e, #22c55e) left / var(--fm-at) 6px no-repeat,
          linear-gradient(rgba(255,255,255,.18), rgba(255,255,255,.18)) left / 100% 6px no-repeat;
        appearance: none;
        -webkit-appearance: none;
        cursor: pointer;
      }
      ${root} input[type="range"]:dir(rtl) {
        background-position: right;
      }
      ${root} input[type="range"]::-webkit-slider-thumb {
        width: 20px;
        height: 20px;
        border: 0;
        border-radius: 50%;
        background: #fff;
        box-shadow: 0 1px 4px rgba(0,0,0,.5);
        -webkit-appearance: none;
      }
      ${root} input[type="range"]::-moz-range-thumb {
        width: 20px;
        height: 20px;
        border: 0;
        border-radius: 50%;
        background: #fff;
        box-shadow: 0 1px 4px rgba(0,0,0,.5);
      }
      ${root} .fm-note {
        padding: 2px 0 6px;
        color: #a9adb5;
        font-size: 12px;
      }
      ${root} .fm-body > .fm-note {
        padding: 0 2px;
      }
      ${root} .fm-warn {
        display: grid;
        gap: 4px;
        padding: 12px 14px;
        border-radius: 14px;
        background: rgba(251,146,60,.18);
      }
      ${root} .fm-warn > b {
        font-weight: 600;
      }
      ${root} .fm-warn > b::before {
        content: '!';
        content: '!' / '';
        display: inline-block;
        width: 16px;
        margin-inline-end: 8px;
        border-radius: 999px;
        background: #fb923c;
        color: #121417;
        font: 600 12px/16px Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", sans-serif;
        text-align: center;
      }
      ${root} .fm-warn > span {
        font-size: 12px;
      }
      @keyframes fm-in {
        from { opacity: 0; }
      }
      @media (prefers-reduced-motion: reduce) {
        ${root},
        ${root} .fm-switch,
        ${root} .fm-switch > i { animation: none; transition: none; }
      }
    `;
  }
  // ── End of family ──────────────────────────────────────────────────────────

  // ── Persistence ────────────────────────────────────────────────────────
  // Settings are saved to localStorage under one key. Writes are debounced so
  // the per-frame width updates during a divider drag don't hammer storage.
  // All access is wrapped in try/catch (private-mode / disabled storage).
  const SETTINGS_KEY = 'kfc-settings';
  // Which default look the saved settings were made with (see withNewLook).
  const LOOK = 4;
  let saveTimer = 0;
  const saveSettings = () => {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          chatWidth,
          chatSide,
          overlayOpacity,
          autoHideOverlayChat,
          autoHideControls,
          openChatAsOverlay,
          restoreChatOnFullscreen,
          messagesOnly,
          idleDelayMs,
          muteAds,
          infoHidden,
          infoBgOpacity,
          ...infoParts,
          infoPosition,
          infoSize,
          infoStyle,
          debug: debugOn,
          look: LOOK,
        })
      );
    } catch (_) {}
  };
  const persistSettings = () => {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = 0;
      saveSettings();
    }, 300);
  };
  // Write a debounced save out now. Without this, a setting changed in the
  // last 300ms before a reload, a tab close or a full navigation was lost: the
  // timer simply died with the page.
  const flushSettings = () => {
    if (!saveTimer) return;
    clearTimeout(saveTimer);
    saveTimer = 0;
    saveSettings();
  };
  // Validate and apply a settings object — the whole saved blob at startup, or
  // only the fields another tab changed (see onSettingsStorage). Fields that are
  // missing or invalid leave the current value alone.
  const applySettings = (s) => {
    if (!s || typeof s !== 'object') return;
    // Static bounds only — deliberately NOT clampChatWidth(). Its third term
    // (60% of the viewport) would be measured here against the *windowed*
    // viewport at document-idle, which is the wrong one to measure against:
    // nothing re-clamps on fullscreen entry, and the fullscreen viewport is
    // never narrower than the windowed one. Worse, the clamped-down value is
    // written straight back to storage by the next persistSettings() from any
    // unrelated toggle, so opening Kick once in a narrow window would
    // permanently shrink a width the user set on a wide display (640 in a
    // 700px window → 420, saved). setChatWidth still applies the viewport term
    // on every drag and preset, where there is a live viewport to measure.
    // Number.isFinite rather than typeof: JSON can hand back NaN-producing
    // garbage that `typeof === 'number'` waves through into `--kfc-chat-width`.
    if (Number.isFinite(s.chatWidth)) {
      chatWidth = Math.max(CHAT_WIDTH_MIN, Math.min(s.chatWidth, CHAT_WIDTH_MAX));
    }
    if (s.chatSide === 'left' || s.chatSide === 'right') chatSide = s.chatSide;
    if (typeof s.overlayOpacity === 'number') {
      overlayOpacity = Math.max(25, Math.min(90, s.overlayOpacity));
    }
    if (typeof s.autoHideOverlayChat === 'boolean') autoHideOverlayChat = s.autoHideOverlayChat;
    if (typeof s.autoHideControls === 'boolean') autoHideControls = s.autoHideControls;
    if (typeof s.openChatAsOverlay === 'boolean') openChatAsOverlay = s.openChatAsOverlay;
    if (typeof s.restoreChatOnFullscreen === 'boolean') {
      restoreChatOnFullscreen = s.restoreChatOnFullscreen;
    }
    if (typeof s.messagesOnly === 'boolean') messagesOnly = s.messagesOnly;
    if (typeof s.idleDelayMs === 'number') {
      idleDelayMs = Math.max(2000, Math.min(8000, s.idleDelayMs));
    }
    if (typeof s.muteAds === 'boolean') muteAds = s.muteAds;
    if (typeof s.infoHidden === 'boolean') infoHidden = s.infoHidden;
    if (typeof s.infoBgOpacity === 'number') {
      infoBgOpacity = Math.max(0, Math.min(90, s.infoBgOpacity));
    }
    for (const [key] of INFO_PARTS) {
      if (typeof s[key] === 'boolean') infoParts[key] = s[key];
    }
    if (INFO_POSITIONS.includes(s.infoPosition)) infoPosition = s.infoPosition;
    if (INFO_SIZES.includes(s.infoSize)) infoSize = s.infoSize;
    if (INFO_STYLES.includes(s.infoStyle)) infoStyle = s.infoStyle;
    if (typeof s.debug === 'boolean') debugOn = s.debug;
  };
  // Every save writes every setting, so someone who never touched the stream
  // info still has an old default saved: every part on, then the four of look 2.
  // Those move on to the new one, once; anyone who changed a part keeps what they
  // chose. The bar was the default backdrop of look 3 only, and a saved one
  // doesn't say whether it was picked, so there it moves on for all.
  // A part an older version didn't have says nothing either way.
  const LOOK_2_PARTS = ['infoShowName', 'infoShowViewers', 'infoShowTitle', 'infoShowCategory'];
  const withNewLook = (s) => {
    if (!s || typeof s !== 'object' || s.look >= LOOK) return s;
    if (s.look === 3) return { ...s, infoStyle: s.infoStyle === 'solid' ? INFO_STYLES[0] : s.infoStyle };
    const untouched = INFO_PARTS.every(([key]) =>
      !(key in s) || (s[key] !== false) === (s.look === 2 ? LOOK_2_PARTS.includes(key) : true)) &&
      (s.infoPosition ?? INFO_POSITIONS[0]) === INFO_POSITIONS[0] &&
      (s.infoSize ?? INFO_SIZES[0]) === INFO_SIZES[0];
    if (!untouched) return s;
    return { ...s, ...Object.fromEntries(INFO_PARTS.map(([key, , , on]) => [key, on])) };
  };
  const loadSettings = () => {
    let s;
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return;
      s = JSON.parse(raw);
    } catch (_) {
      return;
    }
    applySettings(withNewLook(s));
  };

  // Selectors — Kick changes its markup occasionally, so we try a few.
  const VIDEO_WRAPPER_SELECTORS = [
    '#injected-channel-player',
    '[data-testid="player"]',
    '.video-player',
    '.vjs-tech',
  ];
  const CHAT_ID_SELECTORS = [
    '#chatroom',
    '[data-testid="chatroom"]',
    '#channel-chatroom',
  ];
  const CHAT_CLASS_SELECTORS = [
    'aside[class*="chat" i]',
    'div[class*="Chatroom" i]',
    'div[class*="chatroom" i]',
    'section[class*="chat" i]',
  ];
  const CHAT_SELECTORS = [...CHAT_ID_SELECTORS, ...CHAT_CLASS_SELECTORS];
  // What the chat holds, for finding it when its own box is renamed: Kick marks
  // the message list and the message box apart from the panel around them.
  const CHAT_LIST_SELECTORS = [
    '#chatroom-messages',
    '[data-testid="chatroom-messages"]',
    '[data-chat-entries]',
  ];
  const CHAT_BOX_SELECTORS = [
    '#send-message-button',
    '#chat-input-wrapper',
    '[data-testid="chat-input"]',
    '#chatroom-footer',
  ];
  // Text that chatters choose: the chat itself and the chatter card
  // (`#user-identity`, which opens in the fullscreen element). A username such
  // as "720p", "auto" or "golive", or a message reading "5 viewers", is never a
  // player control or the stream's viewer count, so the text matchers skip it.
  const CHATTER_TEXT_SEL = ['#user-identity', ...CHAT_SELECTORS].join(', ');
  const isChatterText = (el) => el instanceof Element && !!el.closest(CHATTER_TEXT_SEL);
  // Twitch-style channel info overlay (avatar / streamer name + verified badge /
  // title with emotes / game + viewer count). We clone Kick's existing
  // streamer card into the fullscreen element so the user can see who they're
  // watching while the player is fullscreen. Tried in order; first match wins.
  // Add fallback selectors at the end as Kick's markup changes.
  const STREAMER_INFO_SELECTORS = [
    '[data-testid="streamer-info"]',
    '[data-testid="channel-info"]',
    '[data-testid="user-channel-info"]',
    '[data-testid="channel-header"]',
    '#channel-header',
    '#streamer-info',
    '#channel-info',
  ];
  // Kick's stream title. It is an <h2>, so the styling meant for the channel
  // name — which matches headings — has to leave it out by name.
  const STREAM_TITLE_SEL = '[data-testid="livestream-title"]';
  // What marks the channel name in Kick's card: a heading, or a name-shaped
  // class. Never the title, a heading too: wired as a profile link, a click on
  // it (the end of a text selection included) would leave fullscreen for the
  // channel page. Each part carries its own :not(), so the list needs no :is().
  const PROFILE_NAME_SEL = [
    'h1', 'h2', 'h3',
    '[class*="username" i]', '[class*="streamer-name" i]', '[class*="channel-name" i]',
  ].map((part) => `${part}:not(${STREAM_TITLE_SEL})`).join(', ');
  // Kick's follow / subscribe buttons. They sit in a column beside the
  // channel card rather than inside it; the card search widens to the parent
  // holding both when it finds them, so the overlay carries Kick's actions.
  const INFO_ACTION_SELECTORS =
    '[data-testid="follow-button"], [data-testid="sub-button"]';
  // Viewer-count badge (e.g., "770 Viewers"). Cloned into the overlay as a
  // separate child below the streamer card, since Kick renders it as its
  // own element outside the compact streamer card we clone.
  const VIEWER_COUNT_SELECTORS = [
    '[data-testid="viewer-count"]',
    '[data-testid="viewers-count"]',
    '[data-testid*="viewer-count" i]',
    '[aria-label*="viewer" i][aria-label*="count" i]',
  ];
  // Matches "770 Viewers" / "1,250 Viewers" / "1 234 sledujících" / etc.
  // Used by the content-based fallback to locate the viewer-count badge
  // when no direct selector matches. Common languages covered; add more
  // tokens if Kick localises into a script not listed here.
  // The trailing guard is `(?!\p{L})` (with the /u flag), NOT `\b`: outside
  // /u, JS `\w` is ASCII-only, so a `\b` after a token ending in a non-ASCII
  // letter (зрителей, diváků, مشاهد) can never match at end-of-string and the
  // alternative is dead. The negative lookahead also beats `\b` on the ASCII
  // tokens — it rejects "770 viewership", which `\b` would have accepted.
  const VIEWER_COUNT_RE =
    /\b\d[\d, . ]*\s*(?:viewers?|sledujících|diváků|spectateurs|zuschauer|widzów|зрителей|просмотров|глядач(?:ів|і)?|переглядів|espectadores|spettatori|視聴者|시청자|مشاهد)(?!\p{L})/iu;

  const log = (...args) => {
    if (debugOn) console.log('[KickFullscreenChat]', ...args);
  };
  const warn = (...args) => console.warn('[KickFullscreenChat]', ...args);

  // ── Recent page errors ─────────────────────────────────────────────────
  // Kick's chat error boundary ("We are sorry, but something went wrong")
  // swallows the error that tripped it, and by the time anyone opens the
  // console the culprit (Kick itself, this script, or a sibling script
  // touching React's nodes) is buried under unrelated noise. So we keep the
  // last few page errors in memory — uncaught errors, unhandled rejections
  // and, while side chat is open, console.error calls, which is where React
  // reports an error a boundary caught — and print them when the chat
  // crashes. Memory only, never persisted; the console.error wrapper passes
  // every call through unchanged.
  const RECENT_ERRORS_MAX = 15;
  const ERROR_TEXT_MAX = 500;
  const ERROR_STACK_MAX = 3000;
  const recentErrors = [];

  const clip = (text, max) => (text.length > max ? `${text.slice(0, max)}…` : text);

  const describeErrorValue = (value) => {
    if (value instanceof Error) return `${value.name}: ${value.message}`;
    if (typeof value === 'string') return value;
    try {
      return JSON.stringify(value) ?? String(value);
    } catch (_) {
      return String(value);
    }
  };

  const recordError = (source, values) => {
    try {
      const error = values.find((v) => v instanceof Error);
      recentErrors.push({
        at: Date.now(),
        source,
        message: clip(values.map(describeErrorValue).join(' '), ERROR_TEXT_MAX),
        stack: clip(String(error?.stack || ''), ERROR_STACK_MAX),
      });
      if (recentErrors.length > RECENT_ERRORS_MAX) recentErrors.shift();
    } catch (_) {
      // A diagnostic must never be what breaks the page.
    }
  };

  const formatRecentErrors = (now = Date.now()) =>
    recentErrors.map((e) => ({
      ago: `${((now - e.at) / 1000).toFixed(1)}s`,
      time: new Date(e.at).toLocaleTimeString(),
      source: e.source,
      message: e.message,
      stack: e.stack,
    }));

  const dumpRecentErrors = (reason) => {
    const entries = formatRecentErrors();
    if (!entries.length) {
      warn(`${reason} — no page errors were recorded before it.`);
      return;
    }
    warn(`${reason} — the last ${entries.length} page error(s), oldest first:`);
    entries.forEach((e, i) => {
      warn(`#${i + 1} ${e.ago} ago [${e.source}] ${e.message}${e.stack ? `\n${e.stack}` : ''}`);
    });
  };

  window.addEventListener('error', (e) => {
    recordError('uncaught', [e.error || e.message || 'unknown error']);
  });
  window.addEventListener('unhandledrejection', (e) => {
    recordError('unhandled rejection', [e.reason]);
  });
  // console.error is wrapped only while side chat is open — the only time the
  // crash watcher needs it. DevTools labels every console message with the
  // line that called console.error, and with the wrapper installed that line
  // is ours: every error Kick or another script logged was shown as coming
  // from this script, on every Kick page. Stopping puts the page's function
  // back only if it is still ours on top; if another script wrapped over us
  // since, unhooking would cut it off too, so the wrapper stays in its chain
  // and just stops recording until the next start reuses it.
  let consoleErrorWrapper = null;
  let consoleErrorBeneath = null;
  let capturingConsoleErrors = false;
  const startConsoleErrorCapture = () => {
    capturingConsoleErrors = true;
    if (consoleErrorWrapper) return;
    const beneath = console.error;
    consoleErrorBeneath = beneath;
    consoleErrorWrapper = function (...args) {
      if (capturingConsoleErrors) recordError('console.error', args);
      return beneath.apply(this, args);
    };
    console.error = consoleErrorWrapper;
  };
  const stopConsoleErrorCapture = () => {
    capturingConsoleErrors = false;
    if (consoleErrorWrapper && console.error === consoleErrorWrapper) {
      console.error = consoleErrorBeneath;
      consoleErrorWrapper = null;
      consoleErrorBeneath = null;
    }
  };

  const getCurrentChannelPath = () => {
    const slug = (window.location.pathname || '').split('/').filter(Boolean)[0];
    if (!slug || slug.includes('.')) return null;
    return `/${slug}`;
  };

  const EXIT_FULLSCREEN_WAIT_MS = 2000;
  // Runs the action once the page is out of fullscreen, and not at all if it
  // stays in: Kick answers a click on the name by turning the page into the
  // channel's own, and behind fullscreen that only took the title out of the
  // card the stream info copies.
  const exitFullscreenBeforeAction = (action) => {
    const inFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (!inFullscreen()) {
      action();
      return;
    }
    const until = Date.now() + EXIT_FULLSCREEN_WAIT_MS;
    const whenOut = () => {
      if (!inFullscreen()) action();
      else if (Date.now() < until) setTimeout(whenOut, 50);
      else warn('still in fullscreen, so the click was not passed to Kick');
    };
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    try {
      Promise.resolve(exit?.call(document)).then(whenOut, whenOut);
    } catch (_) {
      whenOut();
    }
  };

  const clickNativeOrNavigate = (nativeEl, fallbackUrl) => {
    exitFullscreenBeforeAction(() => {
      if (nativeEl && document.body.contains(nativeEl)) {
        nativeEl.dispatchEvent(
          new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            view: window,
          })
        );
        return;
      }
      if (fallbackUrl) window.location.href = fallbackUrl;
    });
  };

  const shouldHandleOverlayNavigation = (event) => {
    return (
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    );
  };

  // The overlay's links and buttons sit where the pointer rests as often as
  // the bar's buttons do, so they take the same guards: real input only, and not
  // the click that re-activates the window (see controlsAcceptActivation).
  // Stakes are higher here — one of them is Follow.
  const overlayAcceptsActivation = (event) =>
    event.isTrusted && controlsAcceptActivation({ pointer: !!event.detail });

  const wireOverlayNavigation = (el, getNativeEl, fallbackUrl) => {
    if (!el || el.dataset.kfcNavWired === 'true') return;
    el.dataset.kfcNavWired = 'true';
    el.addEventListener('click', (event) => {
      if (!shouldHandleOverlayNavigation(event)) return;
      event.preventDefault();
      event.stopPropagation();
      if (!overlayAcceptsActivation(event)) return;
      clickNativeOrNavigate(getNativeEl?.(), fallbackUrl);
    });
  };

  // Pointer input relayed from an overlay clone to Kick's original button, at
  // the original's own coordinates. Synthetic, so none of it can pass the
  // isTrusted gates on this script's own controls.
  const firePointer = (target, type, x, y, extra = {}) => {
    const Ctor = type.startsWith('pointer') ? PointerEvent : MouseEvent;
    target.dispatchEvent(new Ctor(type, {
      bubbles: !/enter|leave/.test(type),
      cancelable: true,
      composed: true,
      view: window,
      clientX: x,
      clientY: y,
      pointerType: 'mouse',
      pointerId: 1,
      isPrimary: true,
      button: 0,
      buttons: type.endsWith('down') ? 1 : 0,
      ...extra,
    }));
  };
  const hoverNative = (el) => {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    for (const type of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'pointermove', 'mousemove']) {
      firePointer(el, type, x, y);
    }
  };
  // Kick's tooltips (Radix) stay open after the pointer leaves the button
  // until it is seen moving away from both button and tooltip, so the leave
  // is followed — once React has committed it — by a move well below.
  const unhoverNative = (el) => {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    for (const type of ['pointerout', 'mouseout']) {
      firePointer(el, type, x, r.bottom + 2, { relatedTarget: document.body });
    }
    // Leave events don't bubble: a real pointer sends one to every element it
    // leaves. Kick's tooltip listens on its trigger, which can be a wrapper
    // around the button (report, unfollow) — so walk up to the element that
    // owns an open tooltip, a few levels at most.
    for (let node = el, depth = 0; node && node !== document.body && depth < 4; node = node.parentElement, depth++) {
      for (const type of ['pointerleave', 'mouseleave']) {
        firePointer(node, type, x, r.bottom + 2, { relatedTarget: document.body });
      }
      if (node.hasAttribute('aria-describedby')) break;
    }
    setTimeout(() => {
      firePointer(document.body, 'pointermove', x, r.bottom + 80);
      firePointer(document.body, 'mousemove', x, r.bottom + 80);
    }, 50);
  };
  // A whole click, the way a mouse makes one — not a bare click event. Kick's
  // tooltips count the pointer as arrived only after a hover, so after a bare
  // click the next real pass over the button pops its tooltip up over the menu
  // the click just opened; and its bell menu opens on the press, not the click.
  const clickNative = (el) => {
    hoverNative(el);
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
      firePointer(el, type, x, y);
    }
  };

  // ── Kick's popups for the overlay's buttons ──────────────────────────
  // In fullscreen Kick renders its menus, dialogs and tooltips inside the
  // fullscreen element (its portals follow document.fullscreenElement), so
  // pressing an overlay button's original in place opens them where they can
  // be seen — no need to leave fullscreen. Dialogs centre themselves. Popups
  // anchored to a button (tooltips, the share and bell menus) are positioned
  // for the original, though, which sits wherever the page beneath happens to
  // lay it out; those are moved next to the overlay's copy of the button.
  // They stay Kick's own nodes, in place — only a CSS `translate` is added,
  // which composes with the `transform` Kick's positioning keeps writing.
  const KICK_POPPER_SEL = '[data-radix-popper-content-wrapper]';
  let overlayTwins = new Map(); // Kick's original button -> its overlay clone
  const anchoredPopups = new Map(); // popper wrapper -> MutationObserver
  let popupHostObserver = null;
  let hoveredNative = null;

  // The original a popup belongs to. Kick points at what it opens through
  // aria-controls (menus) or aria-describedby (tooltips), from the button or
  // from a wrapper around it — the report and unfollow tooltips hang off a
  // <div> holding the button. Returns the button and that trigger, which is
  // what Kick measures the popup's position from.
  const popupOwner = (wrapper) => {
    for (const el of wrapper.querySelectorAll('[id]')) {
      const id = CSS.escape(el.id);
      for (const trigger of document.querySelectorAll(`[aria-controls~="${id}"], [aria-describedby~="${id}"]`)) {
        if (isKfcOwnedNode(trigger)) continue;
        const owners = Array.from(overlayTwins.keys()).filter((native) => trigger.contains(native));
        if (owners.length === 1) return { native: owners[0], trigger };
      }
    }
    return null;
  };

  // Kick's own side and alignment (it reports both on the content), measured
  // against the overlay's button instead of the original; the gap is Kick's
  // own, read off its placement. Flipped to the other side when that runs
  // off the screen, then kept within it.
  const placePopup = (wrapper) => {
    const owner = popupOwner(wrapper);
    const btn = owner && overlayTwins.get(owner.native);
    const [shiftX, shiftY] = (wrapper.dataset.kfcShift || '0 0').split(' ').map(Number);
    if (!btn?.isConnected) {
      if (wrapper.dataset.kfcShift) {
        delete wrapper.dataset.kfcShift;
        wrapper.style.removeProperty('translate');
      }
      return;
    }
    const content = wrapper.firstElementChild;
    const side = content?.getAttribute('data-side') || 'bottom';
    const align = content?.getAttribute('data-align') || 'center';
    const w = wrapper.getBoundingClientRect();
    const left = w.left - shiftX; // where Kick put it
    const top = w.top - shiftY;
    const n = owner.trigger.getBoundingClientRect();
    const b = btn.getBoundingClientRect();
    const kickGap = {
      top: n.top - (top + w.height),
      bottom: top - n.bottom,
      left: n.left - (left + w.width),
      right: left - n.right,
    }[side];
    const gap = kickGap >= 0 && kickGap <= 24 ? kickGap : 4;
    const alignAt = (start, size, extent) =>
      align === 'start' ? start : align === 'end' ? start + size - extent : start + (size - extent) / 2;
    let x;
    let y;
    if (side === 'left' || side === 'right') {
      x = side === 'left' ? b.left - gap - w.width : b.right + gap;
      if (x < 4 || x + w.width > window.innerWidth - 4) {
        x = side === 'left' ? b.right + gap : b.left - gap - w.width;
      }
      y = alignAt(b.top, b.height, w.height);
    } else {
      y = side === 'top' ? b.top - gap - w.height : b.bottom + gap;
      if (y < 4 || y + w.height > window.innerHeight - 4) {
        y = side === 'top' ? b.bottom + gap : b.top - gap - w.height;
      }
      x = alignAt(b.left, b.width, w.width);
    }
    x = Math.max(4, Math.min(x, window.innerWidth - w.width - 4));
    y = Math.max(4, Math.min(y, window.innerHeight - w.height - 4));
    const shift = `${Math.round(x - left)} ${Math.round(y - top)}`;
    // Our own write re-triggers the observer; an unchanged result stops there.
    if (wrapper.dataset.kfcShift === shift) return;
    wrapper.dataset.kfcShift = shift;
    const [dx, dy] = shift.split(' ');
    wrapper.style.setProperty('translate', `${dx}px ${dy}px`, 'important');
  };

  const placeAllPopups = () => anchoredPopups.forEach((_observer, wrapper) => placePopup(wrapper));

  const trackPopup = (wrapper) => {
    if (anchoredPopups.has(wrapper) || !popupOwner(wrapper)) return;
    let frame = 0;
    // Kick re-writes the wrapper's style as it repositions and its content
    // can change size (a menu filling in), so re-place on both.
    const observer = new MutationObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (anchoredPopups.has(wrapper)) placePopup(wrapper);
      });
    });
    observer.observe(wrapper, {
      attributes: true,
      attributeFilter: ['style'],
      childList: true,
      subtree: true,
      characterData: true,
    });
    anchoredPopups.set(wrapper, observer);
    placePopup(wrapper);
  };

  const untrackPopup = (wrapper) => {
    anchoredPopups.get(wrapper)?.disconnect();
    anchoredPopups.delete(wrapper);
  };

  const startPopupAnchoring = (fsEl) => {
    stopPopupAnchoring();
    popupHostObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          if (node.matches(KICK_POPPER_SEL)) trackPopup(node);
          else node.querySelectorAll?.(KICK_POPPER_SEL).forEach(trackPopup);
        });
        m.removedNodes.forEach((node) => {
          if (anchoredPopups.has(node)) untrackPopup(node);
        });
      }
    });
    popupHostObserver.observe(fsEl, { childList: true });
    fsEl.querySelectorAll(`:scope > ${KICK_POPPER_SEL}`).forEach(trackPopup);
    window.addEventListener('resize', placeAllPopups);
  };

  const stopPopupAnchoring = () => {
    popupHostObserver?.disconnect();
    popupHostObserver = null;
    anchoredPopups.forEach((_observer, wrapper) => {
      untrackPopup(wrapper);
      delete wrapper.dataset.kfcShift;
      wrapper.style.removeProperty('translate');
    });
    window.removeEventListener('resize', placeAllPopups);
  };

  // Hovering a clone hovers its original, so Kick shows that button's tooltip
  // (a subscription's end date on the sub button, "Share" on share) — inside
  // the fullscreen element, moved next to the clone by placePopup. Every way
  // out un-hovers it again, so no tooltip is left open on the page.
  // A reclone can replace the hovered clone under a still pointer, and the
  // replaced one never sees a pointerleave; so while hovering, any real move
  // that isn't over the current clone ends it.
  const onHoverPointerMove = (e) => {
    if (!e.isTrusted) return;
    const btn = hoveredNative && overlayTwins.get(hoveredNative);
    if (!btn || !(e.target instanceof Node) || !btn.contains(e.target)) setHoveredNative(null);
  };
  const setHoveredNative = (native) => {
    if (hoveredNative === native) return;
    if (hoveredNative?.isConnected) unhoverNative(hoveredNative);
    hoveredNative = native;
    if (native?.isConnected) hoverNative(native);
    if (native) window.addEventListener('pointermove', onHoverPointerMove, true);
    else window.removeEventListener('pointermove', onHoverPointerMove, true);
  };

  // Something Kick opened outside the fullscreen element — one of its dialogs
  // that doesn't follow the fullscreen element — can't be seen from here, so
  // leave fullscreen for it rather than open it invisibly.
  // Watched for a while, since some of Kick's dialogs load lazily.
  const KICK_OPENED_SEL = '[role="dialog"], [role="alertdialog"], [role="menu"], [data-radix-popper-content-wrapper]';
  const pressNativeInPlace = (native) => {
    const watcher = new MutationObserver((mutations) => {
      const openedOutside = mutations.some((m) =>
        Array.from(m.addedNodes).some(
          (el) => el instanceof Element && (el.matches(KICK_OPENED_SEL) || !!el.querySelector(KICK_OPENED_SEL))
        )
      );
      if (!openedOutside) return;
      watcher.disconnect();
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        exitFullscreenBeforeAction(() => {});
      }
    });
    watcher.observe(document.body, { childList: true });
    setTimeout(() => watcher.disconnect(), 1500);
    clickNative(native);
  };

  // Kick's action buttons (follow, subscribe, gift subs, share, report) and
  // the gifted-subs badge are cloned without their handlers. Pressing one
  // presses Kick's original, in place; hovering one hovers it (see above).
  const wireOverlayAction = (btn, native) => {
    if (btn.dataset.kfcNavWired === 'true') return;
    btn.dataset.kfcNavWired = 'true';
    overlayTwins.set(native, btn);
    btn.addEventListener('pointerenter', (event) => {
      if (!event.isTrusted || event.pointerType === 'touch') return;
      setHoveredNative(native);
    });
    btn.addEventListener('pointerleave', () => {
      if (hoveredNative === native) setHoveredNative(null);
    });
    // The press is relayed to the original, so the real one stops here. Kick's
    // menus close on a press outside themselves, and to Kick a press on the
    // clone is outside: the open share menu closed on the press, then the
    // relayed click toggled it open again, so a second click never closed it.
    // The relayed press lands on Kick's own button, which Kick treats as the
    // toggle — and still counts as outside for any other open menu.
    for (const type of ['pointerdown', 'mousedown']) {
      btn.addEventListener(type, (event) => event.stopPropagation());
    }
    // A clone left focused would take the Space meant to play/pause.
    btn.addEventListener('pointerdown', () => setTimeout(() => btn.blur(), 0));
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!overlayAcceptsActivation(event)) return;
      if (native.isConnected) pressNativeInPlace(native);
    });
  };

  // A problem, said on a line above the seek bar: an alert() would take focus and
  // can end fullscreen.
  const showNotice = (text, action = '', onAction = () => {}) =>
    familyNotice({ id: NOTICE_ID, text, action, onAction });

  // Whether `el` can be moved into the side-chat slot. A box that holds the
  // stream is the page, not the chat: moving it would take the player along, or
  // throw halfway because the slot lives inside it.
  const isMovableChat = (el) => {
    if (!el || el === document.body || el === document.documentElement) return false;
    if (isKfcOwnedNode(el) || queryPlayerVideo(el)) return false;
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    return !(fsEl && el.contains(fsEl));
  };
  const pickChat = (selectors) => {
    for (const s of selectors) {
      for (const el of document.querySelectorAll(s)) {
        if (isMovableChat(el)) return el;
      }
    }
    return null;
  };

  // Fallback for a renamed chat panel: the smallest box around both the message
  // list and the message box. No sizes and no words, so it works with the chat
  // hidden and in any language. One of the two alone isn't enough to tell the
  // panel from a part of it.
  const findChatByParts = () => {
    const list = pickChat(CHAT_LIST_SELECTORS);
    const box = pickChat(CHAT_BOX_SELECTORS);
    if (!list || !box) return null;
    let node = list;
    while (node && !node.contains(box)) node = node.parentElement;
    return isMovableChat(node) ? node : null;
  };

  // Fallback: locate the chat container by walking up from the chat input/textarea.
  const findChatByInput = () => {
    const candidates = document.querySelectorAll(
      'textarea, [contenteditable="true"], input[type="text"]'
    );
    for (const inp of candidates) {
      const placeholder = (inp.getAttribute('placeholder') || '').toLowerCase();
      const aria = (inp.getAttribute('aria-label') || '').toLowerCase();
      const text = placeholder + ' ' + aria;
      if (/chat|message|send a message/.test(text)) {
        // Walk up to a sizable ancestor that looks like a panel.
        let node = inp;
        for (let i = 0; i < 10 && node && node.parentElement; i++) {
          node = node.parentElement;
          const rect = node.getBoundingClientRect();
          if (rect.height > 300 && rect.width > 200 && rect.width < window.innerWidth * 0.6) {
            if (!isMovableChat(node)) break;
            return node;
          }
        }
      }
    }
    return null;
  };

  const findChat = () =>
    pickChat(CHAT_ID_SELECTORS) || findChatByParts() || pickChat(CHAT_CLASS_SELECTORS) || findChatByInput();

  const getChatLookupDiagnostics = () => {
    const selectorResults = CHAT_SELECTORS.map((selector) => ({
      selector,
      matched: !!document.querySelector(selector),
    }));
    const chatInputs = Array.from(
      document.querySelectorAll('textarea, [contenteditable="true"], input[type="text"]')
    ).map((input) => ({
      tag: input.tagName.toLowerCase(),
      placeholder: input.getAttribute('placeholder') || '',
      ariaLabel: input.getAttribute('aria-label') || '',
    }));
    return {
      selectorResults,
      chatInputs,
      path: window.location.pathname,
    };
  };

  // Kick toggles a `data-chat` attribute on a player ancestor to drive chat visibility
  // via CSS (Tailwind `group-data-[chat=false]/main:*` rules). Set it to "true" before
  // we move the chat node, otherwise the chat stays hidden inside our split layout.
  const setKickDataChat = (value) => {
    const els = document.querySelectorAll('[data-chat]');
    els.forEach((el) => el.setAttribute('data-chat', value));
    return els.length;
  };

  const injectStyles = () => {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      /* Words stay whole. Kick's panels (chat settings, the emote picker, the
         chat) set word-break: break-all, which UI mounted inside them inherits,
         so a label that runs out of room split mid-word ("Načíst d / alší").
         Reset it on everything this script paints; a word too long for its box
         on its own still wraps (overflow-wrap) instead of spilling out. :where()
         keeps it at zero specificity, so a rule below that wraps on purpose
         wins, and unlayered it still beats Kick's layered utilities. */
      :where(#${INFO_ID}, #${INFO_ID} *, #${BAR_MORE_ID}, #${BAR_MORE_ID} *) {
        word-break: normal;
        overflow-wrap: break-word;
      }
      .kfc-active { background: #000; }
      /* We mark Kick's full-coverage player layers in place rather than moving
         them into a wrapper. Wrapping fsEl's children caused React's reconciler
         to throw on background re-renders (it tried to remove a node from fsEl
         that we'd reparented into our wrapper) and navigate to Kick's 404 page.
         Non-video layers are filtered further in JS so transient loading/blur
         overlays do not become transformed hit targets above the controls. */
      [${VIDEO_ROOT_ATTR}] {
        /* --kfc-video-width is normally unset and falls back to the shrink
           calc; overlay mode sets it to 100% on documentElement. Both vars
           live on documentElement (which Kick never rewrites), so the layout
           survives Kick stripping fsEl's className on re-render. */
        width: var(--kfc-video-width, calc(100% - var(--kfc-chat-width, ${CHAT_WIDTH}))) !important;
        max-width: var(--kfc-video-width, calc(100% - var(--kfc-chat-width, ${CHAT_WIDTH}))) !important;
        height: 100% !important;
        min-width: 0 !important;
        min-height: 0 !important;
        overflow: hidden;
        box-sizing: border-box !important;
        /* Containing block for any position:fixed/absolute descendants so the
           controls/timeline grid anchors to the shrunken area instead of the
           viewport. --kfc-video-shift pushes the shrunken player to the right
           by the chat width when chat is docked on the left (0 otherwise). */
        transform: translateX(var(--kfc-video-shift, 0px)) translateZ(0);
      }
      /* Kick's transient loading / blur overlays sit alongside the player
         layers and are deliberately NOT marked as ones (they hold no controls;
         see looksLikeFullscreenLayer, and 0.9.7 for what marking them broke).
         They still have to be told how wide the player is now, or the spinner
         they centre is centred on the viewport while the video sits shrunk to
         one side of it. Width and the docked-left shift only — deliberately no
         height, no overflow clipping, and the translateX doubles as a
         containing block so a position:fixed spinner inside one is centred on
         the video too. */
      [${VIDEO_OVERLAY_ATTR}] {
        width: var(--kfc-video-width, calc(100% - var(--kfc-chat-width, ${CHAT_WIDTH}))) !important;
        max-width: var(--kfc-video-width, calc(100% - var(--kfc-chat-width, ${CHAT_WIDTH}))) !important;
        min-width: 0 !important;
        box-sizing: border-box !important;
        transform: translateX(var(--kfc-video-shift, 0px));
      }
      /* Wide layers beside the player that carry their own z-index: during a
         server-side ad, Kick's ad progress bar (absolute, bottom, full
         width), its transparent "Visit advertiser" button (absolute, inset 0)
         and the wrapper around its "Ad 1 of 1 · 25s left" label and "Why am I
         seeing this ad" button (a plain zero-height div whose absolute
         children anchor to fsEl). Left alone they span the whole screen, and
         their z-index paints them over the chat. They get the area beside the
         chat: the video width and docked-left shift in side mode, and in
         overlay mode the full width less the floating chat (the control
         inset / shift that keep the timeline clear of it). That goes through
         left, deliberately not a transform: a
         transform makes a stacking context, which would drop the info button
         (z-controls) under Kick's transparent "Visit advertiser" button
         (z-player) so a click on it opened the advertiser. A static wrapper
         is pinned to the top as an absolute box, so it is the containing
         block for its children: made relative, it sat in fsEl's flow below
         the video, off-screen. It keeps its zero height — stretched to full
         height it covered the player and, holding a button, was re-marked as
         a player layer on the next pass, which put it back in the flow. */
      [${VIDEO_STRIP_ATTR}] {
        width: calc(var(--kfc-video-width, calc(100% - var(--kfc-chat-width, ${CHAT_WIDTH}))) - var(--kfc-control-inset, 0px)) !important;
        max-width: calc(var(--kfc-video-width, calc(100% - var(--kfc-chat-width, ${CHAT_WIDTH}))) - var(--kfc-control-inset, 0px)) !important;
        min-width: 0 !important;
        box-sizing: border-box !important;
        left: calc(var(--kfc-video-shift, 0px) + var(--kfc-control-shift, 0px)) !important;
        right: auto !important;
      }
      [${VIDEO_STRIP_ATTR}="static"] {
        position: absolute !important;
        top: 0 !important;
      }
      /* Kick's transparent "Visit advertiser" button (z-player, 201) stays
         under its controls (z-controls, 202) only while both share fsEl's
         stacking context. The video-root transform gives the controls layer
         a stacking context of its own at z-index auto, which drops them below
         the button: during an ad, play, mute, the seekbar and every other
         control opened the advertiser instead. The button now lets clicks
         through, so the controls work and a click on the bare video does
         what it does outside an ad (onFsClick: resume a paused stream). No
         one can click through to the advertiser from the side layout; the
         ⓘ "Why am I seeing this ad" button still works. Only while the side
         chat is up — the markers exist only then; plain fullscreen keeps
         Kick's own stacking, where the controls already win. */
      [${VIDEO_STRIP_ATTR}][data-testid="ad-click-overlay"],
      [${VIDEO_OVERLAY_ATTR}][data-testid="ad-click-overlay"] {
        pointer-events: none !important;
      }
      /* Kick can keep the actual <video> inside one or more inner wrappers that
         are sized from the viewport rather than from the marked player layer.
         Constrain that wrapper chain too so the picture follows the timeline
         into the left-side video area when chat opens. */
      [${VIDEO_FRAME_ATTR}] {
        width: 100% !important;
        max-width: 100% !important;
        height: 100% !important;
        max-height: 100% !important;
        min-width: 0 !important;
        min-height: 0 !important;
        overflow: hidden;
        box-sizing: border-box !important;
      }
      [${VIDEO_ROOT_ATTR}] video {
        width: 100% !important;
        height: 100% !important;
        max-width: 100% !important;
        max-height: 100% !important;
        min-width: 0 !important;
        min-height: 0 !important;
        object-fit: contain !important;
      }
      video[${VIDEO_ROOT_ATTR}] {
        object-fit: contain !important;
        object-position: center center !important;
      }
      video[${VIDEO_EL_ATTR}] {
        object-fit: contain !important;
        object-position: center center !important;
        pointer-events: none !important;
      }
      .kfc-chat-slot {
        position: fixed;
        top: 0;
        right: 0;
        bottom: 0;
        width: var(--kfc-chat-width, ${CHAT_WIDTH});
        /* Dock on the left edge instead of the right when chat side is left. */
      }
      html.kfc-chat-left .kfc-chat-slot {
        right: auto;
        left: 0;
      }
      .kfc-chat-slot {
        background: #0e0e10;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        /* No explicit z-index. position:fixed already creates a stacking
           context, and the slot is appended after Kick's player layers so it
           renders on top by DOM order. Avoid a high z-index — it stacked over
           sibling overlays appended by other Kick userscripts (e.g. the
           kick-third-party-emotes autocomplete popup and tooltip, which the Fullscreen API
           forces those scripts to re-parent into fsEl, and which previously
           landed below our slot's background). */
      }
      /* Kick's player container (fsEl) typically has user-select: none so the
         video / controls aren't selectable. Once chat moves into our slot
         inside fsEl, it inherits that — making chat messages uncopyable.
         Force text selection back on inside the chat slot. The selector
         covers descendants so a chat ancestor with its own user-select:none
         can't block us. */
      .kfc-chat-slot,
      .kfc-chat-slot * {
        -webkit-user-select: text;
        user-select: text;
      }
      .kfc-chat-slot > * {
        flex: 1 1 auto;
        min-height: 0;
        display: flex !important;
        flex-direction: column !important;
        height: 100% !important;
        max-height: none !important;
        width: 100% !important;
        visibility: visible !important;
      }
      /* Kick's chat lays itself out at every width the slot allows (260px
         up): its message rows carry their own min-w-0 and break-words, so
         long words, URLs and usernames wrap or truncate inside the panel.
         Clip any leftover horizontal overflow on Kick's chat root (its
         reply-to line can poke a few px past the edge) and keep emotes /
         images within the panel width; nothing else is needed.

         Never force min-width: 0 or overflow-wrap: anywhere on every
         descendant (0.27.2). Both used to be here, from when Kick's rows
         overflowed at narrow widths, and both broke more than they fixed
         once Kick's markup handled it. min-width: 0 let flex rows crush
         their buttons: the send button lost 10px and the gear 10px at the
         default 340px, and the pinned message's chevron shrank to 7px and
         spilled out of its card. overflow-wrap: anywhere split short
         tokens like the chatter count, "(254" / ")", in a 260px header.
         Measured against Kick's own layout in the same box at 260–640px:
         without them the chat, pinned message and chatter list match it
         node for node. */
      .kfc-chat-slot > * {
        overflow-x: hidden !important;
      }
      .kfc-chat-slot img,
      .kfc-chat-slot video,
      .kfc-chat-slot canvas {
        max-width: 100% !important;
      }
      /* Kick's chat input action bar — channel points, Kicks (gift shop),
         drops, the settings gear and the green "Chat" send button
         (#send-message-button). Kick sizes it for a wide chat: its left group
         takes lg:w-full, keyed off the viewport, which stays wide in
         fullscreen however narrow the slot is.

         Logged in, the row doesn't fit below ~340px: the left group alone is
         ~190px with a value like "52,1 tis.", and the gear + send pair needs
         88px more. Natively the send button would then be pushed off the
         panel. Squeezing doesn't work either — that is what 0.21–0.27 did by
         accident (see the min-width note above): the send button's label
         spilled out of it and the gear shrank. So the row wraps: when both
         groups fit, it is Kick's single row; when they don't, the right
         group (gear + send, kept at full size) drops to a second line, where
         its own ml-auto keeps it flush right. column-gap 0 is Kick's own
         lg:gap-0; the row gap matches the composer's gap-2 above it.

         Targeted via the stable #send-message-button id and Kick's
         data-testids so it survives class-name churn. Every :has() here
         stays inside #chatroom-footer: let loose on the whole slot, it made
         Chrome restyle the chat on every message. */
      .kfc-chat-slot #chatroom-footer :has(> div > #send-message-button) {
        flex-wrap: wrap !important;
        column-gap: 0 !important;
        row-gap: .5rem !important;
      }
      .kfc-chat-slot #chatroom-footer :has(> #send-message-button) {
        flex-shrink: 0 !important;
      }
      /* Release the left group's forced width at every wrapper level, so it
         takes only what its buttons need and the wrap above happens only when
         they really don't fit. Kick nests a second w-full div between the
         channel-points button and the gift-shop's span; with lg:w-full the
         group would claim the whole row and always push the right group to
         the second line. Matched a level at a time via > * > rather than
         naming the span, so a wrapper swap in Kick's markup doesn't silently
         reopen it.

         The left group itself is released by position, not by what it holds
         (0.27.3): logged out it has no points or gift-shop button — it is
         empty, or holds only the drops button — so the testid selectors
         don't match it, and its lg:w-full sent the gear + send to a second
         row at every width (an 8px-lower row when empty, a whole extra row
         under the drops button). Anything in the row that isn't the send
         button's own group is the left group — except our folded bar's
         "Show more" button, which must not shrink. */
      .kfc-chat-slot #chatroom-footer :has(> div > #send-message-button) > :not(:has(#send-message-button)):not(#${BAR_MORE_ID}),
      .kfc-chat-slot #chatroom-footer :has(> [data-testid="channel-points-button"]),
      .kfc-chat-slot #chatroom-footer :has(> [data-testid="gift-shop-button"]),
      .kfc-chat-slot #chatroom-footer :has(> * > [data-testid="gift-shop-button"]) {
        width: auto !important;
        flex: 0 1 auto !important;
      }
      /* Folded action bar: the left group (points, Kicks, drops) goes
         behind one "Show more" button of ours, and the gear + green Chat send
         button stay, so the bar is a single row; pressing it brings the group
         back (the wrapped two-row layout above when it doesn't fit beside
         them). Always folded since 0.31.0, as kick-chat-utils folds the same
         bar in normal view; fitChatBar() only checks there is something to
         fold. The state lives on our slot, not on Kick's bar, which React
         re-renders. */
      #${BAR_MORE_ID} {
        display: none !important;
      }
      .kfc-chat-slot.kfc-bar-folded #${BAR_MORE_ID} {
        display: inline-flex !important;
        flex-shrink: 0 !important;
      }
      /* Plain text in Kick's 32px row, the same as kick-chat-utils' button. */
      #${BAR_MORE_ID} {
        align-items: center;
        gap: 4px;
        box-sizing: border-box;
        height: 32px;
        margin: 0;
        padding: 0 4px;
        font: 600 14px/1.2 Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", sans-serif;
        color: #a9adb5;
        white-space: nowrap;
        background: none;
        border: 0;
        border-radius: 8px;
        cursor: pointer;
      }
      #${BAR_MORE_ID}:hover,
      #${BAR_MORE_ID}:focus-visible {
        color: #fff;
        background: rgba(255,255,255,.05);
      }
      #${BAR_MORE_ID}:focus-visible {
        outline: 2px solid #22c55e;
        outline-offset: -2px;
      }
      #${BAR_MORE_ID} svg {
        flex-shrink: 0;
        transition: transform .15s ease;
      }
      #${BAR_MORE_ID}[aria-expanded="true"] svg {
        color: #22c55e;
        transform: rotate(180deg);
      }
      @media (prefers-reduced-motion: reduce) {
        #${BAR_MORE_ID} svg {
          transition: none;
        }
      }
      /* Open, the points/Kicks/drops group takes the first row on its own
         and "Show less" opens the second, left of the gear + Chat, at every
         chat width (0.31.0; the same layout as kick-chat-utils' open bar in
         normal view). The group's full-row basis outranks the left-group
         release rule above by the extra .kfc-bar-open class. */
      .kfc-chat-slot.kfc-bar-open #chatroom-footer :has(> div > #send-message-button) > :not(:has(#send-message-button)):not(#${BAR_MORE_ID}) {
        flex: 0 0 100% !important;
      }
      .kfc-chat-slot.kfc-bar-open #${BAR_MORE_ID} {
        order: 1;
      }
      .kfc-chat-slot.kfc-bar-open #chatroom-footer :has(> #send-message-button) {
        order: 2;
      }
      .kfc-chat-slot.kfc-bar-folded:not(.kfc-bar-open) #chatroom-footer :has(> div > #send-message-button) > :not(:has(#send-message-button)):not(#${BAR_MORE_ID}) {
        display: none !important;
      }

      /* Chat Appearance's segmented choices (chat width 280px/340px/420px,
         message spacing Tight/Medium/Loose) are Radix radios in a 3-column
         grid inside a break-all panel. Below ~300px their 12px side padding
         leaves less room than "Medium" needs, so Kick broke the labels
         mid-word ("Medi/um", "280p/x"). Keep each label whole and trim the
         padding — the label is centred, so nothing moves while it fits.
         Scoped to the settings panel so poll/prediction options keep
         wrapping. */
      .kfc-chat-slot #chat-settings-panel [role="radiogroup"] > [role="radio"] {
        word-break: normal !important;
        white-space: nowrap !important;
        padding-inline: .25rem !important;
      }

      /* Emote picker: each emote set is one grid-cols-8 grid of fixed 36px
         tiles (40px below Kick's lg breakpoint) with 8px gaps — 344px of
         room that a narrower chat doesn't have, so tiles overlapped and the
         last column (plus its hover "Add to favourites" star) stuck out and
         scrolled the picker sideways. Fit as many columns as there is room
         for, capped at Kick's 8; a column may be up to 7px narrower than
         its tile (eating into the gap), which keeps Kick's 8 columns at its
         own 340px default. Wider than that it is Kick's layout unchanged. */
      .kfc-chat-slot #chat-emotes-picker-panel .grid-cols-8 {
        --kfc-emote-tile: 2.25rem;
        grid-template-columns: repeat(auto-fill, minmax(max(calc(var(--kfc-emote-tile) - 7px), calc((100% - 3.5rem) / 8)), 1fr)) !important;
      }
      @media (max-width: 63.999rem) {
        .kfc-chat-slot #chat-emotes-picker-panel .grid-cols-8 { --kfc-emote-tile: 2.5rem; }
      }
      /* Not the tab strip: its scroller is an overflow-y-auto box too, and it
         needs Kick's overflow-x: auto. Clipped, the last tabs (a channel
         set, kick-third-party-emotes' 7TV+ tab) sat past the edge with no
         way to scroll to them. The strip is the scroller whose row holds
         the data-active tab buttons. */
      .kfc-chat-slot #chat-emotes-picker-panel .overflow-y-auto:not(:has(> div > button[data-active])) {
        overflow-x: hidden !important;
      }

      /* Keep Kick's full-width bottom controls out from under the floating chat
         in overlay mode. The controls live in a full-width flex row that
         justifies its two button groups to the edges (play/volume/time left;
         PiP/clips/mini/fullscreen/settings right) and is also the positioned
         ancestor of the absolute bottom-0 seekbar. Shrinking this one row by the
         chat width moves the right-hand buttons to the chat's left edge AND sizes
         the timeline to the same width — so we must NOT also shrink the timeline
         itself, or it gets inset twice and leaves a chat-width gap on the right.
         No-op in side mode (--kfc-control-inset is 0 there). */
      [${VIDEO_ROOT_ATTR}] [class*="justify-between" i][class*="w-full" i] {
        width: calc(100% - var(--kfc-control-inset, 0px)) !important;
        max-width: calc(100% - var(--kfc-control-inset, 0px)) !important;
        /* In overlay mode with chat docked left, push the controls row right by
           the chat width so it clears the floating chat (0 otherwise). */
        margin-left: var(--kfc-control-shift, 0px) !important;
      }
      /* Overlay chat mode: the video keeps the full width (via --kfc-video-width
         set to 100%; see [${VIDEO_ROOT_ATTR}] above) and the chat panel floats
         semi-transparently over its right edge (Twitch-style overlay). The
         transparency is keyed on a class on our own chat slot, which Kick
         never touches. */
      .kfc-chat-slot.kfc-overlay {
        /* A card with a margin around it. Cut out of the slot rather than moved
           in it: the divider, Kick's controls and the drag all go by the slot. */
        padding: 12px 12px 12px 0;
        clip-path: inset(12px 12px 12px 0 round 20px);
        background: rgba(18,20,23,calc(var(--kfc-overlay-opacity,.55) * 1.3));
        transition: opacity .2s ease;
        /* Readability for chat text over video, since Kick's own opaque
           backgrounds are stripped below. Same trick as the info overlay. */
        text-shadow: 0 1px 3px rgba(0,0,0,.85), 0 0 6px rgba(0,0,0,.5);
      }
      html.kfc-chat-left .kfc-chat-slot.kfc-overlay {
        padding: 12px 0 12px 12px;
        clip-path: inset(12px 0 12px 12px round 20px);
      }
      .kfc-chat-slot.kfc-overlay.kfc-overlay-idle {
        opacity: 0;
        pointer-events: none;
      }
      /* Strip Kick's opaque chat backgrounds in overlay mode so the slot's
         shade (and the video behind it) shows through instead of a
         solid dark panel. Backgrounds only — text, emotes (<img>), and badges
         are untouched.
         Only in Kick's classic design. The new one (data-theme="next") paints
         no panel at all: every background there belongs to a card, a pop-up, a
         field, a badge or a progress bar, and has to stay.
         Left out of the strip:
         - buttons, so controls that rely on a fill (e.g. Kick's green "Chat"
           send button) keep their normal look;
         - bg-green-* accents and 1px separator lines (h-px / w-px): Kick draws
           dividers like the "New messages" rule and the gifters-bar lines as
           thin coloured divs (e.g. div.h-px.grow.bg-green-500);
         - Kick's footer pop-ups (0.27.5): emote picker, chat settings, gift
           shop, mention / command / emote suggestions, each a z-popover in
           #chatroom-footer over a bg-surface-bg-default box;
         - the pinned-message card (0.27.6), matched by its own structure
           (card > row > [data-testid=pinned-message-content]).
         The pop-ups and the pinned card sit over the messages, so stripped
         they were see-through, with chat text running through them.
         The exclusions sit in :where() so they add no specificity: the rule
         stays at (0,2,0) and the restore rules below (composer backing,
         separator lines) win. As a plain :not() list it weighed (0,5,1), so
         before 0.27.6 the composer's dark backing never applied. The design
         is matched in :where() for the same reason. */
      :where(html:not([data-theme="next"])) .kfc-chat-slot.kfc-overlay *:where(:not(button):not([class*="bg-green" i]):not([class*="h-px" i]):not([class*="w-px" i]):not(#chatroom-footer [class*="z-popover"] *):not(:has(> div > [data-testid="pinned-message-content"]))) {
        background-color: transparent !important;
      }
      /* Restore a dark backing on the message composer so the input stays
         readable over video (like normal mode). It goes on Kick's bordered,
         rounded box around the field (the div two levels above the
         contenteditable, which also holds the identity badge and the emote
         button), and the field itself stays clear, so the whole box is one
         dark fill inside Kick's border with no box-in-a-box. [contenteditable]
         with any value also covers the locked "Followers only" composer.
         Plain inputs and textareas (e.g. the emote picker's search) get the
         same backing on themselves and their wrapper, in the classic design
         only: the new one keeps its own rounded search boxes, and a fill on
         the bare input drew a dark box inside them. */
      :where(html:not([data-theme="next"])) .kfc-chat-slot.kfc-overlay textarea,
      :where(html:not([data-theme="next"])) .kfc-chat-slot.kfc-overlay input:not([type="checkbox"]):not([type="radio"]),
      :where(html:not([data-theme="next"])) .kfc-chat-slot.kfc-overlay div:has(> textarea),
      :where(html:not([data-theme="next"])) .kfc-chat-slot.kfc-overlay div:has(> input:not([type="checkbox"]):not([type="radio"])),
      .kfc-chat-slot.kfc-overlay div:has(> * > [contenteditable]) {
        /* Near-solid dark so the input reads clearly over video, matching the
           normal-mode composer rather than the translucent panel. */
        background-color: rgba(12,12,14,.94) !important;
      }
      /* Thin separator lines (h-px / w-px) use a dark-grey fill that vanishes
         over video. Brighten the neutral ones so the gifters-bar top/bottom
         dividers and similar rules stay visible; green ones keep their accent.
         Classic design only: the new one's "New messages" line is green under
         another class name, and this turned it grey. */
      :where(html:not([data-theme="next"])) .kfc-chat-slot.kfc-overlay [class*="h-px" i]:not([class*="bg-green" i]),
      :where(html:not([data-theme="next"])) .kfc-chat-slot.kfc-overlay [class*="w-px" i]:not([class*="bg-green" i]) {
        background-color: rgba(255,255,255,.4) !important;
      }

      /* The new design's cards and pop-ups are glass: 94% fill plus a blur.
         Over the messages in here that let the text show faintly through Send
         KICKs, Identity and the rest. Make the glass solid through Kick's own variable. */
      html[data-theme="next"] .kfc-chat-slot.kfc-overlay [class*="--chat-glass-alpha"] {
        --chat-glass-alpha: 100% !important;
      }
      /* The slot's text shadow is for text straight over video. On a solid
         fill it only smudges the letters (black text on a green button). */
      html[data-theme="next"] .kfc-chat-slot.kfc-overlay [class*="--chat-glass-alpha"],
      html[data-theme="next"] .kfc-chat-slot.kfc-overlay #chatroom-footer [class*="z-popover"],
      html[data-theme="next"] .kfc-chat-slot.kfc-overlay div:has(> * > [contenteditable]) {
        text-shadow: none;
      }

      /* Messages only: just the message list, nothing around it. Kick's chat
         column is header, then a body of [banners…, message box, footer]:
         - the header (title, Hide chat, active chatters) is the body's
           previous sibling;
         - banners (the leaderboard marquee, anything else Kick stacks above
           the messages) are the body's children other than the footer and
           the message box;
         - the pinned-message stack is the absolute layer just before
           #chatroom-messages; the card rule is a backstop if that moves;
         - #chatroom-footer holds the composer and the action bar.
         The bottom "more messages" layer after #chatroom-messages stays: it
         only shows while scrolled up. Selected by ids, test ids and sibling
         structure, never Tailwind classes. chatExtras() finds them and marks
         them: the same lookups written as :has() here made Chrome lay out
         the page again on every message. */
      .kfc-chat-slot.kfc-messages-only [${CHAT_EXTRA_ATTR}],
      .kfc-chat-slot.kfc-messages-only #chatroom-footer {
        display: none !important;
      }
      /* Each message row ([data-index] > .group) is [message, hover toolbar];
         the toolbar (signed-in viewers only) holds Kick's Reply button, and
         Pin / Delete for moderators, and appears on hover. Hide the toolbar
         and the Reply button itself, and drop the row's hover highlight, so
         hovering a message changes nothing.
         Nothing here may depend on a label's words: Kick translates every
         aria-label ("Reply" is "Odpovědět" in Czech). The toolbar is matched
         by where it sits — any child of the row after the message that holds
         labelled buttons — and the Reply button by its design-system icon,
         ArrowCurveLeft, on a labelled button. The "Replying to …" line above
         a reply carries the SAME icon, but on a button with no aria-label
         inside the message itself: matching the icon alone (0.28.1) hid
         every reply message whole (0.29.1). */
      .kfc-chat-slot.kfc-messages-only #chatroom-messages [data-index] > * > :not(:first-child):has(> button[aria-label]),
      .kfc-chat-slot.kfc-messages-only #chatroom-messages button[aria-label]:has(> svg[data-ds-icon="ArrowCurveLeft"]) {
        display: none !important;
      }
      .kfc-chat-slot.kfc-messages-only #chatroom-messages [data-index] > :hover > :first-child {
        background-color: transparent !important;
      }

      /* Draggable divider between video and chat. A thin fixed strip straddling
         the chat's left edge; the value it tracks (--kfc-chat-width) drives both
         the video shrink and the chat width above. */
      #${RESIZE_ID} {
        position: fixed;
        top: 0;
        bottom: 0;
        right: var(--kfc-chat-width, ${CHAT_WIDTH});
        width: 12px;
        margin-right: -6px;
        cursor: ew-resize;
        z-index: 2147483646;
        touch-action: none;
        opacity: 1;
        transition: opacity .2s ease;
      }
      /* When docked left, the divider straddles the chat's right edge. */
      html.kfc-chat-left #${RESIZE_ID} {
        right: auto;
        left: var(--kfc-chat-width, ${CHAT_WIDTH});
        margin-right: 0;
        margin-left: -6px;
      }
      #${RESIZE_ID}.kfc-overlay-idle {
        opacity: 0;
        pointer-events: none;
      }
      #${RESIZE_ID}::after {
        content: '';
        position: absolute;
        top: 0;
        bottom: 0;
        left: 50%;
        transform: translateX(-50%);
        width: 2px;
        background: rgba(255,255,255,.14);
        transition: background .12s ease;
      }
      /* Over the stream the chat is a card, and has no edge to draw. */
      .kfc-chat-slot.kfc-overlay ~ #${RESIZE_ID}:not(:hover, .kfc-dragging)::after {
        background: transparent;
      }
      #${RESIZE_ID}:hover::after,
      #${RESIZE_ID}.kfc-dragging::after {
        background: #22c55e;
      }
      /* Release-to-close cue: while the user drags the divider past the
         close threshold, the slot dims so it's obvious that letting go
         will close the side chat. Cleared on pointerup regardless of
         which way the cue goes (commit or revert). */
      .kfc-chat-slot.kfc-pending-close {
        opacity: 0.35;
        transition: opacity .12s ease;
      }

      /* Kick's thread panel (see "Reply thread"), at Kick's own size and 8px
         gap from the chat. The bottom offset is the one Kick uses in theatre
         mode, where its player controls are under the panel too. Below the
         divider and Kick's popups, so a chatter card or
         an emote tooltip opened from the thread shows above it. */
      #${THREAD_ID} {
        position: fixed;
        right: calc(var(--kfc-chat-width, ${CHAT_WIDTH}) + 8px);
        bottom: 5.75rem;
        width: min(340px, calc(100vw - var(--kfc-chat-width, ${CHAT_WIDTH}) - 16px));
        height: min(340px, calc(100vh - 7rem));
        z-index: 2147483645;
        pointer-events: auto;
        transition: opacity .2s ease;
      }
      html.kfc-chat-left #${THREAD_ID} {
        right: auto;
        left: calc(var(--kfc-chat-width, ${CHAT_WIDTH}) + 8px);
      }
      #${THREAD_ID}.kfc-overlay-idle {
        opacity: 0;
        pointer-events: none;
      }
      /* Copyable like the chat: the player around it is user-select: none. */
      #${THREAD_ID},
      #${THREAD_ID} * {
        -webkit-user-select: text;
        user-select: text;
      }

      [${POPOVER_CLONE_ATTR}] {
        z-index: 2147483647 !important;
        pointer-events: none !important;
      }
      /* Kick's own menus, dialogs and tooltips inside the fullscreen element
         — opened from the overlay's buttons, or Kick's own player menus — go
         above this script's controls, chat and stream info, as a popup does.
         */
      :fullscreen > [data-fullscreen-portal-owner],
      :fullscreen > [data-radix-popper-content-wrapper],
      :fullscreen #user-identity {
        z-index: 2147483647 !important;
      }
      /* The chatter card hangs off the chat's edge through Kick's own
         --chat-width (right: var(--chat-width)), which is Kick's chat width,
         not the docked slot's. Scoped to the card, so Kick's :root value and
         its windowed layout are untouched. */
      :fullscreen #user-identity {
        --chat-width: var(--kfc-chat-width, ${CHAT_WIDTH});
      }
      /* Docked left, the card goes on the chat's other side — the left edge.
         No !important: an inline position Kick writes still wins. */
      html.kfc-chat-left :fullscreen #user-identity {
        left: var(--kfc-chat-width, ${CHAT_WIDTH});
        right: auto;
      }
      [${POPOVER_CLONE_ATTR}] * {
        z-index: 2147483647 !important;
      }

      /* The stream info: the picture, the title, and under it the name, the
         viewers, the time live and the rank in one line. Copies of the parts of Kick's channel card, tied
         to the fade of the control bar. */
      #${INFO_ID} {
        position: absolute;
        top: 1.75rem;
        /* Clear of a chat docked on the left (0 otherwise). */
        left: calc(var(--kfc-info-offset, 0px) + 1.75rem);
        z-index: 2147483640;
        /* What is left between the chat and the edges. */
        max-width: calc(min(60%, 100% - var(--kfc-info-offset, 0px) - 3.5rem, ${INFO_MAX_WIDTH}) / var(--kfc-info-scale, 1));
        padding: 10px 18px;
        border-radius: 20px;
        box-sizing: border-box;
        color: #fff;
        font: 400 14px/1.4 Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", sans-serif;
        text-shadow: 0 1px 3px rgba(0,0,0,.85), 0 0 6px rgba(0,0,0,.5);
        opacity: 1;
        transition: opacity .2s ease;
        /* The space around the text is the player's. */
        pointer-events: none;
      }
      /* Kick's card is a size container (@container) since its December 2026
         redesign. In here, where the box takes the width of what it holds, a
         size container holds nothing and collapses to no width. */
      #${INFO_ID},
      #${INFO_ID} * {
        container-type: normal !important;
      }
      /* Kick's player shows its own viewer-count chip in this corner (1rem in,
         30px tall) and keeps it up when its controls fade. The line carries the
         same count, so the chip fades out while the line is up and back in when
         it goes. So does the "LIVE" Kick puts there when it has no count. Opacity only: the chip is Kick's node. syncInfoHost() says
         when, on an attribute: a :has() on the fullscreen element made Chrome
         restyle or lay out the page on every change in it, chat messages
         included. */
      [${INFO_HOST_ATTR}] > :not(#${INFO_ID}) ${CORNER_CHIP_SEL} {
        transition: opacity .2s ease;
      }
      [${INFO_HOST_ATTR}="count"] > :not(#${INFO_ID}) ${CORNER_CHIP_SEL} {
        opacity: 0 !important;
      }
      #${INFO_ID}.kfc-info-right {
        left: auto;
        right: calc(var(--kfc-info-right-offset, 0px) + 1.75rem);
        max-width: calc(min(60%, 100% - var(--kfc-info-right-offset, 0px) - 3.5rem, ${INFO_MAX_WIDTH}) / var(--kfc-info-scale, 1));
      }
      /* Above Kick's control bar and the line for notices over it. */
      #${INFO_ID}.kfc-info-bottom {
        top: auto;
        bottom: 9rem;
      }
      /* Soft: no bar, only a shade that fades out from the edge of the picture, as Kick's own controls have at the bottom. */
      #${INFO_ID}.kfc-info-soft {
        top: 0;
        left: var(--kfc-info-offset, 0px);
        right: var(--kfc-info-right-offset, 0px);
        max-width: none;
        padding: 22px 24px 70px;
        border-radius: 0;
        background: linear-gradient(rgba(0,0,0,calc(var(--kfc-info-bg-opacity,.6) * 1.25)), rgba(0,0,0,0));
      }
      #${INFO_ID}.kfc-info-soft.kfc-info-bottom {
        top: auto;
        bottom: 0;
        padding: 150px 24px 9rem;
        /* Clear again before the notices, Kick's control bar and its seek line,
           which lie under this box: shaded, they looked switched off. Lighter
           than at the top, or it reads as a bar across the picture. */
        background: linear-gradient(to top, rgba(0,0,0,0) 110px, rgba(0,0,0,calc(var(--kfc-info-bg-opacity,.6) * .8)) 178px, rgba(0,0,0,calc(var(--kfc-info-bg-opacity,.6) * .5)) 60%, rgba(0,0,0,0));
      }
      /* With no count of its own (or with it turned off) the line leaves
         Kick's chip up and starts below it. */
      #${INFO_ID}.kfc-info-below-chip:not(.kfc-info-right):not(.kfc-info-bottom) {
        top: calc(1rem + 30px + .5rem);
      }
      #${INFO_ID}.kfc-info-soft.kfc-info-below-chip:not(.kfc-info-right):not(.kfc-info-bottom) {
        top: 0;
        padding-top: calc(1rem + 30px + .5rem);
      }
      #${INFO_ID}.kfc-info-solid {
        background: rgba(18,20,23,.94);
        box-shadow: inset 0 0 0 1px rgba(255,255,255,.08), 0 8px 28px rgba(0,0,0,.4);
        text-shadow: none;
      }
      #${INFO_ID}:is(.kfc-info-solid, .kfc-info-glass).kfc-info-pictured {
        padding-inline-start: 12px;
      }
      #${INFO_ID}.kfc-info-glass {
        background: rgba(9,11,15,calc(var(--kfc-info-bg-opacity,.6) * .75));
        -webkit-backdrop-filter: blur(18px);
        backdrop-filter: blur(18px);
        box-shadow: inset 0 0 0 1px rgba(255,255,255,.14);
      }
      #${INFO_ID}.kfc-info-none {
        padding: 0;
        background: none;
      }
      /* Sizes scale from the corner: the whole box, or the text on the shade.
         A transform, not zoom: popups are placed by getBoundingClientRect(),
         which Safari has not always reported the same way under zoom. */
      #${INFO_ID}.kfc-info-small { --kfc-info-scale: .85; }
      #${INFO_ID}.kfc-info-large { --kfc-info-scale: 1.25; }
      #${INFO_ID}:not(.kfc-info-soft):not(.kfc-info-medium),
      #${INFO_ID}.kfc-info-soft:not(.kfc-info-medium) > .kfc-info-card {
        transform: scale(var(--kfc-info-scale));
        transform-origin: top left;
      }
      #${INFO_ID}.kfc-info-right:not(.kfc-info-soft),
      #${INFO_ID}.kfc-info-right.kfc-info-soft > .kfc-info-card { transform-origin: top right; }
      #${INFO_ID}.kfc-info-bottom:not(.kfc-info-soft),
      #${INFO_ID}.kfc-info-bottom.kfc-info-soft > .kfc-info-card { transform-origin: bottom left; }
      #${INFO_ID}.kfc-info-right.kfc-info-bottom:not(.kfc-info-soft),
      #${INFO_ID}.kfc-info-right.kfc-info-bottom.kfc-info-soft > .kfc-info-card { transform-origin: bottom right; }

      #${INFO_ID}.kfc-hidden,
      #${INFO_ID}.kfc-info-empty {
        display: none !important;
      }
      #${INFO_ID}.kfc-idle {
        opacity: 0;
      }
      #${INFO_ID} * {
        user-select: text !important;
        -webkit-user-select: text !important;
      }
      #${INFO_ID} > *,
      #${INFO_ID} a,
      #${INFO_ID} button {
        pointer-events: auto !important;
      }
      #${INFO_ID} a {
        cursor: pointer !important;
        text-decoration: none;
      }
      #${INFO_ID} a:hover {
        text-decoration: underline;
      }
      /* Links and Kick's own buttons are in here, so nothing takes a click
         while it is faded out, or while it is still fading in (.kfc-unarmed):
         pointer-events flips at once, the opacity takes .2s, and a click that
         lands in between was aimed at the video. */
      #${INFO_ID}.kfc-idle,
      #${INFO_ID}.kfc-idle *,
      #${INFO_ID}.kfc-unarmed,
      #${INFO_ID}.kfc-unarmed * {
        pointer-events: none !important;
      }

      /* layoutInfoLines() puts the parts of Kick's card in a small grid: the
         picture, and beside it the title over a row with the rest.
         The boxes are ours; the parts in them are copies with Kick's classes,
         hence the !important. */
      #${INFO_ID} .kfc-info-card {
        position: relative;
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        align-content: center;
        align-items: center;
        width: fit-content;
        max-width: 100%;
      }
      #${INFO_ID}.kfc-info-soft .kfc-info-card {
        max-width: min(calc(100% / var(--kfc-info-scale, 1)), ${INFO_MAX_WIDTH});
      }
      #${INFO_ID}.kfc-info-right .kfc-info-card {
        margin-left: auto;
      }
      #${INFO_ID} .kfc-info-void {
        display: none !important;
      }
      #${INFO_ID} :is(.kfc-info-lines, .kfc-info-meta, .kfc-info-stats) {
        display: contents;
      }
      #${INFO_ID} .kfc-info-title {
        grid-area: 1 / 2;
      }
      /* One row for all the parts under the title, so one gap for them all. */
      #${INFO_ID} .kfc-info-row {
        grid-area: 2 / 2;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0 16px;
      }
      #${INFO_ID} .kfc-info-lines > *,
      #${INFO_ID} .kfc-info-meta > *,
      #${INFO_ID} .kfc-info-title * {
        margin: 0 !important;
        padding: 0 !important;
        max-width: 100% !important;
        background: none !important;
      }
      /* Kick gives the title no width of its own (w-0 min-w-full), so the text
         was as narrow as the line under it: a short name cut the title short. */
      #${INFO_ID} .kfc-info-lines > * {
        width: auto !important;
        min-width: 0 !important;
      }
      #${INFO_ID} .kfc-info-title,
      #${INFO_ID} .kfc-info-title * {
        font-size: 19px !important;
        font-weight: 700 !important;
        line-height: 25px !important;
        color: #fff !important;
      }
      /* Kick's short title box cuts the title off after one line; here it has
         room for two. */
      #${INFO_ID} ${STREAM_TITLE_SEL} {
        display: -webkit-box !important;
        -webkit-box-orient: vertical !important;
        -webkit-line-clamp: 2 !important;
        line-clamp: 2 !important;
        width: 100% !important;
        white-space: normal !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }
      /* Kick wraps the button's words in a span, which the rule above reaches. */
      #${INFO_ID} .kfc-info-title :is(button, button *) {
        font-size: 12px !important;
        font-weight: 400 !important;
        color: #a9adb5 !important;
      }
      #${INFO_ID} .kfc-info-meta,
      #${INFO_ID} .kfc-info-meta * {
        font-size: 14px !important;
        font-weight: 500 !important;
        line-height: 22px !important;
        color: #fff !important;
        text-shadow: inherit;
      }
      #${INFO_ID} .kfc-info-name,
      #${INFO_ID} .kfc-info-name * {
        font-weight: 600 !important;
      }
      #${INFO_ID} .kfc-info-meta svg {
        width: 14px !important;
        height: 14px !important;
      }
      #${INFO_ID} .kfc-info-meta > * {
        flex: 0 1 auto !important;
        width: auto !important;
        /* Kick gives the name a whole line of its own. */
        min-width: 0 !important;
      }
      #${INFO_ID} .kfc-info-name button {
        gap: 5px !important;
      }
      /* The category, tags and followers, as the numbers are: a green icon and
         the words, without the pill Kick draws around a tag. */
      #${INFO_ID} .kfc-info-meta .kfc-info-iconed {
        display: flex !important;
        align-items: center !important;
        gap: 5px !important;
        min-width: 0 !important;
        max-width: 100% !important;
        height: auto !important;
        min-height: 0 !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        background: none !important;
        box-shadow: none !important;
      }
      #${INFO_ID} .kfc-info-meta .kfc-info-iconed :is(svg, svg *) {
        color: #22c55e !important;
      }
      #${INFO_ID} .kfc-info-meta .kfc-info-iconed svg {
        flex: none !important;
        width: 16px !important;
        height: 16px !important;
      }
      #${INFO_ID} .kfc-info-meta .kfc-info-words {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* What is left of the rank label's box once the label has moved to the
         numbers would fill the line. */
      #${INFO_ID} .kfc-info-name > :empty {
        display: none !important;
      }
      #${INFO_ID} .kfc-info-avatar {
        grid-area: 1 / 1 / 3 / 2;
        margin-inline-end: 14px !important;
      }
      #${INFO_ID} .kfc-info-avatar :is([data-testid="channel-avatar"], img) {
        width: 52px !important;
        height: 52px !important;
      }
      /* A plain round picture: no ring, and no room kept for one. Kick draws
         it on the picture in its new design, on a box round it in the old. */
      #${INFO_ID} .kfc-info-avatar,
      #${INFO_ID} .kfc-info-avatar * {
        border: 0 !important;
        box-shadow: none !important;
      }
      #${INFO_ID} .kfc-info-avatar [data-slot="avatar"] {
        padding: 0 !important;
      }
      #${INFO_ID} .kfc-info-stats > *,
      #${INFO_ID} .kfc-info-rank button {
        display: flex !important;
        align-items: center !important;
        gap: 5px !important;
        width: auto !important;
        height: auto !important;
        max-width: none !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        background: none !important;
        overflow: visible !important;
      }
      #${INFO_ID} .kfc-info-stats > *,
      #${INFO_ID} .kfc-info-stats > * :not(.text-transparent, svg, svg *) {
        color: #fff !important;
      }
      #${INFO_ID} .kfc-info-stats > *,
      #${INFO_ID} .kfc-info-stats > * * {
        font-size: 14px !important;
        font-weight: 500 !important;
        line-height: 22px !important;
        text-shadow: inherit;
      }
      #${INFO_ID} .kfc-info-stats > * svg {
        flex: none !important;
        width: 16px !important;
        height: 16px !important;
        color: #22c55e !important;
      }
      /* The icon says what the number is, so only the number shows. The words
         stay for screen readers. Kick's count is [icon] [[digits] " watching"],
         and its digits roll, so nothing in them is rebuilt. */
      #${INFO_ID} .kfc-info-rank :is(img, [title]) {
        position: absolute !important;
        width: 1px !important;
        height: 1px !important;
        overflow: hidden !important;
        clip-path: inset(50%) !important;
      }
      #${INFO_ID} .kfc-info-stats > :is(${VIEWER_CHIP_SEL}, .kfc-info-viewer-inline) > span {
        display: flex !important;
        align-items: center !important;
        gap: 0 !important;
        font-size: 0 !important;
      }
      #${INFO_ID} .kfc-info-stats .kfc-info-hushed {
        font-size: 0 !important;
      }
      /* Kick's buttons are wide: in the bar they left no room for the title, so
         they go in a row of their own beside it, away from the edge. */
      #${INFO_ID} .kfc-info-actions {
        position: absolute !important;
        top: calc(100% + 14px);
        left: 0;
        display: flex !important;
        width: max-content !important;
        max-width: none !important;
        flex-direction: row !important;
        align-items: center !important;
        gap: .5rem !important;
        margin: 0 !important;
      }
      #${INFO_ID}.kfc-info-right .kfc-info-actions {
        left: auto;
        right: 0;
      }
      #${INFO_ID}.kfc-info-bottom .kfc-info-actions {
        top: auto;
        bottom: calc(100% + 14px);
      }
      /* Only the buttons are on: no bar to put them beside. */
      #${INFO_ID}.kfc-info-buttons:not(.kfc-info-soft) {
        padding: 0;
        background: none;
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
        box-shadow: none;
      }
      #${INFO_ID}.kfc-info-buttons .kfc-info-actions {
        position: static !important;
      }
      #${INFO_ID} .kfc-info-actions > * {
        align-self: auto !important;
      }
      /* Per-part visibility from the settings. Set on the wrapper, which
         survives the reclone that replaces what is in it. */
      #${INFO_ID}.kfc-info-no-actions .kfc-info-actions,
      #${INFO_ID}.kfc-info-no-tags .kfc-info-tag,
      #${INFO_ID}.kfc-info-no-avatar .kfc-info-avatar,
      #${INFO_ID}.kfc-info-no-name .kfc-info-name,
      #${INFO_ID}.kfc-info-no-rank .kfc-info-rank,
      #${INFO_ID}.kfc-info-no-uptime .kfc-info-uptime,
      #${INFO_ID}.kfc-info-no-followers .kfc-info-followers,
      #${INFO_ID}.kfc-info-no-viewers :is(${VIEWER_CHIP_SEL}, .kfc-info-viewer-inline),
      #${INFO_ID}.kfc-info-no-title .kfc-info-title,
      #${INFO_ID}.kfc-info-no-category .kfc-info-category {
        display: none !important;
      }
    `;
    document.head.appendChild(style);
  };

  let savedChatParent = null;
  let savedChatNextSibling = null;
  let chatSlot = null;
  let videoRoots = [];
  let videoOverlays = [];
  let videoStrips = [];
  let videoFrames = [];
  let markedVideos = [];
  let videoRootHost = null;
  let videoRootObserver = null;
  let infoOverlay = null;
  let infoOverlaySource = null;
  let infoOverlayObserver = null;
  let infoViewerSource = null;
  let infoViewerObserver = null;
  let infoOverlayPending = false;
  let infoViewerAttrSyncPending = false;
  let active = false;
  let suppressObserver = false;
  // Timestamp guarded by RECONCILE_GUARD_MS in dataChatObserver: a `data-chat`
  // flip back to "false" within this window after enableSideChat is treated
  // as Kick's React reconciler reverting our optimistic write (rather than a
  // real user "hide chat" action), and we re-assert "true" instead of tearing
  // down. Falls back from the primary fix (clicking Kick's own chat-toggle
  // button to sync React state) when that button isn't findable.
  let enableSyncUntil = 0;
  let videoEl = null;
  let enabledAt = 0;
  let fullscreenVideoEl = null;
  let onVideoLoaded = null;
  let onVideoBuffering = null;
  let onVideoStateChange = null;
  let videoSwapObserver = null;
  // Watches the chat slot for Kick's chat error boundary fallback ("We are
  // sorry, but something went wrong"). When it latches, Kick won't reset it
  // on its own; we tear down the side layout so the user can re-dock without
  // a full page reload. See [[chat-error-recovery]].
  let chatErrorObserver = null;
  let chatErrorCheckScheduled = 0;
  let chatErrorRecovering = false;
  // Set true synchronously by triggers we know cause Kick to reload the player
  // (seekbar, go-to-live). The old <video> element can briefly
  // still report readyState=4 in the gap between our teardown and Kick wiping
  // the element, which would otherwise let updateBtnLabel re-enable the Chat
  // button. With the flag set, the button stays disabled until the monitor's
  // canplay/loadeddata handler clears it. The monitor's loadstart/emptied
  // handler raises the flag too, so reloads we *didn't* trigger ourselves
  // (e.g. a backend-driven re-mount) are also covered as soon as the video
  // fires the corresponding event.
  let videoReloading = false;
  // Grace delay (ms) between the video firing canplay/loadeddata and the Chat
  // button becoming clickable again. canplay can fire while React is still
  // mid-commit on Kick's player tree, and a click that lands in that window
  // can still trip the 404. The delay gives the reconciler time to settle.
  const VIDEO_READY_GRACE_MS = 750;
  let videoReadyTimer = 0;
  const clearVideoReadyTimer = () => {
    if (videoReadyTimer) {
      clearTimeout(videoReadyTimer);
      videoReadyTimer = 0;
    }
  };
  // Safety net for the capture-phase handlers: when we mark videoReloading on a
  // user click that *should* re-mount the player (seekbar, go-live),
  // we still need to recover if Kick decides not to reload. Without this, the flag stays
  // true, the grace timer never starts, and the button is stuck disabled until
  // fullscreen is exited.
  const RELOAD_SAFETY_MS = 5000;
  let reloadSafetyTimer = 0;
  const clearReloadSafetyTimer = () => {
    if (reloadSafetyTimer) {
      clearTimeout(reloadSafetyTimer);
      reloadSafetyTimer = 0;
    }
  };

  // Pending-enable state: when the user clicks Chat while the video is still
  // loading (readyState < 2), we defer the layout change until the video reaches
  // a stable state. Changing the fullscreen DOM mid-load can trip React's
  // reconciler (Kick is re-mounting parts of the player tree right then) and
  // end with a 404.
  let pendingVideoEl = null;
  let pendingOnReady = null;
  let pendingTimeoutId = 0;
  const clearPendingEnable = () => {
    if (pendingVideoEl && pendingOnReady) {
      pendingVideoEl.removeEventListener('loadeddata', pendingOnReady);
      pendingVideoEl.removeEventListener('canplay', pendingOnReady);
    }
    if (pendingTimeoutId) clearTimeout(pendingTimeoutId);
    pendingVideoEl = null;
    pendingOnReady = null;
    pendingTimeoutId = 0;
  };
  // The deferred enable's own retry runs on loadeddata / canplay, and during a
  // reload those come before the grace delay has cleared videoReloading: the
  // retry defers again and no further event follows. So the grace callback
  // runs this once it has cleared the flag, the first moment a Chat click
  // would be let through.
  const retryPendingEnable = (fs) => {
    if (!pendingVideoEl) return;
    clearPendingEnable();
    if (active) return;
    try {
      enableSideChat(fs);
    } catch (err) {
      log('deferred enable failed:', err);
    }
  };

  // Not every <video> in the fullscreen element is the stream. A chatter's user
  // card (`#user-identity`, opened by clicking a name in chat) plays a looping
  // tier animation (static.kick.com/tier/animation/level-NN.webm) for
  // higher-tier subs, and the chat can hold video emotes. Treating either as
  // the player made the card a player layer: it was stretched over the whole
  // video area. Every "find the video" lookup goes through these.
  const NON_PLAYER_VIDEO_HOST_SEL = `#user-identity, .kfc-chat-slot, #${THREAD_ID}`;
  const isPlayerVideo = (video) =>
    video instanceof Element && !video.closest(NON_PLAYER_VIDEO_HOST_SEL);
  const queryPlayerVideo = (root) => {
    if (!root?.querySelectorAll) return null;
    for (const video of root.querySelectorAll('video')) {
      if (isPlayerVideo(video)) return video;
    }
    return null;
  };
  // Kick's box around the stream and its controls. Without a selector that
  // matches, it is the biggest player video's outermost ancestor that is still
  // no bigger than the video itself.
  const PLAYER_BOX_SEL = '#injected-channel-player, [data-testid="player"]';
  const findPlayerBox = () => {
    const known = document.querySelector(PLAYER_BOX_SEL);
    if (known) return known;
    const areaOf = (el) => {
      const rect = el.getBoundingClientRect();
      return rect.width * rect.height;
    };
    let video = null;
    let area = 0;
    for (const el of document.querySelectorAll('video')) {
      const size = isPlayerVideo(el) ? areaOf(el) : 0;
      if (size > area) { video = el; area = size; }
    }
    let box = video;
    while (box?.parentElement && box.parentElement !== document.body && areaOf(box.parentElement) <= area * 1.05) {
      box = box.parentElement;
    }
    return box;
  };
  const holdsPlayerVideo = (el) =>
    el?.matches?.('video') ? isPlayerVideo(el) : !!queryPlayerVideo(el);

  // Kick's portaled popups. In fullscreen they render inside the fullscreen
  // element — a dialog's backdrop as a full-coverage child of it — and are
  // not player layers: marking one would shrink it beside the chat.
  // `#user-identity` is the chatter card: no dialog role, so it is named.
  const KICK_POPUP_SEL =
    '[data-fullscreen-portal-owner], [data-radix-popper-content-wrapper], [data-radix-focus-guard], [role="dialog"], [role="alertdialog"], [role="menu"], #user-identity';
  const isKickPopup = (el) => {
    const popup = el instanceof Element && el.closest(KICK_POPUP_SEL);
    // A match that holds the stream is a page-level wrapper around the
    // player, not a popup — otherwise every click on the video would count
    // as one. Only the stream counts: the user card holds a video of its own.
    return !!popup && !queryPlayerVideo(popup);
  };

  // Buttons, menus and notices that any of the kick-* scripts put in the player.
  const FAMILY_NODE_SEL = `[${FAMILY_SLOT_ATTR}], [data-kick-family-menu], [${FAMILY_NOTICES_ATTR}]`;
  const isKfcOwnedChild = (el) =>
    el === chatSlot ||
    el.matches(FAMILY_NODE_SEL) ||
    el.id === THREAD_ID ||
    el.classList?.contains('kfc-chat-slot');

  const coversFullscreen = (el) => {
    const rect = el.getBoundingClientRect();
    // While side chat is open the player layers are shrunk to the left of the
    // chat, so measure "covers the player" against the available video width
    // (viewport minus chat), not the full viewport. Otherwise a wide chat can
    // push a marked controls layer below the 70%-of-viewport threshold; the
    // next re-mark pass then drops its marker, it loses the translateZ(0)
    // containing block, and Kick's position:fixed timeline escapes across the
    // chat panel. In overlay mode the video keeps full width, so the basis is
    // the full viewport regardless.
    const basisWidth =
      active && !overlayMode ? Math.max(1, window.innerWidth - chatWidth) : window.innerWidth;
    return (
      rect.width >= basisWidth * 0.7 &&
      rect.height >= window.innerHeight * 0.7
    );
  };

  const looksLikePlayerControls = (el) =>
    !!el.querySelector?.(
      'button, [role="button"], [role="slider"], [class*="group/seekbar"], [class*="seekbar"]'
    );

  // Mark direct children of fsEl that are likely to be player layers. The video
  // owner is always marked, even before it has measured. Other large layers are
  // only marked when they contain controls, which avoids turning Kick's transient
  // loading/blur overlays into transformed hit targets above the timeline.
  const looksLikeFullscreenLayer = (el) => {
    if (holdsPlayerVideo(el)) return true;
    return coversFullscreen(el) && looksLikePlayerControls(el);
  };

  // Rewriting a marker that is already there is not free: the browser
  // re-matches every [data-kfc-video-*] rule against the element and the
  // player under it. The re-mark passes run on every player mutation, so they
  // only write what is missing.
  const setMarker = (el, attr) => {
    if (!el.hasAttribute(attr)) el.setAttribute(attr, '');
  };

  const refreshVideoRoots = (fsEl) => {
    if (!fsEl) return;
    const roots = Array.from(fsEl.children).filter(
      (child) =>
        child instanceof Element &&
        !isKfcOwnedChild(child) &&
        !isKickPopup(child) &&
        looksLikeFullscreenLayer(child)
    );
    const nextRoots = new Set(roots);
    videoRoots.forEach((root) => {
      if (!nextRoots.has(root)) root.removeAttribute(VIDEO_ROOT_ATTR);
    });
    roots.forEach((root) => setMarker(root, VIDEO_ROOT_ATTR));
    videoRoots = roots;
    refreshVideoOverlays(fsEl, nextRoots);
    refreshVideoFrames(roots);
  };

  // The large layers `looksLikeFullscreenLayer` deliberately leaves unmarked:
  // Kick's transient loading / blur overlays, which carry no controls (that is
  // the test) and so must not get the full player-layer treatment — 0.9.7 gave
  // it to them and they became transformed hit targets sitting above the
  // timeline. They still need *sizing*, though: left alone they keep the whole
  // viewport's width while the player has been shrunk to the left of the chat,
  // so the buffering spinner they centre lands at the centre of the screen
  // rather than the centre of the video. They get width and the docked-left
  // shift, and nothing else — no height, no overflow clipping, no restacking.
  const refreshVideoOverlays = (fsEl, roots) => {
    const overlays = Array.from(fsEl.children).filter(
      (child) =>
        child instanceof Element &&
        !roots.has(child) &&
        !isKfcOwnedNode(child) &&
        !isKfcOwnedChild(child) &&
        !isKickPopup(child) &&
        !isRaisedLayer(child) &&
        coversFullscreen(child)
    );
    const nextOverlays = new Set(overlays);
    videoOverlays.forEach((overlay) => {
      if (!nextOverlays.has(overlay)) overlay.removeAttribute(VIDEO_OVERLAY_ATTR);
    });
    overlays.forEach((overlay) => setMarker(overlay, VIDEO_OVERLAY_ATTR));
    videoOverlays = overlays;
    refreshVideoStrips(fsEl, roots, nextOverlays);
  };

  // A positioned layer with its own z-index (Kick's transparent "Visit
  // advertiser" button, z-player, during an ad) paints over the chat slot,
  // which has none: the overlay rule's transform only makes it a stacking
  // context at that same z-index. It is sized as a strip instead, which also
  // keeps it out from under the floating chat in overlay mode.
  const isRaisedLayer = (el) => {
    const style = getComputedStyle(el);
    return (
      (style.position === 'absolute' || style.position === 'fixed') && style.zIndex !== 'auto'
    );
  };

  // The wide layers neither test above catches (Kick's ad progress bar,
  // ad-label wrapper and ad click button; see the [data-kfc-video-strip]
  // rule). Measured against the area beside the chat in both modes, so a
  // strip already narrowed to it stays marked. A static wrapper with no box
  // of its own is measured by its positioned children, which are what anchor
  // to fsEl: fsEl is sometimes a flex row, and there the wrapper is a 0px-wide
  // item.
  const spansVideoWidth = (el) => {
    const basisWidth = active ? Math.max(1, window.innerWidth - chatWidth) : window.innerWidth;
    const rect = el.getBoundingClientRect();
    if (rect.width >= basisWidth * 0.7) return true;
    if ((rect.width && rect.height) || getComputedStyle(el).position !== 'static') return false;
    let left = Infinity;
    let right = -Infinity;
    for (const child of el.children) {
      const position = getComputedStyle(child).position;
      if (position !== 'absolute' && position !== 'fixed') continue;
      const box = child.getBoundingClientRect();
      if (!box.width && !box.height) continue;
      left = Math.min(left, box.left);
      right = Math.max(right, box.right);
    }
    return right - left >= basisWidth * 0.7;
  };

  const refreshVideoStrips = (fsEl, roots, overlays) => {
    const strips = Array.from(fsEl.children).filter(
      (child) =>
        child instanceof Element &&
        !roots.has(child) &&
        !overlays.has(child) &&
        !isKfcOwnedNode(child) &&
        !isKfcOwnedChild(child) &&
        !isKickPopup(child) &&
        getComputedStyle(child).display !== 'contents' &&
        spansVideoWidth(child)
    );
    const nextStrips = new Set(strips);
    videoStrips.forEach((strip) => {
      if (!nextStrips.has(strip)) strip.removeAttribute(VIDEO_STRIP_ATTR);
    });
    strips.forEach((strip) => {
      if (strip.hasAttribute(VIDEO_STRIP_ATTR)) return;
      const position = getComputedStyle(strip).position;
      strip.setAttribute(VIDEO_STRIP_ATTR, position === 'static' ? 'static' : '');
    });
    videoStrips = strips;
  };

  const refreshVideoFrames = (roots) => {
    const frames = [];
    const videos = [];
    roots.forEach((root) => {
      if (root.matches?.('video')) videos.push(root);
      root.querySelectorAll?.('video').forEach((video) => {
        if (!isPlayerVideo(video)) return;
        videos.push(video);
        let node = video.parentElement;
        while (node && node !== root) {
          if (node instanceof Element) frames.push(node);
          node = node.parentElement;
        }
      });
    });
    const nextFrames = new Set(frames);
    videoFrames.forEach((frame) => {
      if (!nextFrames.has(frame)) frame.removeAttribute(VIDEO_FRAME_ATTR);
    });
    nextFrames.forEach((frame) => setMarker(frame, VIDEO_FRAME_ATTR));
    videoFrames = Array.from(nextFrames);

    const nextVideos = new Set(videos);
    markedVideos.forEach((video) => {
      if (!nextVideos.has(video)) video.removeAttribute(VIDEO_EL_ATTR);
    });
    nextVideos.forEach((video) => setMarker(video, VIDEO_EL_ATTR));
    markedVideos = Array.from(nextVideos);
  };

  const clearVideoRoots = () => {
    videoRoots.forEach((root) => root.removeAttribute(VIDEO_ROOT_ATTR));
    videoRoots = [];
    videoOverlays.forEach((overlay) => overlay.removeAttribute(VIDEO_OVERLAY_ATTR));
    videoOverlays = [];
    videoStrips.forEach((strip) => strip.removeAttribute(VIDEO_STRIP_ATTR));
    videoStrips = [];
    videoFrames.forEach((frame) => frame.removeAttribute(VIDEO_FRAME_ATTR));
    videoFrames = [];
    markedVideos.forEach((video) => video.removeAttribute(VIDEO_EL_ATTR));
    markedVideos = [];
  };

  const stopVideoRootObserver = () => {
    if (videoRootObserver) {
      videoRootObserver.disconnect();
      videoRootObserver = null;
    }
    clearVideoRoots();
    videoRootHost = null;
  };

  const startVideoRootObserver = (fsEl) => {
    stopVideoRootObserver();
    videoRootHost = fsEl;
    // Re-mark on subsequent frames — when fsEl was just made fullscreen the
    // children haven't necessarily measured to their final size yet, so a
    // single sync call can miss them.
    const isPlayerMutation = (mutation) => {
      const target = mutation.target;
      return target instanceof Node && !chatSlot?.contains(target);
    };
    // One follow-up frame and one 150ms timer at a time, however many
    // mutations arrive. A hidden tab runs no frames, so one frame per mutation
    // would pile up while the tab stays hidden (a live player mutates every
    // second or so) and all run at once on return. The timer restarts on each
    // mutation, so it still lands 150ms after the last one.
    let followUpFrame = 0;
    let followUpTimer = 0;
    const refreshSoon = (mutations = []) => {
      if (mutations.length && !mutations.some(isPlayerMutation)) return;
      if (!active || videoRootHost !== fsEl) return;
      refreshVideoRoots(fsEl);
      if (!followUpFrame) {
        followUpFrame = requestAnimationFrame(() => {
          followUpFrame = 0;
          if (active && videoRootHost === fsEl) refreshVideoRoots(fsEl);
        });
      }
      clearTimeout(followUpTimer);
      followUpTimer = setTimeout(() => {
        followUpTimer = 0;
        if (active && videoRootHost === fsEl) refreshVideoRoots(fsEl);
      }, 150);
    };
    videoRootObserver = new MutationObserver(refreshSoon);
    videoRootObserver.observe(fsEl, { childList: true, subtree: true });
    refreshSoon();
  };

  // When the user changes stream quality (or anything else that causes Kick to reload
  // the player), Kick's React reconciliation conflicts with our layout and can
  // navigate the page to a 404 error. Tearing the layout down at the first sign of
  // a reload prevents the conflict.
  const teardownIfActive = (reason) => {
    if (!active) return;
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fs) return;
    log('teardown triggered by', reason);
    disableSideChat(fs);
  };
  // A quality change swaps the picture in the same player, so the chat stays. A
  // browser where it reloads the player instead loses the chat to the two
  // handlers below; it comes back once the new picture is ready.
  const QUALITY_RELOAD_MS = 10000;
  let qualityPickedAt = 0;
  let reopenAfterQuality = false;
  const teardownForReload = (reason) => {
    const picked = active && Date.now() - qualityPickedAt < QUALITY_RELOAD_MS;
    teardownIfActive(reason);
    if (picked) reopenAfterQuality = true;
  };
  const reopenChat = (fs) => {
    if (!reopenAfterQuality) return;
    reopenAfterQuality = false;
    if (active) return;
    log('the quality change reloaded the player; opening the side chat again');
    enableSideChat(fs);
  };
  const onVideoEmptied = () => teardownForReload('video emptied');
  const onVideoLoadStart = () => {
    // Ignore the initial load that happens right after we attach the listener.
    if (Date.now() - enabledAt < 1500) return;
    teardownForReload('video loadstart');
  };
  const onPopState = () => teardownIfActive('popstate');
  window.addEventListener('popstate', onPopState);

  // Reloading the video element (via emptied/loadstart) can be too late: React's
  // reconciler may already be mid-commit, and Kick's error boundary can navigate
  // to its 404 page before our async handlers fire. Catch the user's click on
  // actions that re-mount the player (seeking a live stream) in the capture
  // phase and tear down synchronously, so the DOM is back in Kick's expected
  // shape before its onClick runs.
  const QUALITY_OPTION_RE = /^(?:auto|source|original|\d{2,4}p(?:\d{2})?(?:\s*60)?)$/i;
  // Quality items in Kick's popover are plain divs without a button/role, so closest()
  // on tag/role selectors misses them. Walk up a few levels checking textContent.
  const isQualityOptionClick = (target) => {
    // Kick's menu opens on a **Quality** entry that shows the current rung
    // ("480p"). It only opens the list; the rungs themselves are radio items.
    if (target.closest('[role="menuitem"]')) return null;
    let node = target;
    for (let i = 0; i < 4 && node && node !== document.body; i++) {
      const text = (node.textContent || '').trim();
      if (text && text.length <= 16 && QUALITY_OPTION_RE.test(text)) return text;
      node = node.parentElement;
    }
    return null;
  };
  // The seekbar uses Tailwind's group/seekbar class.
  const isSeekbarClick = (target) =>
    !!target.closest('[class*="group/seekbar"], [class*="seekbar"]');
  // Only a live stream's seekbar re-mounts the player (the live → DVR switch).
  // On a VOD (/<channel>/videos/<id>) or a clip (/<channel>/clips/<id>) it
  // seeks the same <video> in place, with no loadstart or emptied and the
  // player tree left standing, so tearing the chat down there only closed it
  // on every scrub. A reload that does happen is still caught by loadstart.
  const isRecordingPage = () => /^\/[^/]+\/(?:videos|clips)\/[^/]+/.test(location.pathname);
  // "Go to live" / "Jump to live" — exiting DVR mode also re-mounts the player.
  // Kick translates the label ("Přejít na LIVE" in Czech, "Zum Live" in
  // German), so the English pattern only catches English. The language-free
  // match (0.29.2) is the button's shape, from Kick's player code
  // (MainPlayerControls.Status): a plain button in the player whose children
  // are exactly an icon and one text span, with no aria-label of its own and
  // outside any menu or dialog. At the live edge the same button reads
  // "LIVE" — an untranslated literal — and clicking it reloads nothing, so
  // that text is left out. Kick's other player buttons are icon buttons with
  // an aria-label, and its menus' items sit inside role="menu".
  const GO_LIVE_RE = /^(?:go\s*to\s*live|jump\s*to\s*live|back\s*to\s*live|skip\s*to\s*live|go\s*live)$/i;
  const LIVE_STATUS_MENU_SELECTOR =
    '[role="menu"], [role="menuitem"], [role="menuitemradio"], [role="dialog"], [role="listbox"], [role="radiogroup"]';
  const liveStatusText = (btn) => {
    if (!btn || btn.getAttribute('aria-label')) return null;
    const kids = btn.children;
    if (!kids || kids.length !== 2) return null;
    if (String(kids[0].tagName).toLowerCase() !== 'svg') return null;
    if (String(kids[1].tagName).toLowerCase() !== 'span') return null;
    const text = (kids[1].textContent || '').trim();
    if (!text || text.length > 24 || text === 'LIVE') return null;
    if (btn.closest(LIVE_STATUS_MENU_SELECTOR)) return null;
    return text;
  };
  const isGoLiveClick = (target) => {
    let node = target;
    for (let i = 0; i < 4 && node && node !== document.body; i++) {
      const text = (node.textContent || '').trim();
      if (text && text.length <= 24 && GO_LIVE_RE.test(text)) return text;
      node = node.parentElement;
    }
    const btn = target.closest('button');
    const player = findPlayerBox();
    if (!btn || !player?.contains(btn)) return null;
    // Kick's chat pill is an icon and a word too; it is a chat toggle,
    // handled as one, never a reload.
    if (looksLikeChatToggleBtn(btn)) return null;
    return liveStatusText(btn);
  };
  // Raise videoReloading synchronously on known reload triggers so the Chat
  // button disables before the user can click it. When side chat is active we
  // also tear down preemptively to avoid the reconciler collision; when it is
  // not, we just flip the flag so the button reflects the impending reload.
  const markReloadAndMaybeTeardown = (fs, reason) => {
    videoReloading = true;
    clearReloadSafetyTimer();
    reloadSafetyTimer = setTimeout(() => {
      reloadSafetyTimer = 0;
      // No loadstart/emptied fired — the click didn't actually reload the
      // player (likely a no-op click on the already-selected quality). Release
      // the flag so the Chat button isn't stuck disabled.
      if (videoReloading) {
        log(reason, 'safety timeout, releasing videoReloading');
        videoReloading = false;
        updateBtnLabel();
      }
    }, RELOAD_SAFETY_MS);
    if (active) {
      log(reason, 'detected, tearing down preemptively');
      disableSideChat(fs);
    } else {
      log(reason, 'detected, disabling Chat button until reload completes');
      updateBtnLabel();
    }
  };
  // Nothing inside our own UI re-mounts the player, and the text tests above
  // are loose enough to match plenty there: Kick puts each chat message's text
  // straight into its own <span>, so clicking a message that just says "1080p",
  // "source" or "go live" read as a quality / go-live click and tore the side
  // chat down; and kick-quality-saver's menu has
  // rows labelled exactly "Auto" / "1080p60". A real quality change from that
  // menu is still caught — it is applied by clicking Kick's own menu items.
  const onDocClickCapture = (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fs) return;
    if (isKfcOwnedNode(target)) return;
    if (isChatterText(target)) return;
    const quality = isQualityOptionClick(target);
    if (quality) {
      qualityPickedAt = Date.now();
      log('quality picked:', quality);
      return;
    }
    if (isSeekbarClick(target)) {
      if (isRecordingPage()) return;
      return markReloadAndMaybeTeardown(fs, 'seekbar click');
    }
    const goLive = isGoLiveClick(target);
    if (goLive) return markReloadAndMaybeTeardown(fs, `go-to-live click (${goLive})`);
  };
  document.addEventListener('click', onDocClickCapture, true);
  // Seeking via keyboard (arrow keys) or pointerdown on the seekbar also re-mounts
  // the player tree without going through a click event. Cover those too.
  const onDocPointerDownCapture = (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    if (!isSeekbarClick(target) || isRecordingPage()) return;
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fs) return;
    if (isKfcOwnedNode(target)) return;
    markReloadAndMaybeTeardown(fs, 'seekbar pointerdown');
  };
  document.addEventListener('pointerdown', onDocPointerDownCapture, true);

  // When chat starts hidden (data-chat="false") and the user enables our side layout,
  // Kick's internal "is chat shown" state is out of sync with the DOM. The next click
  // on Kick's "Hide chat" button toggles Kick's state from hidden→shown — so data-chat
  // doesn't change to "false" and the MutationObserver doesn't fire. Catch the click
  // directly so one click always tears down, regardless of Kick's internal state.
  // Also match "Show chat": in the out-of-sync case Kick still labels its toggle
  // "Show chat" (because it thinks chat is hidden) even though our slot is visible,
  // so the first click on what the user sees as a close button is on "Show chat".
  // Listen at document level (capture) rather than on chatSlot, because when
  // Kick's React thinks chat is hidden it renders the toggle as a floating
  // button OUTSIDE the chat panel (and therefore outside our slot). That used
  // to require two clicks — the first to flip Kick's state back to "shown"
  // (no data-chat change → observer doesn't fire), the second to actually
  // close. A document-level capture handler catches the toggle wherever Kick
  // mounts it.
  // Kick's native player gestures — double-click to exit fullscreen, single
  // click to play/pause — are both handled on the `<video>` element, but we set
  // `pointer-events: none` on the marked video while side chat is active so
  // clicks pass through to Kick's controls (introduced in 0.9.7). That blocks
  // both. Provide our own while the side chat is up, so users keep the gestures
  // they have in the non-side-chat layout.
  //
  // Shared gate for both: the click has to be on the bare player surface. Our
  // own UI, the chat panel, and anything Kick made interactive run their own
  // handlers and must not also pause the stream or tear fullscreen down.
  // Anything of ours that lives inside the fullscreen element. `isKfcOwnedChild`
  // answers the same question for *direct children* of fsEl; this one answers it
  // for a node at any depth, which is what a hit test or a DOM search needs.
  const KFC_OWN_UI_SEL = `${FAMILY_NODE_SEL}, #${INFO_ID}, #${RESIZE_ID}, #${THREAD_ID}`;
  const isKfcOwnedNode = (el) =>
    el instanceof Element &&
    (!!el.closest(KFC_OWN_UI_SEL) || !!(chatSlot && (el === chatSlot || chatSlot.contains(el))));
  const isVideoSurfaceTarget = (target) => {
    if (!(target instanceof Element)) return false;
    // Inside the chat slot is text selection / message UI; likewise our own
    // buttons, menu, notices, stream info and divider.
    if (isKfcOwnedNode(target)) return false;
    // Kick's own menus, dialogs and tooltips, which in fullscreen render inside
    // the fullscreen element — a click on a menu's text is not a click on the
    // video, and a double-click there must not exit fullscreen.
    if (isKickPopup(target)) return false;
    // Kick's own controls (timeline scrub, setting buttons, menu items, links).
    if (
      target.closest('button, [role="button"], [role="slider"], a, input, textarea, select, [contenteditable]')
    ) return false;
    // The seekbar re-mounts the player; onDocClickCapture owns that path.
    if (isSeekbarClick(target)) return false;
    return true;
  };
  const isVideoSurfaceClick = (e) => isVideoSurfaceTarget(e.target);
  const findPlayerVideo = () =>
    markedVideos.find((video) => video.isConnected) ||
    (videoEl?.isConnected ? videoEl : null) ||
    null;
  // **Clicking the video only ever resumes it — it never pauses it.** Kick's own
  // handler toggles, but a click that pauses is the one nobody means: it is what
  // a mis-aimed click on the player, or the click that re-activates the window,
  // turns into. So a click while the stream is playing is deliberately inert.
  const canResumeByClick = () => {
    const video = findPlayerVideo();
    return !!video && video.paused;
  };
  // The cursor has to say the same thing the click does — including saying
  // nothing when the click would do nothing, so the pointer hand appears only
  // while a click would actually resume playback. Kick's own `cursor: pointer`
  // is on the <video>, which never gets hit while it is click-through, and the
  // CSS fallback on the marked video layers only covers the hit landing on one
  // of *those* (Kick stacks its own full-size layers over the video, and any of
  // them may carry an explicit cursor that beats an inherited one). So drive it
  // from the same two conditions the click uses. One inline property on one
  // element at a time, removed as soon as it stops applying (and on teardown),
  // so nothing of Kick's is left rewritten.
  let hoverTarget = null;
  let cursorTarget = null;
  const clearSurfaceCursor = () => {
    if (!cursorTarget) return;
    cursorTarget.style.removeProperty('cursor');
    cursorTarget = null;
  };
  // Teardown: drop the remembered hover as well, so a detached node isn't held
  // and the next fullscreen session starts from nothing.
  const resetSurfaceCursor = () => {
    clearSurfaceCursor();
    hoverTarget = null;
  };
  // Re-evaluated on pointer movement *and* on play/pause, since the answer
  // changes with playback state while the pointer sits still.
  const refreshSurfaceCursor = () => {
    const next =
      active && hoverTarget && isVideoSurfaceTarget(hoverTarget) && canResumeByClick()
        ? hoverTarget
        : null;
    if (next === cursorTarget) return;
    clearSurfaceCursor();
    if (!next) return;
    cursorTarget = next;
    next.style.setProperty('cursor', 'pointer', 'important');
  };
  const applySurfaceCursor = (target) => {
    hoverTarget = target instanceof Element ? target : null;
    refreshSurfaceCursor();
  };
  // Double-click → exit fullscreen. Same trust rule as onFsClick below: only a
  // real double-click counts, so another script dispatching events at the
  // player can't throw the user out of fullscreen.
  const onFsDblClick = (e) => {
    if (!active) return;
    if (!e.isTrusted) return;
    if (!isVideoSurfaceClick(e)) return;
    log('double-click on video area, exiting fullscreen');
    if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  };
  // Click → resume. One-way on purpose (see canResumeByClick): a click on a
  // playing stream does nothing at all, so nothing can pause the stream by
  // accident, and the double-click that exits fullscreen has nothing to undo.
  //
  // Only real pointer clicks count. A script-dispatched click carries
  // detail === 0 (see wireControlButton for the sibling userscript that fires
  // them), and starting playback off another script's synthetic click is
  // exactly the kind of thing 0.21.9 went to lengths to stop.
  const onFsClick = (e) => {
    if (!active) return;
    if (!e.isTrusted || e.detail < 1) return;
    if (!isVideoSurfaceClick(e)) return;
    const video = findPlayerVideo();
    if (!video || !video.paused) return;
    log('click on video area, resuming playback');
    // The gesture is still live (no timer between the click and here), so
    // autoplay policies let this through; a rejection is nothing we can act on
    // either way.
    video.play()?.catch?.(() => {});
  };

  // Anchored, with a real space and a word end: the label has to *be* "hide
  // chat" / "show chat" etc., not merely contain those letters. Kick renders
  // every chat username as a <button>, and the unanchored form matched names
  // like "OpenChatFan" or "xshowchatx" — clicking one tore the side chat down,
  // and findKickShowChatBtn could click one while syncing Kick's state. The \b
  // also keeps "show chatters"-style labels out.
  const CHAT_TOGGLE_RE = /^(?:hide|close|collapse|show|open|expand)\s+chat\b/;
  // Narrower: only the verbs that mean "make chat appear". findKickShowChatBtn
  // clicks what it finds, so it must never land on the *hide* control.
  const SHOW_CHAT_RE = /^(?:show|open|expand)\s+chat\b/;
  // Kick's chat-toggle controls carry no telling label: no aria-label, no
  // title, and at most the bare word "Chat". Recognise them by the SVG path data,
  // taking the first ~12 chars of the arrow path's `d` — distinctive enough
  // that nothing else on the page shares it (verified: exactly one matching
  // path element each), but short enough to survive minor minifier changes.
  //
  // There are TWO separate buttons, not one CSS-flipped button as this code
  // assumed until 0.21.7, and **both are in the DOM in both states** — the
  // inactive one is either 0x0 or parked off-screen, never absent. So a lookup
  // that wants a specific direction cannot just take the first icon match.
  //   • Show chat — floating, over the player, `div.absolute.top-7`.
  //   • Hide chat — in the chat panel's own header, 12px in from its left edge.
  // Kick swapped the hide button to its own mirrored icon at some point, which
  // this only knew the "show" half of; see the 0.21.7 changelog entry for what
  // that broke.
  const KICK_SHOW_CHAT_PATH_SIG = 'M8.79052 14.6146';
  const KICK_HIDE_CHAT_PATH_SIG = 'm22.24 6.74';
  const hasPathSig = (btn, sig) => {
    for (const p of btn.querySelectorAll('path[d]')) {
      if ((p.getAttribute('d') || '').startsWith(sig)) return true;
    }
    return false;
  };
  // Kick has since moved both toggles onto its design-system icons, which name
  // themselves (`data-ds-icon`) — a sturdier signature than path data, which
  // went stale with the redraw and made closing the chat take two clicks again
  // (0.24.3). Hide is the chat header's CollapseRight; Show is now a "Chat"
  // button with MessagesOutline, floating over the player. That icon is
  // generic, so the show button must also sit in the player's own container —
  // findKickShowChatBtn *clicks* what this matches.
  const KICK_HIDE_CHAT_ICON = 'CollapseRight';
  const KICK_SHOW_CHAT_ICON = 'MessagesOutline';
  // The show button also has an id of its own (seen 2026-12-22).
  const KICK_SHOW_CHAT_ID = 'chat-expand-button';
  const hasDsIcon = (btn, name) => !!btn.querySelector(`svg[data-ds-icon="${name}"]`);
  const isKickHideChatBtn = (btn) =>
    hasPathSig(btn, KICK_HIDE_CHAT_PATH_SIG) || hasDsIcon(btn, KICK_HIDE_CHAT_ICON);
  const isKickShowChatBtn = (btn) => {
    if (btn.id === KICK_SHOW_CHAT_ID || hasPathSig(btn, KICK_SHOW_CHAT_PATH_SIG)) return true;
    if (!hasDsIcon(btn, KICK_SHOW_CHAT_ICON) || isKfcOwnedNode(btn)) return false;
    const player = findPlayerBox();
    return !!player?.parentElement?.contains(btn);
  };
  // Either direction — used to spot that the *user* clicked a chat toggle, where
  // which one it was doesn't matter.
  const looksLikeChatToggleBtn = (btn) => isKickShowChatBtn(btn) || isKickHideChatBtn(btn);
  // Best-effort lookup for Kick's own "Show chat" button anywhere on the page.
  // Used during enableSideChat to sync Kick's React state when it thinks chat
  // is hidden (otherwise React reconciles our data-chat="true" back to "false"
  // and the dataChatObserver immediately tears the layout down). Deliberately
  // matches the show direction only: the hide button is present in the DOM at
  // the same time, and clicking that one here would drive Kick's state the
  // wrong way.
  const findKickShowChatBtn = () => {
    const buttons = document.querySelectorAll('button');
    // Pass 1: explicit text/aria/title match — the most reliable signal.
    for (const b of buttons) {
      if (b.closest(FAMILY_NODE_SEL)) continue;
      const text = (b.textContent || '').trim().toLowerCase();
      const aria = (b.getAttribute('aria-label') || '').trim().toLowerCase();
      const title = (b.getAttribute('title') || '').trim().toLowerCase();
      if (
        SHOW_CHAT_RE.test(text) ||
        SHOW_CHAT_RE.test(aria) ||
        SHOW_CHAT_RE.test(title)
      ) return b;
    }
    // Pass 2: icon signature (design-system name, or legacy path data).
    for (const b of buttons) {
      if (b.closest(FAMILY_NODE_SEL)) continue;
      if (isKickShowChatBtn(b)) return b;
    }
    return null;
  };

  const onDocChatToggleClickCapture = (e) => {
    if (!active) return;
    const target = e.target;
    if (!(target instanceof Element)) return;
    const btn = target.closest('button');
    if (!btn) return;
    if (btn.closest(FAMILY_NODE_SEL)) return; // our own button and menu say "chat" too
    const text = (btn.textContent || '').trim().toLowerCase();
    const aria = (btn.getAttribute('aria-label') || '').trim().toLowerCase();
    const title = (btn.getAttribute('title') || '').trim().toLowerCase();
    if (
      !CHAT_TOGGLE_RE.test(text) &&
      !CHAT_TOGGLE_RE.test(aria) &&
      !CHAT_TOGGLE_RE.test(title) &&
      !looksLikeChatToggleBtn(btn)
    ) return;
    log('chat-toggle button clicked, scheduling teardown');
    // Let Kick's own onClick handler run first, then tear down on the next tick.
    setTimeout(() => {
      if (!active) return;
      const fs = document.fullscreenElement || document.webkitFullscreenElement;
      if (fs) disableSideChat(fs);
    }, 0);
  };
  document.addEventListener('click', onDocChatToggleClickCapture, true);

  // ── Chat-width resize ──────────────────────────────────────────────────
  // The chat panel width is a CSS variable (--kfc-chat-width) referenced by
  // both the chat slot and the video-shrink calc. A fixed-position divider
  // handle drives it via pointer drag. Width is persisted (see saveSettings).
  // viewportWidth is a parameter (not always read live) so the per-frame divider
  // drag can pass a value cached at pointerdown: reading window.innerWidth during
  // a move forces a synchronous reflow of Kick's chat subtree that the move just
  // dirtied, which is what makes the chat stutter while dragging.
  // Rounded: a pointer's clientX is fractional on HiDPI screens and at page
  // zooms other than 100%, and a width like 340.5 would miss the 340 preset
  // and show as "340.5px".
  const clampChatWidth = (px, viewportWidth = window.innerWidth) =>
    Math.max(CHAT_WIDTH_MIN, Math.min(Math.round(px), CHAT_WIDTH_MAX, Math.round(viewportWidth * 0.6)));

  const applyChatWidth = () => {
    document.documentElement.style.setProperty('--kfc-chat-width', `${chatWidth}px`);
  };

  const setChatWidth = (px, viewportWidth) => {
    chatWidth = clampChatWidth(px, viewportWidth);
    applyChatWidth();
    scheduleLiveResizeLayout();
    persistSettings();
  };

  const resetSessionSettings = () => {
    chatWidth = parseInt(CHAT_WIDTH, 10);
    chatSide = 'right';
    overlayMode = false;
    infoHidden = false;
    infoBgOpacity = 60;
    for (const [key, , , on] of INFO_PARTS) infoParts[key] = on;
    infoPosition = INFO_POSITIONS[0];
    infoSize = INFO_SIZES[0];
    infoStyle = INFO_STYLES[0];
    overlayOpacity = 55;
    autoHideOverlayChat = true;
    autoHideControls = true;
    openChatAsOverlay = false;
    restoreChatOnFullscreen = true;
    messagesOnly = false;
    idleDelayMs = 4000;
    muteAds = false;
    updateAdMuteWatch();
    applyChatWidth();
    syncControlState();
    onFsMouseMove();
    nudgePlayerResize();
    saveSettings();
  };

  let resizeHandle = null;
  let resizing = false;
  let resizeLayoutFrame = 0;
  let resizePendingClose = false;
  // Divider-drag state. Pointer moves are coalesced to one width update per
  // animation frame (resizeMoveFrame) so a high-polling mouse / high-refresh
  // display can't trigger several full chat relayouts per frame, and the
  // viewport width is snapshotted at pointerdown (resizeViewportWidth) so the
  // per-frame clamp never reads layout mid-drag.
  let resizeMoveFrame = 0;
  let resizePointerX = 0;
  let resizeViewportWidth = 0;
  let resizeStartWidth = 0;

  const scheduleLiveResizeLayout = () => {
    // While the divider is actively dragged the chat width is driven entirely by
    // the --kfc-chat-width CSS variable (rewritten every frame in setChatWidth),
    // which resizes the video box live via CSS (width: calc(100% - chat width),
    // object-fit: contain) with no JS. Re-running the heavy player relayout on
    // every pointermove — refreshVideoRoots plus a synthetic window 'resize'
    // that makes Kick's React player re-measure — is what makes the drag feel
    // laggy, so defer it to pointerup, where nudgePlayerResize() fires the final
    // reflow. Discrete width changes (preset chips, reset) aren't dragging, so
    // they still relayout immediately.
    if (resizing) return;
    if (resizeLayoutFrame) return;
    resizeLayoutFrame = requestAnimationFrame(() => {
      resizeLayoutFrame = 0;
      if (active && videoRootHost) refreshVideoRoots(videoRootHost);
      window.dispatchEvent(new Event('resize'));
    });
  };

  // Apply the latest pointer position to the chat width. Runs at most once per
  // animation frame (scheduled from onResizePointerMove) so the chat subtree
  // reflows once per frame instead of once per raw pointermove.
  const applyResizeFromPointer = () => {
    resizeMoveFrame = 0;
    if (!resizing) return;
    // Width is the pointer's distance from the docked edge: from the right edge
    // of the viewport when docked right, from the left edge when docked left.
    // Use the viewport width snapshotted at pointerdown so this never reads
    // layout (which would force a synchronous reflow of the just-dirtied chat).
    const rawWidth =
      chatSide === 'left' ? resizePointerX : resizeViewportWidth - resizePointerX;
    setChatWidth(rawWidth, resizeViewportWidth);
    // Arm a release-to-close: when the *raw* (pre-clamp) width is pulled well
    // past the minimum, releasing the pointer will tear the side chat down
    // instead of just clamping at min. The slot dims mid-drag so the gesture
    // is visible before commit.
    const armed = rawWidth < CHAT_WIDTH_CLOSE_THRESHOLD;
    if (armed !== resizePendingClose) {
      resizePendingClose = armed;
      if (chatSlot) chatSlot.classList.toggle('kfc-pending-close', armed);
    }
  };

  const onResizePointerMove = (e) => {
    if (!resizing) return;
    resizePointerX = e.clientX;
    if (resizeMoveFrame) return;
    resizeMoveFrame = requestAnimationFrame(applyResizeFromPointer);
  };

  const onResizeDoubleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setChatWidth(parseInt(CHAT_WIDTH, 10));
    nudgePlayerResize();
  };

  const onResizePointerUp = (e) => {
    if (!resizing) return;
    resizing = false;
    if (resizeMoveFrame) {
      cancelAnimationFrame(resizeMoveFrame);
      resizeMoveFrame = 0;
    }
    if (resizeHandle) {
      resizeHandle.classList.remove('kfc-dragging');
      try { resizeHandle.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    if (chatSlot) chatSlot.classList.remove('kfc-pending-close');
    window.removeEventListener('pointermove', onResizePointerMove);
    window.removeEventListener('pointerup', onResizePointerUp);
    window.removeEventListener('pointercancel', onResizePointerUp);
    // pointercancel (e.g. browser stealing the pointer) shouldn't trigger a
    // close — only an actual pointerup release means the user committed.
    const shouldClose = resizePendingClose && e.type !== 'pointercancel';
    resizePendingClose = false;
    if (shouldClose) {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (fsEl && active) {
        log('resize divider released past close threshold; closing side chat');
        // The drag clamped the width to the minimum on its way past it. The
        // gesture means "close", not "make it narrow", so the chat reopens
        // at the width it had before the drag.
        setChatWidth(resizeStartWidth, resizeViewportWidth);
        disableSideChat(fsEl);
        return;
      }
    }
    nudgePlayerResize();
  };

  const onResizePointerDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    resizing = true;
    // Snapshot the viewport width once; it can't change during a fullscreen
    // drag, and reading it per-move would force a synchronous chat reflow.
    resizeViewportWidth = window.innerWidth;
    resizePointerX = e.clientX;
    resizeStartWidth = chatWidth;
    if (resizeHandle) {
      resizeHandle.classList.add('kfc-dragging');
      try { resizeHandle.setPointerCapture(e.pointerId); } catch (_) {}
    }
    window.addEventListener('pointermove', onResizePointerMove);
    window.addEventListener('pointerup', onResizePointerUp);
    window.addEventListener('pointercancel', onResizePointerUp);
  };

  const mountResizeHandle = (fsEl) => {
    removeResizeHandle();
    resizeHandle = document.createElement('div');
    resizeHandle.id = RESIZE_ID;
    resizeHandle.setAttribute('aria-hidden', 'true');
    resizeHandle.addEventListener('pointerdown', onResizePointerDown);
    resizeHandle.addEventListener('dblclick', onResizeDoubleClick);
    fsEl.appendChild(resizeHandle);
  };

  const removeResizeHandle = () => {
    if (resizing) onResizePointerUp({ pointerId: -1 });
    if (resizeHandle) {
      resizeHandle.removeEventListener('pointerdown', onResizePointerDown);
      resizeHandle.removeEventListener('dblclick', onResizeDoubleClick);
      resizeHandle.remove();
      resizeHandle = null;
    }
  };

  // Kick's chat subtree sometimes throws during a later render (websocket
  // reconnect, mod action, pinned-message update) and Kick's own error
  // boundary inside the chat shows "We are sorry, but something went wrong.
  // Please try again later." The boundary doesn't reset on its own, so
  // without intervention the user has to reload the whole page. Once we
  // detect the fallback inside our chat slot we tear the side layout down,
  // which puts the chat node back where Kick expects it and gives the user
  // a Chat button to retry with. We don't try to reset Kick's React state —
  // re-opening side chat may or may not recover depending on whether Kick
  // remounted the subtree, but the user is no longer stuck.
  // The boundary's text is translated with Kick's language (Chatroom
  // .error_fallback: "Něco se pokazilo. Zkus to znovu později." in Czech),
  // so the English text alone missed every crash in another language. The
  // language-free sign (0.29.2): the fallback replaces Kick's whole chat
  // subtree, so #chatroom-messages leaves the slot and doesn't come back.
  // It only counts once the list has been seen in this slot (a chat still
  // loading has none yet) and once it has stayed gone for
  // CHAT_LIST_GONE_MS, so a quick remount (a chatroom switch, a reconnect)
  // never closes the side chat. A real crash is permanent; waiting costs
  // nothing but those seconds.
  // The English text only skips that wait, and only once the list is gone:
  // while the list is in the slot the text is chat, and a message quoting
  // the fallback must not close the side chat for everyone reading it.
  const CHAT_ERROR_RE = /we are sorry,?\s*but something went wrong/i;
  const CHAT_LIST_GONE_MS = 3000;
  let chatListSeen = false;
  let chatListGoneSince = 0;
  let chatListGoneTimer = 0;

  // What the slot shows: null (a working chat, or one still loading),
  // 'pending' (the list just went missing), or why it counts as crashed.
  const chatCrashState = (slot, now) => {
    if (slot.querySelector('#chatroom-messages')) {
      chatListSeen = true;
      chatListGoneSince = 0;
      return null;
    }
    if (CHAT_ERROR_RE.test(slot.textContent || '')) return 'error text';
    if (!chatListSeen) return null;
    if (!chatListGoneSince) chatListGoneSince = now;
    return now - chatListGoneSince >= CHAT_LIST_GONE_MS ? 'message list gone' : 'pending';
  };

  const resetChatCrashState = () => {
    chatListSeen = false;
    chatListGoneSince = 0;
    clearTimeout(chatListGoneTimer);
    chatListGoneTimer = 0;
  };

  const checkChatCrash = (fsEl) => {
    if (chatErrorRecovering || !chatSlot) return;
    const state = chatCrashState(chatSlot, Date.now());
    if (state === 'pending') {
      // The fallback is static, so no mutation may come to re-check it:
      // look again once the wait is over.
      if (!chatListGoneTimer) {
        chatListGoneTimer = setTimeout(() => {
          chatListGoneTimer = 0;
          checkChatCrash(fsEl);
        }, CHAT_LIST_GONE_MS + 50);
      }
      return;
    }
    if (!state) return;
    chatErrorRecovering = true;
    log('Kick chat error boundary detected (' + state + '); tearing down side chat');
    dumpRecentErrors('Kick chat crashed');
    stopChatErrorWatcher();
    disableSideChat(fsEl);
    chatErrorRecovering = false;
    showNotice(uiText().chatErrored, uiText().showChat, () => {
      if (!active) toggleSideChat();
    });
  };

  const startChatErrorWatcher = (fsEl) => {
    if (!chatSlot || chatErrorObserver) return;
    startConsoleErrorCapture();
    resetChatCrashState();
    chatErrorObserver = new MutationObserver(() => {
      // Coalesce a burst of message mutations into one textContent read per
      // frame; on a busy stream we'd otherwise re-scan the slot once per
      // arriving message for no benefit.
      if (chatErrorCheckScheduled || chatErrorRecovering) return;
      chatErrorCheckScheduled = requestAnimationFrame(() => {
        chatErrorCheckScheduled = 0;
        if (chatErrorRecovering || !chatSlot) return;
        refreshChatBar();
        syncChatExtras();
        checkChatCrash(fsEl);
      });
    });
    chatErrorObserver.observe(chatSlot, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  };

  const stopChatErrorWatcher = () => {
    stopConsoleErrorCapture();
    if (chatErrorObserver) {
      chatErrorObserver.disconnect();
      chatErrorObserver = null;
    }
    if (chatErrorCheckScheduled) {
      cancelAnimationFrame(chatErrorCheckScheduled);
      chatErrorCheckScheduled = 0;
    }
    resetChatCrashState();
  };

  // ── Chat action bar fold ─────────────────────────────────────────────
  // Kick's action bar (points, Kicks, drops, gear, the green Chat send
  // button) is folded: points, Kicks and drops go behind one "Show more"
  // button (the gear and Chat stay), which brings them back on demand.
  // Always folded since 0.31.0 (before, only when the row would wrap), the
  // same as kick-chat-utils' fold of this bar in normal view; it steps aside
  // inside our .kfc-chat-slot. The bar is found from the send button and
  // re-found whenever the chat slot's subtree changes, since React replaces
  // it on remounts (log-in, chatroom switch).
  let chatBar = null;

  // Kick's action bar, found from its send button. Kick used to put the send
  // button in the bar's right group, beside the gear; since its December 2026
  // redesign it sits in the message-input row instead, and the bar under it
  // holds only points, Kicks, drops and the gear, which fit one row at every
  // chat width. That row is not a bar to fold: folding it hid the gear behind
  // a "Show more" placed above the message box.
  const CHAT_INPUT_SEL = '#chat-input-wrapper, [data-testid="chat-input"], [contenteditable="true"], textarea';
  const chatBarFromSend = (send) => {
    const group = send?.parentElement;
    if (!group || group.querySelector(CHAT_INPUT_SEL)) return null;
    return group.parentElement || null;
  };

  const chatBarRightGroup = (bar) => bar.querySelector(':scope > * > #send-message-button')?.parentElement || null;

  // Anything to fold: logged out the left group can be empty (or hold only
  // drops), and an empty fold would leave a button that shows nothing.
  const chatBarHasLeft = (bar, right) => Array.from(bar.children)
    .some((el) => el !== right && el.id !== BAR_MORE_ID && !!el.querySelector('button, a'));

  const setChatBarOpen = (open) => {
    if (!chatSlot) return;
    chatSlot.classList.toggle('kfc-bar-open', open);
    const btn = document.getElementById(BAR_MORE_ID);
    if (!btn) return;
    btn.setAttribute('aria-expanded', String(open));
    const t = uiText();
    btn.setAttribute('aria-label', open ? t.fewerActions : t.moreActions);
    btn.querySelector('span').textContent = open ? t.showLess : t.showMore;
  };

  const fitChatBar = () => {
    if (!chatSlot || !chatBar) return;
    const right = chatBarRightGroup(chatBar);
    const fold = !!right && chatBarHasLeft(chatBar, right);
    if (fold === chatSlot.classList.contains('kfc-bar-folded')) return;
    chatSlot.classList.toggle('kfc-bar-folded', fold);
    if (!fold) setChatBarOpen(false);
    log(fold ? 'chat action bar folded' : 'chat action bar: nothing to fold');
  };

  const onChatBarMoreClick = (e) => {
    if (!e.isTrusted) return;
    if (e.detail) e.currentTarget.blur();
    setChatBarOpen(!chatSlot?.classList.contains('kfc-bar-open'));
  };

  const ensureChatBarMoreButton = (bar) => {
    let btn = document.getElementById(BAR_MORE_ID);
    if (!btn) {
      btn = document.createElement('button');
      btn.id = BAR_MORE_ID;
      btn.type = 'button';
      // The label goes in the aria-label too, with "chat" in it (see the
      // aria-label contract on the bar's buttons).
      btn.setAttribute('aria-label', uiText().moreActions);
      btn.setAttribute('aria-expanded', 'false');
      familyAppend(btn, familyIcon(BAR_MORE_ICON, 18), familyNode('span', '', uiText().showMore));
      btn.addEventListener('click', onChatBarMoreClick);
    }
    if (bar.firstElementChild !== btn) bar.prepend(btn);
  };

  const unbindChatBar = () => {
    chatBar = null;
    if (chatSlot) {
      setChatBarOpen(false);
      chatSlot.classList.remove('kfc-bar-folded');
    }
    document.getElementById(BAR_MORE_ID)?.remove();
  };

  // Cheap enough to run on every coalesced chat mutation: one id lookup and a
  // query in a handful of nodes, writing only when something changed.
  const refreshChatBar = () => {
    if (!chatSlot) return;
    const bar = chatBarFromSend(chatSlot.querySelector('#send-message-button'));
    if (bar !== chatBar) {
      unbindChatBar();
      if (!bar) return;
      chatBar = bar;
    }
    // Still no bar (no send button yet, or none at all) — nothing to fold.
    if (!bar) return;
    ensureChatBarMoreButton(bar);
    fitChatBar();
  };

  // Everything around the message list, for "Messages only": the header, the
  // banners, the pinned stack. Ids, test ids and position only (the CSS says
  // what sits where).
  const chatExtras = (slot) => {
    const footer = slot.querySelector('#chatroom-footer');
    const list = slot.querySelector('#chatroom-messages');
    const body = footer?.parentElement;
    const found = [
      body?.previousElementSibling,
      ...Array.from(body?.children || []).filter((el) => el !== footer && !(list && el.contains(list))),
      list?.previousElementSibling,
      slot.querySelector('[data-testid="pinned-message-content"]')?.parentElement?.parentElement,
    ];
    // Never the list itself, nor anything outside the slot.
    return new Set(found.filter((el) => el && el !== slot && slot.contains(el) && !(list && el.contains(list))));
  };

  // Runs with refreshChatBar(): Kick adds and drops banners and pins while
  // chat is open. Only writes what changed.
  const syncChatExtras = () => {
    if (!chatSlot) return;
    const extras = messagesOnly ? chatExtras(chatSlot) : new Set();
    chatSlot.querySelectorAll(`[${CHAT_EXTRA_ATTR}]`).forEach((el) => {
      if (!extras.has(el)) el.removeAttribute(CHAT_EXTRA_ATTR);
    });
    extras.forEach((el) => setMarker(el, CHAT_EXTRA_ATTR));
  };

  const enableSideChat = (fsEl) => {
    if (!fsEl) {
      log('enableSideChat: no fullscreen element');
      return;
    }
    if (active || pendingVideoEl) return;

    // Defer while the video is still loading — Kick's React is in the middle
    // of mounting the player tree, and changing the fullscreen DOM mid-mount
    // can still cause reconciliation to fail and Kick to navigate to its 404
    // page.
    const probeVideo = queryPlayerVideo(fsEl);
    if (!probeVideo) {
      log('no video element yet, ignoring click — button should be disabled');
      return;
    }
    if (videoReloading || probeVideo.readyState < 2) {
      log('video still loading (readyState=', probeVideo.readyState, '), deferring enable');
      pendingVideoEl = probeVideo;
      pendingOnReady = () => {
        clearPendingEnable();
        const currentFs = document.fullscreenElement || document.webkitFullscreenElement;
        if (currentFs && !active) enableSideChat(currentFs);
      };
      // 10s ceiling so a stalled load doesn't leave the user stuck. If we hit
      // it we silently abandon — the next Chat click can retry.
      pendingTimeoutId = setTimeout(() => {
        log('video load deadline reached, abandoning pending enable');
        clearPendingEnable();
      }, 10000);
      probeVideo.addEventListener('loadeddata', pendingOnReady);
      probeVideo.addEventListener('canplay', pendingOnReady);
      return;
    }

    const chat = findChat();
    if (!chat) {
      warn('chat container not found. Lookup diagnostics:', getChatLookupDiagnostics());
      showNotice(uiText().chatNotFound);
      return;
    }
    log('enableSideChat: using chat node', chat);
    overlayMode = openChatAsOverlay;

    // If Kick's React state currently says chat is HIDDEN, just writing
    // data-chat="true" is not enough: React will reconcile the attribute back
    // to "false" on its next commit, our dataChatObserver fires, and the
    // side-chat layout collapses immediately. Sync Kick's state first by
    // programmatically clicking its own chat-toggle button — that flips
    // React's `isChatShown` to true so the attribute write below is what
    // React itself wants and the reconcile is a no-op.
    const dataChatHostBefore = document.querySelector('[data-chat]');
    const kickStateHidden =
      dataChatHostBefore?.getAttribute('data-chat') === 'false';
    if (kickStateHidden) {
      const kickBtn = findKickShowChatBtn();
      if (kickBtn) {
        log('Kick state is hidden; syncing via programmatic click on Kick toggle');
        // Suppress both the dataChatObserver (Kick's onClick may set
        // data-chat="true" → no teardown wanted) and the document-level
        // chat-toggle click capture (active is still false here so it would
        // bail anyway, but be defensive).
        suppressObserver = true;
        kickBtn.click();
        // Release after Kick's React has had a tick to commit the state flip.
        setTimeout(() => { suppressObserver = false; }, 0);
      } else {
        warn('Kick state is hidden but no chat-toggle button found to sync');
      }
    }

    // Make sure Kick's CSS is in the "chat visible" state before we move the node.
    suppressObserver = true;
    const flipped = setKickDataChat('true');
    log('enableSideChat: set data-chat="true" on', flipped, 'element(s)');
    // Release the suppression on the next microtask so the observer ignores our own write.
    queueMicrotask(() => {
      suppressObserver = false;
    });
    // Open the reconcile-guard window: if React commits data-chat="false"
    // shortly after this enable (because the programmatic sync click didn't
    // find a button or didn't flip Kick's state), the observer below will
    // re-assert "true" instead of tearing the layout down.
    enableSyncUntil = Date.now() + 500;

    chatSlot = document.createElement('div');
    chatSlot.className = 'kfc-chat-slot';
    // Note: the chat-toggle click handler is attached at document level so it
    // catches Kick's floating "Show chat" button (rendered outside chatSlot
    // when Kick's internal state thinks chat is hidden), not just clicks
    // inside the panel.

    savedChatParent = chat.parentNode;
    savedChatNextSibling = chat.nextSibling;
    chatSlot.appendChild(chat);

    fsEl.appendChild(chatSlot);
    fsEl.classList.add('kfc-active');
    // Apply the current (per-session) chat width and layout mode, then mount
    // the draggable divider between video and chat.
    applyChatWidth();
    mountResizeHandle(fsEl);

    active = true;
    syncControlState();
    // Mark Kick's player layers in place so the CSS shrink applies without
    // moving them into a wrapper (which would break React's reconciler on
    // background refreshes and 404 the page).
    startVideoRootObserver(fsEl);
    // Adopt Kick's body-portaled popovers (emote-name tooltips, etc.) into
    // fsEl so they remain visible while in fullscreen.
    startPopoverPortal(fsEl);
    startThreadWatcher(fsEl);
    // Watch for Kick's chat error boundary fallback so the user isn't stuck
    // having to reload the page when Kick's chat subtree throws.
    startChatErrorWatcher(fsEl);
    refreshChatBar();

    enabledAt = Date.now();
    videoEl = queryPlayerVideo(fsEl);
    if (videoEl) {
      videoEl.addEventListener('emptied', onVideoEmptied);
      videoEl.addEventListener('loadstart', onVideoLoadStart);
      // Whether a click would do anything depends on playback state, so the
      // cursor has to follow it even when the pointer never moves.
      videoEl.addEventListener('play', refreshSurfaceCursor);
      videoEl.addEventListener('pause', refreshSurfaceCursor);
    }
    fsEl.addEventListener('dblclick', onFsDblClick);
    fsEl.addEventListener('click', onFsClick);
    updateBtnLabel();
    nudgePlayerResize();
  };

  const disableSideChat = (fsEl) => {
    if (!fsEl || !chatSlot) return;
    // Mark inactive immediately so re-entrant teardown attempts (e.g. popstate firing
    // while we're already cleaning up) short-circuit out.
    active = false;
    stopChatErrorWatcher();
    unbindChatBar();
    stopVideoRootObserver();
    stopPopoverPortal();
    stopThreadWatcher();
    if (videoEl) {
      videoEl.removeEventListener('emptied', onVideoEmptied);
      videoEl.removeEventListener('loadstart', onVideoLoadStart);
      videoEl.removeEventListener('play', refreshSurfaceCursor);
      videoEl.removeEventListener('pause', refreshSurfaceCursor);
      videoEl = null;
    }
    fsEl.removeEventListener('dblclick', onFsDblClick);
    fsEl.removeEventListener('click', onFsClick);
    resetSurfaceCursor();

    chatSlot.querySelectorAll(`[${CHAT_EXTRA_ATTR}]`).forEach((el) => el.removeAttribute(CHAT_EXTRA_ATTR));
    // Put chat back where it came from.
    const chat = chatSlot.firstChild;
    if (chat && savedChatParent) {
      if (savedChatNextSibling && savedChatNextSibling.parentNode === savedChatParent) {
        savedChatParent.insertBefore(chat, savedChatNextSibling);
      } else {
        savedChatParent.appendChild(chat);
      }
    }

    fsEl.classList.remove('kfc-active');
    removeResizeHandle();
    chatSlot.remove();
    chatSlot = null;
    savedChatParent = null;
    savedChatNextSibling = null;
    // active is already false above; reset the buttons + video-width
    // override accordingly (clears kfc-chat-open, --kfc-video-width).
    syncControlState();

    // If we're still in fullscreen after the teardown (i.e. this wasn't an
    // exit-fullscreen teardown), re-arm the monitor so it picks up any new
    // <video> element Kick mounts. Callers that know a reload is imminent
    // (seek, go-live) set videoReloading=true *before*
    // calling here so the button stays disabled across the gap until the
    // monitor's loadstart/canplay events take over.
    const stillFs = document.fullscreenElement || document.webkitFullscreenElement;
    if (stillFs === fsEl) {
      startVideoLoadingMonitor(fsEl);
    }

    updateBtnLabel();

    nudgePlayerResize();
  };

  // Kick's player computes video dimensions from window size, not from its parent.
  // After we swap layouts we need to convince it to re-measure. A single resize on
  // the same tick often misses, so we fire on the next frame and once more shortly
  // after for good measure.
  const nudgePlayerResize = () => {
    const fire = () => window.dispatchEvent(new Event('resize'));
    fire();
    requestAnimationFrame(fire);
    setTimeout(fire, 150);
  };

  const updateBtnLabel = () => {
    if (!controls) return;
    const t = uiText();
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    const video = fs && queryPlayerVideo(fs);
    const isLoaded = !videoReloading && !!video && video.readyState >= 2;
    const label = active ? t.hideChat : isLoaded ? t.showChat : t.loadingVideo;
    controls.chat.button.disabled = !!fs && !isLoaded;
    controls.chat.set({ label, title: `${label} (${CHAT_KEY.toUpperCase()})` });
    controls.chat.button.firstElementChild.style.color = active ? '#22c55e' : ''; // on
  };

  // Events that may change whether the button should be enabled. `loadstart`/
  // `emptied` are reload triggers (handled by onVideoBuffering, which also
  // raises videoReloading). The rest are benign state changes (buffering during
  // playback, seeking, etc.) where we just want updateBtnLabel to reflect the
  // current readyState without touching the reload flag.
  const VIDEO_STATE_EVENTS = ['waiting', 'stalled', 'seeking', 'seeked', 'playing', 'pause'];

  const detachVideoListeners = () => {
    if (fullscreenVideoEl) {
      if (onVideoLoaded) {
        fullscreenVideoEl.removeEventListener('loadeddata', onVideoLoaded);
        fullscreenVideoEl.removeEventListener('canplay', onVideoLoaded);
      }
      if (onVideoBuffering) {
        fullscreenVideoEl.removeEventListener('loadstart', onVideoBuffering);
        fullscreenVideoEl.removeEventListener('emptied', onVideoBuffering);
      }
      if (onVideoStateChange) {
        VIDEO_STATE_EVENTS.forEach((evt) =>
          fullscreenVideoEl.removeEventListener(evt, onVideoStateChange)
        );
      }
    }
    fullscreenVideoEl = null;
    onVideoLoaded = null;
    onVideoBuffering = null;
    onVideoStateChange = null;
  };

  const attachVideoListeners = (video) => {
    fullscreenVideoEl = video;
    onVideoLoaded = () => {
      // Don't clear the flag immediately — schedule it. A `loadstart`/`emptied`
      // that fires during the grace window will cancel the timer and keep the
      // button disabled until the next stable canplay.
      clearVideoReadyTimer();
      log('video reported ready, deferring button re-enable by', VIDEO_READY_GRACE_MS, 'ms');
      videoReadyTimer = setTimeout(() => {
        videoReadyTimer = 0;
        // Re-check that the video is still actually loaded — Kick may have
        // started another reload during the grace window without us seeing a
        // loadstart (e.g. element swap).
        const fs = document.fullscreenElement || document.webkitFullscreenElement;
        if (!fs) return;
        const current = fullscreenVideoEl;
        if (!current || current.readyState < 2) {
          log('grace expired but video no longer ready, keeping button disabled');
          return;
        }
        videoReloading = false;
        updateBtnLabel();
        log('grace expired, button enabled');
        retryPendingEnable(fs);
        reopenChat(fs);
      }, VIDEO_READY_GRACE_MS);
    };
    // loadstart/emptied also fire when Kick remounts/reloads the player, so
    // catch them here too — re-enabling the button only happens once we hear
    // canplay/loadeddata again and the grace timer elapses.
    onVideoBuffering = () => {
      // A real reload is underway — let the canplay/loadeddata + grace path
      // take over and stop the capture-phase safety net.
      clearReloadSafetyTimer();
      clearVideoReadyTimer();
      videoReloading = true;
      updateBtnLabel();
      log('video buffering/reloading, button disabled');
    };
    // updateBtnLabel reads video.readyState directly, so re-running it on every
    // playback state change keeps the Chat button disabled whenever the video
    // is loading/buffering — without needing the videoReloading flag for the
    // benign cases.
    onVideoStateChange = () => {
      updateBtnLabel();
    };
    video.addEventListener('loadeddata', onVideoLoaded);
    video.addEventListener('canplay', onVideoLoaded);
    video.addEventListener('loadstart', onVideoBuffering);
    video.addEventListener('emptied', onVideoBuffering);
    VIDEO_STATE_EVENTS.forEach((evt) => video.addEventListener(evt, onVideoStateChange));
  };

  const startVideoLoadingMonitor = (fsEl) => {
    // Remember which element we were on *before* the detach. Re-attaching
    // to the same element should NOT synthesize a synthetic onVideoLoaded —
    // the readyState we'd be reading is stale (the player is mid-reload),
    // and triggering the grace timer here would re-enable the button before
    // Kick has actually swapped to the new video. We only synthesize when
    // we land on a genuinely different element.
    const previousVideo = fullscreenVideoEl;
    detachVideoListeners();
    if (videoSwapObserver) {
      videoSwapObserver.disconnect();
      videoSwapObserver = null;
    }

    const tryAttach = () => {
      const video = queryPlayerVideo(fsEl);
      if (!video) return false;
      if (video === fullscreenVideoEl) return true;
      detachVideoListeners();
      attachVideoListeners(video);
      // Synthesize the grace-delayed clear only when we attached to a
      // genuinely different <video> element than the previous one — this
      // covers the case where Kick swapped the element fast enough that the
      // new one is already past readyState 2 by the time the
      // MutationObserver wakes. For same-element re-attach (e.g. the initial
      // call inside disableSideChat right after a live seek), we wait
      // for the real loadstart → loadeddata/canplay sequence instead.
      if (video !== previousVideo && videoReloading && video.readyState >= 2 && onVideoLoaded) {
        onVideoLoaded();
      }
      updateBtnLabel();
      log('video monitor attached, readyState=', video.readyState, 'newElement=', video !== previousVideo);
      return true;
    };

    tryAttach();

    // Kick may replace the <video> element entirely on quality change or DVR
    // exit — re-attach listeners whenever the player subtree changes. Skip
    // mutations whose target is inside our chat slot: chat-message churn
    // would otherwise fire this callback hundreds of times per minute during
    // busy streams, each running a fresh querySelector('video') on the
    // whole fsEl subtree. Same filter trick videoRootObserver uses.
    videoSwapObserver = new MutationObserver((mutations) => {
      if (chatSlot && mutations.every((m) => chatSlot.contains(m.target))) return;
      const currentVideo = queryPlayerVideo(fsEl);
      if (!currentVideo) return;
      if (currentVideo !== fullscreenVideoEl) {
        log('video element swapped, re-attaching monitor');
        tryAttach();
      }
    });
    videoSwapObserver.observe(fsEl, { childList: true, subtree: true });
  };

  const stopVideoLoadingMonitor = () => {
    clearVideoReadyTimer();
    clearReloadSafetyTimer();
    detachVideoListeners();
    if (videoSwapObserver) {
      videoSwapObserver.disconnect();
      videoSwapObserver = null;
    }
    videoReloading = false;
  };

  // Kick renders small popovers (emote-name tooltips, etc.) by appending them
  // to document.body. The Fullscreen API only displays descendants of the
  // fullscreen element, so once the player is fullscreen, hovering an emote
  // inside the side chat shows no tooltip even though Kick is rendering one.
  //
  // We *clone* these popovers into fsEl rather than moving them. Moving them
  // (the obvious approach) breaks React's reconciliation: Kick uses
  // createPortal with body as the container, and React's unmount path calls
  // body.removeChild(popover) on cleanup. If the popover has been moved into
  // fsEl, removeChild throws NotFoundError, Kick's error boundary catches it,
  // and the page navigates to its 404 / "We are sorry, something went wrong"
  // page (with the moved popover left stranded on top of the 404).
  //
  // Cloning side-steps that. The original stays in body where React expects
  // it (and is unmounted normally — invisibly to the user, since the
  // Fullscreen API hides it). The clone in fsEl is what the user actually
  // sees. We track original→clone in a Map, and remove the clone when the
  // original is removed from body. Styling carries over because the clone
  // keeps the original's class names and inline styles — global Kick /
  // Tailwind rules match the clone the same way they match the original.
  // Position is preserved because Floating UI / Radix write
  // viewport-relative `position: fixed` inline styles, which render the
  // clone in the same screen location as the (hidden) original.
  //
  // A per-popover sync observer (`popoverSyncObservers`) re-clones when the
  // original's subtree changes (childList / characterData). React often
  // mounts the popover wrapper first and writes the tooltip content into
  // it on a later commit; without sync, the initial clone would be the
  // empty wrapper and the user would see nothing. We also take a couple of
  // delayed one-shot re-clones after adoption to catch tooltip wrappers
  // whose final `style` / `data-state` lands via attribute-only updates,
  // without observing animation attributes forever.
  //
  // The design system rule "no tooltips, no menus, no popovers" applies to
  // UI we paint ourselves, not to making Kick's existing popovers visible.
  const POPOVER_SELECTORS = [
    '[role="tooltip"]',
    '[data-radix-popper-content-wrapper]',
    '[data-radix-portal]',
    '[data-floating-ui-portal]',
    '[data-popper-placement]',
  ];
  const POPOVER_SELECTOR_STR = POPOVER_SELECTORS.join(',');
  const POPOVER_CLONE_ATTR = 'data-kfc-popover-clone';

  const isPopoverHost = (el) =>
    el instanceof Element &&
    (el.matches?.(POPOVER_SELECTOR_STR) || !!el.querySelector?.(POPOVER_SELECTOR_STR));

  let popoverPortalObserver = null;
  let popoverPortalHost = null;
  const popoverClones = new Map(); // original Element -> clone Element
  const popoverSyncObservers = new Map(); // original Element -> MutationObserver

  const removePopoverClone = (original) => {
    const clone = popoverClones.get(original);
    if (clone) {
      try {
        clone.remove();
      } catch (err) {
        log('remove popover clone failed:', err);
      }
      popoverClones.delete(original);
    }
    const syncObserver = popoverSyncObservers.get(original);
    if (syncObserver) {
      syncObserver.disconnect();
      popoverSyncObservers.delete(original);
    }
  };

  const adoptPopover = (node, fsEl) => {
    if (!(node instanceof Element)) return;
    if (fsEl.contains(node) || isKfcOwnedChild(node)) return;
    if (node.hasAttribute?.(POPOVER_CLONE_ATTR)) return;
    if (!isPopoverHost(node)) return;
    if (popoverClones.has(node)) return;
    // With subtree:true on the body observer we can see popovers added at
    // any depth, so check whether one of our existing adopted originals
    // already contains this node — if so, the sync observer on that
    // adopted ancestor will already track the new content.
    for (const adopted of popoverClones.keys()) {
      if (adopted.contains?.(node)) return;
    }

    // React mounts the popover wrapper first and writes the tooltip content
    // into it on a later commit. A single clone taken at adoption time
    // therefore captures an empty wrapper and the user sees nothing.
    // Re-clone the original on subtree mutations (childList / characterData)
    // so the clone tracks the original. Attribute mutations are not observed
    // continuously because Radix/Floating UI flip `data-state` / inline
    // `style` on animation ticks; delayed one-shot re-clones below catch
    // the settled visible/positioned state without permanent churn.
    let pendingReclone = false;
    const performReclone = () => {
      pendingReclone = false;
      if (!popoverClones.has(node) && popoverSyncObservers.get(node) == null) return; // disposed
      if (!document.body.contains(node)) return; // original already gone
      try {
        const newClone = node.cloneNode(true);
        newClone.setAttribute(POPOVER_CLONE_ATTR, '');
        const existing = popoverClones.get(node);
        if (existing && existing.parentNode) {
          existing.replaceWith(newClone);
        } else {
          fsEl.appendChild(newClone);
        }
        popoverClones.set(node, newClone);
      } catch (err) {
        log('reclone popover failed:', err);
      }
    };
    const scheduleReclone = () => {
      if (pendingReclone) return;
      pendingReclone = true;
      requestAnimationFrame(performReclone);
    };

    try {
      const clone = node.cloneNode(true);
      clone.setAttribute(POPOVER_CLONE_ATTR, '');
      fsEl.appendChild(clone);
      popoverClones.set(node, clone);
    } catch (err) {
      log('clone popover failed:', err);
      return;
    }

    const syncObserver = new MutationObserver(() => scheduleReclone());
    syncObserver.observe(node, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    popoverSyncObservers.set(node, syncObserver);
    requestAnimationFrame(scheduleReclone);
    setTimeout(scheduleReclone, 50);
    setTimeout(scheduleReclone, 150);
    log('cloned popover into fsEl');
  };

  // Reconcile tracked originals when something is removed from body. The
  // direct match handles the common case (Kick removes the popover wrapper
  // itself). The contains() scan handles the rarer case where a removed
  // ancestor took our tracked popover with it. The final `document.body.contains`
  // sweep covers anything we missed (e.g. removals deeper than the direct
  // children we observe).
  const reconcilePopoverClones = (removedNode) => {
    if (removedNode instanceof Element && popoverClones.has(removedNode)) {
      removePopoverClone(removedNode);
    }
    const toRemove = [];
    popoverClones.forEach((_clone, original) => {
      if (
        (removedNode instanceof Element && removedNode.contains?.(original)) ||
        !document.body.contains(original)
      ) {
        toRemove.push(original);
      }
    });
    toRemove.forEach((o) => removePopoverClone(o));
  };

  const startPopoverPortal = (fsEl) => {
    stopPopoverPortal();
    popoverPortalHost = fsEl;
    // Adopt any popovers that are already on screen when we activate. Scan
    // the whole body subtree so we catch popovers Kick already mounted into
    // nested portal containers before we started observing.
    document.body.querySelectorAll(POPOVER_SELECTOR_STR).forEach((el) => {
      if (!fsEl.contains(el)) adoptPopover(el, fsEl);
    });
    popoverPortalObserver = new MutationObserver((muts) => {
      if (popoverPortalHost !== fsEl) return;
      for (const m of muts) {
        m.addedNodes.forEach((n) => adoptPopover(n, fsEl));
        m.removedNodes.forEach((n) => reconcilePopoverClones(n));
      }
    });
    // subtree:true so we catch popovers Kick mounts into nested portal
    // containers (not all React apps portal directly to body — some
    // userscripts and Kick chrome may add intermediate containers).
    popoverPortalObserver.observe(document.body, { childList: true, subtree: true });
  };

  const stopPopoverPortal = () => {
    if (popoverPortalObserver) {
      popoverPortalObserver.disconnect();
      popoverPortalObserver = null;
    }
    popoverSyncObservers.forEach((observer) => observer.disconnect());
    popoverSyncObservers.clear();
    popoverClones.forEach((clone) => {
      try {
        clone.remove();
      } catch (err) {
        log('teardown remove popover clone failed:', err);
      }
    });
    popoverClones.clear();
    popoverPortalHost = null;
  };

  // ── Reply thread ───────────────────────────────────────────────────────
  // Clicking the "Replying to …" line of a message opens Kick's thread panel.
  // It is neither a portal nor part of the chat node we move: Kick mounts it
  // in the chat column, beside the wrapper the chat came from, so it opened on
  // the page behind the fullscreen player.
  //
  // It has to keep working (close button, scrolling, names), so a clone won't
  // do. Kick's box itself must not move: React removes it from the column when
  // the thread closes, and would throw on a moved node. Only the panel inside
  // the box moves, into a host of ours. React never removes the panel by
  // itself: closing a thread, or opening another, drops the whole box.
  let threadObserver = null;
  let threadHost = null;
  let threadBox = null; // Kick's box, left in the column
  let threadPanel = null; // the box's only child, shown in threadHost
  let threadShown = new WeakSet(); // boxes that have had their turn

  // The main chat is in our slot, so a message list left in the column is a
  // thread's. Ids and structure only: the panel's title is translated.
  const findThreadBoxes = (column, chatParent) =>
    Array.from(column.children).filter(
      (box) =>
        box !== chatParent &&
        box.childElementCount === 1 &&
        !!box.querySelector('#chatroom-messages') &&
        !queryPlayerVideo(box)
    );

  // Kick keeps a closing box in the column until it has faded out, so two can
  // be there at once. The one not shown yet is the one just opened.
  const pickThreadBox = (boxes, current, shown) =>
    boxes.filter((box) => !shown.has(box)).pop() || current || boxes[boxes.length - 1] || null;

  // Moving a node resets the scroll position of the list inside it.
  const moveThreadPanel = (panel, parent) => {
    const list = panel.querySelector('#chatroom-messages');
    const top = list ? list.scrollTop : 0;
    parent.appendChild(panel);
    if (list) list.scrollTop = top;
  };

  // Kick slides the box in from below and, on close, back out before removing
  // it, through its inline transform. The panel is no longer in there, so the
  // host copies it; otherwise a closed thread stays put until the box is gone.
  const followThreadSlide = () => {
    const slide = threadBox.style.transform;
    if (threadHost.style.transform !== slide) threadHost.style.transform = slide;
  };

  const releaseThread = () => {
    // Back into its box even when Kick has already dropped the box, so the
    // two go away together.
    if (threadBox && threadPanel) moveThreadPanel(threadPanel, threadBox);
    threadHost?.remove();
    threadHost = null;
    threadBox = null;
    threadPanel = null;
  };

  const syncThread = (fsEl, column, chatParent) => {
    if (threadBox && !column.contains(threadBox)) releaseThread();
    const next = pickThreadBox(findThreadBoxes(column, chatParent), threadBox, threadShown);
    if (!next) return;
    if (next === threadBox) {
      followThreadSlide();
      return;
    }
    releaseThread();
    threadShown.add(next);
    threadBox = next;
    threadPanel = next.firstElementChild;
    threadHost = document.createElement('div');
    threadHost.id = THREAD_ID;
    // In fsEl, not in the chat slot: the slot clips, and the crash check
    // there looks for #chatroom-messages, which the panel has one of too.
    fsEl.appendChild(threadHost);
    moveThreadPanel(threadPanel, threadHost);
    followThreadSlide();
    threadObserver?.observe(next, { attributes: true, attributeFilter: ['style'] });
    log('showing the reply thread in fullscreen');
  };

  const startThreadWatcher = (fsEl) => {
    stopThreadWatcher();
    const chatParent = savedChatParent;
    const column = chatParent?.parentElement;
    if (!column || column.contains(fsEl)) return;
    const sync = () => syncThread(fsEl, column, chatParent);
    threadObserver = new MutationObserver(sync);
    // subtree, in case the list mounts after its box. Cheap: the chat itself
    // is out of the column while this runs.
    threadObserver.observe(column, { childList: true, subtree: true });
    sync();
  };

  const stopThreadWatcher = () => {
    threadObserver?.disconnect();
    threadObserver = null;
    releaseThread();
    threadShown = new WeakSet();
  };

  // First match for `selector` that isn't one of our own nodes. The info
  // overlay's clone lives inside the player, ahead of Kick's originals in
  // document order, and keeps their attributes — so a plain querySelector
  // re-finding a source after Kick re-mounts it returns the clone. Sourcing
  // from the clone re-clones it every frame: each reclone detaches the
  // tracked "source", which triggers another refind.
  const queryKickNode = (selector) => {
    for (const el of document.querySelectorAll(selector)) {
      if (!isKfcOwnedNode(el)) return el;
    }
    return null;
  };

  // Widen a found card to the parent it shares with Kick's action column.
  const withActionColumn = (card, player) => {
    // Since Kick's December 2026 redesign the follow button is inside the
    // card. Its parent is then a display: contents wrapper, which clones to a
    // box of no size.
    if (card.querySelector(INFO_ACTION_SELECTORS)) return card;
    // Kick sometimes puts a wrapper or two between the card and that parent.
    let parent = card.parentElement;
    for (let i = 0; i < 3 && parent && parent !== document.body; i++) {
      if (player && parent.contains(player)) return card;
      if (parent.getBoundingClientRect().height >= window.innerHeight * 0.7) return card;
      if (parent.querySelector(INFO_ACTION_SELECTORS)) return parent;
      parent = parent.parentElement;
    }
    return card;
  };

  // Twitch-style streamer info overlay. We *clone* Kick's existing channel-info
  // card into fsEl rather than moving it, for the same reason as popovers:
  // Kick's React reconciler may unmount or replace the card in the background,
  // and a moved node would no longer be where React expects it. Cloning keeps
  // the original in its normal DOM location while the user sees a copy
  // overlaid on the fullscreen player. The clone inherits Kick's class names
  // and global Tailwind styling so it renders with Kick's avatar / verified
  // badge / emote / viewer-count formatting. A debounced MutationObserver
  // re-clones when the source's content changes (title edit, viewer count
  // tick, etc.), so the overlay stays in sync.
  const findStreamerInfoSource = () => {
    // 1. Try known direct selectors first.
    for (const s of STREAMER_INFO_SELECTORS) {
      try {
        const el = queryKickNode(s);
        if (el) return el;
      } catch (err) {
        // Selector syntax error in a fallback shouldn't break the rest.
      }
    }
    const player = findPlayerBox();
    const pathSegments = (window.location.pathname || '')
      .split('/')
      .filter(Boolean);
    const usernameSlug =
      pathSegments[0] && !pathSegments[0].includes('.') ? pathSegments[0] : null;
    // Kick renders the card twice — a mobile copy and a desktop copy, one of
    // them `display: none` — and the hidden one comes first. A walk from a
    // hidden anchor finds no box until it reaches the column holding both
    // copies and the channel's About section, so anchors must be rendered.
    const isRendered = (el) => el.getClientRects().length > 0;
    // 2. Avatar-anchored search (primary). The avatar is the most distinct
    //    element of the streamer card: Kick tags it
    //    `[data-testid="channel-avatar"]` (an <img> until the December 2026
    //    redesign made it a <div>; formerly `img#channel-avatar`)
    //    inside a plain button, and older layouts wrapped it in a link back
    //    to the streamer's own profile — `a[href="/${username}"]`. Walk up
    //    from it until we hit an ancestor that also contains a category
    //    link (the game) and meets reasonable card dimensions. This finds
    //    the FULL card (avatar + name + title + game + tags) instead of a
    //    sub-row the category-link walk below can land on — any `<img>`
    //    beside the name (an emote, the gifted-subs leaderboard icon)
    //    satisfies its image check one level short of the avatar.
    //    The tagged avatar goes first: querySelectorAll returns document
    //    order, and the sidebar's recommended channels wrap their avatars in
    //    the same profile links.
    const avatars = [...document.querySelectorAll(
      '[data-testid="channel-avatar"], img#channel-avatar'
    )];
    if (usernameSlug) {
      const slug = CSS.escape(usernameSlug);
      avatars.push(...document.querySelectorAll(
        `a[href="/${slug}" i] img, a[href="/${slug}/" i] img, ` +
        `a[href="/${slug}" i] picture, a[href="/${slug}/" i] picture`
      ));
    }
    for (const avatar of avatars) {
      if (isKfcOwnedNode(avatar) || !isRendered(avatar)) continue;
      let node = avatar.parentElement;
      for (let i = 0; i < 12 && node && node !== document.body; i++) {
        if (player && node.contains(player)) break;
        const rect = node.getBoundingClientRect();
        if (
          rect.width > 200 &&
          rect.height > 60 &&
          rect.height < window.innerHeight * 0.7 &&
          node.querySelector('a[href*="/categories/"], a[href*="/category/"]')
        ) {
          return withActionColumn(node, player);
        }
        node = node.parentElement;
      }
    }
    // 3. Category-link walk fallback. Used when no avatar anchor is found
    //    (no tagged avatar, and the URL slug doesn't match a rendered
    //    profile link).
    //    Requires h1/h2/h3 OR profile link + an avatar img + reasonable
    //    dimensions.
    const profileLinkSelector = usernameSlug
      ? `a[href="/${CSS.escape(usernameSlug)}" i], a[href="/${CSS.escape(usernameSlug)}/" i]`
      : null;
    const hasStreamerNameSignal = (el) => {
      if (el.querySelector('h1, h2, h3')) return true;
      if (profileLinkSelector && el.querySelector(profileLinkSelector)) return true;
      return false;
    };
    const categoryLinks = document.querySelectorAll(
      'a[href*="/categories/"], a[href*="/category/"]'
    );
    for (const link of categoryLinks) {
      if (isKfcOwnedNode(link) || !isRendered(link)) continue;
      let node = link.parentElement;
      for (let i = 0; i < 12 && node && node !== document.body; i++) {
        if (player && node.contains(player)) break;
        const rect = node.getBoundingClientRect();
        if (
          rect.width > 200 &&
          rect.height > 80 &&
          rect.height < window.innerHeight * 0.7 &&
          node.querySelector('img, picture, [class*="avatar" i]') &&
          hasStreamerNameSignal(node)
        ) {
          return withActionColumn(node, player);
        }
        node = node.parentElement;
      }
    }
    return null;
  };

  // Viewer-count badge on Kick (e.g., "770 Viewers" with a small people
  // icon). Kick renders this outside the compact streamer card we clone for
  // the avatar / name / title, so it has to be found and cloned separately,
  // then appended to the overlay as a sibling of the streamer-card clone.
  const findViewerCountSource = () => {
    // Direct selectors first. Kick renders the count three times: a chip in
    // the player's top-left corner, the channel card, and the card's hidden
    // mobile copy, which never updates. Only the card's shown copy will do.
    const player = findPlayerBox();
    for (const s of VIEWER_COUNT_SELECTORS) {
      try {
        const el = pickViewerCountNode(document.querySelectorAll(s), player);
        if (el) return el;
      } catch (err) {}
    }
    // Content-based fallback. Find the smallest element whose textContent
    // matches the viewer-count pattern. Constrain by length so we only
    // capture the badge (number + label) and not a larger ancestor that
    // happens to enclose it.
    return pickViewerCountText(document.querySelectorAll('div, span, p, a, button'));
  };
  const pickViewerCountNode = (nodes, player) => {
    for (const el of nodes) {
      if (isKfcOwnedNode(el) || player?.contains(el)) continue;
      if (el.getClientRects().length === 0) continue;
      return el;
    }
    return null;
  };
  // The smallest candidate whose text reads like a viewer count. Not one in
  // the chat or the chatter card: at mount time the chat is still in Kick's
  // own layout, outside our slot, so a message reading "5 viewers" would
  // otherwise win as the shortest match.
  const pickViewerCountText = (candidates) => {
    let best = null;
    for (const el of candidates) {
      const text = (el.textContent || '').trim();
      if (text.length === 0 || text.length > 30) continue;
      if (!VIEWER_COUNT_RE.test(text)) continue;
      if (isKfcOwnedNode(el) || isChatterText(el)) continue;
      if (
        !best ||
        text.length < (best.textContent || '').trim().length
      ) {
        best = el;
      }
    }
    return best;
  };

  // Post-process the cloned streamer card before mounting it in the overlay.
  // Two changes from Kick's source layout:
  //  - Hide the tag pills around the category link (e.g., `Czech`, `irl`,
  //    `czech`, `vanlife`). The category itself (the green link) stays.
  //  - Inline the viewer-count badge right after the category link, with
  //    a CSS-drawn circle separator, so the bottom row reads "IRL • 682"
  //    instead of having a separate viewer-count row below.
  // Heuristic: walk the category link's parent element and hide siblings
  // that look like tag pills (short text, no images or headings). The
  // viewer-count source is cloned in place (preserving Kick's animated
  // digit component) and added as a sibling of the category link.
  const normalizePath = (href) => {
    try {
      return new URL(href, window.location.origin).pathname.replace(/\/$/, '');
    } catch (err) {
      return '';
    }
  };

  const findNativeCategoryTarget = (href) => {
    const wantedPath = normalizePath(href);
    if (!infoOverlaySource || !wantedPath) return null;
    for (const link of infoOverlaySource.querySelectorAll('a[href]')) {
      if (normalizePath(link.getAttribute('href')) === wantedPath) return link;
    }
    return infoOverlaySource.querySelector(
      'a[href*="/categories/" i], a[href*="/category/" i]'
    );
  };

  const findNativeProfileTarget = () => {
    if (!infoOverlaySource) return null;
    const profilePath = getCurrentChannelPath();
    if (!profilePath) return null;
    for (const link of infoOverlaySource.querySelectorAll('a[href]')) {
      if (normalizePath(link.getAttribute('href')) === profilePath) return link;
    }
    const nameOrAvatar = infoOverlaySource.querySelector(
      `${PROFILE_NAME_SEL}, img, picture, [class*="avatar" i]`
    );
    return nameOrAvatar?.closest('button, a[href]') || null;
  };

  const makeProfileAffordancesClickable = (cardClone) => {
    const profilePath = getCurrentChannelPath();
    if (!profilePath) return;
    const profileUrl = new URL(profilePath, window.location.origin).href;
    const navigate = (event) => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      if (!overlayAcceptsActivation(event)) return;
      clickNativeOrNavigate(findNativeProfileTarget(), profileUrl);
    };
    const onKeyDown = (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      if (!overlayAcceptsActivation(event)) return;
      clickNativeOrNavigate(findNativeProfileTarget(), profileUrl);
    };

    const candidates = new Set(cardClone.querySelectorAll(PROFILE_NAME_SEL));
    const avatar = cardClone.querySelector('img, picture, [class*="avatar" i]');
    if (avatar) candidates.add(avatar);
    for (const candidate of candidates) {
      const anchor = candidate.closest('a[href]');
      if (anchor) {
        wireOverlayNavigation(
          anchor,
          findNativeProfileTarget,
          new URL(anchor.getAttribute('href'), window.location.origin).href
        );
        continue;
      }
      // Since the December 2026 redesign the name's button is inside the heading.
      // Wired as any other button, a click on it reached Kick without leaving
      // fullscreen.
      const target = candidate.closest('button') || candidate.querySelector('button') || candidate;
      target.dataset.kfcNavWired = 'true';
      target.setAttribute('role', 'link');
      target.setAttribute('tabindex', '0');
      target.style.setProperty('cursor', 'pointer', 'important');
      target.addEventListener('click', navigate);
      target.addEventListener('keydown', onKeyDown);
    }
  };

  // Kick's tag pills ("Czech", "18+"): short text, no icon, image or heading.
  // They do nothing when clicked on Kick's page, so the clones aren't wired.
  const looksLikeTagPill = (el) => {
    if (el.querySelector('img, picture, svg, h1, h2, h3')) return false;
    const text = (el.textContent || '').trim();
    return text.length > 0 && text.length <= 30;
  };

  // Kick's title translation toggle ("See original" / "See translation")
  // is short plain text like a tag pill, but it shares a box with the title
  // and does something: it switches the title Kick shows, which the overlay
  // then mirrors.
  const isTitleControl = (btn) => !!btn.parentElement?.querySelector(STREAM_TITLE_SEL);

  // Kick's event pill (calendar icon + event name) links to the event page.
  // It has an icon and can be long, so it fails looksLikeTagPill; the
  // `/events/` href is the language-free marker (its title is translated).
  const EVENT_PILL_SEL = 'a[href*="/events/" i]';
  // Since the December 2026 redesign the link sits inside the pill's <span>.
  // Its captions badge ("CC Portuguese +4") has an icon and a hidden list of
  // languages, so it fails looksLikeTagPill too.
  const CAPTION_BADGE_SEL = '[data-testid="caption-badge"]';
  const isTagLike = (el) =>
    el.matches(CAPTION_BADGE_SEL) || !!el.querySelector(CAPTION_BADGE_SEL) ||
    el.matches(EVENT_PILL_SEL) || !!el.querySelector(EVENT_PILL_SEL) || looksLikeTagPill(el);

  // Marks the tag and event pills after the category `.kfc-info-tag` so the
  // Show tags setting can hide them, and returns the last node of the run
  // (where the viewer count goes). Kick puts the pills either straight after
  // the category link or inside one scroller div after it; the wrapper as a
  // whole is no pill, so its children are checked one by one.
  const markTagPills = (categoryLink) => {
    let last = categoryLink;
    for (let sib = categoryLink.nextElementSibling; sib; sib = sib.nextElementSibling) {
      if (sib.querySelector(`button, ${EVENT_PILL_SEL}`)) {
        const kids = Array.from(sib.children);
        const pills = kids.filter(isTagLike);
        if (pills.length === 0) break;
        pills.forEach((pill) => pill.classList.add('kfc-info-tag'));
        if (pills.length === kids.length) sib.classList.add('kfc-info-tag');
      } else if (isTagLike(sib)) {
        sib.classList.add('kfc-info-tag');
      } else {
        break;
      }
      last = sib;
    }
    return last;
  };

  // Kick's action column (follow, sub, more): the follow button's widest
  // ancestor that holds none of the channel's name or avatar. Before Kick's
  // December 2026 redesign that was a child of the card; now it shares a row
  // with the name inside the card, and the title sits in a second row.
  const INFO_IDENTITY_SEL = '[data-testid="channel-avatar"], [data-testid="channel-username"], img, picture, h1';
  const findInfoActionColumn = (root) => {
    let node = root.querySelector(INFO_ACTION_SELECTORS);
    if (!node) return null;
    while (node.parentElement && node.parentElement !== root &&
      !node.parentElement.querySelector(INFO_IDENTITY_SEL)) {
      node = node.parentElement;
    }
    return node.parentElement ? node : null;
  };

  const transformClonedCard = (cardClone, source) => {
    overlayTwins = new Map();
    // Pair cloned buttons with their originals while the two trees still
    // match node for node — before anything below adds or removes nodes.
    const sourceNodes = [source, ...source.querySelectorAll('*')];
    const buttonTwins = [];
    let viewerTwin = null;
    [cardClone, ...cardClone.querySelectorAll('*')].forEach((node, i) => {
      if (node.tagName === 'BUTTON') buttonTwins.push([node, sourceNodes[i]]);
      if (sourceNodes[i] === infoViewerSource) viewerTwin = node;
    });
    // In the action column (Kick's layout before December 2026) the viewer
    // count is moved inline after the category (below). Since the redesign it
    // sits beside the follower count under the name, where it stays.
    const viewerInCard = !!viewerTwin &&
      !findInfoActionColumn(cardClone)?.contains(viewerTwin);
    if (!viewerInCard) viewerTwin?.remove();
    // The clone sits inside the player, ahead of Kick's card in document
    // order, so a copied id (`#channel-avatar`, `#channel-username`) would
    // answer Kick's own getElementById lookups. SVG ids stay: the verified
    // badge fills from a `url(#…)` gradient defined inside it.
    for (const el of [cardClone, ...cardClone.querySelectorAll('[id]')]) {
      if (!(el instanceof SVGElement)) el.removeAttribute('id');
    }
    makeProfileAffordancesClickable(cardClone);
    const actionColumn = findInfoActionColumn(cardClone);
    if (actionColumn) {
      actionColumn.parentElement.classList.add('kfc-info-stacked');
      actionColumn.classList.add('kfc-info-actions');
    }
    // Hide chevron / dropdown indicator buttons: a button containing only
    // an svg with no visible text or image. Kick puts one of these next
    // to the title to open an "expand title / description" popover; the
    // overlay already shows two lines of title, so it adds nothing.
    // Verified-badge buttons (which have aria-label "verified"),
    // avatar-wrapping buttons (which contain an img) and Kick's icon-only
    // action buttons (share, report) are exempted.
    for (const btn of cardClone.querySelectorAll('button')) {
      if (actionColumn?.contains(btn)) continue;
      if (btn.querySelector('img, picture')) continue;
      const aria = (btn.getAttribute('aria-label') || '').toLowerCase();
      if (aria.includes('verified')) continue;
      if ((btn.textContent || '').trim().length > 0) continue;
      if (!btn.querySelector('svg')) continue;
      btn.style.display = 'none';
    }
    for (const [btn, native] of buttonTwins) {
      if (!cardClone.contains(btn) || btn.style.display === 'none') continue;
      if (looksLikeTagPill(btn) && !isTitleControl(btn)) continue;
      wireOverlayAction(btn, native);
    }
    const categoryLink = cardClone.querySelector(
      'a[href*="/categories/" i], a[href*="/category/" i]'
    );
    if (!categoryLink) return;
    const categoryHref = categoryLink.getAttribute('href');
    wireOverlayNavigation(
      categoryLink,
      () => findNativeCategoryTarget(categoryHref),
      new URL(categoryHref, window.location.origin).href
    );
    categoryLink.classList.add('kfc-info-category-inline');
    const lastTag = markTagPills(categoryLink);
    if (!viewerInCard && infoViewerSource && document.body.contains(infoViewerSource)) {
      const viewerClone = infoViewerSource.cloneNode(true);
      viewerClone.classList.add('kfc-info-viewer-inline');
      lastTag.after(viewerClone);
    }
  };

  // Marks the parts the settings can hide. Kick's wrappers have no stable
  // names, so each part starts from a node that does and grows to the widest
  // box that holds nothing of another part: the avatar takes its LIVE badge
  // along, the name its verified badge, the title its translate button.
  const markInfoParts = (cardClone) => {
    const viewers = cardClone.querySelector('[data-testid="viewer-count"], .kfc-info-viewer-inline');
    // Kick puts the exact count in a title on the follower number.
    const followers = Array.from(cardClone.querySelectorAll('[title]'))
      .find((el) => /^\d+$/.test(el.getAttribute('title')) && !viewers?.contains(el));
    const seeds = {
      avatar: cardClone.querySelector('[data-testid="channel-avatar"], img, picture'),
      name: cardClone.querySelector(PROFILE_NAME_SEL),
      followers,
      title: cardClone.querySelector(STREAM_TITLE_SEL),
      category: cardClone.querySelector('.kfc-info-category-inline'),
    };
    const others = [
      ...Object.values(seeds),
      viewers,
      ...cardClone.querySelectorAll('.kfc-info-tag, .kfc-info-actions'),
    ].filter(Boolean);
    for (const [part, seed] of Object.entries(seeds)) {
      if (!seed) continue;
      let node = seed;
      while (
        node.parentElement && node.parentElement !== cardClone &&
        !others.some((other) => !node.contains(other) && node.parentElement.contains(other))
      ) {
        node = node.parentElement;
      }
      node.classList.add(`kfc-info-${part}`);
    }
  };

  // When the stream started, and the page that is true for. Kick's card doesn't
  // say, but the player's control bar counts the time, in a component that is
  // given the start. Kick takes the bar away as it fades, hence the memory.
  let liveSince = { path: '', at: 0 };
  let uptimeTimer = 0;
  const UPTIME_ICON = ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18', 'M12 7.5V12l3 2'];
  const CLOCK_RE = /^(?:(\d{1,3}):)?(\d{1,2}):(\d{2})$/;
  // The start, off one of the bar's time labels: Kick's own `startedAt`, else
  // counted back from the time it shows. The latter only on a live stream: on a
  // VOD such a label is the spot being watched.
  const startOf = (label, live, now) => {
    const time = CLOCK_RE.exec((label.textContent || '').trim());
    if (!time) return 0;
    let at = 0;
    try {
      const key = Object.keys(label).find((k) => k.startsWith('__reactFiber$'));
      let fiber = key && label[key];
      for (let i = 0; i < 3 && fiber && !at; i++, fiber = fiber.return) {
        at = Date.parse(fiber.memoizedProps?.startedAt) || 0;
      }
    } catch (_) {}
    if (!at && live) at = now - ((+time[1] || 0) * 3600 + +time[2] * 60 + +time[3]) * 1000;
    return at > 0 && at <= now + 60000 ? at : 0;
  };
  const readLiveSince = () => {
    const path = window.location.pathname;
    if (liveSince.path !== path) liveSince = { path, at: 0 };
    // Kick's bar when it can be told; otherwise the whole player, until found.
    const box = document.querySelector('[data-controls-bar]') || (liveSince.at ? null : findPlayerBox());
    if (!box) return;
    const live = queryPlayerVideo(document)?.duration === Infinity;
    for (const label of box.querySelectorAll('span, time')) {
      if (label.childElementCount || isKfcOwnedNode(label)) continue;
      const at = startOf(label, live, Date.now());
      if (at) {
        liveSince.at = at;
        return;
      }
    }
  };
  // "4h 55m", "12m", or "4 h 55 min", in Kick's language.
  const uptimeText = (ms) => {
    const minutes = Math.max(1, Math.floor(ms / 60000));
    const lang = Object.prototype.hasOwnProperty.call(UI_TEXT, kickLang()) ? kickLang() : 'en';
    // Minutes are "min" outside English: a narrow "38 m" reads as metres in Czech.
    const say = (n, unit) => new Intl.NumberFormat(lang, {
      style: 'unit', unit, unitDisplay: lang === 'ja' || (unit === 'minute' && lang !== 'en') ? 'short' : 'narrow',
    }).format(n);
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return [h ? say(h, 'hour') : '', m || !h ? say(m, 'minute') : ''].filter(Boolean).join(' ');
  };
  const buildUptime = () => {
    readLiveSince();
    if (!liveSince.at) return null;
    const node = familyNode('div', 'kfc-info-uptime', familyIcon(UPTIME_ICON, 16),
      familyNode('span', '', uptimeText(Date.now() - liveSince.at)));
    node.title = uiText().partUptime;
    return node;
  };
  // Once a second, and writes only when the minute changed.
  const syncUptime = () => {
    readLiveSince();
    const shown = infoOverlay?.querySelector('.kfc-info-uptime span');
    if (!!shown !== !!liveSince.at) {
      if (infoOverlay?.querySelector('.kfc-info-stats')) scheduleInfoReclone();
      return;
    }
    const text = shown && uptimeText(Date.now() - liveSince.at);
    if (shown && shown.textContent !== text) shown.textContent = text;
  };

  // Three bars, for the rank.
  const RANK_ICON = ['M6 20v-6', 'M12 20V4', 'M18 20v-9'];
  // Kick's label beside the name ("#4 Top hourly gifted subs") as a number with
  // an icon. It stays Kick's node, with Kick's action on it, and says the rest
  // when it is pointed at. A label without a number has no rank to show, and
  // stays with the name as it is.
  const takeRank = (cardClone) => {
    const tag = cardClone.querySelector('.kfc-info-name [data-slot="tag"]');
    const rank = rankOf(tag?.textContent);
    if (!rank) return null;
    tag.classList.add('kfc-info-rank');
    tag.title = `${rank.place} ${rank.words}`.trim();
    const box = tag.querySelector('button') || tag;
    box.insertBefore(familyIcon(RANK_ICON, 16, 2.5), box.firstChild);
    return tag;
  };
  const rankOf = (text) => {
    const found = /#\s?(\d{1,4})(?!\d)/.exec(text || '');
    return found && { place: `#${found[1]}`, words: text.replace(found[0], '').trim() };
  };

  const CATEGORY_ICON = ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'];
  const LANGUAGE_ICON = ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18', 'M3 12h18',
    'M12 3c5 5 5 13 0 18', 'M12 3c-5 5-5 13 0 18'];
  const TAG_ICON = ['M4 4h8l8 8-8 8-8-8z', 'M8.5 8.5h.01'];
  const VIEWERS_ICON = ['M9 5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7', 'M2.5 20c0-7 13-7 13 0', 'M16 5.4a3.5 3.5 0 0 1 0 6.2', 'M18.5 14.8c2 1 3 2.7 3 5.2'];
  const FOLLOWERS_ICON = ['M12 20C5 15 3 12 3 8.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 9 1.8C21 12 19 15 12 20z'];
  // Languages streamed in on Kick beside the ones it is shown in.
  const STREAM_LANGUAGES = ('sq hy az be bn bs ca hr et tl ka he is kk lv lt mk fa sr sl sw ta te ur ' +
    'zh-Hans zh-Hant nb').split(' ');
  // Kick marks the stream's language no differently from a tag, so it is told
  // by its word: a language's name in English, in Kick's language or in itself.
  let languageNames = { lang: null, names: new Set() };
  const isLanguageName = (text) => {
    const lang = kickLang();
    if (languageNames.lang !== lang) {
      const names = new Set();
      for (const code of [...Object.keys(UI_TEXT), ...STREAM_LANGUAGES]) {
        for (const shownIn of ['en', lang, code]) {
          try {
            const name = new Intl.DisplayNames([shownIn], { type: 'language' }).of(code);
            if (name && name !== code) names.add(plainName(name));
          } catch (_) {}
        }
      }
      languageNames = { lang, names };
    }
    return languageNames.names.has(plainName(text));
  };
  // "Português (Brasil)" and "Čeština" as "português" and "čeština".
  const plainName = (text) => String(text || '').replace(/[(（].*$/, '').trim().toLowerCase();
  // Kick's captions badge ("Spanish +4") opens up when pointed at. Here it is
  // its short text, with the languages when pointed at.
  const takeCaptions = (tag) => {
    const badge = tag.matches(CAPTION_BADGE_SEL) ? tag : tag.querySelector(CAPTION_BADGE_SEL);
    const text = badge?.querySelector('svg')?.parentElement?.textContent.trim();
    if (!text) return null;
    const box = familyNode('span', 'kfc-info-tag', text);
    box.title = badge.getAttribute('aria-label') || '';
    putIcon(box, LANGUAGE_ICON);
    return box;
  };
  // Leaves a part its words and one icon before them: Kick's own on an event
  // pill, else the one given. Kick wraps a pill's words in boxes that scroll them
  // when pointed at, with margins that would make the gaps in the row differ.
  const putIcon = (node, paths) => {
    if (!node) return;
    const link = node.querySelector('a[href], button') || node;
    const icon = link.querySelector('svg') || familyIcon(paths, 16);
    const words = familyNode('span', 'kfc-info-words', link.textContent.trim());
    link.replaceChildren(icon, words);
    for (const el of [node, link]) el.classList.add('kfc-info-iconed');
  };
  // The followers as a number, with Kick's words for it when pointed at.
  const takeFollowers = (node) => {
    if (!node) return null;
    const number = Array.from(node.querySelectorAll('[title]'))
      .find((el) => /^\d+$/.test(el.getAttribute('title')));
    const box = familyNode('span', 'kfc-info-followers', (number || node).textContent.trim());
    box.title = node.textContent.trim();
    putIcon(box, FOLLOWERS_ICON);
    return box;
  };
  // On the channel's own page Kick writes the count out: a dot, the number and
  // a word, no icon. Here it is an icon and the number, as on the stream's page.
  const tidyViewers = (node) => {
    if (!node || node.querySelector('svg')) return node;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let word = null;
    while (walker.nextNode()) {
      const text = walker.currentNode.data.trim();
      if (text === '·') walker.currentNode.parentElement.classList.add('kfc-info-void');
      else if (/\p{L}/u.test(text)) word = walker.currentNode;
    }
    if (word && !/\d/.test(word.data)) word.parentElement.classList.add('kfc-info-hushed');
    node.insertBefore(familyIcon(VIEWERS_ICON, 16), node.firstChild);
    return node;
  };

  // Kick has two pages behind one address: the stream's, and the channel's own,
  // whose card has no title, category or tags. When the card turns into that one
  // while the stream info is up, the last ones seen stay.
  let keptInfo = { path: '', title: null, category: null, tags: [] };
  const keepInfo = (title, category, tags, live) => {
    const path = window.location.pathname;
    if (title) {
      const copy = (node) => node && node.cloneNode(true);
      keptInfo = { path, title: copy(title), category: copy(category), tags: tags.map(copy) };
      return { title, category, tags };
    }
    if (!live || keptInfo.path !== path || !keptInfo.title) return { title, category, tags };
    const again = {
      title: keptInfo.title.cloneNode(true),
      category: keptInfo.category && keptInfo.category.cloneNode(true),
      tags: keptInfo.tags.map((tag) => tag.cloneNode(true)),
    };
    // Kick's button to translate the title is not on the page to be pressed.
    again.title.querySelectorAll('button').forEach((btn) => btn.remove());
    const link = again.category?.closest('a[href]') || again.category?.querySelector('a[href]');
    if (link) {
      delete link.dataset.kfcNavWired;
      wireOverlayNavigation(link, null, new URL(link.getAttribute('href'), window.location.origin).href);
    }
    return again;
  };

  // Kick rings the picture of a channel that is live, which here says nothing
  // new: the stream is on screen. Its picture without the ring is the same one
  // in another variant.
  const dropLiveRing = (node) => {
    if (!node) return node;
    [node, ...node.querySelectorAll('[data-variant="live"]')].forEach((el) => {
      if (el.getAttribute('data-variant') === 'live') el.setAttribute('data-variant', 'default');
    });
    return node;
  };

  // The marked parts in boxes of our own: the picture, the title over a row
  // with the rest, Kick's buttons. Kick's boxes around them are left behind. A
  // card with neither a name nor a title marked is one this script doesn't
  // know, and stays as Kick laid it out.
  const layoutInfoLines = (cardClone) => {
    const part = (name) => cardClone.querySelector(`.kfc-info-${name}`);
    if (!part('name') && !part('title')) return cardClone;
    const tags = Array.from(cardClone.querySelectorAll('.kfc-info-tag'))
      .filter((tag) => !tag.querySelector('.kfc-info-tag'))
      .map((tag) => takeCaptions(tag) || tag);
    putIcon(cardClone.querySelector('.kfc-info-category-inline'), CATEGORY_ICON);
    tags.forEach((tag) => putIcon(tag, isLanguageName(tag.textContent) ? LANGUAGE_ICON : TAG_ICON));
    const viewers = tidyViewers(cardClone.querySelector(`${VIEWER_CHIP_SEL}, .kfc-info-viewer-inline`));
    const kept = keepInfo(part('title'), part('category'), tags, !!viewers);
    const stats = familyNode('div', 'kfc-info-stats', viewers, buildUptime(), takeRank(cardClone));
    const meta = familyNode('div', 'kfc-info-meta', part('name'), takeFollowers(part('followers')), kept.category, ...kept.tags);
    const lines = familyNode('div', 'kfc-info-lines', kept.title, familyNode('div', 'kfc-info-row', meta, stats));
    return familyNode('div', 'kfc-info-card', dropLiveRing(part('avatar')), lines, part('actions'));
  };

  const buildInfoClone = (source) => {
    const cardClone = source.cloneNode(true);
    transformClonedCard(cardClone, source);
    markInfoParts(cardClone);
    return layoutInfoLines(cardClone);
  };

  const recloneInfoOverlay = () => {
    infoOverlayPending = false;
    if (!infoOverlay || !infoOverlaySource) return;
    if (!document.body.contains(infoOverlaySource)) return;
    try {
      infoOverlay.replaceChildren(buildInfoClone(infoOverlaySource));
      applyInfoOverlayPrefs();
    } catch (err) {
      log('reclone info overlay failed:', err);
    }
  };

  const syncViewerCloneAttributes = () => {
    infoViewerAttrSyncPending = false;
    if (!infoOverlay || !infoViewerSource || !document.body.contains(infoViewerSource)) return;
    const viewerClone = infoOverlay.querySelector('.kfc-info-viewer-inline');
    if (!viewerClone) return;
    const sourceNodes = [infoViewerSource, ...infoViewerSource.querySelectorAll('*')];
    const cloneNodes = [viewerClone, ...viewerClone.querySelectorAll('*')];
    const total = Math.min(sourceNodes.length, cloneNodes.length);
    for (let i = 0; i < total; i++) {
      const source = sourceNodes[i];
      const clone = cloneNodes[i];
      const sourceStyle = source.getAttribute('style');
      if (sourceStyle == null) clone.removeAttribute('style');
      else clone.setAttribute('style', sourceStyle);
      if (i > 0) {
        const sourceClass = source.getAttribute('class');
        if (sourceClass == null) clone.removeAttribute('class');
        else clone.setAttribute('class', sourceClass);
      }
    }
  };

  const scheduleViewerAttrSync = () => {
    if (infoViewerAttrSyncPending) return;
    infoViewerAttrSyncPending = true;
    requestAnimationFrame(syncViewerCloneAttributes);
  };

  const onViewerSourceMutation = (mutations) => {
    if (mutations.some((mutation) => mutation.type === 'attributes')) {
      scheduleViewerAttrSync();
    }
    if (mutations.some((mutation) => mutation.type !== 'attributes')) {
      scheduleInfoReclone();
    }
  };

  const scheduleInfoReclone = () => {
    if (infoOverlayPending) return;
    infoOverlayPending = true;
    requestAnimationFrame(recloneInfoOverlay);
  };

  // Kick may re-mount the channel-info card or the viewer-count badge while
  // we're in fullscreen (SPA channel navigation, React reconciler swaps,
  // etc.). When that happens, our observers are stuck on the orphaned
  // original and the overlay would freeze on stale data. A body-level
  // observer watches for our tracked sources detaching and, when one does,
  // re-runs the relevant finder and re-attaches its sync observer. The
  // viewer source is only refound if we had one originally — if no viewer
  // badge was present at mount time, we don't keep searching (cheap-out).
  //
  // The new card need not be there in the frame the old one leaves (one that
  // waits for data comes later). With nothing to re-attach to, the card is
  // marked missing and looked for again every INFO_SOURCE_RETRY_MS until it
  // turns up; the overlay keeps its last clone meanwhile. A timer, not the
  // body observer: that one would run the search on every frame the page
  // changes. The viewer badge gets one more look when the card comes back
  // and is not polled for (its text fallback reads the whole page).
  const INFO_SOURCE_RETRY_MS = 1000;
  let infoSourceMissing = false;
  let infoViewerMissing = false;
  let infoSourceRetryTimer = 0;
  const scheduleInfoSourceRetry = () => {
    if (infoSourceRetryTimer) return;
    infoSourceRetryTimer = setTimeout(() => {
      infoSourceRetryTimer = 0;
      if (infoOverlay && infoSourceMissing) refindInfoSources();
    }, INFO_SOURCE_RETRY_MS);
  };
  const refindInfoSources = () => {
    if (!infoOverlay) return;
    let changed = false;
    let sourceBack = false;
    if (
      infoSourceMissing ||
      (infoOverlaySource && !document.body.contains(infoOverlaySource))
    ) {
      const newSource = findStreamerInfoSource();
      if (newSource && newSource !== infoOverlaySource) {
        if (infoOverlayObserver) infoOverlayObserver.disconnect();
        infoOverlaySource = newSource;
        infoOverlayObserver = new MutationObserver(scheduleInfoReclone);
        infoOverlayObserver.observe(newSource, {
          childList: true,
          subtree: true,
          characterData: true,
        });
        log('refindInfoSources: re-attached to streamer source');
        sourceBack = infoSourceMissing;
        infoSourceMissing = false;
        changed = true;
      } else if (!newSource && !infoSourceMissing) {
        if (infoOverlayObserver) infoOverlayObserver.disconnect();
        infoOverlayObserver = null;
        infoOverlaySource = null;
        infoSourceMissing = true;
        log('refindInfoSources: streamer source lost, no replacement yet');
        changed = true;
      }
    }
    if (
      (sourceBack && infoViewerMissing) ||
      (infoViewerSource && !document.body.contains(infoViewerSource))
    ) {
      const newViewer = findViewerCountSource();
      if (newViewer && newViewer !== infoViewerSource) {
        if (infoViewerObserver) infoViewerObserver.disconnect();
        infoViewerSource = newViewer;
        infoViewerObserver = new MutationObserver(onViewerSourceMutation);
        infoViewerObserver.observe(newViewer, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['style', 'class'],
        });
        log('refindInfoSources: re-attached to viewer source');
        infoViewerMissing = false;
        changed = true;
      } else if (!newViewer && !infoViewerMissing) {
        if (infoViewerObserver) infoViewerObserver.disconnect();
        infoViewerObserver = null;
        infoViewerSource = null;
        infoViewerMissing = true;
        log('refindInfoSources: viewer source lost, no replacement');
        changed = true;
      }
    }
    if (infoSourceMissing) scheduleInfoSourceRetry();
    if (changed) scheduleInfoReclone();
  };

  let infoBodyObserver = null;
  let infoBodyCheckPending = false;
  const startInfoSourceWatcher = () => {
    stopInfoSourceWatcher();
    // Chat messages are most of what changes, and neither the sources nor
    // Kick's chip is ever among them.
    const isChat = ({ target }) => !!target.closest?.('.kfc-chat-slot, #chatroom-messages');
    infoBodyObserver = new MutationObserver((mutations) => {
      if (infoBodyCheckPending || mutations.every(isChat)) return;
      infoBodyCheckPending = true;
      requestAnimationFrame(() => {
        infoBodyCheckPending = false;
        if (!infoOverlay) return;
        const sourceLost =
          infoOverlaySource && !document.body.contains(infoOverlaySource);
        const viewerLost =
          infoViewerSource && !document.body.contains(infoViewerSource);
        if (sourceLost || viewerLost) refindInfoSources();
        // Kick's chip mounts after fullscreen begins, and can come and go.
        syncInfoHost();
      });
    });
    infoBodyObserver.observe(document.body, { childList: true, subtree: true });
  };
  const stopInfoSourceWatcher = () => {
    if (infoBodyObserver) {
      infoBodyObserver.disconnect();
      infoBodyObserver = null;
    }
    infoBodyCheckPending = false;
    clearTimeout(infoSourceRetryTimer);
    infoSourceRetryTimer = 0;
    infoSourceMissing = false;
    infoViewerMissing = false;
  };

  // Kick's player shows its own viewer-count chip where the overlay sits by
  // default. The chip gives way while the overlay shows a count, and the
  // overlay starts below it when it has none. A chip that only says "LIVE"
  // gives way to an overlay in its corner. In script rather than :has(),
  // which cost a page-wide restyle per change (see the CSS). Writes only what
  // changed: it runs on every frame the page changes outside the chat.
  const syncInfoHost = () => {
    const host = infoOverlay?.parentElement;
    if (!host) return;
    const without = (name) => !infoOverlay.classList.contains(name);
    const hasCount = without('kfc-info-no-viewers') && !!infoOverlay.querySelector(VIEWER_CHIP_SEL);
    const chips = Array.from(host.querySelectorAll(CORNER_CHIP_SEL)).filter((el) => !infoOverlay.contains(el));
    const chipCounts = chips.some((el) => el.matches(VIEWER_CHIP_SEL));
    const inCorner = without('kfc-info-right') && without('kfc-info-bottom') && without('kfc-info-empty');
    const gives = hasCount || (chips.length > 0 && !chipCounts && inCorner);
    const state = gives && without('kfc-hidden') && without('kfc-idle') ? 'count' : '';
    if (host.getAttribute(INFO_HOST_ATTR) !== state) host.setAttribute(INFO_HOST_ATTR, state);
    const belowChip = !hasCount && chipCounts;
    if (infoOverlay.classList.contains('kfc-info-below-chip') !== belowChip) {
      infoOverlay.classList.toggle('kfc-info-below-chip', belowChip);
    }
  };

  const INFO_PART_SEL = {
    avatar: '.kfc-info-avatar',
    name: '.kfc-info-name',
    rank: '.kfc-info-rank',
    uptime: '.kfc-info-uptime',
    followers: '.kfc-info-followers',
    viewers: `${VIEWER_CHIP_SEL}, .kfc-info-viewer-inline`,
    title: '.kfc-info-title',
    category: '.kfc-info-category',
    tags: '.kfc-info-tag',
    actions: '.kfc-info-actions',
  };

  // The overlay's show/hide preferences live on its wrapper, not the card
  // clone — every reclone replaces the clone.
  const applyInfoOverlayPrefs = () => {
    if (!infoOverlay) return;
    infoOverlay.classList.toggle('kfc-hidden', infoHidden);
    for (const [key, part] of INFO_PARTS) {
      infoOverlay.classList.toggle(`kfc-info-no-${part}`, !infoParts[key]);
    }
    // A box with nothing to show would still take its place.
    const shown = (el) => INFO_PARTS.some(([key, part]) => infoParts[key] && el.matches(INFO_PART_SEL[part]));
    infoOverlay.querySelector('.kfc-info-lines')?.classList.toggle('kfc-info-void',
      !Array.from(infoOverlay.querySelectorAll('.kfc-info-title, .kfc-info-meta > *, .kfc-info-stats > *')).some(shown));
    const pictured = infoParts.infoShowAvatar && !!infoOverlay.querySelector(INFO_PART_SEL.avatar);
    infoOverlay.classList.toggle('kfc-info-pictured', pictured);
    infoOverlay.classList.toggle('kfc-info-buttons', !pictured && !!infoOverlay.querySelector('.kfc-info-card') &&
      !infoOverlay.querySelector('.kfc-info-lines:not(.kfc-info-void)'));
    infoOverlay.classList.toggle('kfc-info-empty',
      !INFO_PARTS.some(([key, part]) => infoParts[key] && infoOverlay.querySelector(INFO_PART_SEL[part])));
    infoOverlay.classList.toggle('kfc-info-right', infoPosition.endsWith('right'));
    infoOverlay.classList.toggle('kfc-info-bottom', infoPosition.startsWith('bottom'));
    for (const name of [...INFO_SIZES, ...INFO_STYLES]) {
      infoOverlay.classList.toggle(`kfc-info-${name}`, name === infoSize || name === infoStyle);
    }
    syncInfoHost();
    // Moving or resizing the overlay takes an open menu's button with it.
    placeAllPopups();
  };

  const mountInfoOverlay = (fsEl) => {
    unmountInfoOverlay();
    const source = findStreamerInfoSource();
    if (!source) {
      warn(
        'streamer info card not found — overlay disabled. Inspect Kick\'s channel-info element and add its selector to STREAMER_INFO_SELECTORS near the top of the userscript.'
      );
      return;
    }
    log('mountInfoOverlay: cloning source', source);

    const viewerSource = findViewerCountSource();
    if (viewerSource) {
      log('mountInfoOverlay: cloning viewer-count badge', viewerSource);
    } else {
      log('mountInfoOverlay: no viewer-count badge found');
    }

    const wrapper = document.createElement('div');
    wrapper.id = INFO_ID;
    // Set the viewer source BEFORE the initial clone+transform so
    // transformClonedCard can read it during mount, not just reclone.
    infoViewerSource = viewerSource;
    try {
      wrapper.appendChild(buildInfoClone(source));
    } catch (err) {
      log('initial clone failed:', err);
      infoViewerSource = null;
      return;
    }

    fsEl.appendChild(wrapper);
    infoOverlay = wrapper;
    startPopupAnchoring(fsEl);
    infoOverlaySource = source;
    // Honour the user's show/hide preferences.
    applyInfoOverlayPrefs();
    uptimeTimer = setInterval(syncUptime, 1000);

    // Re-clone the source on subtree / text mutations. Attribute mutations
    // are deliberately not observed — Kick's UI uses transitions driven by
    // attribute / class changes for hover and focus states, and re-cloning
    // on each tick would restart those animations. rAF debouncing coalesces
    // a burst of mutations into a single replace per frame. Both the
    // streamer card and the viewer-count badge feed into the same reclone
    // path for subtree/text changes. The viewer badge also observes style
    // / class attributes, but those only sync into the existing badge clone
    // so Kick's rolling digits can update without replacing the whole
    // overlay or disturbing tooltip portal clones.
    infoOverlayObserver = new MutationObserver(scheduleInfoReclone);
    infoOverlayObserver.observe(source, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    if (viewerSource) {
      infoViewerObserver = new MutationObserver(onViewerSourceMutation);
      infoViewerObserver.observe(viewerSource, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['style', 'class'],
      });
    }
    // Catch source replacement (Kick remounting the card mid-fullscreen)
    // by watching body for detachment and refinding on the next frame.
    startInfoSourceWatcher();
  };

  const unmountInfoOverlay = () => {
    // Also closes Kick's tooltip, which would otherwise be left open on the
    // page once fullscreen exits.
    setHoveredNative(null);
    stopPopupAnchoring();
    overlayTwins = new Map();
    stopInfoSourceWatcher();
    clearInterval(uptimeTimer);
    if (infoOverlayObserver) {
      infoOverlayObserver.disconnect();
      infoOverlayObserver = null;
    }
    if (infoViewerObserver) {
      infoViewerObserver.disconnect();
      infoViewerObserver = null;
    }
    if (infoOverlay) {
      infoOverlay.parentElement?.removeAttribute(INFO_HOST_ATTR);
      infoOverlay.remove();
      infoOverlay = null;
    }
    infoOverlaySource = null;
    infoViewerSource = null;
    infoOverlayPending = false;
    infoViewerAttrSyncPending = false;
  };

  // ── Buttons and menu ───────────────────────────────────────────────────
  // In fullscreen two buttons sit in the control bar of Kick's player, beside
  // its gear: chat, which opens and closes it, and Layout, whose menu shows where
  // the chat goes as pictures and leads to the other settings.
  const PLAYER_FRAME = 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z';
  const BAR_ICONS = {
    chat: ['M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M8 9h8', 'M8 12.5h5'],
    layout: [PLAYER_FRAME, 'M15 5v14', 'M3 13.5h12'],
    overlay: [PLAYER_FRAME, 'M13 9h4.5v6H13z'],
    info: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z', 'M12 11v5.5', 'M12 7.5v.01'],
    settings: ['M4 8h8', 'M18 8h2', 'M15 5.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5z', 'M4 16h2', 'M12 16h8', 'M9 13.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5z'],
  };
  let controls = null;
  // The fullscreen player the buttons are up in; null outside fullscreen.
  let controlsHost = null;

  const buildControls = () => {
    const barButton = (id, icon, order, action) => {
      const made = familyBarButton({
        icon: familyIcon(BAR_ICONS[icon]),
        label: '',
        order,
        // detail === 0 is a keyboard press: it has no pointer to have parked.
        onActivate: (e) => {
          if (controlsAcceptActivation({ pointer: !!e.detail })) action();
          else log('activation ignored:', id);
        },
      });
      made.button.id = id;
      return made;
    };
    const chat = barButton(BTN_ID, 'chat', 40, toggleSideChat);
    chat.button.setAttribute('aria-keyshortcuts', CHAT_KEY.toUpperCase());
    const settings = barButton(SETTINGS_BTN_ID, 'layout', 50, () => controls.menu.toggle(layoutPage, { from: settings.button }));
    controls = {
      chat,
      settings,
      bar: createFamilyBar({
        side: 'right',
        buttons: [chat, settings].map(({ button }) => button),
        wanted: () => !!controlsHost,
      }),
      menu: createFamilyMenu({
        id: SETTINGS_PANEL_ID,
        words: () => ({ close: uiText().closeSettings }),
        host: () => controlsHost || document.body,
        anchor: () => settings.button,
        onToggle: (open) => {
          settingsOpen = open;
          syncControlState();
          // The open menu holds the fade off, and an idle timer that ran out
          // meanwhile is not set again, so the full delay starts over.
          if (idleFsEl) onFsMouseMove();
        },
      }),
    };
  };

  // With the menu open and the cursor parked over a switch, the click that
  // brings the window back would flip it. Seen here before the menu sees it;
  // pointerdown as well as click, because a slider jumps on the press.
  for (const type of ['pointerdown', 'click']) {
    document.addEventListener(type, (e) => {
      if (!(e.target instanceof Element) || !e.target.closest(`#${SETTINGS_PANEL_ID}`)) return;
      const accepted = controlsAcceptActivation({
        // A pointerdown is always the pointer; a click is only keyboard when
        // detail is 0.
        pointer: type === 'pointerdown' || !!e.detail,
        // Let the click be the one that disarms the parked-pointer guard:
        // consuming it on the press would wave the click straight through.
        consume: type === 'click',
      });
      if (accepted) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  }

  const mountControls = (fsEl) => {
    controlsHost = fsEl;
    if (!controls) buildControls();
    syncControlState();
    updateBtnLabel();
    controls.bar.place();
  };

  const removeControls = () => {
    controlsHost = null;
    controls?.menu.close();
    controls?.bar.remove();
    document.getElementById(NOTICE_ID)?.remove();
  };

  const refreshSettings = () => controls?.menu.refresh();

  // The chat-width presets, smallest first.
  const chatWidthPresets = (t = uiText()) => [
    [t.compact, 280],
    [t.default, parseInt(CHAT_WIDTH, 10)],
    [t.wide, 520],
    [t.max, CHAT_WIDTH_MAX],
  ];
  const infoPositions = (t = uiText()) => [
    ['top-left', t.topLeft],
    ['top-right', t.topRight],
    ['bottom-left', t.bottomLeft],
    ['bottom-right', t.bottomRight],
  ];
  const infoSizes = (t = uiText()) => [['small', t.small], ['medium', t.medium], ['large', t.large]];
  const infoStyles = (t = uiText()) => [
    ['solid', t.styleSolid],
    ['soft', t.styleSoft],
    ['glass', t.styleGlass],
    ['none', t.styleNone],
  ];
  // The solid background has no opacity to set, and None has no background.
  const infoStyleHasOpacity = () => infoStyle === 'soft' || infoStyle === 'glass';

  // Reset settings is offered only while something differs from the defaults
  // (debug is left alone by the reset, so it doesn't count).
  const settingsAtDefaults = () =>
    chatWidth === parseInt(CHAT_WIDTH, 10) && chatSide === 'right' && !overlayMode &&
    !infoHidden && infoBgOpacity === 60 &&
    INFO_PARTS.every(([key, , , on]) => infoParts[key] === on) && infoPosition === INFO_POSITIONS[0] &&
    infoSize === INFO_SIZES[0] && infoStyle === INFO_STYLES[0] &&
    overlayOpacity === 55 && autoHideOverlayChat && autoHideControls &&
    !openChatAsOverlay && restoreChatOnFullscreen && !messagesOnly &&
    idleDelayMs === 4000 && !muteAds;

  // What every row does after it changed its setting.
  const settingChanged = () => {
    syncControlState();
    persistSettings();
  };
  const flipRow = (label, on, change, icon) => ({
    label,
    on,
    icon,
    flip: () => {
      change(!on);
      settingChanged();
    },
  });
  const pickRows = (choices, current, change) => choices.map(([value, label]) => ({
    label,
    checked: value === current,
    pick: () => {
      change(value);
      settingChanged();
    },
  }));
  const wordFor = (choices, current) => choices.find(([value]) => value === current)?.[1] || '';

  // The screen in small: where the chat is, or that there is none.
  const layoutPicture = (chat) => {
    const svg = document.createElementNS(FAMILY_SVG_NS, 'svg');
    const add = (tag, attrs) => {
      const node = document.createElementNS(FAMILY_SVG_NS, tag);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
      svg.appendChild(node);
    };
    for (const [name, value] of Object.entries({ viewBox: '0 0 72 42', width: 72, height: 42, 'aria-hidden': 'true', focusable: 'false' })) {
      svg.setAttribute(name, String(value));
    }
    add('rect', { x: 1, y: 1, width: 70, height: 40, rx: 6, fill: 'rgba(255,255,255,.05)', stroke: 'currentColor', 'stroke-width': 1.5 });
    if (chat) {
      const [x, y, width, height] = chat;
      add('rect', { x, y, width, height, rx: 3, fill: 'currentColor' });
      for (let line = y + 6; line < y + height - 3; line += 6) {
        add('path', { d: `M${x + 4} ${line}h${width - 8}`, stroke: '#121417', 'stroke-width': 1.8, 'stroke-linecap': 'round' });
      }
    }
    // The stream: a play mark in the middle of what the chat leaves free.
    const middle = !chat ? 36 : chat[0] > 30 ? chat[0] / 2 + 1 : (chat[0] + chat[2] + 71) / 2;
    add('path', { d: `M${middle - 4} 15.5l9 5.5-9 5.5z`, fill: 'currentColor' });
    return svg;
  };

  // The layout the chat has, or opens in.
  const chatOverVideo = () => (active ? overlayMode : openChatAsOverlay);

  const setLayout = (over, side) => {
    openChatAsOverlay = over;
    if (side) chatSide = side;
    if (active) overlayMode = over;
    settingChanged();
    if (active) nudgePlayerResize();
    // As with the Chat button: opening it while the player reloads can land on Kick's 404.
    else if (!controls?.chat.button.disabled) toggleSideChat();
  };

  const layoutPage = () => {
    const t = uiText();
    const broken = kickHealth.broken().map((name) => t[KICK_CHECK_WORDS[name]]);
    const over = chatOverVideo();
    const choice = (label, pic, checked, pick) => ({ label, pic: layoutPicture(pic), checked, pick });
    const layouts = [
      choice(t.atLeft, [4, 4, 20, 34], active && !over && chatSide === 'left', () => setLayout(false, 'left')),
      choice(t.atRight, [48, 4, 20, 34], active && !over && chatSide === 'right', () => setLayout(false, 'right')),
      choice(t.groupOverlay, [chatSide === 'left' ? 7 : 43, 9, 22, 24], active && over, () => setLayout(true)),
      choice(t.noChat, null, !active, () => { if (active) toggleSideChat(); }),
    ];
    return {
      title: 'Fullscreen Chat',
      icon: BAR_ICONS.layout,
      status: layouts.find((row) => row.checked)?.label,
      more: active ? `${chatWidth}px` : '',
      rows: [
        broken.length ? { warn: t.kickChanged, text: t.kickBroken.replace('{list}', broken.join(', ')) } : null,
        { head: t.layout, columns: 4 },
        ...layouts,
        { head: t.groupChat, columns: 4 },
        ...pickRows(chatWidthPresets(t).map(([label, width]) => [width, label]), chatWidth, (width) => {
          setChatWidth(width);
          nudgePlayerResize();
        }),
        {
          label: t.chatWidth, value: `${chatWidth}px`, now: chatWidth, min: CHAT_WIDTH_MIN, max: CHAT_WIDTH_MAX, step: 10,
          slide: (width) => {
            setChatWidth(width);
            nudgePlayerResize();
            return `${chatWidth}px`;
          },
        },
        flipRow(t.openOnFullscreen, restoreChatOnFullscreen, (on) => { restoreChatOnFullscreen = on; }),
        flipRow(t.messagesOnly, messagesOnly, (on) => { messagesOnly = on; }),
        { line: true },
        flipRow(t.groupInfo, !infoHidden, (on) => { infoHidden = !on; }),
        flipRow(t.muteAds, muteAds, (on) => {
          muteAds = on;
          updateAdMuteWatch();
        }),
        { label: t.moreSettings, page: settingsPage },
      ],
    };
  };

  const settingsPage = () => {
    const t = uiText();
    return {
      title: t.moreSettings,
      rows: [
        { label: t.groupOverlay, value: `${overlayOpacity}%`, page: overlayPage, icon: BAR_ICONS.overlay },
        { label: t.groupInfo, value: wordFor(infoPositions(t), infoPosition), page: infoPage, icon: BAR_ICONS.info },
        { label: t.groupControls, value: `${Math.round(idleDelayMs / 1000)}s`, page: controlsPage, icon: BAR_ICONS.settings },
        { line: true },
        settingsAtDefaults() ? null : {
          label: t.reset, danger: true, confirm: t.confirmReset, cancel: t.cancel, run: resetSessionSettings,
        },
      ],
    };
  };

  const overlayPage = () => {
    const t = uiText();
    return {
      title: t.groupOverlay,
      status: `${overlayOpacity}%`,
      rows: [
        {
          label: t.overlayOpacity, value: `${overlayOpacity}%`, now: overlayOpacity, min: 25, max: 90, step: 5,
          slide: (value) => {
            overlayOpacity = value;
            settingChanged();
            return `${value}%`;
          },
        },
        // The pictures place a chat beside the video; over it, the side is chosen here.
        chatOverVideo() ? flipRow(t.dockLeft, chatSide === 'left', (on) => {
          chatSide = on ? 'left' : 'right';
          nudgePlayerResize();
        }) : null,
        flipRow(t.autoHideOverlay, autoHideOverlayChat, (on) => {
          autoHideOverlayChat = on;
          onFsMouseMove();
        }),
      ],
    };
  };

  const infoPage = () => {
    const t = uiText();
    const shown = INFO_PARTS.filter(([key]) => infoParts[key]).length;
    return {
      title: t.groupInfo,
      status: `${shown}/${INFO_PARTS.length}`,
      more: wordFor(infoSizes(t), infoSize),
      rows: [
        { head: t.shownParts, columns: 3 },
        ...INFO_PARTS.map(([key, , word]) => ({
          ...flipRow(t[word], infoParts[key], (on) => { infoParts[key] = on; }),
          chip: true,
        })),
        { head: t.infoPosition, columns: 2 },
        ...pickRows(infoPositions(t), infoPosition, (value) => { infoPosition = value; }),
        { head: t.infoSize },
        ...pickRows(infoSizes(t), infoSize, (value) => { infoSize = value; }),
        { head: t.backdrop, columns: 4 },
        ...pickRows(infoStyles(t), infoStyle, (value) => { infoStyle = value; }),
        infoStyleHasOpacity() ? {
          label: t.opacity, value: `${infoBgOpacity}%`, now: infoBgOpacity, min: 0, max: 90, step: 5,
          slide: (value) => {
            infoBgOpacity = value;
            settingChanged();
            return `${value}%`;
          },
        } : null,
      ],
    };
  };

  const controlsPage = () => {
    const t = uiText();
    const seconds = () => `${Math.round(idleDelayMs / 1000)}s`;
    return {
      title: t.groupControls,
      rows: [
        flipRow(t.autoHideControls, autoHideControls, (on) => {
          autoHideControls = on;
          onFsMouseMove();
        }),
        {
          label: t.hideDelay, value: seconds(), now: Math.round(idleDelayMs / 1000), min: 2, max: 8,
          slide: (value) => {
            idleDelayMs = value * 1000;
            onFsMouseMove();
            persistSettings();
            return seconds();
          },
        },
      ],
    };
  };

  // The click that re-activates a backgrounded window or tab is delivered
  // straight into whatever sits under the parked cursor, and when that is one
  // of our controls the settings menu "randomly opens" on return. .kfc-unarmed
  // only covers the half of this where the stream info had faded away and is fading
  // back in; a switch shorter than idleDelayMs — or auto-hide turned off —
  // leaves it fully shown and armed, so the fade guard has nothing to
  // gate. Swallow activations for a beat after focus is regained instead: the
  // refocus click arrives within a frame, while a deliberate click takes far
  // longer to aim. Same guard catches the reflexive Space/Enter (pause the
  // stream) on return, which fires on whichever button the browser restored
  // focus to. Mirrors kick-quality-saver's LAUNCHER_FOCUS_GUARD_MS.
  //
  // The latch is set on the way OUT, and this is the whole point: 0.21.3 armed
  // the guard from the `focus` / `visibilitychange` handlers, i.e. only once the
  // return event had actually been delivered, on the assumption that it always
  // lands just before the reactivating click. It usually does, but the focus
  // change and the mouse event reach the page through different paths, so the
  // order is not guaranteed — and on the frames where the click wins the race
  // the guard is still unarmed and the menu opens exactly as before. Hence
  // `reactivationPending`, set while the window/tab is being left, which is
  // unambiguously before any of it: from then on no activation is honoured
  // until the guard has been seen to expire, whenever the focus event turns up.
  //
  // That latch is still a *clock*, though, and a clock can only cover the case
  // where coming back and clicking are one gesture. Focus often returns on its
  // own first — Cmd-Tab, the dock icon, swiping back to the fullscreen Space,
  // or an activating click that landed on the video — and the user clicks a
  // second or two later with the pointer still parked where they left it. By
  // then the 350ms have passed and the branch below actively *allows* the
  // activation, so the parked gear takes the click. Hence the second, untimed
  // half: `pointerParked`, which asks whether the pointer has moved at all
  // since the page was left. It has no window to lose a race against — it is
  // set on the way out and cleared only by real pointer movement — and it
  // swallows one activation before disarming, so the deliberate retry works.
  const CONTROLS_FOCUS_GUARD_MS = 350;
  let reactivationPending = false;
  let focusRegainedAt = 0;
  let pointerParked = false;
  // Both halves are for a click nobody aimed. Safari also says "focus" in the
  // middle of an ordinary press, so a press somewhere else than where the
  // pointer was when the page was left is taken as meant, whatever the clock says.
  const POINTER_PARKED_PX = 4;
  const PAGE_LEFT_MS = 500;
  let pointerAt = null;
  let leftAt = null;
  let pressAimed = false;
  const isAimedPress = (press, left, now) => !left || now - left.at < PAGE_LEFT_MS ||
    Math.hypot(press.clientX - left.x, press.clientY - left.y) > POINTER_PARKED_PX;
  const onWindowLeft = () => {
    leftAt = pointerAt && { ...pointerAt, at: Date.now() };
    reactivationPending = true;
    focusRegainedAt = 0;
    // Nothing the user does in another app moves the pointer over this page, so
    // a control activation that arrives with the pointer still sitting exactly
    // where it was left was aimed at whatever the user last had here — not at
    // the button the return happened to park it on.
    pointerParked = true;
    // Don't leave one of our controls focused while the window is in the
    // background: the browser restores that focus on return, and a restored
    // button is armed for the reflexive Space/Enter meant to un-pause the
    // stream. Keyboard activations deliberately keep focus (see
    // wireControlButton), so leaving is the only safe point to drop it.
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused.closest(KFC_OWN_UI_SEL)) focused.blur();
  };
  const onWindowReturned = () => {
    // First observation wins, so a second focus event can't extend the window.
    if (!focusRegainedAt) focusRegainedAt = Date.now();
  };
  // window blur/focus cover an app or window switch — visibilityState stays
  // 'visible' for those — and visibilitychange covers a tab switch or minimise.
  window.addEventListener('blur', onWindowLeft);
  window.addEventListener('focus', onWindowReturned);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') onWindowLeft();
    else onWindowReturned();
  });
  // Any real pointer movement over the page proves the user is aiming again.
  // Capture on window so it is seen before the menu's own capture handlers,
  // and trusted-only so the keep-alive nudges (which are mousemove, not
  // pointermove, but check anyway) can't clear it. Non-mouse input clears it
  // too: a touch tap has no movement to offer, so gating it would swallow every
  // first tap after a return.
  window.addEventListener('pointermove', (e) => {
    if (!e.isTrusted) return;
    pointerParked = false;
    pointerAt = { x: e.clientX, y: e.clientY };
  }, true);
  window.addEventListener('pointerdown', (e) => {
    if (!e.isTrusted) return;
    if (e.pointerType && e.pointerType !== 'mouse') pointerParked = false;
    pressAimed = isAimedPress(e, leftAt, Date.now());
  }, true);
  // `pointer` — this activation came from the pointer, so the parked-pointer
  // half applies (keyboard activations are covered by dropping focus in
  // onWindowLeft). `consume` — this is the activation that would actually *do*
  // something, so disarming here is what lets the deliberate retry through; a
  // pointerdown check must not consume, or the click 50ms behind it walks in.
  const controlsAcceptActivation = ({ pointer = true, consume = true } = {}) => {
    if (pointer && pressAimed) return true;
    if (pointer && pointerParked) {
      if (consume) pointerParked = false;
      log('activation ignored, pointer has not moved since the page was left');
      return false;
    }
    const now = Date.now();
    // Second source for the timed half: focus can leave for an iframe or the
    // browser's own chrome without the top-level window seeing a `blur`, so the
    // latch may never have been set. A focus regain we *did* see is enough on
    // its own to distrust an activation landing right behind it.
    if (focusRegainedAt && now - focusRegainedAt < CONTROLS_FOCUS_GUARD_MS) {
      log('activation ignored, window just regained focus');
      return false;
    }
    if (!reactivationPending) return true;
    // The return event may not have been dispatched yet; the activation itself
    // proves the window is active again, so start the guard here if nothing
    // else has. Either way this activation falls inside it and is dropped.
    if (!focusRegainedAt && document.hasFocus()) focusRegainedAt = now;
    if (focusRegainedAt && now - focusRegainedAt >= CONTROLS_FOCUS_GUARD_MS) {
      reactivationPending = false;
      return true;
    }
    log('activation ignored, window is still inside the refocus guard');
    return false;
  };

  const toggleSideChat = () => {
    const target = document.fullscreenElement || document.webkitFullscreenElement;
    log('toggle chat, fullscreen target:', target, 'active:', active);
    if (!target) return;
    reopenAfterQuality = false; // the user decides now
    try {
      if (active) disableSideChat(target);
      else enableSideChat(target);
    } catch (err) {
      log('toggle failed:', err);
    }
    refreshSettings(); // the picture of the layout
  };

  // ── Keyboard shortcut ──────────────────────────────────────────────────
  // H opens and closes the side chat in fullscreen. Not C, which would match
  // Twitch: Kick's player uses it to make a clip.
  const CHAT_KEY = 'h';
  // Anything that takes typed text, the chat's message box included. Sliders,
  // switches and buttons take no letters, so one left focused doesn't block it.
  const TYPING_SEL =
    'input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]), ' +
    'textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]';
  const isTypingTarget = (el) =>
    !!el && (!!el.isContentEditable || !!el.closest?.(TYPING_SEL));
  // The letter typed; the key's position only where the layout types no Latin
  // letters there (Cyrillic, Arabic, Greek…).
  const isChatKey = (e) => {
    const key = (e.key || '').toLowerCase();
    return key === CHAT_KEY || (!/^[a-z]$/.test(key) && key.length === 1 && e.code === 'KeyH');
  };
  const onChatShortcut = (e) => {
    if (!isChatKey(e) || !e.isTrusted || e.repeat || e.isComposing || e.defaultPrevented) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    // composedPath: the target is retargeted when the field is in a shadow root.
    if (isTypingTarget(e.composedPath?.()[0] || e.target) || isTypingTarget(document.activeElement)) return;
    // The button is there only while the player is fullscreen, and is disabled
    // while the player reloads, when opening the chat can land on Kick's 404.
    if (!controlsHost || (!active && controls.chat.button.disabled)) return;
    if (!controlsAcceptActivation({ pointer: false })) return;
    e.preventDefault();
    toggleSideChat();
  };
  document.addEventListener('keydown', onChatShortcut);

  // Reflect the current per-session preferences onto our own nodes (the wrap,
  // chat slot, buttons, info overlay) and a documentElement CSS variable.
  // Deliberately avoids classes on fsEl: Kick's React rewrites fsEl's className
  // on re-render (e.g. during a resize) and would strip them, reverting the
  // controls. Safe to call repeatedly.
  const syncControlState = () => {
    const t = uiText();
    const overlayActive = overlayMode && active;
    document.documentElement.style.setProperty(
      '--kfc-overlay-opacity',
      (overlayOpacity / 100).toFixed(2)
    );
    document.documentElement.style.setProperty(
      '--kfc-info-bg-opacity',
      (infoBgOpacity / 100).toFixed(2)
    );
    // Video keeps full width in overlay mode; otherwise fall back to the shrink
    // calc by removing the override. --kfc-control-inset keeps Kick's full-width
    // bottom controls (the timeline) out from under the floating chat: it equals
    // the chat width in overlay mode (tracking live resize via --kfc-chat-width)
    // and is 0 otherwise (side mode already shrinks the whole player layer).
    if (overlayActive) {
      document.documentElement.style.setProperty('--kfc-video-width', '100%');
      document.documentElement.style.setProperty('--kfc-control-inset', 'var(--kfc-chat-width, 340px)');
    } else {
      document.documentElement.style.removeProperty('--kfc-video-width');
      document.documentElement.style.removeProperty('--kfc-control-inset');
    }

    // Chat-side docking. The .kfc-chat-left class flips the chat slot / divider
    // to the left edge (CSS); the variables below shift the player layers so
    // they don't overlap the left-docked chat. All offsets reference
    // --kfc-chat-width so they track live resize.
    const dockLeft = chatSide === 'left' && active;
    const chatWidthVar = 'var(--kfc-chat-width, 340px)';
    document.documentElement.classList.toggle('kfc-chat-left', chatSide === 'left');
    // Side mode shrinks the player, so push it right by the chat width.
    if (dockLeft && !overlayActive) {
      document.documentElement.style.setProperty('--kfc-video-shift', chatWidthVar);
    } else {
      document.documentElement.style.removeProperty('--kfc-video-shift');
    }
    // Overlay mode keeps the player full-width, so instead nudge the full-width
    // bottom controls row right so it clears the floating chat.
    if (dockLeft && overlayActive) {
      document.documentElement.style.setProperty('--kfc-control-shift', chatWidthVar);
    } else {
      document.documentElement.style.removeProperty('--kfc-control-shift');
    }
    // Keep the top-left info overlay clear of the chat in either mode.
    if (dockLeft) {
      document.documentElement.style.setProperty('--kfc-info-offset', chatWidthVar);
    } else {
      document.documentElement.style.removeProperty('--kfc-info-offset');
    }
    if (active && !dockLeft) {
      document.documentElement.style.setProperty('--kfc-info-right-offset', chatWidthVar);
    } else {
      document.documentElement.style.removeProperty('--kfc-info-right-offset');
    }

    if (chatSlot) {
      const overlayIdle =
        overlayActive && autoHideOverlayChat && chatSlot.classList.contains('kfc-idle');
      chatSlot.classList.toggle('kfc-overlay', overlayActive);
      chatSlot.classList.toggle('kfc-messages-only', messagesOnly);
      syncChatExtras();
      chatSlot.classList.toggle('kfc-overlay-idle', overlayIdle);
      if (resizeHandle) resizeHandle.classList.toggle('kfc-overlay-idle', overlayIdle);
      if (threadHost) threadHost.classList.toggle('kfc-overlay-idle', overlayIdle);
    } else if (resizeHandle) {
      resizeHandle.classList.remove('kfc-overlay-idle');
    }

    applyInfoOverlayPrefs();

    if (!controls) return;
    // The word "chat" in these labels is load-bearing. kick-quality-saver finds
    // Kick's player gear by its label with, among others,
    // `button[aria-label*="settings" i]:not([aria-label*="chat" i])`. Keep "chat"
    // away from the leading verb, though: CHAT_TOGGLE_RE / SHOW_CHAT_RE match
    // `open|close|…` followed by "chat".
    controls.settings.set({
      text: t.layout,
      label: `${t.layout} · ${settingsOpen ? t.closeSettings : t.openSettings}`,
      open: settingsOpen,
    });
  };

  // Idle auto-hide: fade Kick's bar and the stream info when the user stops moving the
  // mouse, mirroring how Kick's own controls overlay disappears. Any
  // mousemove on the fullscreen element brings it back instantly. Defaults to
  // 4000ms because Kick's controls fade noticeably later than the standard
  // 3000ms HTML5-video-player default.
  let idleTimer = 0;
  let idleFsEl = null;
  // Estimate of how long Kick keeps its own controls/timeline visible after the
  // last pointer activity. We can't read Kick's internal timer, so when the
  // user's configured delay exceeds this we synthesize pointer activity on the
  // player to keep Kick's timeline alive in step with our overlay (see
  // startKeepAlive). Slightly off from Kick's real value only shifts the joint
  // fade by the difference — both still disappear together within ~1s.
  const KICK_NATIVE_IDLE_MS = 4000;
  // Re-nudge well inside the native window so Kick never times out mid-keepalive.
  const KICK_KEEPALIVE_INTERVAL_MS = 2000;
  let keepAliveInterval = 0;
  let keepAliveFinalTimer = 0;
  // Reset Kick's idle timer by dispatching an untrusted mousemove on the player.
  // onFsMouseMove ignores untrusted events, so this keeps Kick's controls up
  // without resetting our own idle timer.
  const nudgeKickControls = () => {
    if (!idleFsEl) return;
    const target = queryPlayerVideo(idleFsEl) || idleFsEl;
    const rect = target.getBoundingClientRect();
    target.dispatchEvent(new MouseEvent('mousemove', {
      bubbles: true,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
    }));
  };
  const stopKeepAlive = () => {
    if (keepAliveInterval) { clearInterval(keepAliveInterval); keepAliveInterval = 0; }
    if (keepAliveFinalTimer) { clearTimeout(keepAliveFinalTimer); keepAliveFinalTimer = 0; }
  };
  // Keep Kick's native timeline visible until our overlay is about to fade, so
  // both disappear together at idleDelayMs instead of Kick fading at its shorter
  // fixed delay. Only needed when the configured delay outlasts Kick's own.
  const startKeepAlive = () => {
    stopKeepAlive();
    if (!idleFsEl) return;
    // With the fade turned off the bar our buttons sit in has to stay up.
    if (!autoHideControls) {
      keepAliveInterval = setInterval(nudgeKickControls, KICK_KEEPALIVE_INTERVAL_MS);
      return;
    }
    if (idleDelayMs <= KICK_NATIVE_IDLE_MS) return;
    // The final nudge fires this long before idle so Kick's controls fade
    // KICK_NATIVE_IDLE_MS later — i.e. exactly when our overlay fades.
    const fireFinalAt = idleDelayMs - KICK_NATIVE_IDLE_MS;
    if (fireFinalAt > KICK_KEEPALIVE_INTERVAL_MS) {
      keepAliveInterval = setInterval(nudgeKickControls, KICK_KEEPALIVE_INTERVAL_MS);
    }
    keepAliveFinalTimer = setTimeout(() => {
      stopKeepAlive();
      nudgeKickControls();
    }, fireFinalAt);
  };
  // Kick's own controls fade on a fixed internal timer (~KICK_NATIVE_IDLE_MS),
  // so for delays shorter than that its timeline lingers after our overlay is
  // gone. We can't shorten Kick's timer, so we hide its controls ourselves the
  // moment we go idle. Pure opacity + pointer-events only — no height/layout
  // changes — so the timeline never shifts off the bottom of the player.
  let fadedKickControls = null;
  let kickControlsObserver = null;
  let kickControlsReapplyTimer = 0;
  // Locate Kick's controls cluster: start at the seekbar/timeline and climb to
  // the top of the subtree that does NOT contain the <video>, so we fade the
  // controls overlay without ever touching the video layer.
  //
  // **Search Kick's player layers, never the whole fullscreen element.** The
  // docked chat is a child of fsEl too, so an `fsEl.querySelector` for the
  // seekbar can match something inside the chat — and since the climb below
  // stops at the top-level child of fsEl, what it then returns is the chat slot
  // itself, which we promptly fade to `opacity: 0`. That is the "chat goes
  // black about a second after the timeline hides" bug: it needs Kick's own
  // seekbar to be absent from the DOM at the moment of the lookup (Kick
  // unmounts its controls while they are hidden), which is exactly when the
  // reapply pass runs — and the pass is driven by DOM churn that the chat's own
  // message stream provides, hence the one-second delay rather than an
  // immediate blackout. Both halves are fixed: the search is scoped to the
  // marked video layers (falling back to fsEl only when side chat is not up and
  // there are no markers), and whatever the climb produces is refused if it is
  // one of ours.
  const findKickControlsLayer = (fsEl) => {
    // Marked player layers first; fsEl only as a last resort, for the case
    // where Kick's controls sit outside every marked layer. That fallback is
    // safe now only because both filters below apply to it.
    const scopes = videoRoots.length ? [...videoRoots, fsEl] : [fsEl];
    let seek = null;
    for (const scope of scopes) {
      for (const candidate of scope.querySelectorAll('[class*="seekbar" i], [role="slider"]')) {
        if (isKfcOwnedNode(candidate)) continue;
        seek = candidate;
        break;
      }
      if (seek) break;
    }
    if (!seek) return null;
    let node = seek;
    while (
      node.parentElement &&
      node.parentElement !== fsEl &&
      !queryPlayerVideo(node.parentElement)
    ) {
      node = node.parentElement;
    }
    if (isKfcOwnedNode(node) || (chatSlot && node.contains(chatSlot))) {
      log('controls-layer lookup landed on our own UI, refusing to fade it');
      return null;
    }
    return node;
  };
  const applyKickControlsFade = (layer) => {
    layer.style.setProperty('opacity', '0', 'important');
    layer.style.setProperty('pointer-events', 'none', 'important');
  };
  const clearKickControlsFade = (layer) => {
    layer.style.removeProperty('opacity');
    layer.style.removeProperty('pointer-events');
  };
  // Kick's React reconciler can re-mount the controls layer mid-idle, which
  // would drop our inline fade. Re-find and re-apply when that happens. We watch
  // childList only (not attributes) so the seekbar's per-frame style ticks don't
  // trigger it — only genuine node add/remove (re-mounts) do.
  const reapplyKickControlsHidden = () => {
    if (!fadedKickControls || !idleFsEl) return;
    const layer = findKickControlsLayer(idleFsEl);
    if (!layer) return;
    if (layer !== fadedKickControls) {
      clearKickControlsFade(fadedKickControls);
      fadedKickControls = layer;
    }
    applyKickControlsFade(layer);
  };
  const stopKickControlsWatch = () => {
    if (kickControlsObserver) {
      kickControlsObserver.disconnect();
      kickControlsObserver = null;
    }
    if (kickControlsReapplyTimer) {
      clearTimeout(kickControlsReapplyTimer);
      kickControlsReapplyTimer = 0;
    }
  };
  const setKickControlsHidden = (hidden) => {
    if (hidden) {
      if (fadedKickControls || !idleFsEl) return;
      const layer = findKickControlsLayer(idleFsEl);
      if (!layer) return;
      fadedKickControls = layer;
      applyKickControlsFade(layer);
      kickControlsObserver = new MutationObserver(() => {
        if (kickControlsReapplyTimer) return;
        kickControlsReapplyTimer = setTimeout(() => {
          kickControlsReapplyTimer = 0;
          reapplyKickControlsHidden();
        }, 100);
      });
      // Watch Kick's player layers, not the whole fullscreen element: with the
      // chat docked inside fsEl, every arriving message would otherwise wake
      // this observer (and, before the scoping above, drive the mis-targeted
      // reapply that blacked the chat out).
      const watchScopes = videoRoots.length ? videoRoots : [idleFsEl];
      watchScopes.forEach((scope) =>
        kickControlsObserver.observe(scope, { childList: true, subtree: true })
      );
    } else {
      stopKickControlsWatch();
      if (fadedKickControls) {
        clearKickControlsFade(fadedKickControls);
        fadedKickControls = null;
      }
    }
  };
  // How long the stream info stays click-through after it starts fading back in.
  // Must match its opacity transition (see .kfc-unarmed).
  const CONTROLS_FADE_MS = 200;
  let controlsArmTimer = 0;
  const cancelControlsArm = () => {
    if (controlsArmTimer) {
      clearTimeout(controlsArmTimer);
      controlsArmTimer = 0;
    }
  };
  // What setIdle last drew: 'awake', 'idle' (chat faded, controls kept) or
  // 'controls-idle'; null before the first call.
  let appliedIdleState = null;
  const setIdle = (idle) => {
    const effectiveIdle = idle && !settingsOpen;
    const controlsIdle = effectiveIdle && autoHideControls;
    appliedIdleState = controlsIdle ? 'controls-idle' : effectiveIdle ? 'idle' : 'awake';
    const info = document.getElementById(INFO_ID);
    if (controlsIdle) setHoveredNative(null);
    if (info) {
      // Only the idle -> visible transition arms; a plain mousemove while the
      // line is up must not, or a moving pointer would keep it unclickable.
      const wasIdle = info.classList.contains('kfc-idle');
      info.classList.toggle('kfc-idle', controlsIdle);
      if (controlsIdle || wasIdle) {
        cancelControlsArm();
        info.classList.toggle('kfc-unarmed', !controlsIdle);
      }
      if (!controlsIdle && wasIdle) {
        controlsArmTimer = setTimeout(() => {
          controlsArmTimer = 0;
          document.getElementById(INFO_ID)?.classList.remove('kfc-unarmed');
        }, CONTROLS_FADE_MS);
      }
      syncInfoHost();
    }
    if (chatSlot) chatSlot.classList.toggle('kfc-idle', effectiveIdle);
    setKickControlsHidden(controlsIdle);
    syncControlState();
  };
  const onFsMouseMove = (e) => {
    // Ignore the synthetic events we dispatch to keep Kick's controls alive —
    // only real pointer movement should reset our idle timer.
    if (e && !e.isTrusted) return;
    // Paint the resume cursor on whatever the pointer is over, while the
    // side layout is up (that is the only time the video is click-through).
    // Only a real move re-evaluates it: this handler is also called with no
    // event from a dozen places (fullscreen entry, settings changes, chat
    // open/close), and those must not strip the cursor from an element the
    // pointer is still sitting on.
    if (!active) resetSurfaceCursor();
    else if (e) applySurfaceCursor(e.target);
    // A real move while everything is already showing changes nothing setIdle
    // draws, and its syncControlState() alone is some 25 DOM lookups and a
    // dozen style writes — on every mouse event. Only push the fade back then.
    // The calls without an event (entry, settings, chat open/close) always
    // redraw, since the elements may be new.
    if (!e || appliedIdleState !== 'awake') setIdle(false);
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => setIdle(true), idleDelayMs);
    startKeepAlive();
  };
  const startIdleTracking = (fsEl) => {
    stopIdleTracking();
    idleFsEl = fsEl;
    fsEl.addEventListener('mousemove', onFsMouseMove);
    onFsMouseMove();
  };
  const stopIdleTracking = () => {
    resetSurfaceCursor();
    if (idleFsEl) idleFsEl.removeEventListener('mousemove', onFsMouseMove);
    idleFsEl = null;
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = 0;
    }
    stopKeepAlive();
    setIdle(false);
    // Leaving fullscreen takes the stream info down; don't leave an arm timer behind.
    cancelControlsArm();
  };

  // Kick changes <html lang> without a reload (its language menu), so what is up
  // is relabelled in place.
  const relabelControls = () => {
    if (!controlsHost) return;
    setChatBarOpen(!!chatSlot && chatSlot.classList.contains('kfc-bar-open'));
    syncControlState();
    updateBtnLabel();
    refreshSettings();
  };
  let labelledLang = kickLang();
  new MutationObserver(() => {
    const lang = kickLang();
    if (lang === labelledLang) return;
    labelledLang = lang;
    log('language changed to', lang || '(none)', '- relabelling');
    relabelControls();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  // When Kick's own hide-chat button toggles data-chat="false", tear down our layout
  // so the empty chat slot collapses and our "Chat" button reappears.
  // Within the reconcile-guard window opened by enableSideChat, a `false`
  // value is treated as Kick's React committing the previous "hidden" state
  // before our sync click took effect — we re-assert "true" instead of
  // tearing down.
  const dataChatObserver = new MutationObserver((muts) => {
    if (!active || suppressObserver) return;
    for (const m of muts) {
      if (m.attributeName !== 'data-chat') continue;
      const val = m.target.getAttribute?.('data-chat');
      if (val === 'false') {
        if (Date.now() < enableSyncUntil) {
          log('data-chat=false within reconcile guard, re-asserting true');
          // Single-shot: clear the guard so a subsequent React commit (or a
          // real user "hide chat" click later in the same window) can tear
          // the layout down normally.
          enableSyncUntil = 0;
          suppressObserver = true;
          setKickDataChat('true');
          queueMicrotask(() => {
            suppressObserver = false;
          });
          break;
        }
        const fs = document.fullscreenElement || document.webkitFullscreenElement;
        if (fs) {
          log('detected data-chat=false, tearing down side-chat layout');
          disableSideChat(fs);
        }
        break;
      }
    }
  });
  dataChatObserver.observe(document.documentElement, {
    subtree: true,
    attributes: true,
    attributeFilter: ['data-chat'],
  });

  // ── Self-check ───────────────────────────────────────────────────────────
  // Notices when Kick changed something this script relies on, for the note in
  // the settings card. createKickHealth() is the same in every kick-* script.
  //
  // Each check answers true (this part works), false (it is broken) or null
  // (can't tell from this page). A missing element is NOT a reason for false:
  // an offline channel, a signed-out viewer, a closed menu and a slow load all
  // look like that. false needs evidence that the part should be there, and has
  // to hold for the whole grace period. One true, or another page, clears it.
  // Nothing is stored or sent.
  const KICK_CHECK_MS = 5000;
  const KICK_CHECK_GRACE_MS = 20000;
  const createKickHealth = (checks) => {
    const since = new Map();
    const broken = new Set();
    let page = null;
    let lastRun = 0;
    return {
      // Runs every check; true when the list of broken parts changed.
      run(now, currentPage) {
        const before = [...broken].join();
        if (currentPage !== page) {
          page = currentPage;
          since.clear();
          broken.clear();
        }
        // After a gap (a hidden tab, a sleeping computer) the page may still be
        // catching up, so the grace period starts again.
        if (now - lastRun > KICK_CHECK_MS * 3) since.clear();
        lastRun = now;
        for (const [name, check] of Object.entries(checks)) {
          let works = null;
          try {
            works = check();
          } catch (_) { /* a check that throws can't tell */ }
          if (works === false) {
            if (!since.has(name)) since.set(name, now);
            if (now - since.get(name) >= KICK_CHECK_GRACE_MS) broken.add(name);
          } else {
            since.delete(name);
            if (works === true) broken.delete(name);
          }
        }
        return [...broken].join() !== before;
      },
      broken: () => [...broken],
    };
  };

  // A channel page with its live stream playing: the one place where Kick always
  // shows the chat and the channel card. VODs, clips and offline channels may
  // have neither.
  const onLiveChannel = () =>
    /^\/[^/]+\/?$/.test(location.pathname) &&
    queryPlayerVideo(document.fullscreenElement || document.webkitFullscreenElement)?.duration === Infinity;
  const checkChatWorks = () => {
    if (active) return true;
    if (!onLiveChannel()) return null;
    return !!findChat();
  };
  // Also a second chance: a card Kick rendered after fullscreen was entered is
  // picked up here.
  const checkInfoWorks = () => {
    if (infoOverlay && !infoSourceMissing) return true;
    if (!onLiveChannel()) return null;
    if (!findStreamerInfoSource()) return false;
    if (!infoOverlay) mountInfoOverlay(document.fullscreenElement || document.webkitFullscreenElement);
    return !!infoOverlay;
  };
  const KICK_CHECK_WORDS = { chat: 'groupChat', info: 'groupInfo' };
  const kickHealth = createKickHealth({ chat: checkChatWorks, info: checkInfoWorks });
  let kickCheckTimer = 0;
  const runKickChecks = () => {
    if (document.hidden) return;
    if (!kickHealth.run(Date.now(), location.pathname)) return;
    const broken = kickHealth.broken();
    if (broken.length) warn('self-check: Kick changed something, not working:', broken.join(', '));
    refreshSettings();
  };
  // Only in fullscreen, where the script has something to do.
  const startKickChecks = () => {
    if (!kickCheckTimer) kickCheckTimer = setInterval(runKickChecks, KICK_CHECK_MS);
  };
  const stopKickChecks = () => {
    clearInterval(kickCheckTimer);
    kickCheckTimer = 0;
  };

  const onFullscreenChange = () => {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) {
      injectStyles();
      // Only react when fullscreening something that looks like the player.
      const looksLikePlayer =
        VIDEO_WRAPPER_SELECTORS.some((s) => fsEl.matches?.(s) || fsEl.querySelector?.(s)) ||
        !!queryPlayerVideo(fsEl);
      if (!looksLikePlayer) return;
      mountControls(fsEl);
      // Built from Kick's own markup, so a surprise in there must not take the
      // side chat and the controls down with it.
      try {
        mountInfoOverlay(fsEl);
      } catch (err) {
        warn('stream info overlay failed, going on without it:', err);
      }
      startVideoLoadingMonitor(fsEl);
      startIdleTracking(fsEl);
      startKickChecks();
      // Auto-open the side chat on fullscreen entry when the setting is on.
      // Deferred a tick so Kick's player tree finishes mounting; enableSideChat
      // itself waits for the video to be ready before touching the DOM.
      if (restoreChatOnFullscreen) {
        setTimeout(() => {
          const currentFs = document.fullscreenElement || document.webkitFullscreenElement;
          if (currentFs === fsEl && !active) enableSideChat(fsEl);
        }, 0);
      }
    } else {
      // Exiting fullscreen — clean up.
      clearPendingEnable();
      reopenAfterQuality = false;
      stopVideoLoadingMonitor();
      stopIdleTracking();
      stopKickChecks();
      if (active) {
        // We need to operate against the previous fullscreen element; rebuild from current DOM.
        const parent = chatSlot?.parentElement;
        if (parent) disableSideChat(parent);
      }
      unmountInfoOverlay();
      removeControls();
    }
  };

  // ── Mute ads ───────────────────────────────────────────────────────────
  // Kick's mid-roll ads are stitched into the stream and play in the normal
  // player, so there is nothing to block or skip, but they can be muted.
  // While an ad runs Kick's player renders a few pieces of ad UI that carry
  // stable, unlocalised markers (read from Kick's player bundle): the progress
  // bar (aria-label "Ad progress", shown whenever the break has a countdown),
  // the transparent "Visit advertiser" button (data-testid ad-click-overlay)
  // and, on skippable ads, the ad control bar's test ids. The "Ad 1 of 1 · 25s
  // left" label has no marker and its text is localised, so it isn't used.
  //
  // Polled, not observed: an observer on the page would wake for every chat
  // message, and the poll only runs while the setting is on. The player's
  // videos are muted through `video.muted`; the volume is never touched. Only
  // videos that were audible get muted, and only those are unmuted when the
  // break ends — a stream muted beforehand stays muted. If a
  // muted video is unmuted during the break (the user pressed Kick's mute
  // button), it is left alone for the rest of that break. The end of a break
  // waits AD_END_GRACE_MS, so back-to-back ads ("Ad 1 of 2" → "Ad 2 of 2")
  // don't let a moment of ad audio through between them.
  const AD_MARKER_SEL = [
    '[aria-label="Ad progress"]',
    '[data-testid="ad-click-overlay"]',
    '[data-testid="ad-skip"]',
    '[data-testid="ad-skip-countdown"]',
    '[data-testid="ad-learn-more"]',
  ].join(', ');
  const AD_POLL_MS = 400;
  const AD_END_GRACE_MS = 1200;
  let adPollTimer = 0;
  let adBreakActive = false;
  let adLastSeenAt = 0;
  // Videos looked at during this break (muted by us or not), and the ones we
  // muted and will unmute when it ends.
  let adSeenVideos = new Set();
  let adMutedVideos = new Set();

  const onAdMutedVolumeChange = (e) => {
    const video = e.currentTarget;
    if (video.muted || !adMutedVideos.has(video)) return;
    // Unmuted mid-break: the user wants the sound. Stop tracking it.
    video.removeEventListener('volumechange', onAdMutedVolumeChange);
    adMutedVideos.delete(video);
    log('ad mute: video unmuted during the ad, leaving it audible');
  };

  // Every player video on the page, not just the one beside the marker: Kick
  // keeps separate, hidden ad-player videos (one plays
  // static.kick.com/ads/black_2s.mp4) outside the main player's container.
  // Sub-badge animations and chat video emotes are left out (isPlayerVideo).
  const muteAdVideos = () => {
    Array.from(document.querySelectorAll('video')).filter(isPlayerVideo).forEach((video) => {
      if (adSeenVideos.has(video)) return;
      adSeenVideos.add(video);
      if (video.muted) return;
      video.muted = true;
      adMutedVideos.add(video);
      video.addEventListener('volumechange', onAdMutedVolumeChange);
      log('ad mute: muted the player for the ad');
    });
  };

  const endAdBreak = () => {
    adMutedVideos.forEach((video) => {
      video.removeEventListener('volumechange', onAdMutedVolumeChange);
      if (video.muted) video.muted = false;
    });
    if (adMutedVideos.size) log('ad mute: ad over, sound restored');
    adMutedVideos = new Set();
    adSeenVideos = new Set();
    adBreakActive = false;
  };

  const adMuteTick = () => {
    const marker = queryKickNode(AD_MARKER_SEL);
    if (marker) {
      if (!adBreakActive) log('ad mute: ad started');
      adBreakActive = true;
      adLastSeenAt = Date.now();
      muteAdVideos();
    } else if (adBreakActive && Date.now() - adLastSeenAt >= AD_END_GRACE_MS) {
      endAdBreak();
    }
  };

  // Start or stop the poll to match the setting. Turning it off mid-ad gives
  // the sound back at once.
  const updateAdMuteWatch = () => {
    if (muteAds && !adPollTimer) {
      adPollTimer = setInterval(adMuteTick, AD_POLL_MS);
      adMuteTick();
    } else if (!muteAds && adPollTimer) {
      clearInterval(adPollTimer);
      adPollTimer = 0;
      if (adBreakActive) endAdBreak();
    }
  };

  // Restore persisted preferences before any fullscreen interaction, then push
  // the saved chat width onto the CSS variable so the first open uses it.
  loadSettings();
  applyChatWidth();
  updateAdMuteWatch();

  // Keep every open Kick tab on the same settings. Each tab holds them in
  // memory and saves the whole blob, so without this a tab that never heard
  // about a change wrote its stale copy back over it on its next save: set the
  // chat width to 520 in one tab, flip any switch in another, and the width was
  // 340 again. Only the fields that actually changed between the old and new
  // value are applied, so a change this tab made in the last 300ms — still
  // waiting on its debounced save — isn't overwritten by the other tab's copy
  // of that field.
  const onSettingsStorage = (e) => {
    if (e.key !== SETTINGS_KEY || !e.newValue) return;
    let prev;
    let next;
    try {
      prev = JSON.parse(e.oldValue || '{}') || {};
      next = JSON.parse(e.newValue);
    } catch (_) {
      return;
    }
    if (!next || typeof next !== 'object') return;
    const changed = {};
    for (const key of Object.keys(next)) {
      if (next[key] !== prev[key]) changed[key] = next[key];
    }
    if (!Object.keys(changed).length) return;
    log('settings changed in another tab:', changed);
    applySettings(changed);
    updateAdMuteWatch();
    applyChatWidth();
    syncControlState();
    refreshSettings();
    if (active) nudgePlayerResize();
  };
  window.addEventListener('storage', onSettingsStorage);
  window.addEventListener('pagehide', flushSettings);

  // Console API. Mirrors the debug toggle the other kick-* scripts expose, so
  // verbose logging can be flipped without editing and re-installing the file.
  window.KickFullscreenChat = {
    version: VERSION,
    debug: (on) => {
      debugOn = on === undefined ? !debugOn : !!on;
      saveSettings();
      console.log('[KickFullscreenChat] ' + (debugOn ? uiText().debugOn : uiText().debugOff));
      return debugOn;
    },
    // The recorded page errors, oldest first — for a crash seen outside
    // fullscreen side chat, where the crash watcher doesn't run. Outside side
    // chat only uncaught errors and rejections are recorded.
    lastErrors: () => formatRecentErrors(),
  };

  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);
})();
