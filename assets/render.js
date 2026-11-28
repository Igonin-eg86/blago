/* Благо Дарю — сборка страниц сайта из content.json.
   Этим файлом пользуются сайт (assets/site.js) и админка (admin/).
   Тексты, страницы, новости и дизайн правятся в админке, а не здесь. */
(function (root) {
  'use strict';

  var ASSET_V = '4';

  /* ---------- значки ---------- */

  var ICONS = {
    coffee: '<path d="M10 2v2M14 2v2M6 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/>',
    backpack: '<path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/><path d="M8 10h8M8 18h8"/><path d="M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>',
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    book: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    box: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/><path d="m7.5 4.27 9 5.15"/>',
    building: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4M10 10h4M10 14h4M10 18h4"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/>',
    copy: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    sprout: '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
    pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    letter: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    play: '<path d="M6 3 20 12 6 21Z"/>',
    ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
    hammer: '<path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    church: '<path d="M10 9h4"/><path d="M12 7v5"/><path d="M14 22v-4a2 2 0 0 0-4 0v4"/><path d="M18 22V5.618a1 1 0 0 0-.553-.894l-4.553-2.277a2 2 0 0 0-1.788 0L6.553 4.724A1 1 0 0 0 6 5.618V22"/><path d="m18 7 3.447 1.724a1 1 0 0 1 .553.894V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9.618a1 1 0 0 1 .553-.894L6 7"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 13h4M10 17h4"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    quote: '<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/>',
    star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    news: '<path d="M15 18h-5"/><path d="M18 14h-8"/><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2"/><rect width="8" height="4" x="10" y="6" rx="1"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    video: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    text: '<path d="M17 6.1H3M21 12.1H3M15.1 18H3"/>',
    heading: '<path d="M6 12h12M6 20V4M18 20V4"/>',
    code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
    minus: '<path d="M5 12h14"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    trash: '<path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    drag: '<circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>'
  };

  var ICON_NAMES = {
    heart: 'Сердце', users: 'Люди', box: 'Коробка', building: 'Компания', share: 'Поделиться',
    backpack: 'Рюкзак', bag: 'Пакет', gift: 'Подарок', home: 'Дом', hammer: 'Молоток',
    book: 'Книга', truck: 'Грузовик', letter: 'Письмо', sprout: 'Росток', church: 'Церковь',
    phone: 'Телефон', camera: 'Камера', coffee: 'Кофе', flame: 'Огонь', check: 'Галочка',
    calendar: 'Календарь', file: 'Документ', star: 'Звезда', clock: 'Часы', news: 'Газета',
    pin: 'Место', link: 'Ссылка', quote: 'Цитата', image: 'Картинка', video: 'Видео'
  };

  /* ---------- шрифты и дизайн ---------- */

  var FONTS = {
    'Prata': 'Prata', 'Playfair Display': 'Playfair+Display:wght@400;600;700', 'Lora': 'Lora:wght@400;600;700',
    'Cormorant Garamond': 'Cormorant+Garamond:wght@400;600;700', 'PT Serif': 'PT+Serif:wght@400;700',
    'Merriweather': 'Merriweather:wght@400;700', 'Forum': 'Forum', 'Alice': 'Alice', 'Yeseva One': 'Yeseva+One',
    'Philosopher': 'Philosopher:wght@400;700', 'Unbounded': 'Unbounded:wght@400;600;700;800',
    'Montserrat': 'Montserrat:wght@400;500;600;700;800', 'Manrope': 'Manrope:wght@400;500;600;700;800',
    'Rubik': 'Rubik:wght@400;500;600;700;800', 'Nunito': 'Nunito:wght@400;600;700;800',
    'Golos Text': 'Golos+Text:wght@400;500;600;700;800', 'Onest': 'Onest:wght@400;500;600;700;800',
    'Inter': 'Inter:wght@400;500;600;700;800', 'Open Sans': 'Open+Sans:wght@400;600;700;800',
    'Roboto': 'Roboto:wght@400;500;700;900', 'PT Sans': 'PT+Sans:wght@400;700',
    'Fira Sans': 'Fira+Sans:wght@400;500;600;700;800', 'IBM Plex Sans': 'IBM+Plex+Sans:wght@400;500;600;700',
    'Comfortaa': 'Comfortaa:wght@400;600;700', 'Oswald': 'Oswald:wght@400;500;600;700'
  };
  var SERIF = { 'Prata': 1, 'Playfair Display': 1, 'Lora': 1, 'Cormorant Garamond': 1, 'PT Serif': 1, 'Merriweather': 1, 'Forum': 1, 'Alice': 1, 'Yeseva One': 1 };

  var COLOR_NAMES = {
    bg: 'Фон страницы', paper: 'Фон карточек', ink: 'Основной текст', ink2: 'Второстепенный текст', ink3: 'Подписи, мелкий текст',
    line: 'Линии и рамки', head: 'Заголовки', accent: 'Акцент: кнопки, ссылки', accent2: 'Акцент при наведении',
    dark: 'Тёмный: калькулятор, подвал, плашки', dark2: 'Тёмный второй', gold: 'Главные кнопки', gold2: 'Главные кнопки при наведении, цифры',
    goldInk: 'Золотой текст на светлом', sky: 'Голубой (фон логотипа)', sky2: 'Цвет рамки фокуса', hero1: 'Первый экран: верх', hero2: 'Первый экран: низ',
    onDark: 'Текст на тёмном', onDark2: 'Второстепенный текст на тёмном'
  };

  var DESIGN_DEFAULT = {
    colors: {
      bg: '#F1F6FA', paper: '#FFFFFF', ink: '#122A1E', ink2: '#465A50', ink3: '#6B7D74', line: '#D8E3E9', head: '#0C3622',
      accent: '#17633B', accent2: '#1F7A49', dark: '#0C3622', dark2: '#134A31', gold: '#D4A646', gold2: '#F1D186',
      goldInk: '#8A6216', sky: '#A9D6F2', sky2: '#5AA7DD', hero1: '#CBE5F7', hero2: '#E3F0FA', onDark: '#EAF3EC', onDark2: '#A8C3B2'
    },
    fontDisplay: 'Prata', fontBody: 'Manrope', headingWeight: 400, scale: 100, radius: 28, buttons: 'pill',
    density: 'normal', maxWidth: 1200, header: 'light', sticky: true, animations: true, customCss: ''
  };

  var PRESETS = {
    sky: { name: 'Небо и ладони', colors: DESIGN_DEFAULT.colors },
    warm: { name: 'Тёплый', colors: { bg: '#FAF5EE', paper: '#FFFFFF', ink: '#2B2118', ink2: '#5B4C3E', ink3: '#86766A', line: '#EADFD2', head: '#3A2412', accent: '#A4552B', accent2: '#BD6635', dark: '#3A2412', dark2: '#52331C', gold: '#E2A53C', gold2: '#F3C978', goldInk: '#8C5A12', sky: '#F3D9BF', sky2: '#D9893F', hero1: '#F6E3CF', hero2: '#FBF1E6', onDark: '#F8EFE6', onDark2: '#CDB7A3' } },
    calm: { name: 'Спокойный синий', colors: { bg: '#F3F6FB', paper: '#FFFFFF', ink: '#16233A', ink2: '#47546B', ink3: '#6E7A8F', line: '#DCE3EE', head: '#14284B', accent: '#2457A6', accent2: '#2F6BC7', dark: '#14284B', dark2: '#1D3763', gold: '#F0B33B', gold2: '#F8D27F', goldInk: '#8A5F0E', sky: '#BFD6F5', sky2: '#4D8EE0', hero1: '#D3E3F8', hero2: '#EAF1FB', onDark: '#E8EEF8', onDark2: '#A9B8D2' } },
    night: { name: 'Вечерний', colors: { bg: '#0F1A14', paper: '#16241C', ink: '#E6EFE9', ink2: '#B5C6BC', ink3: '#8EA397', line: '#26392E', head: '#F3F7F4', accent: '#5FBF86', accent2: '#79D29D', dark: '#081109', dark2: '#122219', gold: '#E2B653', gold2: '#F2D18A', goldInk: '#E2B653', sky: '#2A4A3A', sky2: '#5FBF86', hero1: '#122219', hero2: '#0F1A14', onDark: '#E6EFE9', onDark2: '#9DB3A6' } }
  };

  function fontStack(name) {
    name = FONTS[name] ? name : 'Manrope';
    return "'" + name + "'," + (SERIF[name] ? 'Georgia,"Times New Roman",serif' : 'system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif');
  }
  function fontsHref(d) {
    var list = [d.fontDisplay, d.fontBody].filter(function (f, i, a) { return FONTS[f] && a.indexOf(f) === i; });
    if (!list.length) list = ['Prata', 'Manrope'];
    return 'https://fonts.googleapis.com/css2?' + list.map(function (f) { return 'family=' + FONTS[f]; }).join('&') + '&display=swap';
  }
  function okColor(v) { return /^#[0-9a-f]{3,8}$/i.test(String(v || '')) || /^rgba?\([\d\s.,%]+\)$/i.test(String(v || '')); }
  function themeCss(d) {
    var k = d.colors || {};
    var r = +d.radius; if (isNaN(r)) r = 28;
    var pad = { compact: 'clamp(44px,6vw,80px)', normal: 'clamp(64px,9vw,120px)', airy: 'clamp(84px,12vw,170px)' }[d.density] || 'clamp(64px,9vw,120px)';
    var btn = { pill: '999px', rounded: Math.max(6, Math.round(r * 0.45)) + 'px', square: '3px' }[d.buttons] || '999px';
    var map = [['--sky-wash', 'bg'], ['--paper', 'paper'], ['--ink', 'ink'], ['--ink-2', 'ink2'], ['--ink-3', 'ink3'], ['--line', 'line'], ['--head', 'head'],
      ['--leaf', 'accent'], ['--leaf-2', 'accent2'], ['--forest', 'dark'], ['--forest-2', 'dark2'], ['--gold', 'gold'], ['--gold-2', 'gold2'], ['--gold-ink', 'goldInk'],
      ['--sky', 'sky'], ['--sky-2', 'sky2'], ['--hero-1', 'hero1'], ['--hero-2', 'hero2'], ['--on-forest', 'onDark'], ['--on-forest-2', 'onDark2']];
    var vars = map.filter(function (m) { return okColor(k[m[1]]); }).map(function (m) { return m[0] + ':' + k[m[1]]; });
    vars.push('--f-display:' + fontStack(d.fontDisplay), '--f-body:' + fontStack(d.fontBody),
      '--r-lg:' + r + 'px', '--r-md:' + Math.round(r * 0.64) + 'px', '--r-sm:' + Math.round(r * 0.43) + 'px',
      '--btn-r:' + btn, '--band-pad:' + pad, '--maxw:' + (Math.min(1600, Math.max(860, +d.maxWidth || 1200))) + 'px',
      '--hw:' + (+d.headingWeight || 400));
    var css = ':root{' + vars.join(';') + '}html{font-size:' + Math.min(130, Math.max(80, +d.scale || 100)) + '%}';
    if (d.animations === false) css += '*,*::before,*::after{animation:none!important;transition:none!important}';
    if (d.customCss) css += '\n' + String(d.customCss).replace(/<\/style/gi, '');
    return css;
  }

  /* ---------- мелочи ---------- */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function unesc(s) { return String(s).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); }
  function fmt(n) { return Math.round(n).toLocaleString('ru-RU'); }
  function fmt1(n) { return (Math.round(n * 10) / 10).toLocaleString('ru-RU'); }
  function forms(s) { return String(s || '').split('|').map(function (x) { return x.trim(); }); }
  function plural(n, f) {
    var a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return f[2] || f[0];
    if (b > 1 && b < 5) return f[1] || f[0];
    if (b === 1) return f[0];
    return f[2] || f[0];
  }
  function one(n) { return n % 10 === 1 && n % 100 !== 11; }
  function list(a) { return Array.isArray(a) ? a : []; }
  function icon(name, cls) {
    return '<svg class="' + (cls || 'ic') + '" aria-hidden="true"><use href="#i-' + esc(ICONS[name] ? name : 'heart') + '"/></svg>';
  }
  function safeUrl(u) {
    u = String(u || '').trim();
    if (/^(javascript|data|vbscript):/i.test(u)) return '';
    return u;
  }
  function inline(s) {
    return s
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, t, u) {
        u = safeUrl(unesc(u));
        if (!u) return t;
        return '<a href="' + esc(u) + '"' + (/^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : '') + '>' + t + '</a>';
      })
      .replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[\s(«"])\*([^*\s][^*]*?)\*/g, '$1<em>$2</em>');
  }
  /* Простая разметка: пустая строка — новый абзац, «- » — список, «## » — подзаголовок,
     **жирный**, *курсив*, [текст](ссылка). */
  function md(text) {
    return String(text || '').replace(/\r/g, '').split(/\n\s*\n/).map(function (b) {
      b = b.trim();
      if (!b) return '';
      var lines = b.split('\n');
      if (lines.every(function (l) { return /^\s*[-•–]\s+/.test(l); })) return '<ul>' + lines.map(function (l) { return '<li>' + inline(esc(l.replace(/^\s*[-•–]\s+/, ''))) + '</li>'; }).join('') + '</ul>';
      if (lines.every(function (l) { return /^\s*\d+[.)]\s+/.test(l); })) return '<ol>' + lines.map(function (l) { return '<li>' + inline(esc(l.replace(/^\s*\d+[.)]\s+/, ''))) + '</li>'; }).join('') + '</ol>';
      if (lines.length === 1 && /^#{2,3}\s/.test(b)) return '<h3 class="md-h">' + inline(esc(b.replace(/^#+\s+/, ''))) + '</h3>';
      return '<p>' + lines.map(function (l) { return inline(esc(l)); }).join('<br>') + '</p>';
    }).join('');
  }
  function plain(text) { return String(text || '').replace(/\*\*|\*|#+\s|\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim(); }
  function accent(title, acc, cls) {
    title = String(title || '');
    if (acc && title.indexOf(acc) > -1) {
      var i = title.indexOf(acc);
      return esc(title.slice(0, i)) + '<span class="' + (cls || 'accent') + '">' + esc(acc) + '</span>' + esc(title.slice(i + acc.length));
    }
    return esc(title);
  }
  function phoneHref(p) {
    var d = String(p || '').replace(/\D/g, '');
    if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
    if (d.length === 10) d = '7' + d;
    return 'tel:+' + d;
  }
  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  function dateRu(s) {
    var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return esc(s || '');
    return (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1];
  }
  var TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
  function slugify(s) {
    return String(s || '').toLowerCase().split('').map(function (ch) { return TR[ch] != null ? TR[ch] : ch; }).join('')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  }

  /* ---------- фото, видео, ссылки ---------- */

  function img(o, extra) {
    if (!o || !o.src) return '';
    extra = extra || {};
    var a = '<img src="' + esc(o.src) + '" alt="' + esc(o.alt) + '"';
    if (o.w && o.h) a += ' width="' + (+o.w) + '" height="' + (+o.h) + '"';
    a += extra.eager ? ' fetchpriority="high"' : ' loading="lazy"';
    if (extra.cls) a += ' class="' + extra.cls + '"';
    if (o.pos) a += ' style="object-position:' + esc(o.pos) + '"';
    return a + '>';
  }
  function lbBtn(o, group, caption) {
    if (!o || !o.src) return '';
    var cap = caption || o.alt || '';
    return '<button type="button" class="lb-open" data-lb="' + esc(group) + '" data-src="' + esc(o.src) + '" data-cap="' + esc(cap) + '" aria-label="Открыть фото: ' + esc(cap) + '">' + img(o) + '</button>';
  }
  /* Ссылка ВКонтакте / Rutube / YouTube или код вставки -> адрес для iframe */
  function embedSrc(u) {
    u = String(u || '').trim();
    var m = u.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    if (m) u = unesc(m[1]);
    if (/^\/\//.test(u)) u = 'https:' + u;
    if (/video_ext\.php/.test(u)) return u;
    m = u.match(/vk(?:video)?\.(?:com|ru)\/(?:[^?#]*[?&](?:z|w)=)?(?:video|clip)(-?\d+)_(\d+)/i);
    if (m) return 'https://vk.com/video_ext.php?oid=' + m[1] + '&id=' + m[2] + '&hd=2';
    m = u.match(/rutube\.ru\/(?:video|play\/embed|shorts)\/(?:private\/)?([a-z0-9]{10,})/i);
    if (m) return 'https://rutube.ru/play/embed/' + m[1];
    m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/i);
    if (m) return 'https://www.youtube.com/embed/' + m[1];
    if (/^https:\/\//i.test(u)) return u;
    return '';
  }
  function ratioCls(r) { return 'r-' + String(r || '16:9').replace(':', 'x'); }
  function videoHtml(v, opts) {
    if (!v) return '';
    opts = opts || {};
    if (v.embed) {
      var s = embedSrc(v.embed);
      if (!s) return '';
      return '<div class="embed ' + ratioCls(v.ratio) + (opts.cls ? ' ' + opts.cls : '') + '"><iframe src="' + esc(s) + '" loading="lazy" allow="autoplay; encrypted-media; fullscreen; picture-in-picture; screen-wake-lock" allowfullscreen title="' + esc(v.title || 'Видео') + '"></iframe></div>';
    }
    if (!v.src) return '';
    return '<video class="' + (opts.cls || '') + '" controls preload="none" playsinline src="' + esc(v.src) + '"' +
      (v.poster ? ' poster="' + esc(v.poster) + '"' : '') + ' aria-label="' + esc(v.title || 'Видео') + '"></video>';
  }
  function hasVideo(v) { return v && (v.src || v.embed); }

  function findPage(c, id) { return list(c.pages).filter(function (p) { return p.id === id; })[0]; }
  function newsPath(c) { return slugify((c.site || {}).newsPath || 'novosti') || 'novosti'; }
  function pagePath(c, id) {
    var p = findPage(c, id);
    return p && p.slug ? p.slug + '/' : './';
  }
  function href(c, link) {
    if (!link) return '';
    if (typeof link === 'string') return /^(https?:|tel:|mailto:)/.test(link) ? link : './#' + link.replace(/^#/, '');
    switch (link.type) {
      case 'section': return pagePath(c, link.page || 'home') + (link.anchor ? '#' + link.anchor : '');
      case 'page': return pagePath(c, link.page || 'home');
      case 'news': return newsPath(c) + '/';
      case 'article': return link.article ? newsPath(c) + '/' + link.article + '/' : newsPath(c) + '/';
      case 'phone': return phoneHref((c.site || {}).phone);
      case 'vk': return (c.site || {}).vk || '';
      case 'max': return (c.site || {}).max || '';
      case 'url': return safeUrl(link.url);
    }
    return '';
  }
  function linkAttrs(c, link) {
    var u = href(c, link);
    if (!u) return '';
    return 'href="' + esc(u) + '"' + (/^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : '');
  }
  function btn(c, text, link, style, ic) {
    var a = linkAttrs(c, link);
    if (!text || !a) return '';
    var cls = { gold: 'btn-gold', green: 'btn-leaf', outline: 'btn-ghost' }[style] || 'btn-leaf';
    return '<a class="btn ' + cls + '" ' + a + '>' + (ic ? icon(ic) : '') + esc(text) + (style !== 'outline' && !ic ? icon('arrow') : '') + '</a>';
  }

  function head(s, extraCls) {
    if (!s.eyebrow && !s.title && !s.lead) return '';
    return '<header class="sec-head' + (extraCls ? ' ' + extraCls : '') + '">' +
      (s.eyebrow ? '<p class="eyebrow">' + esc(s.eyebrow) + '</p>' : '') +
      (s.title ? '<h2>' + accent(s.title, s.accent, 'gold') + '</h2>' : '') +
      (s.lead ? '<div class="lead md">' + md(s.lead) + '</div>' : '') +
      '</header>';
  }

  /* ---------- калькулятор ---------- */

  function calc(cfg, st) {
    var total = st.amount * (st.monthly ? 12 : 1) * st.people;
    var items = list(cfg.items).map(function (it) {
      var price = +it.price || 1;
      if (it.mode === 'measure') {
        var packs = total / price;
        return { num: fmt1(packs * (+it.per || 1)) + ' ' + (it.unit || ''), label: it.measureLabel || '', frac: packs % 1 };
      }
      var n = Math.floor(total / price), frac = (total % price) / price;
      if (n === 0) return { num: Math.max(1, Math.round(frac * 100)) + '%', label: it.part || '', frac: frac };
      return { num: fmt(n), label: plural(n, forms(it.forms)), frac: frac };
    });
    var best = null;
    list(cfg.items).forEach(function (it) {
      if (it.mode === 'measure' || !it.who) return;
      var n = Math.floor(total / (+it.price || 1));
      if (n >= 1 && (!best || +it.price > +best.it.price)) best = { it: it, n: n };
    });
    var headline = null;
    if (best) {
      var v = forms(best.it.verb);
      headline = { n: fmt(best.n), count: best.n, icon: best.it.icon,
        text: ' ' + plural(best.n, forms(best.it.who)) + ' ' + (one(best.n) ? v[0] : (v[1] || v[0])) + ' ' + (best.it.tail || '') };
    }
    return {
      total: total, totalText: fmt(total) + ' ₽',
      eq: fmt(st.amount) + ' ₽' + (st.monthly ? ' × 12 мес.' : '') + ' × ' + fmt(st.people) + ' чел.',
      perDay: 'Это около ' + fmt(Math.max(1, st.amount / 30)) + ' ₽ в день с человека',
      items: items, headline: headline
    };
  }

  /* ---------- блоки (новости и конструктор страниц) ---------- */

  var BLOCK_NAMES = { text: 'Текст', heading: 'Подзаголовок', image: 'Фото', gallery: 'Галерея', video: 'Видео', quote: 'Цитата', button: 'Кнопка', embed: 'Вставка кода', divider: 'Разделитель' };

  function blocksHtml(c, arr, group) {
    return list(arr).map(function (b, i) {
      if (!b) return '';
      switch (b.type) {
        case 'text': return '<div class="blk blk-text md">' + md(b.text) + '</div>';
        case 'heading': return b.text ? (b.level === 3 ? '<h3 class="blk blk-h3">' : '<h2 class="blk blk-h2">') + esc(b.text) + (b.level === 3 ? '</h3>' : '</h2>') : '';
        case 'image': return b.image && b.image.src ? '<figure class="blk blk-img size-' + esc(b.size || 'normal') + '">' + lbBtn(b.image, group, b.caption) + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>' : '';
        case 'gallery':
          var ims = list(b.images).filter(function (x) { return x && x.src; });
          return ims.length ? '<div class="blk blk-gallery cols-' + (+b.columns || 3) + '">' + ims.map(function (o) { return '<div class="bg-cell">' + lbBtn(o, group + '-g' + i) + '</div>'; }).join('') + '</div>' + (b.caption ? '<p class="blk-cap">' + esc(b.caption) + '</p>' : '') : '';
        case 'video': return hasVideo(b.video) ? '<figure class="blk blk-video' + (b.video && !b.video.embed ? ' file' : '') + '">' + videoHtml(b.video) + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>' : '';
        case 'quote': return b.text ? '<figure class="blk blk-quote"><blockquote>' + md(b.text) + '</blockquote>' + (b.author ? '<cite>' + esc(b.author) + '</cite>' : '') + '</figure>' : '';
        case 'button': return '<p class="blk blk-btn">' + btn(c, b.text, b.link, b.style || 'green') + '</p>';
        case 'embed': return b.code ? '<div class="blk blk-embed">' + embedCode(b.code, b.height) + '</div>' : '';
        case 'divider': return '<hr class="blk blk-hr">';
      }
      return '';
    }).join('');
  }
  function embedCode(code, height) {
    code = String(code || '').trim();
    if (!/[<>]/.test(code)) {
      var s = embedSrc(code);
      return s ? '<iframe src="' + esc(s) + '" loading="lazy" style="width:100%;height:' + (+height || 450) + 'px;border:0" allowfullscreen></iframe>' : '';
    }
    return code;
  }

  /* ---------- разделы ---------- */

  var R = {};

  R.hero = function (s, c) {
    var site = c.site || {};
    var layout = s.layout || 'arch';
    var facts = list(s.facts).filter(function (f) { return f.num || f.text; });
    var bLink = s.buttonLink || (s.buttonTarget ? { type: 'section', page: 'home', anchor: s.buttonTarget } : null);
    var text = '<div class="hero-text">' +
      (s.eyebrow ? '<p class="eyebrow">' + esc(s.eyebrow) + '</p>' : '') +
      '<h1>' + accent(s.title, s.accent) + '</h1>' +
      (s.lead ? '<div class="lead md">' + md(s.lead) + '</div>' : '') +
      '<div class="hero-cta">' +
        btn(c, s.button, bLink, 'green') +
        (s.button2 ? btn(c, s.button2, s.button2Link, 'outline') : '') +
        (s.showPhone !== false && site.phone ? '<a class="btn btn-ghost" href="' + phoneHref(site.phone) + '">' + icon('phone') + esc(site.phone) + '</a>' : '') +
      '</div>' +
      (facts.length ? '<ul class="facts" style="--n:' + Math.min(facts.length, 4) + '">' + facts.map(function (f) {
        return '<li><b>' + esc(f.num) + '</b><span>' + esc(f.text) + '</span></li>';
      }).join('') + '</ul>' : '') +
    '</div>';
    if (layout === 'photo') {
      return '<section class="hero hero-photo" id="' + esc(s.id) + '">' + (s.image && s.image.src ? img(s.image, { eager: true, cls: 'hero-bg' }) : '') +
        '<div class="hero-shade" style="--o:' + (s.overlay != null && s.overlay !== '' ? +s.overlay / 100 : 0.55) + '"></div><div class="wrap hero-in solo">' + text + '</div></section>';
    }
    if (layout === 'simple') return '<section class="hero hero-simple" id="' + esc(s.id) + '"><div class="wrap hero-in solo">' + text + '</div></section>';
    return '<section class="hero" id="' + esc(s.id) + '"><div class="wrap hero-in">' + text +
      '<div class="hero-art">' +
        (s.image && s.image.src ? '<div class="arch">' + img(s.image, { eager: true }) + '</div>' : '') +
        (s.photo && s.photo.src ? '<figure class="polaroid">' + img(s.photo) + (s.photoCaption ? '<figcaption>' + icon('heart') + esc(s.photoCaption) + '</figcaption>' : '') + '</figure>' : '') +
        (s.showBadge !== false ? '<span class="badge" role="img" aria-label="Логотип" style="background-image:url(\'' + esc(site.logo || 'images/logo.jpg') + '\')"></span>' : '') +
        (s.note ? '<p class="note">' + icon('camera') + esc(s.note) + '</p>' : '') +
      '</div></div></section>';
  };

  R.name = function (s) {
    return '<section class="band name" id="' + esc(s.id) + '"><div class="wrap">' +
      (s.eyebrow ? '<p class="eyebrow">' + esc(s.eyebrow) + '</p>' : '') +
      '<p class="name-play"><span class="sr">' + esc(s.word1) + ' ' + esc(s.word2) + '</span><span aria-hidden="true">' + esc(s.word1) +
        '</span><span class="gap" aria-hidden="true"></span><span class="w2" aria-hidden="true">' + esc(s.word2) + '</span></p>' +
      '<div class="meanings">' + list(s.cards).map(function (k) {
        return '<div class="meaning"><h3>' + accent(k.title, k.accent, 'em') + '</h3><div class="md">' + md(k.text) + '</div></div>';
      }).join('') + '</div>' +
      (s.verse && s.verse.text ? '<figure class="verse"><blockquote>' + esc(s.verse.text) + '</blockquote>' + (s.verse.ref ? '<cite>' + esc(s.verse.ref) + '</cite>' : '') + '</figure>' : '') +
    '</div></section>';
  };

  R.calc = function (s, c) {
    var site = c.site || {};
    var amounts = list(s.amounts), people = list(s.people);
    var st = { amount: +(amounts[0] && amounts[0].value) || 250, monthly: true, people: +(people[0] && people[0].value) || 1 };
    var r = calc(s, st);
    var min = +s.min || 100, max = +s.max || 10000;
    var chip = function (o, i) {
      return '<button type="button" class="chip" data-v="' + (+o.value) + '" aria-pressed="' + (i === 0) + '">' +
        (+o.value === +site.coffeePrice ? icon('coffee') : '') + fmt(+o.value) + ' ₽' + (o.label ? ' <small>' + esc(o.label) + '</small>' : '') + '</button>';
    };
    var dots = '';
    for (var i = 0; i < 100; i++) dots += '<i' + (i < Math.min(st.people, 100) ? ' class="on"' : '') + '></i>';
    var picto = '';
    if (r.headline) for (var j = 0; j < Math.min(r.headline.count, 40); j++) picto += icon(r.headline.icon);
    return '<section class="band forest" id="' + esc(s.id) + '"><div class="wrap">' + head(s) +
      '<div class="calc-grid"><div class="ctl-wrap">' +
        '<fieldset class="ctl"><legend><span class="step">1</span>' + esc(s.step1 || 'Ваш вклад') + '</legend>' +
          '<div class="seg" role="group" aria-label="Как часто помогать">' +
            '<button type="button" class="seg-btn" data-f="month" aria-pressed="true">' + esc(s.monthlyLabel || 'Каждый месяц') + '</button>' +
            '<button type="button" class="seg-btn" data-f="once" aria-pressed="false">' + esc(s.onceLabel || 'Один раз') + '</button>' +
          '</div>' +
          '<div class="chips amt-chips" role="group" aria-label="Готовые суммы">' + amounts.map(chip).join('') + '</div>' +
          '<label class="range-label" for="amt-' + esc(s.id) + '">Своя сумма <output class="amt-out">' + fmt(st.amount) + ' ₽</output></label>' +
          '<input type="range" id="amt-' + esc(s.id) + '" min="' + min + '" max="' + max + '" step="50" value="' + st.amount + '" style="--p:' + ((st.amount - min) / (max - min) * 100).toFixed(1) + '%">' +
          '<div class="range-scale" aria-hidden="true"><span>' + fmt(min) + ' ₽</span><span>' + fmt(max) + ' ₽</span></div>' +
        '</fieldset>' +
        '<fieldset class="ctl"><legend><span class="step">2</span>' + esc(s.step2 || 'Сколько нас') + '</legend>' +
          '<div class="chips ppl-chips" role="group" aria-label="Сколько человек помогает">' + people.map(function (o, i) {
            return '<button type="button" class="chip" data-v="' + (+o.value) + '" aria-pressed="' + (i === 0) + '">' + esc(o.label || fmt(+o.value)) + '</button>';
          }).join('') + '</div>' +
          '<div class="dots" aria-hidden="true">' + dots + '</div>' +
          '<p class="ctl-note"><span>' + esc(s.dotsNote || '') + '</span><b class="dots-note">' + fmt(st.people) + ' из 100</b></p>' +
        '</fieldset>' +
      '</div>' +
      '<div class="result">' +
        '<p class="eq">' + esc(r.eq) + '</p>' +
        '<p class="total"><b class="total-n">' + esc(r.totalText) + '</b><span class="total-note">за год</span></p>' +
        '<p class="perday">' + esc(r.perDay) + '</p>' +
        '<p class="headline" aria-live="polite">' + (r.headline ? '<span class="hn">' + esc(r.headline.n) + '</span>' + esc(r.headline.text) : esc(s.emptyHeadline || '')) + '</p>' +
        '<div class="picto" aria-hidden="true">' + picto + '</div>' +
        '<ul class="res-grid">' + list(s.items).map(function (it, k) {
          var x = r.items[k];
          return '<li class="res">' + icon(it.icon) + '<p class="res-num">' + esc(x.num) + '</p><p class="res-label">' + esc(x.label) + '</p>' +
            (it.sub ? '<p class="res-sub">' + esc(it.sub) + '</p>' : '') + '<span class="res-bar"><i style="--w:' + Math.round(x.frac * 100) + '%"></i></span></li>';
        }).join('') + '</ul>' +
        '<div class="result-cta">' +
          (site.phone ? '<a class="btn btn-gold" href="' + phoneHref(site.phone) + '">' + icon('phone') + esc(s.button || 'Хочу помогать') + '</a><span class="phone-txt">' + esc(site.phone) + '</span>' : '') +
        '</div>' +
        (s.fine ? '<p class="fine">' + esc(s.fine) + '</p>' : '') +
      '</div></div>' +
      '<script type="application/json" class="calc-data">' + JSON.stringify({ items: s.items, emptyHeadline: s.emptyHeadline || '', min: min, max: max }).replace(/</g, '\\u003c') + '</script>' +
    '</div></section>';
  };

  R.rate = function (s, c) {
    var coffee = +(c.site && c.site.coffeePrice) || 250;
    var cup = icon('coffee');
    var rows = [{ name: s.refName || 'Один стакан кофе', price: coffee, ref: true }].concat(list(s.rows));
    return '<section class="band rate" id="' + esc(s.id) + '"><div class="wrap">' + head(s) +
      '<ul class="rate-list">' + rows.map(function (r) {
        var cups = (+r.price || 0) / coffee, whole = Math.floor(cups), frac = cups - whole, h = '';
        for (var i = 0; i < Math.min(whole, 60); i++) h += cup;
        if (frac > 0.01) h += '<span class="cup-part" style="--f:' + frac.toFixed(2) + '">' + cup + '</span>';
        var shown = Math.round(cups * 10) / 10;
        var word = shown % 1 !== 0 ? 'стакана' : plural(shown, ['стакан', 'стакана', 'стаканов']);
        return '<li class="rate-row' + (r.ref ? ' ref' : '') + '"><div class="rate-name"><b>' + esc(r.name) + '</b><span>≈ ' + fmt(+r.price) + ' ₽</span></div>' +
          '<div class="cups" aria-hidden="true">' + h + '</div><p class="rate-n">' + shown.toLocaleString('ru-RU') + '<small>' + word + '</small></p></li>';
      }).join('') + '</ul>' +
      ((s.noteLeft || s.noteRight) ? '<div class="rate-foot"><p>' + esc(s.noteLeft) + '</p><p>' + esc(s.noteRight) + '</p></div>' : '') +
    '</div></section>';
  };

  R.stories = function (s, c) {
    return '<section class="band" id="' + esc(s.id) + '"><div class="wrap">' + head(s) +
      '<div class="deeds">' + list(s.items).map(function (d) {
        var im = list(d.images).filter(function (x) { return x && x.src; });
        return '<article class="deed">' +
          (im.length ? '<div class="deed-media n' + Math.min(im.length, 3) + '">' + im.slice(0, 3).map(function (o, i) {
            return '<div class="dm' + (i === 0 ? ' main' : '') + '">' + lbBtn(o, 'deed-' + esc(s.id)) + '</div>';
          }).join('') + '</div>' : '') +
          '<div class="deed-text">' +
            (d.when ? '<p class="when">' + esc(d.when) + '</p>' : '') +
            (d.title ? '<h3>' + esc(d.title) + '</h3>' : '') + '<div class="md">' + md(d.text) + '</div>' +
            (d.tag ? '<p class="tag">' + icon(d.icon || 'heart') + esc(d.tag) + '</p>' : '') +
            (d.linkText && d.link ? btn(c, d.linkText, d.link, 'outline') : '') +
          '</div></article>';
      }).join('') + '</div></div></section>';
  };

  R.center = function (s) {
    var im = list(s.images).filter(function (x) { return x && x.src; });
    var vids = list(s.videos).filter(hasVideo);
    var mosaic = im.slice(0, 3), rest = im.slice(3);
    return '<section class="band center" id="' + esc(s.id) + '"><div class="wrap">' +
      '<div class="center-grid"><div class="center-text">' + head(s, 'tight') +
        (s.text ? '<div class="center-body md">' + md(s.text) + '</div>' : '') +
        (list(s.list).length ? (s.listTitle ? '<h3 class="list-title">' + esc(s.listTitle) + '</h3>' : '') +
          '<ul class="checklist">' + list(s.list).map(function (l) {
            return '<li>' + icon('check') + '<div><b>' + esc(l.text) + '</b>' + (l.note ? '<span>' + esc(l.note) + '</span>' : '') + '</div></li>';
          }).join('') + '</ul>' : '') +
      '</div>' +
      (mosaic.length ? '<div class="center-mosaic n' + mosaic.length + '">' + mosaic.map(function (o, i) {
        return '<div class="dm' + (i === 0 ? ' main' : '') + '">' + lbBtn(o, 'center-' + esc(s.id)) + '</div>';
      }).join('') + '</div>' : '') +
      '</div>' +
      ((rest.length || vids.length) ? '<div class="strip">' +
        vids.map(function (v) { return '<figure class="strip-item vid' + (v.embed ? ' emb' : '') + '">' + videoHtml(v) + (v.title && !v.embed ? '<figcaption>' + icon('play') + esc(v.title) + '</figcaption>' : '') + '</figure>'; }).join('') +
        rest.map(function (o) { return '<figure class="strip-item">' + lbBtn(o, 'center-' + esc(s.id)) + '</figure>'; }).join('') +
      '</div>' : '') +
    '</div></section>';
  };

  R.partners = function (s, c) {
    var showInn = !(c.site && c.site.showInn === false);
    return '<section class="band partners" id="' + esc(s.id) + '"><div class="wrap">' + head(s) +
      '<div class="p-groups">' + list(s.groups).map(function (g) {
        return '<article class="p-group"><header><h3>' + esc(g.title) + '</h3>' + (g.note ? '<span class="p-note">' + esc(g.note) + '</span>' : '') + '</header>' +
          '<ul class="p-list">' + list(g.items).map(function (p) {
            return '<li>' + (p.logo && p.logo.src ? '<span class="p-logo">' + img(p.logo) + '</span>' : '') + '<div><b>' + esc(p.org || p.person) + '</b>' +
              (p.org && p.person ? '<span class="p-person">' + esc(p.person) + '</span>' : '') +
              (p.what ? '<span class="p-what">' + esc(p.what) + '</span>' : '') +
              (showInn && p.inn ? '<span class="p-inn">ИНН ' + esc(p.inn) + '</span>' : '') +
              (p.url ? '<a class="p-url" href="' + esc(safeUrl(p.url)) + '" target="_blank" rel="noopener">Сайт</a>' : '') + '</div></li>';
          }).join('') + '</ul></article>';
      }).join('') + '</div></div></section>';
  };

  R.letters = function (s) {
    return '<section class="band letters" id="' + esc(s.id) + '"><div class="wrap">' + head(s) +
      '<div class="letter-grid">' + list(s.items).filter(function (l) { return l.image && l.image.src; }).map(function (l) {
        var cap = l.caption || 'Благодарственное письмо';
        return '<figure class="letter">' + lbBtn(l.image, 'letters-' + esc(s.id), cap) + '<figcaption>' + esc(cap) + '</figcaption></figure>';
      }).join('') + '</div></div></section>';
  };

  R.gallery = function (s) {
    var items = list(s.items).filter(function (g) { return g.kind === 'video' ? hasVideo(g.video) : g.image && g.image.src; });
    var cats = list(s.categories).filter(function (k) { return items.some(function (g) { return g.cat === k.key; }); });
    return '<section class="band gallery-sec" id="' + esc(s.id) + '"><div class="wrap">' + head(s) +
      (cats.length > 1 ? '<div class="filters" role="group" aria-label="Фильтр фотографий">' +
        '<button type="button" class="filter" data-f="all" aria-pressed="true">Все<span>' + items.length + '</span></button>' +
        cats.map(function (k) {
          var n = items.filter(function (g) { return g.cat === k.key; }).length;
          return '<button type="button" class="filter" data-f="' + esc(k.key) + '" aria-pressed="false">' + esc(k.label) + '<span>' + n + '</span></button>';
        }).join('') + '</div>' : '') +
      '<div class="masonry">' + items.map(function (g) {
        if (g.kind === 'video') {
          return '<figure class="g-item g-video" data-cat="' + esc(g.cat) + '">' + videoHtml(g.video) +
            (g.video.embed ? '' : '<span class="g-cap">' + icon('play') + esc(g.video.title || 'Видео') + '</span>') + '</figure>';
        }
        return '<figure class="g-item" data-cat="' + esc(g.cat) + '">' + lbBtn(g.image, 'gallery-' + esc(s.id)) + '</figure>';
      }).join('') + '</div></div></section>';
  };

  R.help = function (s, c) {
    var site = c.site || {};
    return '<section class="band" id="' + esc(s.id) + '"><div class="wrap">' + head(s) +
      '<div class="help-grid">' + list(s.cards).map(function (k) {
        var b = '';
        if (k.button === 'phone' && site.phone) b = '<a class="btn ' + (k.dark ? 'btn-gold' : 'btn-leaf') + '" href="' + phoneHref(site.phone) + '">' + icon('phone') + esc(site.phone) + '</a>';
        if (k.button === 'share') b = '<button class="btn btn-ghost share-btn" type="button">' + icon('share') + 'Поделиться сайтом</button>';
        if (k.button === 'vk' && site.vk) b = '<a class="btn btn-ghost" href="' + esc(site.vk) + '" target="_blank" rel="noopener">ВКонтакте</a>';
        if (k.button === 'link') b = btn(c, k.buttonText, k.link, k.dark ? 'gold' : 'green');
        return '<article class="help' + (k.size === 'big' ? ' big' : '') + (k.dark ? ' accent' : '') + '">' +
          '<span class="ico">' + icon(k.icon) + '</span><h3>' + esc(k.title) + '</h3><div class="md">' + md(k.text) + '</div>' + b + '</article>';
      }).join('') + '</div></div></section>';
  };

  R.team = function (s) {
    return '<section class="band team" id="' + esc(s.id) + '"><div class="wrap team-in">' +
      (s.image && s.image.src ? '<div class="team-art"><div class="arch">' + img(s.image) + '</div></div>' : '') +
      '<div class="team-text">' +
        (s.eyebrow ? '<p class="eyebrow">' + esc(s.eyebrow) + '</p>' : '') +
        (s.title ? '<h2>' + accent(s.title, s.accent, 'gold') + '</h2>' : '') + '<div class="md">' + md(s.text) + '</div>' +
        (s.verse && s.verse.text ? '<figure class="team-verse"><blockquote>«' + esc(s.verse.text) + '»</blockquote>' + (s.verse.ref ? '<cite>' + esc(s.verse.ref) + '</cite>' : '') + '</figure>' : '') +
      '</div></div></section>';
  };

  R.faq = function (s) {
    return '<section class="band" id="' + esc(s.id) + '"><div class="wrap">' + head(s) +
      '<div class="faq-list">' + list(s.items).map(function (q) {
        return '<details><summary>' + esc(q.q) + icon('plus') + '</summary><div class="md">' + md(q.a) + '</div></details>';
      }).join('') + '</div></div></section>';
  };

  R.text = function (s, c) {
    var hasImg = s.image && s.image.src;
    return '<section class="band textsec" id="' + esc(s.id) + '"><div class="wrap' + (hasImg ? ' textsec-in' + (s.imageLeft ? ' img-left' : '') : '') + '">' +
      '<div class="textsec-body">' + head(s) + '<div class="md">' + md(s.text) + '</div>' + (s.buttonText ? btn(c, s.buttonText, s.link, 'green') : '') + '</div>' +
      (hasImg ? '<figure class="textsec-img">' + lbBtn(s.image, 'text-' + esc(s.id)) + '</figure>' : '') +
    '</div></section>';
  };

  R.contacts = function (s, c) {
    var site = c.site || {};
    return '<section class="band contact" id="' + esc(s.id) + '"><div class="wrap"><div class="contact-card">' +
      '<div class="contact-main">' +
        (s.eyebrow ? '<p class="eyebrow">' + esc(s.eyebrow) + '</p>' : '') +
        (s.title ? '<h2>' + esc(s.title) + '</h2>' : '') +
        (site.phone ? '<div class="phone-row"><a class="phone-big" href="' + phoneHref(site.phone) + '">' + esc(site.phone) + '</a>' +
          '<button class="copy" type="button" data-copy="' + esc(site.phone) + '">' + icon('copy') + 'Скопировать</button></div>' : '') +
        (site.email ? '<p class="city">' + icon('letter') + '<a href="mailto:' + esc(site.email) + '">' + esc(site.email) + '</a></p>' : '') +
        (s.city ? '<p class="city">' + icon('pin') + esc(s.city) + '</p>' : '') +
        (s.text ? '<div class="md">' + md(s.text) + '</div>' : '') +
      '</div>' +
      '<div class="socials">' +
        (site.vk ? '<a class="social" href="' + esc(site.vk) + '" target="_blank" rel="noopener"><span class="mark vk">VK</span><span><b>ВКонтакте</b><span>' + esc(s.vkNote || '') + '</span></span>' + icon('ext') + '</a>' : '') +
        (site.max ? '<a class="social" href="' + esc(site.max) + '" target="_blank" rel="noopener"><span class="mark max">MAX</span><span><b>Канал в MAX</b><span>' + esc(s.maxNote || '') + '</span></span>' + icon('ext') + '</a>' : '') +
        list(s.links).map(function (l) {
          return l.label && href(c, l.link) ? '<a class="social" ' + linkAttrs(c, l.link) + '><span class="mark other">' + icon(l.icon || 'link') + '</span><span><b>' + esc(l.label) + '</b><span>' + esc(l.note || '') + '</span></span>' + icon('ext') + '</a>' : '';
        }).join('') +
      '</div></div></div>' +
      (s.map ? '<div class="contact-map">' + embedCode(s.map, 420) + '</div>' : '') +
    '</div></section>';
  };

  R.news = function (s, c) {
    var items = publishedNews(c).slice(0, +s.count || 3);
    if (!items.length && !s.title) return '<section class="band news-sec" id="' + esc(s.id) + '"></section>';
    return '<section class="band news-sec" id="' + esc(s.id) + '"><div class="wrap">' +
      '<div class="head-row">' + head(s) + (s.button ? btn(c, s.button, { type: 'news' }, 'outline') : '') + '</div>' +
      (items.length ? '<div class="news-grid">' + items.map(function (n) { return newsCard(c, n); }).join('') + '</div>' : '<p class="empty">Новостей пока нет.</p>') +
    '</div></section>';
  };

  R.blocks = function (s, c) {
    return '<section class="band blocks-sec" id="' + esc(s.id) + '"><div class="wrap' + (s.wide ? '' : ' narrow') + '">' + head(s) +
      '<div class="article-body">' + blocksHtml(c, s.blocks, 'blk-' + esc(s.id)) + '</div></div></section>';
  };

  R.cards = function (s, c) {
    var cols = Math.min(4, Math.max(1, +s.columns || 3));
    return '<section class="band cards-sec" id="' + esc(s.id) + '"><div class="wrap">' + head(s) +
      '<div class="cards cols-' + cols + '">' + list(s.items).map(function (k) {
        var a = linkAttrs(c, k.link);
        return '<article class="card-x' + (k.image && k.image.src ? ' has-img' : '') + '">' +
          (k.image && k.image.src ? '<div class="card-img">' + img(k.image) + '</div>' : (k.icon ? '<span class="ico">' + icon(k.icon) + '</span>' : '')) +
          '<div class="card-body">' + (k.title ? '<h3>' + esc(k.title) + '</h3>' : '') + '<div class="md">' + md(k.text) + '</div>' +
          (a && k.linkText ? '<a class="more" ' + a + '>' + esc(k.linkText) + icon('arrow') + '</a>' : '') + '</div></article>';
      }).join('') + '</div></div></section>';
  };

  R.stats = function (s) {
    return '<section class="band stats-sec" id="' + esc(s.id) + '"><div class="wrap">' + head(s) +
      '<ul class="stats" style="--n:' + Math.min(4, Math.max(1, list(s.items).length)) + '">' + list(s.items).map(function (k) {
        return '<li>' + (k.icon ? icon(k.icon) : '') + '<b>' + esc(k.num) + '</b><span>' + esc(k.text) + '</span></li>';
      }).join('') + '</ul></div></section>';
  };

  R.video = function (s) {
    return '<section class="band video-sec" id="' + esc(s.id) + '"><div class="wrap' + (s.narrow !== false ? ' narrow' : '') + '">' + head(s) +
      (hasVideo(s.video) ? '<figure class="video-main' + (s.video && !s.video.embed ? ' file' : '') + '">' + videoHtml(s.video) + '</figure>' : '') +
      (s.text ? '<div class="md video-text">' + md(s.text) + '</div>' : '') + '</div></section>';
  };

  R.cta = function (s, c) {
    return '<section class="band cta-sec" id="' + esc(s.id) + '"><div class="wrap"><div class="cta-box">' +
      '<div class="cta-text">' + (s.eyebrow ? '<p class="eyebrow">' + esc(s.eyebrow) + '</p>' : '') +
      (s.title ? '<h2>' + accent(s.title, s.accent, 'gold') + '</h2>' : '') + (s.text ? '<div class="md">' + md(s.text) + '</div>' : '') + '</div>' +
      '<div class="cta-btns">' + list(s.buttons).map(function (b) { return btn(c, b.text, b.link, b.style || 'gold', b.link && b.link.type === 'phone' ? 'phone' : ''); }).join('') + '</div>' +
    '</div></div></section>';
  };

  R.people = function (s) {
    return '<section class="band people-sec" id="' + esc(s.id) + '"><div class="wrap">' + head(s) +
      '<div class="people">' + list(s.items).map(function (p) {
        return '<article class="person">' + (p.photo && p.photo.src ? '<div class="person-img">' + img(p.photo) + '</div>' : '<div class="person-img empty">' + icon('users') + '</div>') +
          '<h3>' + esc(p.name) + '</h3>' + (p.role ? '<p class="role">' + esc(p.role) + '</p>' : '') + (p.text ? '<div class="md">' + md(p.text) + '</div>' : '') +
          (p.phone ? '<a class="person-phone" href="' + phoneHref(p.phone) + '">' + esc(p.phone) + '</a>' : '') + '</article>';
      }).join('') + '</div></div></section>';
  };

  R.docs = function (s) {
    return '<section class="band docs-sec" id="' + esc(s.id) + '"><div class="wrap narrow">' + head(s) +
      '<ul class="docs">' + list(s.items).filter(function (d) { return d.file || d.url; }).map(function (d) {
        var u = d.file || safeUrl(d.url);
        var ext = (String(u).split('?')[0].split('.').pop() || '').toUpperCase().slice(0, 4);
        return '<li><a href="' + esc(u) + '" target="_blank" rel="noopener">' + icon('file') + '<span><b>' + esc(d.title || 'Документ') + '</b>' +
          (d.note ? '<small>' + esc(d.note) + '</small>' : '') + '</span><em>' + esc(ext) + '</em>' + icon('download') + '</a></li>';
      }).join('') + '</ul></div></section>';
  };

  R.embed = function (s) {
    return '<section class="band embed-sec" id="' + esc(s.id) + '"><div class="wrap' + (s.narrow ? ' narrow' : '') + '">' + head(s) +
      '<div class="embed-box">' + embedCode(s.code, s.height) + '</div></div></section>';
  };

  R.quote = function (s) {
    return '<section class="band quote-sec" id="' + esc(s.id) + '"><div class="wrap"><figure class="verse">' +
      '<blockquote>' + esc(s.text) + '</blockquote>' + (s.ref ? '<cite>' + esc(s.ref) + '</cite>' : '') + '</figure></div></section>';
  };

  var TYPE_NAMES = {
    hero: 'Первый экран', name: 'Название (Благо дарю)', calc: 'Калькулятор', rate: 'Курс в стаканах кофе',
    stories: 'Истории дел', center: 'Текст + фото + список', partners: 'Благословители', letters: 'Благодарственные письма',
    gallery: 'Фотоотчёт', help: 'Как помочь', team: 'Кто мы', faq: 'Вопросы', text: 'Текст с фото', contacts: 'Контакты',
    news: 'Последние новости', blocks: 'Конструктор (свободные блоки)', cards: 'Карточки', stats: 'Цифры', video: 'Видео',
    cta: 'Призыв с кнопками', people: 'Люди / команда', docs: 'Документы', embed: 'Карта или код', quote: 'Цитата / стих'
  };

  /* Оформление раздела: фон, отступы, выравнивание, видимость */
  function lum(hex) {
    var m = String(hex || '').replace('#', '');
    if (m.length === 3) m = m.split('').map(function (x) { return x + x; }).join('');
    if (!/^[0-9a-f]{6}/i.test(m)) return 1;
    var r = parseInt(m.slice(0, 2), 16), g = parseInt(m.slice(2, 4), 16), b = parseInt(m.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }
  function applyStyle(html, s) {
    var st = s.style || {};
    var cls = [], css = [];
    if (st.bg && st.bg !== 'auto') {
      if (st.bg === 'custom' && okColor(st.bgColor)) { css.push('background:' + st.bgColor); cls.push('bg-custom'); if (lum(st.bgColor) < 0.5) cls.push('on-dark'); }
      else cls.push('bg-' + st.bg);
      if (st.bg === 'dark' || st.bg === 'accent') cls.push('on-dark');
    }
    if (st.bgImage && st.bgImage.src) {
      var o = st.overlay != null && st.overlay !== '' ? +st.overlay / 100 : 0.55;
      css.push('background-image:linear-gradient(rgba(6,22,14,' + o + '),rgba(6,22,14,' + o + ')),url(\'' + esc(st.bgImage.src) + '\')');
      cls.push('bg-photo', 'on-dark');
    }
    if (st.pad && st.pad !== 'normal') cls.push('pad-' + st.pad);
    if (st.align === 'center') cls.push('al-center');
    if (st.width && st.width !== 'normal') cls.push('w-' + st.width);
    if (st.hideMobile) cls.push('hide-m');
    if (st.hideDesktop) cls.push('hide-d');
    if (st.cls) cls.push(String(st.cls).replace(/[^\w\s-]/g, ''));
    if (!cls.length && !css.length) return html;
    return html.replace(/^<section class="([^"]*)"/, function (m, k) {
      return '<section class="' + k + ' ' + cls.join(' ') + '"' + (css.length ? ' style="' + css.join(';') + '"' : '');
    });
  }
  function renderSection(s, c) {
    if (!s || s.show === false || !R[s.type]) return '';
    try { return applyStyle(R[s.type](s, c), s); } catch (e) { return '<!-- раздел ' + esc(s.id) + ' не собрался: ' + esc(e.message) + ' -->'; }
  }

  /* ---------- новости ---------- */

  function publishedNews(c) {
    return list(c.news).filter(function (n) { return n && n.published !== false && n.slug; }).slice().sort(function (a, b) {
      if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
      return String(b.date || '').localeCompare(String(a.date || ''));
    });
  }
  function newsCard(c, n) {
    var u = newsPath(c) + '/' + n.slug + '/';
    return '<article class="n-card" data-tags="' + esc(list(n.tags).join('|')) + '"><a href="' + esc(u) + '">' +
      '<div class="n-img">' + (n.cover && n.cover.src ? img(n.cover) : icon('news')) + (n.pinned ? '<span class="n-pin">' + icon('star') + 'Важное</span>' : '') + '</div>' +
      '<div class="n-body"><p class="n-date">' + icon('calendar') + dateRu(n.date) + '</p><h3>' + esc(n.title) + '</h3>' +
      (n.excerpt ? '<p class="n-ex">' + esc(n.excerpt) + '</p>' : '') +
      (list(n.tags).length ? '<p class="n-tags">' + list(n.tags).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</p>' : '') +
      '</div></a></article>';
  }
  function newsListHtml(c) {
    var site = c.site || {}, items = publishedNews(c);
    var tags = [];
    items.forEach(function (n) { list(n.tags).forEach(function (t) { if (t && tags.indexOf(t) < 0) tags.push(t); }); });
    var per = +site.newsPerPage || 9;
    return '<section class="band news-page"><div class="wrap">' +
      '<nav class="crumbs" aria-label="Навигация"><a href="./">Главная</a><span>/</span><span>' + esc(site.newsTitle || 'Новости') + '</span></nav>' +
      '<header class="sec-head"><h1 class="page-h1">' + esc(site.newsTitle || 'Новости') + '</h1>' + (site.newsIntro ? '<div class="lead md">' + md(site.newsIntro) + '</div>' : '') + '</header>' +
      (tags.length > 1 ? '<div class="filters news-filters" role="group" aria-label="Темы"><button type="button" class="filter" data-tag="" aria-pressed="true">Все</button>' +
        tags.map(function (t) { return '<button type="button" class="filter" data-tag="' + esc(t) + '" aria-pressed="false">' + esc(t) + '</button>'; }).join('') + '</div>' : '') +
      (items.length ? '<div class="news-grid all" data-per="' + per + '">' + items.map(function (n) { return newsCard(c, n); }).join('') + '</div>' +
        (items.length > per ? '<p class="more-row"><button type="button" class="btn btn-ghost news-more">Показать ещё</button></p>' : '') : '<p class="empty">Новостей пока нет.</p>') +
    '</div></section>';
  }
  function articleHtml(c, n) {
    var site = c.site || {};
    var others = publishedNews(c).filter(function (x) { return x.slug !== n.slug; }).slice(0, 3);
    return '<article class="band article"><div class="wrap narrow">' +
      '<nav class="crumbs" aria-label="Навигация"><a href="./">Главная</a><span>/</span><a href="' + esc(newsPath(c)) + '/">' + esc(site.newsTitle || 'Новости') + '</a></nav>' +
      '<header class="article-head"><p class="n-date">' + icon('calendar') + dateRu(n.date) + '</p><h1 class="page-h1">' + esc(n.title) + '</h1>' +
        (n.excerpt ? '<p class="lead">' + esc(n.excerpt) + '</p>' : '') +
        (list(n.tags).length ? '<p class="n-tags">' + list(n.tags).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</p>' : '') + '</header>' +
      (n.cover && n.cover.src && n.showCover !== false ? '<figure class="article-cover">' + lbBtn(n.cover, 'article') + '</figure>' : '') +
      '<div class="article-body">' + blocksHtml(c, n.blocks, 'article') + '</div>' +
      '<div class="article-foot"><a class="btn btn-ghost" href="' + esc(newsPath(c)) + '/">' + icon('back') + 'Все новости</a>' +
        '<button class="btn btn-ghost share-btn" type="button">' + icon('share') + 'Поделиться</button></div>' +
    '</div>' +
    (others.length ? '<div class="wrap more-news"><h2 class="more-h">Ещё новости</h2><div class="news-grid">' + others.map(function (x) { return newsCard(c, x); }).join('') + '</div></div>' : '') +
    '</article>';
  }

  /* ---------- шапка, подвал, страница целиком ---------- */

  function sprite() {
    return '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' +
      Object.keys(ICONS).map(function (k) { return '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + ICONS[k] + '</symbol>'; }).join('') + '</svg>';
  }

  function resolveTarget(c, kind, id) {
    if (kind === 'news') return { kind: 'news' };
    if (kind === '404') return { kind: '404' };
    if (kind === 'article') { var n = list(c.news).filter(function (x) { return x.slug === id; })[0]; return n ? { kind: 'article', item: n } : null; }
    var p = findPage(c, id || 'home');
    return p ? { kind: 'page', page: p } : null;
  }

  function renderBody(c, target) {
    var site = c.site || {}, d = c.design || {};
    target = target || { kind: 'page', page: findPage(c, 'home') || list(c.pages)[0] };
    var menu = list(c.menu).filter(function (m) { return m && m.label && href(c, m.link); });
    var nav = menu.filter(function (m) { return m.show !== false; }).map(function (m) { return '<a ' + linkAttrs(c, m.link) + '>' + esc(m.label) + '</a>'; }).join('');
    var fnav = menu.filter(function (m) { return m.footer !== false; }).map(function (m) { return '<a ' + linkAttrs(c, m.link) + '>' + esc(m.label) + '</a>'; }).join('');
    var logoBg = ' style="background-image:url(\'' + esc(site.logo || 'images/logo.jpg') + '\')"';
    var tel = phoneHref(site.phone);
    var hb = site.headerButtonLink || (site.headerButtonTarget ? { type: 'section', page: 'home', anchor: site.headerButtonTarget } : null);
    var main = '', id = '', kind = target.kind;
    if (kind === 'page') { id = target.page.id; main = list(target.page.sections).map(function (s) { return renderSection(s, c); }).join('\n'); }
    else if (kind === 'news') main = newsListHtml(c);
    else if (kind === 'article') { id = target.item.slug; main = articleHtml(c, target.item); }
    else main = '<section class="band notfound"><div class="wrap narrow"><h1 class="page-h1">' + esc(site.notFoundTitle || 'Такой страницы нет') + '</h1><div class="lead md">' + md(site.notFoundText || 'Возможно, ссылка устарела. Начните с главной.') + '</div><p><a class="btn btn-leaf" href="./">На главную</a></p></div></section>';
    return '<div id="bd-root" data-version="' + esc(c.meta && c.meta.updatedAt) + '" data-kind="' + kind + '" data-id="' + esc(id) + '">' + sprite() +
      '<header class="top' + (d.header === 'dark' ? ' top-dark' : '') + (d.sticky === false ? ' static' : '') + '"><div class="wrap top-in">' +
        '<a class="brand" href="./"><span class="emblem" aria-hidden="true"' + logoBg + '></span>' +
          '<span class="brand-name">' + esc(site.brandName) + (site.brandSub ? '<small>' + esc(site.brandSub) + '</small>' : '') + '</span></a>' +
        '<nav class="nav" aria-label="Меню">' + nav + '</nav>' +
        (site.headerButton && href(c, hb) ? '<a class="btn btn-gold top-btn" ' + linkAttrs(c, hb) + '>' + icon('heart') + esc(site.headerButton) + '</a>' : '') +
        '<button class="burger" type="button" aria-expanded="false" aria-label="Открыть меню">' + icon('menu') + '</button>' +
      '</div></header>' +
      '<main>' + main + '</main>' +
      '<footer class="foot"><div class="wrap"><div class="foot-in">' +
        '<div class="foot-brand"><a class="brand" href="./"><span class="emblem" aria-hidden="true"' + logoBg + '></span><span class="brand-name">' + esc(site.brandName) + '<small>' + esc(site.legalName || '') + '</small></span></a>' +
          '<div class="md">' + md(site.footerText) + '</div></div>' +
        '<nav aria-label="Меню в подвале">' + fnav + '</nav>' +
        '<div class="foot-contacts">' + (site.phone ? '<a href="' + tel + '">' + esc(site.phone) + '</a>' : '') + (site.email ? '<a class="mail" href="mailto:' + esc(site.email) + '">' + esc(site.email) + '</a>' : '') +
          (site.city ? '<span>' + esc(site.city) + '</span>' : '') + (site.requisites ? '<div class="req md">' + md(site.requisites) + '</div>' : '') + '</div>' +
      '</div><div class="foot-bottom"><span>© ' + new Date().getFullYear() + ' ' + esc(site.legalName || site.brandName) + '</span>' +
        (site.footerQuote ? '<span>' + esc(site.footerQuote) + '</span>' : '') + '</div></div></footer>' +
      (site.dock !== false ? '<nav class="dock" aria-label="Быстрая связь">' +
        (site.phone ? '<a class="d-call" href="' + tel + '">' + icon('phone') + 'Позвонить</a>' : '') +
        (site.vk ? '<a class="d-soc" href="' + esc(site.vk) + '" target="_blank" rel="noopener">ВКонтакте</a>' : '') +
        (site.max ? '<a class="d-soc" href="' + esc(site.max) + '" target="_blank" rel="noopener">MAX</a>' : '') +
      '</nav>' : '') +
      '<div class="lb" role="dialog" aria-modal="true" aria-label="Просмотр фотографии" hidden>' +
        '<div class="lb-bar"><span class="lb-count">1 / 1</span><button class="lb-btn lb-close" type="button" aria-label="Закрыть">' + icon('x') + '</button></div>' +
        '<div class="lb-stage"><img class="lb-img" alt=""><button class="lb-btn lb-prev" type="button" aria-label="Предыдущее фото">' + icon('left') + '</button>' +
        '<button class="lb-btn lb-next" type="button" aria-label="Следующее фото">' + icon('right') + '</button></div><p class="lb-cap"></p></div>' +
      '<p class="toast" role="status" hidden></p>' +
    '</div>';
  }

  function firstImage(c, target) {
    if (target.kind === 'article' && target.item.cover && target.item.cover.src) return target.item.cover.src;
    if (target.kind === 'page' && target.page.ogImage && target.page.ogImage.src) return target.page.ogImage.src;
    return (c.site || {}).ogImage && c.site.ogImage.src ? c.site.ogImage.src : ((c.site || {}).logo || 'images/logo.jpg');
  }
  function targetPath(c, t) {
    if (t.kind === 'news') return newsPath(c) + '/';
    if (t.kind === 'article') return newsPath(c) + '/' + t.item.slug + '/';
    if (t.kind === '404') return '404.html';
    return t.page.slug ? t.page.slug + '/' : '';
  }

  function renderHead(c, target, opts) {
    var site = c.site || {}, d = c.design || {};
    opts = opts || {};
    var title = site.title || site.brandName, desc = site.description || '';
    if (target.kind === 'page' && target.page.id !== 'home') { title = (target.page.seoTitle || target.page.title) + ' — ' + site.brandName; desc = target.page.seoDescription || desc; }
    if (target.kind === 'page' && target.page.id === 'home') { title = target.page.seoTitle || title; desc = target.page.seoDescription || desc; }
    if (target.kind === 'news') { title = (site.newsTitle || 'Новости') + ' — ' + site.brandName; desc = plain(site.newsIntro) || desc; }
    if (target.kind === 'article') { title = target.item.title + ' — ' + site.brandName; desc = target.item.excerpt || desc; }
    if (target.kind === '404') title = (site.notFoundTitle || 'Такой страницы нет') + ' — ' + site.brandName;
    var root = site.siteUrl ? String(site.siteUrl).replace(/\/?$/, '/') : '';
    var out = '<title>' + esc(title) + '</title>\n' +
      '<meta name="description" content="' + esc(desc) + '">\n' +
      '<meta name="theme-color" content="' + esc((d.colors || {}).dark || '#0C3622') + '">\n' +
      '<meta property="og:type" content="' + (target.kind === 'article' ? 'article' : 'website') + '">\n' +
      '<meta property="og:title" content="' + esc(title) + '">\n' +
      '<meta property="og:description" content="' + esc(desc) + '">\n' +
      '<meta property="og:image" content="' + esc(root + firstImage(c, target)) + '">\n' +
      (root && target.kind !== '404' ? '<link rel="canonical" href="' + esc(root + targetPath(c, target)) + '">\n<meta property="og:url" content="' + esc(root + targetPath(c, target)) + '">\n' : '') +
      '<link rel="icon" href="' + esc(site.favicon || site.logo || 'images/logo.jpg') + '">\n' +
      '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
      '<link rel="stylesheet" href="' + esc(fontsHref(d)) + '">\n' +
      '<link rel="stylesheet" href="assets/site.css?v=' + ASSET_V + '">\n' +
      '<style id="bd-theme">' + themeCss(d) + '</style>\n';
    if (target.kind === 'page' && target.page.id === 'home') {
      out += '<script type="application/ld+json">' + JSON.stringify({
        '@context': 'https://schema.org', '@type': 'NGO', name: site.legalName || site.brandName, alternateName: site.brandName,
        description: site.description, telephone: site.phone, email: site.email || undefined, areaServed: site.city, logo: root + (site.logo || 'images/logo.jpg'),
        url: root || undefined, sameAs: [site.vk, site.max].filter(Boolean)
      }).replace(/</g, '\\u003c') + '</script>\n';
    }
    if (target.kind === 'article') {
      out += '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'NewsArticle', headline: target.item.title, datePublished: target.item.date, image: root + firstImage(c, target), author: { '@type': 'Organization', name: site.legalName || site.brandName } }).replace(/</g, '\\u003c') + '</script>\n';
    }
    if (!opts.preview && site.metrika && /^\d+$/.test(String(site.metrika).trim())) {
      var id = String(site.metrika).trim();
      out += '<script>(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");ym(' + id + ',"init",{clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:true});</script>\n';
    }
    if (!opts.preview && site.headCode) out += site.headCode + '\n';
    return out;
  }

  function depthBase(path) {
    var n = String(path).split('/').length - 1;
    return n ? new Array(n + 1).join('../') : './';
  }

  function page(c, target, opts) {
    opts = opts || {};
    var site = c.site || {};
    var base = opts.base ? '<base href="' + esc(opts.base) + '">\n' :
      target.kind === '404' ? '<script>(function(){var p=location.pathname.split("/"),b=/\\.github\\.io$/.test(location.hostname)&&p[1]?"/"+p[1]+"/":"/";document.write(\'<base href="\'+b+\'">\');})();</script>\n' :
      '<base href="' + depthBase(opts.path || 'index.html') + '">\n';
    return '<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' + base +
      '<!-- Страница собирается автоматически из content.json. Править — через админку: admin/ -->\n' +
      renderHead(c, target, opts) +
      '</head>\n<body>\n' + renderBody(c, target) + '\n' +
      (opts.noSync ? '<script>window.BD_NO_SYNC = true;</script>\n' : '') +
      '<script src="assets/render.js?v=' + ASSET_V + '" defer></script>\n<script src="assets/site.js?v=' + ASSET_V + '" defer></script>\n' +
      (!opts.preview && site.bodyCode ? site.bodyCode + '\n' : '') +
      '</body>\n</html>\n';
  }

  /* Все файлы сайта: страницы, новости, 404, карта сайта */
  function build(c) {
    c = migrate(c);
    var out = [], urls = [];
    list(c.pages).forEach(function (p) {
      if (p.id !== 'home' && p.show === false) return;
      var path = p.slug ? p.slug + '/index.html' : 'index.html';
      out.push({ path: path, html: page(c, { kind: 'page', page: p }, { path: path }) });
      urls.push(p.slug ? p.slug + '/' : '');
    });
    var np = newsPath(c), news = publishedNews(c);
    if (news.length || (c.site || {}).newsAlways) {
      out.push({ path: np + '/index.html', html: page(c, { kind: 'news' }, { path: np + '/index.html' }) });
      urls.push(np + '/');
      news.forEach(function (n) {
        var path = np + '/' + n.slug + '/index.html';
        out.push({ path: path, html: page(c, { kind: 'article', item: n }, { path: path }) });
        urls.push(np + '/' + n.slug + '/');
      });
    }
    out.push({ path: '404.html', html: page(c, { kind: '404' }, { path: '404.html' }) });
    var root = (c.site || {}).siteUrl ? String(c.site.siteUrl).replace(/\/?$/, '/') : '';
    if (root) {
      out.push({ path: 'sitemap.xml', html: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        urls.map(function (u) { return '  <url><loc>' + esc(root + u) + '</loc></url>'; }).join('\n') + '\n</urlset>\n' });
    }
    return out;
  }

  /* Перевод старого формата (одна страница) в новый */
  function migrate(c) {
    c = c || {};
    c.meta = c.meta || {};
    c.site = c.site || {};
    var d = c.design || {};
    c.design = Object.assign({}, DESIGN_DEFAULT, d);
    c.design.colors = Object.assign({}, DESIGN_DEFAULT.colors, d.colors || {});
    if (!Array.isArray(c.pages)) {
      var secs = Array.isArray(c.sections) ? c.sections : [];
      c.pages = [{ id: 'home', slug: '', title: 'Главная', show: true, sections: secs }];
      if (!Array.isArray(c.menu)) c.menu = secs.filter(function (s) { return s.nav && s.show !== false; }).map(function (s) { return { label: s.nav, link: { type: 'section', page: 'home', anchor: s.id }, footer: true }; });
      delete c.sections;
    }
    if (!c.pages.some(function (p) { return p.id === 'home'; })) c.pages.unshift({ id: 'home', slug: '', title: 'Главная', sections: [] });
    c.pages.forEach(function (p) {
      if (p.id === 'home') p.slug = '';
      if (!Array.isArray(p.sections)) p.sections = [];
      p.sections.forEach(function (s) {
        if (s.type === 'hero' && s.buttonTarget && !s.buttonLink) s.buttonLink = { type: 'section', page: 'home', anchor: s.buttonTarget };
      });
    });
    if (!Array.isArray(c.menu)) c.menu = [];
    if (!Array.isArray(c.news)) c.news = [];
    if (c.site.headerButtonTarget && !c.site.headerButtonLink) c.site.headerButtonLink = { type: 'section', page: 'home', anchor: c.site.headerButtonTarget };
    c.meta.version = 2;
    return c;
  }

  root.BDRender = {
    page: page, build: build, migrate: migrate, renderBody: renderBody, renderHead: renderHead, renderSection: renderSection, resolveTarget: resolveTarget,
    calc: calc, md: md, esc: esc, fmt: fmt, plural: plural, forms: forms, phoneHref: phoneHref, slugify: slugify, dateRu: dateRu,
    embedSrc: embedSrc, href: href, newsPath: newsPath, publishedNews: publishedNews, themeCss: themeCss, fontsHref: fontsHref, targetPath: targetPath,
    ICONS: ICONS, ICON_NAMES: ICON_NAMES, TYPE_NAMES: TYPE_NAMES, BLOCK_NAMES: BLOCK_NAMES, FONTS: Object.keys(FONTS), COLOR_NAMES: COLOR_NAMES,
    DESIGN_DEFAULT: DESIGN_DEFAULT, PRESETS: PRESETS, types: Object.keys(R), ASSET_V: ASSET_V
  };
})(typeof window !== 'undefined' ? window : globalThis);
