/* Админка «Благо Дарю».
   Читает content.json из репозитория GitHub, даёт править всё: страницы, разделы, новости,
   меню, дизайн, фото, видео и документы. Публикует одним коммитом: content.json,
   все пересобранные страницы и новые файлы. */
(function () {
  'use strict';

  const R = window.BDRender;
  const app = document.getElementById('app');
  const AUTH_KEY = 'bd-admin-auth';

  const S = {
    mode: null,                 // 'github' | 'demo'
    gh: { token: '', owner: '', repo: '', branch: '' },
    content: null, original: '', contentSha: '',
    pending: {},                // путь -> { dataUrl, b64, size, kind }
    deletes: {},                // путь -> true
    view: { v: 'page', page: 'home' },
    lastPage: 'home',
    expanded: { home: true },
    open: {},
    dirty: false,
    undo: [], redo: [], snap: '',
    live: window.innerWidth >= 1280,
    device: 'pc',
    media: null
  };

  /* ================= мелочи ================= */

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'value') el.value = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    add(el, kids);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(x => add(el, x)); return; }
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function ic(name, cls) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'ic' + (cls ? ' ' + cls : ''));
    s.setAttribute('viewBox', '0 0 24 24');
    s.innerHTML = R.ICONS[name] || '';
    return s;
  }
  const clone = o => JSON.parse(JSON.stringify(o));
  const stamp = () => new Date().toISOString().replace(/\D/g, '').slice(0, 14) + '-' + Math.random().toString(36).slice(2, 6);
  const uid = p => (p || 'x') + Math.random().toString(36).slice(2, 8);
  const today = () => new Date().toISOString().slice(0, 10);
  const siteRoot = () => new URL('../', location.href).href;
  function srcFor(p) {
    if (!p) return '';
    if (S.pending[p]) return S.pending[p].dataUrl;
    if (/^(https?:|data:|blob:)/.test(p)) return p;
    return siteRoot() + p;
  }
  function b64ToText(b64) {
    const bin = atob(String(b64).replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }
  function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
  function sizeText(n) { return n > 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' МБ' : Math.max(1, Math.round(n / 1e3)) + ' КБ'; }

  let toastT;
  function toast(msg, bad) {
    document.querySelector('.toast')?.remove();
    const t = h('div', { class: 'toast' + (bad ? ' bad' : ''), role: 'status' }, msg);
    document.body.append(t);
    clearTimeout(toastT);
    toastT = setTimeout(() => t.remove(), bad ? 8000 : 3500);
  }
  function busy(msg) {
    let b = document.querySelector('.busy');
    if (!msg) { b?.remove(); return; }
    if (!b) { b = h('div', { class: 'busy' }, h('div')); document.body.append(b); }
    b.firstChild.textContent = msg;
  }
  function modal(title, body, foot, wide) {
    const close = () => { m.remove(); document.removeEventListener('keydown', esc); };
    const esc = e => { if (e.key === 'Escape') close(); };
    const m = h('div', { class: 'modal', onclick: e => { if (e.target === m) close(); } },
      h('div', { class: 'modal-box' + (wide ? ' wide' : '') },
        h('div', { class: 'modal-h' }, h('h3', null, title), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Закрыть', onclick: close }, ic('x'))),
        h('div', { class: 'modal-b' }, body),
        foot ? h('div', { class: 'modal-f' }, foot) : null));
    document.body.append(m);
    document.addEventListener('keydown', esc);
    return close;
  }

  /* ================= GitHub ================= */

  async function gh(path, opts = {}) {
    const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', Authorization: 'Bearer ' + S.gh.token };
    if (opts.body) headers['Content-Type'] = 'application/json';
    const r = await fetch('https://api.github.com' + path, { method: opts.method || 'GET', headers, cache: 'no-store', body: opts.body ? JSON.stringify(opts.body) : undefined });
    if (r.ok) return r.status === 204 ? null : r.json();
    const j = await r.json().catch(() => ({}));
    const e = new Error(j.message || r.statusText);
    e.status = r.status;
    throw e;
  }
  const repoPath = () => '/repos/' + S.gh.owner + '/' + S.gh.repo;
  async function readFile(path, ref) {
    const f = await gh(repoPath() + '/contents/' + path + '?ref=' + encodeURIComponent(ref || S.gh.branch));
    return { text: b64ToText(f.content), sha: f.sha };
  }
  async function listDir(dir) {
    try {
      const arr = await gh(repoPath() + '/contents/' + dir + '?ref=' + encodeURIComponent(S.gh.branch));
      return arr.filter(f => f.type === 'file').map(f => ({ path: f.path, name: f.name, size: f.size, url: f.download_url }));
    } catch (e) { if (e.status === 404) return []; throw e; }
  }
  function detectRepo() {
    const host = location.hostname;
    if (!/\.github\.io$/.test(host)) return '';
    const owner = host.split('.')[0];
    const segs = location.pathname.split('/').filter(Boolean);
    return owner + '/' + (segs.length && segs[0] !== 'admin' ? segs[0] : owner + '.github.io');
  }

  async function login(token, repoFull, branch, remember) {
    const parts = String(repoFull || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/+$/, '').split('/');
    if (parts.length !== 2 || !parts[0] || !parts[1]) throw new Error('Укажите репозиторий в виде «владелец/название», например ivanov/blago-daryu');
    S.gh = { token: String(token || '').trim(), owner: parts[0], repo: parts[1], branch: String(branch || '').trim() };
    try {
      const info = await gh(repoPath());
      if (!S.gh.branch) S.gh.branch = info.default_branch || 'main';
      if (info.permissions && !info.permissions.push) throw new Error('У этого аккаунта нет права изменять репозиторий.');
      const f = await readFile('content.json');
      S.mode = 'github';
      S.contentSha = f.sha;
      setContent(JSON.parse(f.text));
      const store = remember ? localStorage : sessionStorage;
      try {
        localStorage.removeItem(AUTH_KEY); sessionStorage.removeItem(AUTH_KEY);
        store.setItem(AUTH_KEY, JSON.stringify({ token: S.gh.token, repo: S.gh.owner + '/' + S.gh.repo, branch: S.gh.branch }));
      } catch (e) {}
    } catch (e) {
      if (e.status === 401) throw new Error('Токен не подошёл. Проверьте, что скопировали его целиком и срок действия не истёк.');
      if (e.status === 404) throw new Error('Репозиторий или файл content.json не найден. Проверьте название репозитория и что токену дан доступ именно к нему.');
      if (e.status === 403) throw new Error('GitHub не пустил: ' + e.message);
      throw e;
    }
  }
  async function demo() {
    const r = await fetch('../content.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('Не нашёл content.json рядом с сайтом.');
    S.mode = 'demo';
    setContent(await r.json());
  }
  /* сравнение без служебных полей и пустых заготовок */
  const norm = c => JSON.stringify(c, (k, v) => {
    if (k.startsWith('_')) return undefined;
    if (v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length) return undefined;
    return v;
  });
  function rememberPublished() { S.pubIds = new Set(S.content.news.filter(n => n.published !== false).map(n => n.id)); }
  function setContent(c) {
    S.content = R.migrate(c);
    S.original = norm(S.content);
    rememberPublished();
    S.snap = JSON.stringify(S.content);
    S.undo = []; S.redo = [];
    S.pending = {}; S.deletes = {};
    S.dirty = false;
    S.media = null;
  }

  /* ================= изменения, отмена, черновик ================= */

  const usedPaths = () => { const t = JSON.stringify(S.content); return Object.keys(S.pending).filter(p => t.includes('"' + p + '"')); };
  function calcDirty() { S.dirty = norm(S.content) !== S.original || usedPaths().length > 0 || Object.keys(S.deletes).length > 0; }
  const later = debounce(() => { renderSide(); updatePreview(); }, 350);
  const snapLater = debounce(snapshot, 700);
  function touch(structural) {
    calcDirty();
    renderStatus();
    saveDraft();
    if (structural) { snapshot(); renderSide(); updatePreview(); } else { snapLater(); later(); }
  }
  function snapshot() {
    const cur = JSON.stringify(S.content);
    if (cur === S.snap) return;
    S.undo.push(S.snap);
    if (S.undo.length > 150) S.undo.shift();
    S.redo = [];
    S.snap = cur;
    renderUndo();
  }
  function undo() {
    snapshot();
    if (!S.undo.length) return;
    S.redo.push(S.snap);
    S.snap = S.undo.pop();
    S.content = JSON.parse(S.snap);
    afterRestore();
  }
  function redo() {
    if (!S.redo.length) return;
    S.undo.push(S.snap);
    S.snap = S.redo.pop();
    S.content = JSON.parse(S.snap);
    afterRestore();
  }
  function afterRestore() {
    if (!viewExists()) S.view = { v: 'page', page: 'home' };
    calcDirty(); saveDraft(); renderAll();
  }
  function renderUndo() {
    const u = document.getElementById('b-undo'), r = document.getElementById('b-redo');
    if (u) u.disabled = !S.undo.length && JSON.stringify(S.content) === S.snap;
    if (r) r.disabled = !S.redo.length;
  }

  const draftKey = () => 'bd-admin-draft:' + (S.mode === 'github' ? S.gh.owner + '/' + S.gh.repo : 'demo');
  const saveDraft = debounce(() => { try { localStorage.setItem(draftKey(), JSON.stringify({ at: Date.now(), content: S.content })); } catch (e) {} }, 800);
  function clearDraft() { try { localStorage.removeItem(draftKey()); } catch (e) {} }
  function readDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(draftKey()) || 'null');
      if (d && d.content && norm(R.migrate(d.content)) !== S.original) return d;
    } catch (e) {}
    return null;
  }

  /* ================= поиск по контенту ================= */

  const pages = () => S.content.pages;
  const getPage = id => pages().find(p => p.id === id);
  const getSection = (pid, sid) => (getPage(pid)?.sections || []).find(s => s.id === sid);
  const getNews = id => S.content.news.find(n => n.id === id);
  function viewExists() {
    const v = S.view;
    if (v.v === 'page') return !!getPage(v.page);
    if (v.v === 'section') return !!getSection(v.page, v.id);
    if (v.v === 'article') return !!getNews(v.id);
    return true;
  }
  const sectionName = s => s.title || s.eyebrow || R.TYPE_NAMES[s.type] || s.type;
  function uniqueId(base, taken) {
    base = R.slugify(base) || 'razdel';
    let id = base, n = 2;
    while (taken.includes(id)) id = base + '-' + n++;
    return id;
  }
  const RESERVED = ['assets', 'images', 'video', 'files', 'admin', 'index', '404'];
  function uniqueSlug(base, exceptId) {
    base = R.slugify(base) || 'stranitsa';
    const taken = pages().filter(p => p.id !== exceptId).map(p => p.slug).concat(RESERVED, [R.newsPath(S.content)]);
    let s = base, n = 2;
    while (taken.includes(s)) s = base + '-' + n++;
    return s;
  }
  function uniqueNewsSlug(base, exceptId) {
    base = R.slugify(base) || 'novost';
    const taken = S.content.news.filter(n => n.id !== exceptId).map(n => n.slug);
    let s = base, n = 2;
    while (taken.includes(s)) s = base + '-' + n++;
    return s;
  }

  /* ================= файлы ================= */

  function processImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => {
        const max = 1600, k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
        const w = Math.round(im.naturalWidth * k), hh = Math.round(im.naturalHeight * k);
        const png = /png$/i.test(file.type) && file.size < 400e3;
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = hh;
        cv.getContext('2d').drawImage(im, 0, 0, w, hh);
        const dataUrl = png ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', 0.82);
        URL.revokeObjectURL(url);
        const path = 'images/' + (R.slugify(file.name.replace(/\.[^.]+$/, '')).slice(0, 30) || 'photo') + '-' + stamp() + (png ? '.png' : '.jpg');
        S.pending[path] = { dataUrl, b64: dataUrl.split(',')[1], size: Math.round(dataUrl.length * 0.75), kind: 'image' };
        resolve({ src: path, alt: '', w, h: hh });
      };
      im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Не получилось открыть «' + file.name + '». Подходят JPG, PNG, WebP. Фото с iPhone (HEIC) сначала сохраните как JPG.')); };
      im.src = url;
    });
  }
  function processRaw(file, dir, kind) {
    return new Promise((resolve, reject) => {
      if (file.size > 95e6) { reject(new Error('Файл «' + file.name + '» больше 95 МБ, GitHub его не примет.')); return; }
      const rd = new FileReader();
      rd.onload = () => {
        const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
        const base = R.slugify(file.name.replace(/\.[^.]+$/, '')).slice(0, 40) || kind;
        const path = dir + '/' + base + '-' + stamp() + '.' + ext;
        S.pending[path] = { dataUrl: rd.result, b64: String(rd.result).split(',')[1], size: file.size, kind };
        if (file.size > 25e6) toast('Файл тяжёлый (' + sizeText(file.size) + '). На телефоне он будет долго грузиться.');
        resolve(path);
      };
      rd.onerror = () => reject(new Error('Не получилось прочитать файл.'));
      rd.readAsDataURL(file);
    });
  }
  function pickFiles(accept, multiple) {
    return new Promise(resolve => {
      const inp = h('input', { type: 'file', accept, multiple: multiple || null });
      inp.addEventListener('change', () => resolve(Array.from(inp.files || [])));
      inp.click();
    });
  }
  async function uploadImages(multiple) {
    const files = await pickFiles('image/*', multiple);
    const out = [];
    for (let i = 0; i < files.length; i++) {
      busy('Сжимаю фото ' + (i + 1) + ' из ' + files.length + '…');
      try { out.push(await processImage(files[i])); } catch (e) { toast(e.message, true); }
    }
    busy();
    return out;
  }
  async function uploadAny(files) {
    const out = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      busy('Обрабатываю ' + (i + 1) + ' из ' + files.length + '…');
      try {
        if (/^image\//.test(f.type) && !/svg|gif/.test(f.type)) out.push((await processImage(f)).src);
        else if (/^video\//.test(f.type)) out.push(await processRaw(f, 'video', 'video'));
        else out.push(await processRaw(f, 'files', 'file'));
      } catch (e) { toast(e.message, true); }
    }
    busy();
    return out;
  }
  function measure(o) {
    const im = new Image();
    im.onload = () => { o.w = im.naturalWidth; o.h = im.naturalHeight; touch(); };
    im.src = srcFor(o.src);
  }

  /* медиатека: что есть в репозитории */
  async function loadMedia(force) {
    if (S.media && !force) return S.media;
    let arr = [];
    if (S.mode === 'github') {
      const lists = await Promise.all(['images', 'video', 'files'].map(listDir));
      arr = lists.flat();
    } else {
      const seen = {};
      JSON.stringify(S.content).replace(/"((?:images|video|files)\/[^"]+)"/g, (m, p) => { seen[p] = 1; });
      arr = Object.keys(seen).sort().map(p => ({ path: p, name: p.split('/').pop(), size: 0, url: srcFor(p) }));
    }
    S.media = arr;
    return arr;
  }
  const kindOf = p => /\.(jpe?g|png|webp|gif|svg)$/i.test(p) ? 'image' : /\.(mp4|webm|mov|m4v)$/i.test(p) ? 'video' : 'file';
  function usageCount(p) { return (JSON.stringify(S.content).split('"' + p + '"').length - 1); }

  function chooseMedia(kind) {
    return new Promise(async resolve => {
      const grid = h('div', { class: 'picker' }, h('p', null, 'Загружаю…'));
      const close = modal(kind === 'image' ? 'Выберите фото' : kind === 'video' ? 'Выберите видео' : 'Выберите файл', grid, null, true);
      const pick = p => { close(); resolve(p); };
      try {
        const arr = (await loadMedia()).filter(f => kindOf(f.path) === kind && !S.deletes[f.path]);
        Object.keys(S.pending).filter(p => kindOf(p) === kind).forEach(p => arr.unshift({ path: p, name: p.split('/').pop(), url: S.pending[p].dataUrl }));
        grid.innerHTML = '';
        if (!arr.length) grid.append(h('p', null, 'Пока пусто. Загрузите файл кнопкой «Загрузить».'));
        arr.forEach(f => grid.append(h('button', { type: 'button', title: f.path, onclick: () => pick(f.path) },
          kind === 'image' ? h('img', { src: f.url || srcFor(f.path), alt: '', loading: 'lazy' }) : h('span', { class: 'pk-file' }, ic(kind === 'video' ? 'video' : 'file'), f.name))));
      } catch (e) { grid.innerHTML = ''; grid.append(h('p', { class: 'err' }, 'Не получилось загрузить список: ' + e.message)); }
    });
  }

  /* ================= описание полей ================= */

  const F = (type, k, label, o = {}) => Object.assign({ type, k, label }, o);
  const T = (k, l, hint, o) => F('text', k, l, Object.assign({ hint }, o));
  const TA = (k, l, hint) => F('textarea', k, l, { hint });
  const MD = (k, l, hint) => F('md', k, l, { hint });
  const CODE = (k, l, hint) => F('code', k, l, { hint });
  const N = (k, l, hint) => F('number', k, l, { hint });
  const RANGE = (k, l, min, max, step, unit) => F('range', k, l, { min, max, step, unit });
  const B = (k, l, hint, def) => F('bool', k, l, { hint, def });
  const SEL = (k, l, options, hint) => F('select', k, l, { options, hint });
  const COLOR = (k, l) => F('color', k, l);
  const DATE = (k, l) => F('date', k, l);
  const TAGS = (k, l, hint) => F('tags', k, l, { hint });
  const IMG = (k, l, hint, o) => F('image', k, l, Object.assign({ hint }, o));
  const IMGS = (k, l, hint) => F('images', k, l, { hint });
  const VID = (k, l) => F('video', k, l);
  const FILE = (k, l, hint) => F('file', k, l, { hint });
  const LINK = (k, l, hint) => F('link', k, l, { hint });
  const FONT = (k, l) => F('font', k, l);
  const GR = (k, l, fields, o) => F('group', k, l, Object.assign({ fields }, o));
  const L = (k, l, fields, o) => F('list', k, l, Object.assign({ fields }, o));
  const BLOCKS = (k, l) => F('blocks', k, l);
  const HEAD = t => F('h', '', t);
  const when = (f, fn) => Object.assign(f, { when: fn });

  const ICON_OPTS = () => Object.entries(R.ICON_NAMES);
  const HEADF = [T('eyebrow', 'Надзаголовок', 'Мелкая строка над заголовком. Можно пусто'), T('title', 'Заголовок'),
    T('accent', 'Выделить в заголовке', 'Кусок заголовка, который будет другим цветом'), MD('lead', 'Текст под заголовком')];
  const VERSE = [TA('text', 'Стих'), T('ref', 'Ссылка', 'Например: 2 Коринфянам 9:15')];
  const BTN_STYLES = [['green', 'Зелёная'], ['gold', 'Золотая'], ['outline', 'С обводкой']];

  const STYLE_FIELDS = [
    SEL('bg', 'Фон', [['auto', 'Как задумано'], ['white', 'Белый'], ['light', 'Светлый'], ['sky', 'Небесный'], ['gold', 'Тёплый'], ['dark', 'Тёмный'], ['accent', 'Цвет акцента'], ['custom', 'Свой цвет']]),
    when(COLOR('bgColor', 'Свой цвет фона'), o => o.bg === 'custom'),
    IMG('bgImage', 'Фоновое фото', 'Текст станет белым, поверх фото ляжет затемнение', { noAlt: true }),
    when(RANGE('overlay', 'Затемнение фото', 0, 90, 5, '%'), o => o.bgImage && o.bgImage.src),
    SEL('pad', 'Отступы сверху и снизу', [['normal', 'Обычные'], ['compact', 'Поменьше'], ['large', 'Побольше'], ['none', 'Без отступов']]),
    SEL('align', 'Заголовок раздела', [['left', 'Слева'], ['center', 'По центру']]),
    SEL('width', 'Ширина содержимого', [['normal', 'Обычная'], ['narrow', 'Узкая'], ['wide', 'Широкая'], ['full', 'Во весь экран']]),
    B('hideMobile', 'Скрыть на телефоне'), B('hideDesktop', 'Скрыть на компьютере'),
    T('cls', 'Свой CSS-класс', 'Для своих стилей из раздела «Дизайн». Можно пусто')
  ];

  const BLOCK_FIELDS = {
    text: [MD('text', 'Текст')],
    heading: [T('text', 'Подзаголовок'), SEL('level', 'Размер', [[2, 'Крупный'], [3, 'Поменьше']])],
    image: [IMG('image', 'Фото'), T('caption', 'Подпись'), SEL('size', 'Ширина', [['normal', 'По ширине текста'], ['wide', 'Шире текста'], ['small', 'Небольшое']])],
    gallery: [IMGS('images', 'Фото'), SEL('columns', 'Колонок', [[2, '2'], [3, '3'], [4, '4']]), T('caption', 'Подпись')],
    video: [VID('video', 'Видео'), T('caption', 'Подпись')],
    quote: [MD('text', 'Цитата'), T('author', 'Автор или источник')],
    button: [T('text', 'Надпись'), LINK('link', 'Куда ведёт'), SEL('style', 'Вид', BTN_STYLES)],
    embed: [CODE('code', 'Код или ссылка', 'Код вставки с Яндекс Карт, ВКонтакте, Rutube или просто ссылка'), N('height', 'Высота для ссылки, px')],
    divider: []
  };
  const BLOCK_ICONS = { text: 'text', heading: 'heading', image: 'image', gallery: 'grid', video: 'video', quote: 'quote', button: 'link', embed: 'code', divider: 'minus' };
  const BLOCK_MAKE = { text: { text: '' }, heading: { text: '', level: 2 }, image: { image: null, caption: '', size: 'normal' }, gallery: { images: [], columns: 3 }, video: { video: {} }, quote: { text: '' }, button: { text: 'Подробнее', link: { type: 'phone' }, style: 'green' }, embed: { code: '', height: 450 }, divider: {} };

  const TYPES = {
    hero: { desc: 'Большой заголовок, кнопки, фото', fields: [
      SEL('layout', 'Вид', [['arch', 'Текст и фото в арке'], ['photo', 'Фото на весь фон'], ['simple', 'Только текст по центру']]),
      ...HEADF, T('button', 'Главная кнопка'), LINK('buttonLink', 'Главная кнопка ведёт'), T('button2', 'Вторая кнопка', 'Можно пусто'), when(LINK('button2Link', 'Вторая кнопка ведёт'), o => o.button2),
      B('showPhone', 'Кнопка с телефоном', null, true),
      L('facts', 'Цифры под текстом', [T('num', 'Цифра', 'Например 40 или 150+'), T('text', 'Подпись')], { max: 4, make: () => ({ num: '', text: '' }) }),
      IMG('image', 'Главное фото'), when(RANGE('overlay', 'Затемнение фото', 0, 90, 5, '%'), o => o.layout === 'photo'),
      when(IMG('photo', 'Фото-карточка'), o => !o.layout || o.layout === 'arch'), when(T('photoCaption', 'Подпись на карточке'), o => !o.layout || o.layout === 'arch'),
      when(T('note', 'Тёмная плашка на фото'), o => !o.layout || o.layout === 'arch'), when(B('showBadge', 'Логотип в кружке', null, true), o => !o.layout || o.layout === 'arch')],
      make: () => ({ layout: 'simple', title: 'Новый заголовок', lead: '', facts: [] }) },
    name: { desc: 'Игра слов «Благо дарю — Благодарю»', fields: [T('eyebrow', 'Надзаголовок'), T('word1', 'Первое слово'), T('word2', 'Второе слово'),
      L('cards', 'Карточки', [T('title', 'Заголовок'), T('accent', 'Выделить в заголовке'), MD('text', 'Текст')]), GR('verse', 'Стих', VERSE)],
      make: () => ({ word1: 'Благо', word2: 'дарю', cards: [], verse: {} }) },
    calc: { desc: 'Что можно купить на вашу сумму за год', fields: [...HEADF, T('step1', 'Шаг 1'), T('step2', 'Шаг 2'), T('monthlyLabel', 'Кнопка «каждый месяц»'), T('onceLabel', 'Кнопка «один раз»'),
      N('min', 'Ползунок: от, ₽'), N('max', 'Ползунок: до, ₽'),
      L('amounts', 'Готовые суммы', [N('value', 'Сумма, ₽'), T('label', 'Подпись', 'Например «стакан кофе»')], { make: () => ({ value: 500, label: '' }) }),
      L('people', 'Сколько человек', [N('value', 'Человек'), T('label', 'Надпись на кнопке')], { make: () => ({ value: 10, label: '10 человек' }) }),
      T('dotsNote', 'Подпись под точками'), T('button', 'Кнопка звонка'), T('emptyHeadline', 'Фраза, если суммы мало'), TA('fine', 'Мелкий текст внизу'),
      L('items', 'Что можно купить', [
        SEL('icon', 'Значок', ICON_OPTS), N('price', 'Цена, ₽'),
        SEL('mode', 'Как считать', [['count', 'Штуками (наборы, подарки)'], ['measure', 'Площадью или весом']]),
        when(T('forms', 'Название: 1 | 2 | 5', '«школьный набор | школьных набора | школьных наборов»'), o => o.mode !== 'measure'),
        when(T('part', 'Если не хватает на целый', '«школьного набора» — получится «86% школьного набора»'), o => o.mode !== 'measure'),
        when(T('who', 'Кто получит: 1 | 2 | 5', '«школьник | школьника | школьников». Пусто — не участвует в главной фразе'), o => o.mode !== 'measure'),
        when(T('verb', 'Глагол: один | много', '«пойдёт | пойдут»'), o => o.mode !== 'measure'),
        when(T('tail', 'Конец фразы', '«в школу с новым рюкзаком»'), o => o.mode !== 'measure'),
        when(N('per', 'Сколько даёт одна покупка', 'Например 5,76 (м² на упаковку)'), o => o.mode === 'measure'),
        when(T('unit', 'Единица', 'м², кг'), o => o.mode === 'measure'),
        when(T('measureLabel', 'Подпись', '«утеплённой стены»'), o => o.mode === 'measure'),
        T('sub', 'Пояснение мелким шрифтом')
      ], { make: () => ({ icon: 'gift', price: 1000, mode: 'count', forms: '', part: '', who: '', verb: 'получит | получат', tail: '', sub: '' }) })],
      make: () => ({ title: 'Калькулятор', amounts: [{ value: 250, label: 'стакан кофе' }], people: [{ value: 1, label: 'Только я' }], items: [], min: 100, max: 10000 }) },
    rate: { desc: 'Цены помощи в стаканах кофе', fields: [...HEADF, T('refName', 'Первая строка', 'По умолчанию «Один стакан кофе»'),
      L('rows', 'Строки', [T('name', 'Что'), N('price', 'Цена, ₽')], { make: () => ({ name: '', price: 1000 }) }), T('noteLeft', 'Подпись слева'), T('noteRight', 'Подпись справа')],
      make: () => ({ title: 'Сколько стоит помощь', rows: [] }) },
    stories: { desc: 'Истории дел: фото и текст', fields: [...HEADF, L('items', 'Дела', [T('when', 'Когда', 'Например «Август 2025»'), T('title', 'Заголовок'), MD('text', 'Текст'),
      T('tag', 'Плашка', 'Например «30 детей»'), SEL('icon', 'Значок на плашке', ICON_OPTS), IMGS('images', 'Фото (видно первые три)'),
      T('linkText', 'Ссылка под текстом', 'Например «Читать новость». Можно пусто'), when(LINK('link', 'Ссылка ведёт'), o => o.linkText)],
      { make: () => ({ when: '', title: 'Новое дело', text: '', tag: '', icon: 'heart', images: [] }) })],
      make: () => ({ title: 'Наши дела', items: [] }) },
    center: { desc: 'Текст, список, мозаика фото и видео', fields: [...HEADF, MD('text', 'Текст'), T('listTitle', 'Заголовок списка'),
      L('list', 'Список', [T('text', 'Что'), T('note', 'Кто помог / пояснение')], { make: () => ({ text: '', note: '' }) }),
      IMGS('images', 'Фото (первые три — крупно, остальные — лентой ниже)'),
      L('videos', 'Видео', [F('video', '', 'Видео')], { make: () => ({}) })],
      make: () => ({ title: 'Новый раздел', text: '', list: [], images: [], videos: [] }) },
    partners: { desc: 'Благословители по группам', fields: [...HEADF, L('groups', 'Группы', [T('title', 'Название группы'), T('note', 'Плашка', 'Например «150+ детей»'),
      L('items', 'Благословители', [T('org', 'Организация', 'ООО «…» или ИП …'), T('person', 'Имя'), T('inn', 'ИНН'), T('what', 'Чем помогли'), IMG('logo', 'Логотип (необязательно)'), T('url', 'Сайт (необязательно)')],
        { make: () => ({ org: '', person: '', inn: '', what: '' }) })],
      { make: () => ({ title: 'Новая группа', note: '', items: [] }) })],
      make: () => ({ title: 'Благословители', groups: [] }) },
    letters: { desc: 'Сетка фото с подписями', fields: [...HEADF, L('items', 'Фото', [IMG('image', 'Фото'), T('caption', 'Подпись')],
      { bulk: img => ({ image: img, caption: '' }), make: () => ({ image: null, caption: '' }) })],
      make: () => ({ title: 'Благодарственные письма', items: [] }) },
    gallery: { desc: 'Фото и видео с фильтром', fields: [...HEADF, L('categories', 'Рубрики для фильтра', [T('key', 'Код', 'Латиницей, без пробелов'), T('label', 'Название')],
        { make: () => ({ key: 'cat' + Math.random().toString(36).slice(2, 5), label: 'Новая рубрика' }) }),
      L('items', 'Фото и видео', [SEL('kind', 'Что это', [['photo', 'Фото'], ['video', 'Видео']]),
        F('select', 'cat', 'Рубрика', { options: ctx => [['', '—']].concat((ctx.section.categories || []).map(c => [c.key, c.label])) }),
        when(IMG('image', 'Фото'), o => o.kind !== 'video'), when(VID('video', 'Видео'), o => o.kind === 'video')],
        { bulk: (img, ctx) => ({ kind: 'photo', cat: ctx.section.categories?.[0]?.key || '', image: img }), make: () => ({ kind: 'photo', cat: '', image: null }) })],
      make: () => ({ title: 'Фото', categories: [], items: [] }) },
    help: { desc: 'Карточки «как помочь»', fields: [...HEADF, L('cards', 'Карточки', [SEL('icon', 'Значок', ICON_OPTS), T('title', 'Заголовок'), MD('text', 'Текст'),
      SEL('button', 'Кнопка', [['none', 'Без кнопки'], ['phone', 'Позвонить'], ['share', 'Поделиться сайтом'], ['vk', 'ВКонтакте'], ['link', 'Своя ссылка']]),
      when(T('buttonText', 'Надпись на кнопке'), o => o.button === 'link'), when(LINK('link', 'Кнопка ведёт'), o => o.button === 'link'),
      SEL('size', 'Размер', [['small', 'Обычная'], ['big', 'Широкая']]), B('dark', 'Тёмная карточка')],
      { make: () => ({ icon: 'heart', title: 'Новая карточка', text: '', button: 'none', size: 'small', dark: false }) })],
      make: () => ({ title: 'Как помочь', cards: [] }) },
    team: { desc: 'Фото в арке и текст «о нас»', fields: [T('eyebrow', 'Надзаголовок'), T('title', 'Заголовок'), T('accent', 'Выделить в заголовке'), MD('text', 'Текст'),
      IMG('image', 'Фото'), GR('verse', 'Стих', VERSE)], make: () => ({ title: 'Кто мы', text: '', verse: {} }) },
    faq: { desc: 'Вопросы и ответы', fields: [...HEADF, L('items', 'Вопросы', [T('q', 'Вопрос'), MD('a', 'Ответ')], { make: () => ({ q: 'Новый вопрос', a: '' }) })],
      make: () => ({ title: 'Вопросы', items: [] }) },
    text: { desc: 'Текст и фото рядом', fields: [...HEADF, MD('text', 'Текст'), IMG('image', 'Фото (можно без него)'), B('imageLeft', 'Фото слева'),
      T('buttonText', 'Кнопка', 'Можно пусто'), when(LINK('link', 'Кнопка ведёт'), o => o.buttonText)], make: () => ({ title: 'Новый раздел', text: '' }) },
    contacts: { desc: 'Телефон, соцсети, карта', fields: [T('eyebrow', 'Надзаголовок'), T('title', 'Заголовок'), T('city', 'Город / адрес'), MD('text', 'Дополнительный текст'),
      T('vkNote', 'Подпись у ВКонтакте'), T('maxNote', 'Подпись у MAX'),
      L('links', 'Другие ссылки', [T('label', 'Название'), T('note', 'Подпись'), SEL('icon', 'Значок', ICON_OPTS), LINK('link', 'Ссылка')], { make: () => ({ label: '', link: { type: 'url', url: '' }, icon: 'link' }) }),
      CODE('map', 'Карта', 'Код карты из Яндекс Карт или 2ГИС («Поделиться» → «Встроить»). Можно пусто')],
      make: () => ({ title: 'Контакты', city: '' }) },
    news: { desc: 'Последние новости карточками', fields: [...HEADF, N('count', 'Сколько новостей показать'), T('button', 'Кнопка «все новости»')], make: () => ({ title: 'Новости', count: 3, button: 'Все новости' }) },
    blocks: { desc: 'Свободный конструктор: текст, фото, видео, кнопки', fields: [...HEADF, B('wide', 'Широкая колонка'), BLOCKS('blocks', 'Содержимое')], make: () => ({ title: '', blocks: [{ type: 'text', text: '' }] }) },
    cards: { desc: 'Сетка карточек с иконкой или фото', fields: [...HEADF, SEL('columns', 'Колонок', [[2, '2'], [3, '3'], [4, '4']]),
      L('items', 'Карточки', [IMG('image', 'Фото (или оставьте пустым и выберите значок)'), SEL('icon', 'Значок', [['', 'Без значка']].concat(Object.entries(R.ICON_NAMES))), T('title', 'Заголовок'), MD('text', 'Текст'),
        T('linkText', 'Ссылка', 'Например «Подробнее». Можно пусто'), when(LINK('link', 'Ссылка ведёт'), o => o.linkText)], { make: () => ({ title: 'Карточка', text: '', icon: 'heart' }) })],
      make: () => ({ title: 'Карточки', columns: 3, items: [] }) },
    stats: { desc: 'Крупные цифры', fields: [...HEADF, L('items', 'Цифры', [T('num', 'Цифра'), T('text', 'Подпись'), SEL('icon', 'Значок', [['', 'Без значка']].concat(Object.entries(R.ICON_NAMES)))], { max: 8, make: () => ({ num: '10', text: '' }) })],
      make: () => ({ title: '', items: [{ num: '40', text: 'детей собрали в школу' }] }) },
    video: { desc: 'Одно видео: файл или ссылка ВК, Rutube, YouTube', fields: [...HEADF, VID('video', 'Видео'), MD('text', 'Текст под видео'), B('narrow', 'Узкая колонка', null, true)], make: () => ({ title: 'Видео', video: {} }) },
    cta: { desc: 'Призыв к действию с кнопками', fields: [T('eyebrow', 'Надзаголовок'), T('title', 'Заголовок'), T('accent', 'Выделить в заголовке'), MD('text', 'Текст'),
      L('buttons', 'Кнопки', [T('text', 'Надпись'), LINK('link', 'Куда ведёт'), SEL('style', 'Вид', BTN_STYLES)], { max: 3, make: () => ({ text: 'Позвонить', link: { type: 'phone' }, style: 'gold' }) })],
      make: () => ({ title: 'Помогите нам помочь', text: '', buttons: [{ text: 'Позвонить', link: { type: 'phone' }, style: 'gold' }] }) },
    people: { desc: 'Команда: фото, имя, роль', fields: [...HEADF, L('items', 'Люди', [IMG('photo', 'Фото'), T('name', 'Имя'), T('role', 'Роль'), MD('text', 'Пара слов'), T('phone', 'Телефон (необязательно)')],
      { bulk: img => ({ photo: img, name: '', role: '' }), make: () => ({ name: 'Имя Фамилия', role: '' }) })], make: () => ({ title: 'Наша команда', items: [] }) },
    docs: { desc: 'Документы: устав, отчёты, письма', fields: [...HEADF, L('items', 'Документы', [T('title', 'Название'), T('note', 'Пояснение'), FILE('file', 'Файл', 'PDF, Word, Excel — что угодно'), T('url', 'Или ссылка', 'Если файл лежит в другом месте')],
      { make: () => ({ title: 'Устав', note: '', file: '' }) })], make: () => ({ title: 'Документы', items: [] }) },
    embed: { desc: 'Карта, виджет или любой код', fields: [...HEADF, CODE('code', 'Код или ссылка', 'Например, код карты из Яндекс Карт или виджет ВКонтакте'), N('height', 'Высота для ссылки, px'), B('narrow', 'Узкая колонка')],
      make: () => ({ title: '', code: '', height: 450 }) },
    quote: { desc: 'Крупная цитата или стих', fields: [TA('text', 'Текст'), T('ref', 'Источник')], make: () => ({ text: 'Благодарение Богу за неизречённый дар Его!', ref: '2 Коринфянам 9:15' }) }
  };

  const SITE_GROUPS = [
    ['Основное', [T('brandName', 'Название в шапке'), T('brandSub', 'Подпись под названием'), T('legalName', 'Полное название организации'),
      IMG('logo', 'Логотип', 'Квадратная картинка; в кружке видна её середина', { path: true, noAlt: true }), IMG('favicon', 'Значок вкладки браузера', 'Если пусто — логотип', { path: true, noAlt: true })]],
    ['Контакты', [T('phone', 'Телефон', 'Как показывать на сайте'), T('email', 'Почта'), T('city', 'Город'), T('vk', 'Ссылка на ВКонтакте'), T('max', 'Ссылка на канал MAX'),
      MD('requisites', 'Реквизиты в подвале', 'ИНН, ОГРН, счёт — если нужно. Можно пусто')]],
    ['Шапка и подвал', [T('headerButton', 'Кнопка в шапке', 'Пусто — кнопки не будет'), LINK('headerButtonLink', 'Кнопка в шапке ведёт'),
      B('dock', 'Кнопки «Позвонить / ВКонтакте / MAX» внизу экрана на телефоне', null, true), MD('footerText', 'Текст в подвале'), T('footerQuote', 'Цитата в подвале')]],
    ['Калькулятор и благословители', [N('coffeePrice', 'Цена стакана кофе, ₽'), B('showInn', 'Показывать ИНН у благословителей', null, true)]],
    ['Новости', [T('newsTitle', 'Название раздела'), T('newsPath', 'Адрес раздела', 'Латиницей: например novosti → сайт/novosti/', { slug: true }), MD('newsIntro', 'Текст вверху страницы новостей'),
      N('newsPerPage', 'Сколько новостей показывать сразу'), B('newsAlways', 'Показывать страницу новостей, даже если их нет')]],
    ['Поисковики и мессенджеры', [T('title', 'Заголовок главной страницы', 'Виден во вкладке браузера и в Яндексе'), TA('description', 'Описание сайта', '1–2 предложения: кто вы и чем помогаете'),
      T('siteUrl', 'Адрес сайта', 'Например https://blago-daryu.ru — для красивых ссылок и карты сайта'), IMG('ogImage', 'Картинка для ссылок в мессенджерах', 'Если пусто — логотип'),
      T('metrika', 'Номер счётчика Яндекс Метрики', 'Только цифры. Пусто — без счётчика')]],
    ['Страница «не найдено»', [T('notFoundTitle', 'Заголовок'), MD('notFoundText', 'Текст')]],
    ['Свой код', [CODE('headCode', 'Код в <head>', 'Для счётчиков и проверки сайта в Яндексе. Вставляется на все страницы'), CODE('bodyCode', 'Код в конце страницы', 'Для виджетов. Вставляется на все страницы')]]
  ];

  const PAGE_FIELDS = [T('title', 'Название страницы'), T('seoTitle', 'Заголовок для поисковиков', 'Если пусто — название страницы'),
    TA('seoDescription', 'Описание для поисковиков'), IMG('ogImage', 'Картинка для ссылок в мессенджерах')];

  const NEWS_FIELDS = [T('title', 'Заголовок'), T('slug', 'Адрес новости', 'Латиницей. Подставляется из заголовка сам', { slug: 'news' }),
    DATE('date', 'Дата'), B('published', 'Опубликована', 'Снимите галочку — новость станет черновиком и пропадёт с сайта'), B('pinned', 'Закрепить сверху'),
    IMG('cover', 'Обложка'), B('showCover', 'Показывать обложку в начале новости', null, true),
    TA('excerpt', 'Коротко', 'Одна-две фразы для карточки и для мессенджеров'), TAGS('tags', 'Темы', 'Через запятую: Школа, Новый год'), BLOCKS('blocks', 'Текст новости')];

  const MENU_FIELDS = [T('label', 'Название'), LINK('link', 'Куда ведёт'), B('show', 'В шапке', null, true), B('footer', 'В подвале', null, true)];

  /* ================= виджеты полей ================= */

  function wrap(f, control, forId) {
    return h('div', { class: 'f' }, f.label ? (forId ? h('label', { for: forId }, f.label) : h('span', { class: 'f-label' }, f.label)) : null,
      control, f.hint ? h('span', { class: 'hint' }, f.hint) : null);
  }
  let fid = 0;
  function renderField(f, obj, ctx) {
    if (f.when && !f.when(obj)) return null;
    const id = 'f' + (++fid);
    const v = obj[f.k];
    switch (f.type) {
      case 'h': return h('h3', { class: 'fh' }, f.label);
      case 'text': {
        const inp = h('input', { class: 'inp', id, type: 'text', value: v == null ? '' : v, oninput: e => {
          obj[f.k] = e.target.value;
          if (f.k === 'title' && ctx.autoSlug) { ctx.autoSlug(obj); if (ctx.slugEl) ctx.slugEl.value = obj.slug; }
          if (f.slug === 'news') obj._slugManual = true;
          touch();
        } });
        if (f.slug === 'news') ctx.slugEl = inp;
        if (f.slug) inp.addEventListener('blur', () => {
          const s = f.slug === 'news' ? uniqueNewsSlug(inp.value || obj.title, obj.id) : R.slugify(inp.value);
          if (s !== inp.value) { inp.value = s; obj[f.k] = s; touch(); }
        });
        return wrap(f, inp, id);
      }
      case 'textarea': case 'code': {
        const ta = h('textarea', { class: 'ta' + (f.type === 'code' ? ' code' : ''), id, spellcheck: f.type === 'code' ? 'false' : null,
          rows: Math.min(14, Math.max(3, Math.ceil(String(v || '').length / 80) + String(v || '').split('\n').length)), oninput: e => { obj[f.k] = e.target.value; touch(); } });
        ta.value = v == null ? '' : v;
        return wrap(f, ta, id);
      }
      case 'md': return wrap(f, mdField(obj, f.k, id), id);
      case 'number':
        return wrap(f, h('input', { class: 'inp', id, type: 'number', step: 'any', value: v == null ? '' : v,
          oninput: e => { obj[f.k] = e.target.value === '' ? '' : Number(String(e.target.value).replace(',', '.')); touch(); } }), id);
      case 'range': {
        const out = h('output', null, (v == null ? '' : v) + (f.unit || ''));
        return wrap(f, h('div', { class: 'range' }, h('input', { type: 'range', id, min: f.min, max: f.max, step: f.step || 1, value: v == null ? f.min : v,
          oninput: e => { obj[f.k] = Number(e.target.value); out.textContent = e.target.value + (f.unit || ''); touch(); } }), out), id);
      }
      case 'bool': {
        const on = v == null ? !!f.def : v !== false;
        return h('div', { class: 'f' }, h('label', { class: 'check' },
          h('input', { type: 'checkbox', checked: on || null, onchange: e => { obj[f.k] = e.target.checked; touch(); if (f.rerender !== false) renderMain(); } }), f.label),
          f.hint ? h('span', { class: 'hint' }, f.hint) : null);
      }
      case 'select': {
        const opts = typeof f.options === 'function' ? f.options(ctx) : f.options;
        const sel = h('select', { class: 'sel', id, onchange: e => {
          const o = opts.find(x => String(x[0]) === e.target.value);
          obj[f.k] = o && typeof o[0] === 'number' ? Number(e.target.value) : e.target.value;
          touch(); renderMain();
        } }, opts.map(o => h('option', { value: o[0], selected: String(v == null ? opts[0][0] : v) === String(o[0]) ? true : null }, o[1])));
        if (v != null && v !== '' && !opts.some(o => String(o[0]) === String(v))) sel.append(h('option', { value: v, selected: true }, v));
        return wrap(f, sel, id);
      }
      case 'color': {
        const val = v || '#000000';
        const txt = h('input', { class: 'inp mono', type: 'text', value: val, oninput: e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { obj[f.k] = e.target.value; pick.value = e.target.value; touch(); } } });
        const pick = h('input', { type: 'color', id, value: /^#[0-9a-f]{6}$/i.test(val) ? val : '#000000', oninput: e => { obj[f.k] = e.target.value; txt.value = e.target.value; touch(); } });
        return wrap(f, h('div', { class: 'color' }, pick, txt), id);
      }
      case 'date': return wrap(f, h('input', { class: 'inp', id, type: 'date', value: v || '', oninput: e => { obj[f.k] = e.target.value; touch(); } }), id);
      case 'tags': return wrap(f, h('input', { class: 'inp', id, type: 'text', value: (v || []).join(', '),
        oninput: e => { obj[f.k] = e.target.value.split(',').map(s => s.trim()).filter(Boolean); touch(); } }), id);
      case 'font': {
        const sel = h('select', { class: 'sel', id, onchange: e => { obj[f.k] = e.target.value; loadFonts(); touch(); renderMain(); } },
          R.FONTS.map(n => h('option', { value: n, selected: v === n ? true : null }, n)));
        return wrap(f, h('div', { class: 'font-row' }, sel, h('span', { class: 'font-sample', style: { fontFamily: "'" + v + "'" } }, 'Благо Дарю — Ёлка для 150 детей')), id);
      }
      case 'image': return wrap(f, imageField(obj, f));
      case 'images': return wrap(f, imagesField(obj, f.k));
      case 'video': return wrap(f, videoField(f.k ? (obj[f.k] = obj[f.k] || {}) : obj));
      case 'file': return wrap(f, fileField(obj, f.k));
      case 'link': return wrap(f, linkField(obj, f.k));
      case 'group': {
        obj[f.k] = obj[f.k] || {};
        return h('fieldset', { class: 'group' }, h('legend', null, f.label), f.fields.map(x => renderField(x, obj[f.k], ctx)));
      }
      case 'list':
        if (!Array.isArray(obj[f.k])) obj[f.k] = [];
        return wrap(f, listField(f, obj[f.k], ctx));
      case 'blocks':
        if (!Array.isArray(obj[f.k])) obj[f.k] = [];
        return wrap(f, blocksField(obj[f.k], ctx));
    }
    return null;
  }

  /* текст с кнопками разметки */
  function mdField(obj, k, id) {
    const ta = h('textarea', { class: 'ta', id, rows: Math.min(16, Math.max(3, Math.ceil(String(obj[k] || '').length / 80) + String(obj[k] || '').split('\n').length)),
      oninput: e => { obj[k] = e.target.value; touch(); } });
    ta.value = obj[k] || '';
    const wrapSel = (pre, post) => {
      const s = ta.selectionStart, e = ta.selectionEnd, t = ta.value;
      const mid = t.slice(s, e) || 'текст';
      ta.value = t.slice(0, s) + pre + mid + post + t.slice(e);
      ta.focus(); ta.setSelectionRange(s + pre.length, s + pre.length + mid.length);
      obj[k] = ta.value; touch();
    };
    const linePrefix = pre => {
      const s = ta.selectionStart, e = ta.selectionEnd, t = ta.value;
      const ls = t.lastIndexOf('\n', s - 1) + 1;
      const chunk = t.slice(ls, e).split('\n').map(l => l.startsWith(pre) ? l : pre + l).join('\n');
      ta.value = t.slice(0, ls) + chunk + t.slice(e);
      ta.focus(); obj[k] = ta.value; touch();
    };
    const bar = h('div', { class: 'md-bar' },
      h('button', { type: 'button', title: 'Жирный', onclick: () => wrapSel('**', '**') }, h('b', null, 'Ж')),
      h('button', { type: 'button', title: 'Курсив', onclick: () => wrapSel('*', '*') }, h('i', null, 'К')),
      h('button', { type: 'button', title: 'Ссылка', onclick: () => { const u = prompt('Адрес ссылки (https://…, tel:+7…, или novosti/ для раздела сайта)'); if (u) wrapSel('[', '](' + u.trim() + ')'); } }, ic('link')),
      h('button', { type: 'button', title: 'Список', onclick: () => linePrefix('- ') }, '• список'),
      h('button', { type: 'button', title: 'Подзаголовок', onclick: () => linePrefix('## ') }, 'Подзаголовок'),
      h('span', { class: 'md-hint' }, 'Пустая строка — новый абзац'));
    return h('div', { class: 'md-wrap' }, bar, ta);
  }

  function imageField(obj, f) {
    const k = f.k;
    const get = () => f.path ? (obj[k] ? { src: obj[k] } : null) : obj[k];
    const set = img => { obj[k] = f.path ? (img ? img.src : '') : img; touch(true); renderMain(); };
    const o = get();
    const has = o && o.src;
    const thumb = h('div', { class: 'thumb' }, has ? h('img', { src: srcFor(o.src), alt: '' }) : h('span', null, ic('image'), 'Нет фото'),
      has && S.pending[o.src] ? h('span', { class: 'new' }, 'новое') : null);
    const side = h('div', { class: 'imgf-side' },
      h('div', { class: 'btns' },
        h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => {
          const arr = await uploadImages(false);
          if (arr[0]) { if (o && !f.path) { arr[0].alt = o.alt || ''; if (o.pos) arr[0].pos = o.pos; } set(arr[0]); }
        } }, ic('camera'), 'Загрузить'),
        h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => {
          const p = await chooseMedia('image');
          if (!p) return;
          const n = { src: p, alt: (o && o.alt) || '' };
          if (o && o.pos) n.pos = o.pos;
          if (!f.path) measure(n);
          set(n);
        } }, 'Из медиатеки'),
        has ? h('button', { class: 'btn btn-sm btn-danger', type: 'button', onclick: () => set(null) }, 'Убрать') : null),
      has && !f.path && !f.noAlt ? h('div', { class: 'f' }, h('span', { class: 'f-label' }, 'Что на фото'),
        h('input', { class: 'inp', type: 'text', value: o.alt || '', placeholder: 'Например: дети с новыми рюкзаками', oninput: e => { o.alt = e.target.value; touch(); } })) : null,
      has && !f.path ? h('div', { class: 'f' }, h('span', { class: 'f-label' }, 'Что важнее при обрезке'), posSelect(o)) : null);
    return h('div', { class: 'imgf' }, thumb, side);
  }
  const POS = [['', 'Центр'], ['50% 15%', 'Верх'], ['50% 85%', 'Низ'], ['20% 50%', 'Левая часть'], ['80% 50%', 'Правая часть']];
  function posSelect(o) {
    return h('select', { class: 'sel', onchange: e => { if (e.target.value) o.pos = e.target.value; else delete o.pos; touch(); } },
      POS.map(p => h('option', { value: p[0], selected: (o.pos || '') === p[0] ? true : null }, p[1])));
  }

  function imagesField(obj, k) {
    if (!Array.isArray(obj[k])) obj[k] = [];
    const arr = obj[k];
    const grid = h('div', { class: 'imgs' });
    let dragFrom = null;
    arr.forEach((o, i) => {
      if (!o) return;
      const key = 'img:' + o.src;
      const cell = h('div', { class: 'cell', draggable: 'true',
        ondragstart: e => { dragFrom = i; e.dataTransfer.effectAllowed = 'move'; cell.classList.add('dragging'); },
        ondragend: () => cell.classList.remove('dragging'),
        ondragover: e => { e.preventDefault(); cell.classList.add('over'); },
        ondragleave: () => cell.classList.remove('over'),
        ondrop: e => { e.preventDefault(); cell.classList.remove('over'); if (dragFrom == null || dragFrom === i) return; arr.splice(i, 0, arr.splice(dragFrom, 1)[0]); dragFrom = null; touch(true); renderMain(); } },
        h('div', { class: 'thumb' + (S.open[key] ? ' sel' : ''), title: 'Нажмите, чтобы подписать. Перетащите, чтобы поменять порядок.', onclick: () => { S.open[key] = !S.open[key]; renderMain(); } },
          h('img', { src: srcFor(o.src), alt: '' }), S.pending[o.src] ? h('span', { class: 'new' }, 'новое') : null, h('span', { class: 'n' }, i + 1)),
        h('div', { class: 'cell-tools' },
          h('button', { class: 'icon-btn', type: 'button', title: 'Левее', disabled: i === 0 || null, onclick: () => { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); touch(true); renderMain(); } }, ic('left')),
          h('button', { class: 'icon-btn', type: 'button', title: 'Правее', disabled: i === arr.length - 1 || null, onclick: () => { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); touch(true); renderMain(); } }, ic('right')),
          h('button', { class: 'icon-btn danger', type: 'button', title: 'Убрать', onclick: () => { arr.splice(i, 1); touch(true); renderMain(); } }, ic('x'))));
      grid.append(cell);
    });
    const editors = arr.filter(o => o && S.open['img:' + o.src]).map(o => h('div', { class: 'group' }, h('div', { class: 'imgf' }, h('div', { class: 'thumb' }, h('img', { src: srcFor(o.src), alt: '' })),
      h('div', { class: 'imgf-side' },
        h('div', { class: 'f' }, h('span', { class: 'f-label' }, 'Что на фото'), h('input', { class: 'inp', type: 'text', value: o.alt || '', oninput: e => { o.alt = e.target.value; touch(); } })),
        h('div', { class: 'f' }, h('span', { class: 'f-label' }, 'Что важнее при обрезке'), posSelect(o))))));
    return h('div', { class: 'list' }, arr.length ? grid : h('span', { class: 'hint' }, 'Фото пока нет.'), editors,
      h('div', { class: 'list-foot' },
        h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => { const a = await uploadImages(true); if (a.length) { arr.push(...a); touch(true); renderMain(); } } }, ic('camera'), 'Загрузить фото'),
        h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => { const p = await chooseMedia('image'); if (p) { const n = { src: p, alt: '' }; measure(n); arr.push(n); touch(true); renderMain(); } } }, 'Из медиатеки')));
  }

  function embedKind(u) {
    const s = R.embedSrc(u);
    if (!String(u || '').trim()) return ['', ''];
    if (!s) return ['bad', 'Не похоже на ссылку. Вставьте адрес видео или код «Встроить».'];
    if (/vk\.com\/video_ext/.test(s)) return ['ok', 'ВКонтакте — видео встанет на сайт'];
    if (/rutube/.test(s)) return ['ok', 'Rutube — видео встанет на сайт'];
    if (/youtube/.test(s)) return ['ok', 'YouTube — видео встанет на сайт'];
    return ['warn', 'Адрес будет вставлен как есть'];
  }
  function videoField(v) {
    const link = 'embed' in v;
    const radios = h('div', { class: 'seg' },
      h('button', { type: 'button', class: link ? '' : 'on', onclick: () => { delete v.embed; touch(true); renderMain(); } }, ic('video'), 'Файл'),
      h('button', { type: 'button', class: link ? 'on' : '', onclick: () => { v.embed = v.embed || ''; touch(true); renderMain(); } }, ic('link'), 'Ссылка ВК / Rutube / YouTube'));
    let body;
    if (link) {
      const [kind, msg] = embedKind(v.embed);
      const note = h('span', { class: 'hint ' + kind }, msg || 'Например: https://vk.com/video-123_456 или https://rutube.ru/video/…');
      body = h('div', { class: 'vidf' },
        h('input', { class: 'inp', type: 'text', value: v.embed || '', placeholder: 'Ссылка на видео или код вставки', oninput: e => {
          v.embed = e.target.value; const r = embedKind(v.embed); note.className = 'hint ' + r[0]; note.textContent = r[1] || ''; touch();
        } }), note,
        h('div', { class: 'f' }, h('span', { class: 'f-label' }, 'Форма'), h('select', { class: 'sel', onchange: e => { v.ratio = e.target.value; touch(); } },
          [['16:9', 'Горизонтальное 16:9'], ['9:16', 'Вертикальное (с телефона)'], ['1:1', 'Квадрат'], ['4:3', '4:3']].map(o => h('option', { value: o[0], selected: (v.ratio || '16:9') === o[0] || null }, o[1])))));
    } else {
      body = h('div', { class: 'vidf' },
        h('div', { class: 'btns' },
          h('span', { class: 'vid-name' }, v.src ? v.src + (S.pending[v.src] ? ' (новое, ' + sizeText(S.pending[v.src].size) + ')' : '') : 'Видео не выбрано'),
          h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => {
            const files = await pickFiles('video/*', false);
            if (!files[0]) return;
            busy('Читаю видео…');
            try { v.src = await processRaw(files[0], 'video', 'video'); busy(); touch(true); renderMain(); } catch (e) { busy(); toast(e.message, true); }
          } }, ic('video'), v.src ? 'Заменить' : 'Загрузить'),
          h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => { const p = await chooseMedia('video'); if (p) { v.src = p; touch(true); renderMain(); } } }, 'Из медиатеки')),
        h('div', { class: 'f' }, h('span', { class: 'f-label' }, 'Обложка (кадр до запуска)'), imageField(v, IMG('poster', '', '', { path: true, noAlt: true }))));
    }
    return h('div', { class: 'vid-box' }, radios, body,
      h('div', { class: 'f' }, h('span', { class: 'f-label' }, 'Название'), h('input', { class: 'inp', type: 'text', value: v.title || '', oninput: e => { v.title = e.target.value; touch(); } })));
  }

  function fileField(obj, k) {
    const p = obj[k];
    return h('div', { class: 'btns' },
      h('span', { class: 'vid-name' }, p ? p + (S.pending[p] ? ' (новый, ' + sizeText(S.pending[p].size) + ')' : '') : 'Файл не выбран'),
      h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => {
        const files = await pickFiles('', false);
        if (!files[0]) return;
        busy('Читаю файл…');
        try { obj[k] = await processRaw(files[0], 'files', 'file'); busy(); touch(true); renderMain(); } catch (e) { busy(); toast(e.message, true); }
      } }, ic('file'), p ? 'Заменить' : 'Загрузить'),
      h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => { const x = await chooseMedia('file'); if (x) { obj[k] = x; touch(true); renderMain(); } } }, 'Из медиатеки'),
      p ? h('button', { class: 'btn btn-sm btn-danger', type: 'button', onclick: () => { obj[k] = ''; touch(true); renderMain(); } }, 'Убрать') : null);
  }

  const LINK_TYPES = [['none', 'Никуда'], ['section', 'Раздел страницы'], ['page', 'Страница'], ['news', 'Все новости'], ['article', 'Новость'], ['phone', 'Позвонить'], ['vk', 'ВКонтакте'], ['max', 'MAX'], ['url', 'Другой адрес']];
  function linkField(obj, k) {
    if (!obj[k] || typeof obj[k] !== 'object') obj[k] = { type: 'none' };
    const l = obj[k];
    const re = () => { touch(); renderMain(); };
    const row = h('div', { class: 'link-row' },
      h('select', { class: 'sel', onchange: e => {
        l.type = e.target.value;
        if (l.type === 'section' || l.type === 'page') l.page = l.page || S.lastPage || 'home';
        if (l.type === 'section') { const sec = getPage(l.page)?.sections[0]; l.anchor = l.anchor || sec?.id || ''; }
        if (l.type === 'article') l.article = l.article || S.content.news[0]?.slug || '';
        re();
      } }, LINK_TYPES.map(o => h('option', { value: o[0], selected: (l.type || 'none') === o[0] || null }, o[1]))));
    if (l.type === 'section' || l.type === 'page') {
      row.append(h('select', { class: 'sel', onchange: e => { l.page = e.target.value; if (l.type === 'section') l.anchor = getPage(l.page)?.sections[0]?.id || ''; re(); } },
        pages().map(p => h('option', { value: p.id, selected: l.page === p.id || null }, p.title || p.slug))));
    }
    if (l.type === 'section') {
      row.append(h('select', { class: 'sel', onchange: e => { l.anchor = e.target.value; touch(); } },
        (getPage(l.page)?.sections || []).map(s => h('option', { value: s.id, selected: l.anchor === s.id || null }, sectionName(s)))));
    }
    if (l.type === 'article') {
      row.append(h('select', { class: 'sel', onchange: e => { l.article = e.target.value; touch(); } },
        S.content.news.map(n => h('option', { value: n.slug, selected: l.article === n.slug || null }, n.title))));
    }
    if (l.type === 'url') row.append(h('input', { class: 'inp', type: 'text', placeholder: 'https://… или mailto:…', value: l.url || '', oninput: e => { l.url = e.target.value; touch(); } }));
    return row;
  }

  function summary(item) {
    if (!item || typeof item !== 'object') return String(item);
    const t = item.title || item.label || item.name || item.org || item.person || item.q || item.caption || item.when ||
      (item.num ? item.num + ' ' + (item.text || '') : '') || item.text || (item.value != null && item.value !== '' ? String(item.value) : '') ||
      item.image?.alt || item.video?.title || (item.kind === 'video' ? 'Видео' : '') || item.title || 'Без названия';
    return R.md ? String(t).replace(/[*#\[\]]/g, '').slice(0, 90) : String(t).slice(0, 90);
  }
  function itemThumb(item) {
    if (!item) return null;
    const src = item.image?.src || item.photo?.src || item.logo?.src || item.video?.poster || item.poster || item.images?.[0]?.src || item.cover?.src;
    return src ? h('img', { src: srcFor(src), alt: '' }) : null;
  }

  function moveIn(arr, i, j, path) {
    if (j < 0 || j >= arr.length) return;
    arr.splice(j, 0, arr.splice(i, 1)[0]);
    const a = S.open[path + '.' + i]; S.open[path + '.' + i] = S.open[path + '.' + j]; S.open[path + '.' + j] = a;
  }
  function sortable(wrapEl, arr, path, rowSel) {
    let from = null;
    wrapEl.querySelectorAll(rowSel).forEach((row, i) => {
      const handle = row.querySelector('.drag');
      if (!handle) return;
      handle.addEventListener('mousedown', () => row.setAttribute('draggable', 'true'));
      row.addEventListener('dragstart', e => { from = i; e.dataTransfer.effectAllowed = 'move'; row.classList.add('dragging'); });
      row.addEventListener('dragend', () => { row.removeAttribute('draggable'); row.classList.remove('dragging'); });
      row.addEventListener('dragover', e => { if (from == null) return; e.preventDefault(); row.classList.add('over'); });
      row.addEventListener('dragleave', () => row.classList.remove('over'));
      row.addEventListener('drop', e => {
        e.preventDefault(); row.classList.remove('over');
        if (from == null || from === i) return;
        arr.splice(i, 0, arr.splice(from, 1)[0]); from = null;
        touch(true); renderMain();
      });
    });
  }

  function listField(f, arr, ctx) {
    const path = ctx.path + '.' + f.k;
    const wrapEl = h('div', { class: 'list' });
    arr.forEach((item, i) => {
      const key = path + '.' + i, open = !!S.open[key];
      wrapEl.append(h('div', { class: 'item' + (open ? ' open' : '') },
        h('div', { class: 'item-h' },
          h('span', { class: 'drag', title: 'Перетащите' }, ic('drag')),
          h('button', { class: 'item-t', type: 'button', 'aria-expanded': String(open), onclick: () => { S.open[key] = !open; renderMain(); } },
            h('span', { class: 'num' }, i + 1), itemThumb(item), h('b', null, summary(item)), ic(open ? 'up' : 'down', 'chev')),
          h('button', { class: 'icon-btn', type: 'button', title: 'Выше', disabled: i === 0 || null, onclick: () => { moveIn(arr, i, i - 1, path); touch(true); renderMain(); } }, ic('up')),
          h('button', { class: 'icon-btn', type: 'button', title: 'Ниже', disabled: i === arr.length - 1 || null, onclick: () => { moveIn(arr, i, i + 1, path); touch(true); renderMain(); } }, ic('down')),
          h('button', { class: 'icon-btn', type: 'button', title: 'Копия', onclick: () => { arr.splice(i + 1, 0, clone(item)); touch(true); renderMain(); } }, ic('copy')),
          h('button', { class: 'icon-btn danger', type: 'button', title: 'Удалить', onclick: () => { if (confirm('Удалить «' + summary(item) + '»?')) { arr.splice(i, 1); touch(true); renderMain(); } } }, ic('trash'))),
        open ? h('div', { class: 'item-b' }, f.fields.map(x => renderField(x, item, { section: ctx.section, path: key }))) : null));
    });
    sortable(wrapEl, arr, path, ':scope > .item');
    const foot = h('div', { class: 'list-foot' });
    if (!f.max || arr.length < f.max) foot.append(h('button', { class: 'btn btn-sm', type: 'button', onclick: () => {
      arr.push(f.make ? f.make(ctx) : {}); S.open[path + '.' + (arr.length - 1)] = true; touch(true); renderMain();
    } }, ic('plus'), 'Добавить'));
    if (f.bulk) foot.append(h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => {
      const imgs = await uploadImages(true);
      if (!imgs.length) return;
      imgs.forEach(im => arr.push(f.bulk(im, ctx)));
      touch(true); renderMain();
      toast('Добавлено фото: ' + imgs.length + '. Не забудьте подписать.');
    } }, ic('camera'), 'Добавить несколько фото'));
    if (arr.length > 2) foot.append(h('button', { class: 'btn btn-sm btn-quiet', type: 'button', onclick: () => {
      const anyOpen = arr.some((x, i) => S.open[path + '.' + i]);
      arr.forEach((x, i) => { S.open[path + '.' + i] = !anyOpen; }); renderMain();
    } }, arr.some((x, i) => S.open[path + '.' + i]) ? 'Свернуть все' : 'Развернуть все'));
    wrapEl.append(foot);
    return wrapEl;
  }

  function blocksField(arr, ctx) {
    const path = ctx.path + '.blocks';
    const wrapEl = h('div', { class: 'list blocks' });
    arr.forEach((b, i) => {
      const key = path + '.' + i, open = S.open[key] !== false;
      const fields = BLOCK_FIELDS[b.type] || [];
      wrapEl.append(h('div', { class: 'item blk-item' + (open ? ' open' : '') },
        h('div', { class: 'item-h' },
          h('span', { class: 'drag', title: 'Перетащите' }, ic('drag')),
          h('button', { class: 'item-t', type: 'button', onclick: () => { S.open[key] = !open; renderMain(); } },
            h('span', { class: 'blk-ic' }, ic(BLOCK_ICONS[b.type] || 'text')), h('b', null, R.BLOCK_NAMES[b.type] || b.type),
            h('span', { class: 'blk-sum' }, open ? '' : summary(b.type === 'image' ? b.image || {} : b).replace('Без названия', '')), ic(open ? 'up' : 'down', 'chev')),
          h('button', { class: 'icon-btn', type: 'button', title: 'Выше', disabled: i === 0 || null, onclick: () => { moveIn(arr, i, i - 1, path); touch(true); renderMain(); } }, ic('up')),
          h('button', { class: 'icon-btn', type: 'button', title: 'Ниже', disabled: i === arr.length - 1 || null, onclick: () => { moveIn(arr, i, i + 1, path); touch(true); renderMain(); } }, ic('down')),
          h('button', { class: 'icon-btn', type: 'button', title: 'Копия', onclick: () => { arr.splice(i + 1, 0, clone(b)); touch(true); renderMain(); } }, ic('copy')),
          h('button', { class: 'icon-btn danger', type: 'button', title: 'Удалить', onclick: () => { if (confirm('Удалить блок «' + (R.BLOCK_NAMES[b.type] || b.type) + '»?')) { arr.splice(i, 1); touch(true); renderMain(); } } }, ic('trash'))),
        open && fields.length ? h('div', { class: 'item-b' }, fields.map(x => renderField(x, b, { section: ctx.section, path: key }))) : null));
    });
    sortable(wrapEl, arr, path, ':scope > .item');
    wrapEl.append(h('div', { class: 'blk-add' }, h('span', null, 'Добавить блок:'),
      Object.keys(BLOCK_FIELDS).map(t => h('button', { class: 'btn btn-sm', type: 'button', onclick: () => {
        arr.push(Object.assign({ type: t }, clone(BLOCK_MAKE[t] || {}))); S.open[path + '.' + (arr.length - 1)] = true; touch(true); renderMain();
      } }, ic(BLOCK_ICONS[t]), R.BLOCK_NAMES[t]))));
    return wrapEl;
  }

  /* ================= экраны ================= */

  function renderLogin(errMsg) {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY) || '{}'); } catch (e) {}
    const token = h('input', { class: 'inp', id: 'tok', type: 'password', autocomplete: 'off', placeholder: 'github_pat_… или ghp_…', value: saved.token || '' });
    const repo = h('input', { class: 'inp', id: 'rep', type: 'text', placeholder: 'владелец/название', value: saved.repo || detectRepo() });
    const branch = h('input', { class: 'inp', id: 'br', type: 'text', placeholder: 'main', value: saved.branch || '' });
    const remember = h('input', { type: 'checkbox', checked: true });
    const err = h('p', { class: 'err', hidden: errMsg ? null : true }, errMsg || '');
    const go = h('button', { class: 'btn btn-main', type: 'submit' }, 'Войти');
    const form = h('form', { class: 'login-card', onsubmit: async e => {
      e.preventDefault(); err.hidden = true; go.disabled = true; go.textContent = 'Проверяю…';
      try { await login(token.value, repo.value, branch.value, remember.checked); start(); }
      catch (x) { go.disabled = false; go.textContent = 'Войти'; err.textContent = x.message; err.hidden = false; }
    } },
      h('div', { class: 'logo' }),
      h('h1', null, 'Админка сайта «Благо Дарю»'),
      h('p', null, 'Здесь меняется всё: тексты, страницы, новости, меню, фото, видео и дизайн. На сайт изменения уходят после кнопки «Опубликовать».'),
      wrap({ label: 'Токен GitHub' }, token, 'tok'),
      h('details', { class: 'howto' }, h('summary', null, 'Где взять токен'),
        h('ol', null,
          h('li', null, 'Откройте ', h('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener' }, 'github.com → Settings → Fine-grained tokens'), '.'),
          h('li', null, 'Название — любое, срок — например, 1 год.'),
          h('li', null, 'Repository access → Only select repositories → репозиторий сайта.'),
          h('li', null, 'Permissions → Contents → Read and write.'),
          h('li', null, 'Generate token, скопируйте сюда. Никому не пересылайте.'))),
      wrap({ label: 'Репозиторий', hint: 'Если админка открыта на github.io, поле заполнится само' }, repo, 'rep'),
      wrap({ label: 'Ветка', hint: 'Обычно main. Можно оставить пустым' }, branch, 'br'),
      h('label', { class: 'check' }, remember, 'Запомнить на этом устройстве'),
      err, go,
      h('div', { class: 'or' }, 'или'),
      h('button', { class: 'btn', type: 'button', onclick: async () => { try { await demo(); start(); } catch (x) { err.textContent = x.message; err.hidden = false; } } }, 'Посмотреть без входа'));
    app.innerHTML = '';
    app.append(h('div', { class: 'login' }, form));
  }

  function start() {
    S.view = { v: 'page', page: 'home' };
    S.open = {};
    renderAll();
    loadFonts();
    const d = readDraft();
    if (d) {
      const b = h('div', { class: 'banner' }, 'Есть несохранённый черновик от ' + new Date(d.at).toLocaleString('ru-RU') + '. Новые фото в черновик не попадают.',
        h('span', { class: 'sp' }),
        h('button', { class: 'btn btn-sm', type: 'button', onclick: () => { S.content = R.migrate(d.content); touch(true); renderAll(); } }, 'Восстановить'),
        h('button', { class: 'btn btn-sm', type: 'button', onclick: () => { clearDraft(); b.remove(); } }, 'Удалить'));
      document.getElementById('main')?.prepend(b);
    }
  }

  function renderAll() {
    app.innerHTML = '';
    const top = h('header', { class: 'top' },
      h('button', { class: 'icon-btn menu-btn', type: 'button', title: 'Разделы админки', onclick: () => document.body.classList.toggle('side-open') }, ic('menu')),
      h('div', { class: 'logo' }),
      h('div', { class: 'top-t' }, h('b', null, 'Админка'), h('span', { class: 'repo' }, S.mode === 'github' ? S.gh.owner + '/' + S.gh.repo : 'Просмотр без входа: публиковать нельзя')),
      h('span', { class: 'status', id: 'status' }),
      h('span', { class: 'sp' }),
      h('button', { class: 'icon-btn light', id: 'b-undo', type: 'button', title: 'Отменить (Ctrl+Z)', onclick: undo }, ic('undo')),
      h('button', { class: 'icon-btn light', id: 'b-redo', type: 'button', title: 'Вернуть (Ctrl+Shift+Z)', onclick: redo }, ic('redo')),
      h('button', { class: 'btn' + (S.live ? ' on' : ''), type: 'button', id: 'b-live', title: 'Предпросмотр', onclick: toggleLive }, ic('eye'), h('span', { class: 'lbl' }, 'Предпросмотр')),
      h('button', { class: 'btn btn-gold', type: 'button', id: 'pub', onclick: publish }, 'Опубликовать'),
      h('div', { class: 'more-menu' },
        h('button', { class: 'icon-btn light', type: 'button', title: 'Ещё', onclick: e => e.currentTarget.parentNode.classList.toggle('open') }, ic('settings')),
        h('div', { class: 'more-pop' },
          h('a', { href: '../', target: '_blank', rel: 'noopener' }, ic('ext'), 'Открыть сайт'),
          h('button', { type: 'button', onclick: history }, ic('history'), 'История версий'),
          h('button', { type: 'button', onclick: backup }, ic('download'), 'Скачать копию сайта'),
          h('button', { type: 'button', onclick: restore }, ic('file'), 'Загрузить копию'),
          h('button', { type: 'button', onclick: logout }, ic('x'), 'Выйти'))));
    const layout = h('div', { class: 'layout' + (S.live ? ' live' : '') },
      h('aside', { class: 'side', id: 'side' }),
      h('div', { class: 'main', id: 'main' }),
      S.live ? h('div', { class: 'pv', id: 'pv' }) : null);
    app.append(top, layout, h('div', { class: 'side-veil', onclick: () => document.body.classList.remove('side-open') }));
    renderStatus(); renderUndo(); renderSide(); renderMain();
    if (S.live) renderPreviewPane();
  }

  function renderStatus() {
    const st = document.getElementById('status'), pub = document.getElementById('pub');
    if (!st) return;
    const n = usedPaths().length, d = Object.keys(S.deletes).length;
    st.className = 'status' + (S.dirty ? ' dirty' : '');
    st.textContent = S.dirty ? 'Не опубликовано' + (n ? ' · файлов: ' + n : '') + (d ? ' · удалить: ' + d : '') : 'Всё опубликовано';
    if (pub) pub.disabled = S.mode !== 'github' || !S.dirty;
    renderUndo();
  }

  function go(view) {
    S.view = view;
    if (view.page) S.lastPage = view.page;
    if (view.page) S.expanded[view.page] = true;
    document.body.classList.remove('side-open');
    renderSide(); renderMain(); window.scrollTo(0, 0);
    updatePreview(true);
  }

  function renderSide() {
    const side = document.getElementById('side');
    if (!side) return;
    const v = S.view;
    side.innerHTML = '';
    const nav = (key, icon, label, sub, view) => h('button', { class: 'side-link' + (v.v === key ? ' on' : ''), type: 'button', onclick: () => go(view) }, ic(icon), h('span', null, h('b', null, label), sub ? h('small', null, sub) : null));
    const drafts = S.content.news.filter(n => n.published === false).length;
    side.append(
      nav('settings', 'settings', 'Настройки', 'Телефон, ссылки, SEO, код', { v: 'settings' }),
      nav('design', 'palette', 'Дизайн', 'Цвета, шрифты, кнопки', { v: 'design' }),
      nav('menu', 'menu', 'Меню', S.content.menu.length + ' пунктов', { v: 'menu' }),
      h('button', { class: 'side-link' + (v.v === 'news' || v.v === 'article' ? ' on' : ''), type: 'button', onclick: () => go({ v: 'news' }) }, ic('news'),
        h('span', null, h('b', null, 'Новости'), h('small', null, S.content.news.length + ' шт.' + (drafts ? ', черновиков: ' + drafts : '')))),
      nav('media', 'image', 'Медиатека', 'Фото, видео, документы', { v: 'media' }),
      h('div', { class: 'side-h' }, h('span', null, 'Страницы'), h('button', { class: 'btn btn-sm', type: 'button', onclick: addPage }, ic('plus'), 'Страница')));
    pages().forEach(p => {
      const open = !!S.expanded[p.id];
      side.append(h('div', { class: 'pg' + ((v.v === 'page' || v.v === 'section') && v.page === p.id ? ' cur' : '') },
        h('div', { class: 'pg-h' + (v.v === 'page' && v.page === p.id ? ' on' : '') },
          h('button', { class: 'icon-btn', type: 'button', title: open ? 'Свернуть' : 'Развернуть', onclick: () => { S.expanded[p.id] = !open; renderSide(); } }, ic(open ? 'down' : 'right')),
          h('button', { class: 'pg-t', type: 'button', onclick: () => go({ v: 'page', page: p.id }) },
            h('b', null, p.title || p.slug), h('small', null, (p.id === 'home' ? 'главная' : '/' + p.slug + '/') + (p.show === false ? ' · скрыта' : '') + ' · ' + p.sections.length))),
        open ? sectionList(p) : null));
    });
  }

  function sectionList(p) {
    const box = h('div', { class: 'secs' });
    let from = null;
    p.sections.forEach((s, i) => {
      const on = S.view.v === 'section' && S.view.page === p.id && S.view.id === s.id;
      const row = h('div', { class: 'sec' + (on ? ' on' : '') + (s.show === false ? ' off' : ''), draggable: 'true',
        ondragstart: e => { from = i; e.dataTransfer.effectAllowed = 'move'; row.classList.add('dragging'); },
        ondragend: () => row.classList.remove('dragging'),
        ondragover: e => { if (from == null) return; e.preventDefault(); row.classList.add('over'); },
        ondragleave: () => row.classList.remove('over'),
        ondrop: e => { e.preventDefault(); row.classList.remove('over'); if (from == null || from === i) return; p.sections.splice(i, 0, p.sections.splice(from, 1)[0]); from = null; touch(true); } },
        h('span', { class: 'drag' }, ic('drag')),
        h('button', { class: 'sec-t', type: 'button', onclick: () => go({ v: 'section', page: p.id, id: s.id }) }, h('b', null, sectionName(s)), h('small', null, R.TYPE_NAMES[s.type] || s.type)),
        h('button', { class: 'icon-btn', type: 'button', title: s.show === false ? 'Показать' : 'Скрыть', onclick: () => { s.show = s.show === false; touch(true); renderMain(); } }, ic(s.show === false ? 'eyeoff' : 'eye')),
        h('button', { class: 'icon-btn', type: 'button', title: 'Выше', disabled: i === 0 || null, onclick: () => { p.sections.splice(i - 1, 0, p.sections.splice(i, 1)[0]); touch(true); } }, ic('up')),
        h('button', { class: 'icon-btn', type: 'button', title: 'Ниже', disabled: i === p.sections.length - 1 || null, onclick: () => { p.sections.splice(i + 1, 0, p.sections.splice(i, 1)[0]); touch(true); } }, ic('down')));
      box.append(row);
    });
    box.append(h('button', { class: 'sec-add', type: 'button', onclick: () => addSection(p.id) }, ic('plus'), 'Добавить раздел'));
    return box;
  }

  function card(title, kids, extra) { return h('section', { class: 'card' }, h('div', { class: 'card-h' }, h('h2', null, title), extra || null), kids); }

  function renderMain() {
    const main = document.getElementById('main');
    if (!main) return;
    const y = window.scrollY;
    const banner = main.querySelector('.banner');
    main.innerHTML = '';
    if (banner) main.append(banner);
    fid = 0;
    const v = S.view;
    try {
      if (v.v === 'settings') viewSettings(main);
      else if (v.v === 'design') viewDesign(main);
      else if (v.v === 'menu') viewMenu(main);
      else if (v.v === 'news') viewNews(main);
      else if (v.v === 'article') viewArticle(main);
      else if (v.v === 'media') viewMedia(main);
      else if (v.v === 'section') viewSection(main);
      else viewPage(main);
    } catch (e) { main.append(h('p', { class: 'err' }, 'Ошибка отображения: ' + e.message)); console.error(e); }
    window.scrollTo(0, y);
  }

  /* --- настройки --- */
  function viewSettings(main) {
    const s = S.content.site;
    SITE_GROUPS.forEach(([title, fields]) => main.append(card(title, fields.map(f => renderField(f, s, { section: s, path: 'site' })))));
  }

  /* --- дизайн --- */
  function loadFonts() {
    const d = S.content?.design;
    if (!d) return;
    let l = document.getElementById('fonts-pv');
    if (!l) { l = h('link', { rel: 'stylesheet', id: 'fonts-pv' }); document.head.append(l); }
    const all = R.FONTS.map(f => 'family=' + f.replace(/ /g, '+')).join('&');
    l.href = 'https://fonts.googleapis.com/css2?' + all + '&display=swap&text=' + encodeURIComponent('Благо Дарю — Ёлка для 150 детей');
  }
  function viewDesign(main) {
    const d = S.content.design;
    main.append(card('Готовые сочетания', h('div', { class: 'presets' }, Object.entries(R.PRESETS).map(([k, p]) => h('button', { class: 'preset', type: 'button', onclick: () => {
      if (!confirm('Применить цвета «' + p.name + '»? Свои цвета заменятся (их можно вернуть кнопкой «Отменить»).')) return;
      d.colors = Object.assign({}, p.colors); touch(true); renderMain();
    } }, h('span', { class: 'sw' }, ['bg', 'dark', 'accent', 'gold'].map(c => h('i', { style: { background: p.colors[c] } }))), p.name)))));
    main.append(card('Цвета', h('div', { class: 'colors' }, Object.entries(R.COLOR_NAMES).map(([k, label]) => renderField(COLOR(k, label), d.colors, {})))));
    main.append(card('Шрифты', [renderField(FONT('fontDisplay', 'Заголовки'), d, {}), renderField(FONT('fontBody', 'Основной текст'), d, {}),
      renderField(SEL('headingWeight', 'Толщина заголовков', [[400, 'Обычная'], [600, 'Полужирная'], [700, 'Жирная']]), d, {}),
      renderField(RANGE('scale', 'Размер всего текста', 85, 125, 5, '%'), d, {})]));
    main.append(card('Формы и отступы', [
      renderField(RANGE('radius', 'Скругление углов', 0, 40, 2, ' px'), d, {}),
      renderField(SEL('buttons', 'Кнопки', [['pill', 'Овальные'], ['rounded', 'Скруглённые'], ['square', 'Прямоугольные']]), d, {}),
      renderField(SEL('density', 'Расстояние между разделами', [['compact', 'Поменьше'], ['normal', 'Обычное'], ['airy', 'Побольше']]), d, {}),
      renderField(RANGE('maxWidth', 'Ширина страницы', 960, 1440, 20, ' px'), d, {}),
      renderField(SEL('header', 'Шапка', [['light', 'Светлая'], ['dark', 'Тёмная']]), d, {}),
      renderField(B('sticky', 'Шапка закреплена при прокрутке', null, true), d, {}),
      renderField(B('animations', 'Анимации (облака, появление фото)', null, true), d, {})]));
    main.append(card('Свой CSS', [renderField(CODE('customCss', 'Стили', 'Для тонкой настройки. Например: .hero h1{letter-spacing:0}. Цвета можно брать из переменных: var(--leaf), var(--gold)'), d, {})],
      h('button', { class: 'btn btn-sm btn-danger', type: 'button', onclick: () => {
        if (!confirm('Вернуть весь дизайн к исходному? Можно отменить кнопкой «Отменить».')) return;
        S.content.design = clone(R.DESIGN_DEFAULT); touch(true); renderMain();
      } }, 'Сбросить дизайн')));
  }

  /* --- меню --- */
  function viewMenu(main) {
    main.append(card('Пункты меню', [h('p', { class: 'muted' }, 'Порядок здесь = порядок в шапке и подвале. Пункт может вести на раздел любой страницы, на страницу, новость или другой сайт.'),
      renderField(L('menu', '', MENU_FIELDS, { make: () => ({ label: 'Новый пункт', link: { type: 'page', page: 'home' } }) }), S.content, { path: 'menu', section: {} })]));
    main.append(card('Кнопка в шапке', [renderField(T('headerButton', 'Текст', 'Пусто — кнопки не будет'), S.content.site, {}), renderField(LINK('headerButtonLink', 'Ведёт'), S.content.site, {})]));
  }

  /* --- новости --- */
  let newsQuery = '';
  function viewNews(main) {
    const list = h('div', { class: 'news-list' });
    const draw = () => {
      list.innerHTML = '';
      const q = newsQuery.toLowerCase();
      const items = S.content.news.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
        .filter(n => !q || (n.title + ' ' + (n.tags || []).join(' ')).toLowerCase().includes(q));
      if (!items.length) list.append(h('p', { class: 'muted' }, S.content.news.length ? 'Ничего не нашлось.' : 'Новостей пока нет. Нажмите «Новая новость».'));
      items.forEach(n => list.append(h('div', { class: 'nl-row' },
        h('button', { class: 'nl-main', type: 'button', onclick: () => go({ v: 'article', id: n.id }) },
          h('span', { class: 'nl-img' }, n.cover?.src ? h('img', { src: srcFor(n.cover.src), alt: '' }) : ic('news')),
          h('span', { class: 'nl-t' }, h('b', null, n.title || 'Без заголовка'),
            h('small', null, R.dateRu(n.date) + (n.tags?.length ? ' · ' + n.tags.join(', ') : '')),
            h('span', { class: 'badges' }, n.published === false ? h('i', { class: 'b-draft' }, 'Черновик') : h('i', { class: 'b-ok' }, 'На сайте'), n.pinned ? h('i', { class: 'b-pin' }, 'Закреплена') : null))),
        h('button', { class: 'icon-btn', type: 'button', title: 'Копия', onclick: () => dupNews(n) }, ic('copy')),
        h('button', { class: 'icon-btn danger', type: 'button', title: 'Удалить', onclick: () => delNews(n) }, ic('trash')))));
    };
    draw();
    main.append(card('Новости', [
      h('div', { class: 'toolbar' },
        h('div', { class: 'search' }, ic('search'), h('input', { class: 'inp', type: 'search', placeholder: 'Поиск по заголовку и темам', value: newsQuery, oninput: e => { newsQuery = e.target.value; draw(); } })),
        h('button', { class: 'btn btn-main', type: 'button', onclick: addNews }, ic('plus'), 'Новая новость')),
      list,
      h('p', { class: 'hint' }, 'Страница со всеми новостями: сайт/' + R.newsPath(S.content) + '/. Её название и адрес — в «Настройках».')]));
  }
  function addNews() {
    const n = { id: uid('n'), slug: '', title: 'Новая новость', date: today(), published: false, pinned: false, tags: [], excerpt: '', cover: null, blocks: [{ type: 'text', text: '' }] };
    n.slug = uniqueNewsSlug('novost-' + today());
    S.content.news.unshift(n);
    touch(true);
    go({ v: 'article', id: n.id });
  }
  function dupNews(n) {
    const c = clone(n); c.id = uid('n'); c.title += ' (копия)'; c.slug = uniqueNewsSlug(c.slug + '-kopiya'); c.published = false; c._slugManual = true;
    S.content.news.unshift(c); touch(true); renderMain();
  }
  function delNews(n) {
    if (!confirm('Удалить новость «' + n.title + '»? Её страница пропадёт с сайта после публикации.')) return;
    S.content.news = S.content.news.filter(x => x !== n);
    touch(true);
    if (S.view.v === 'article') go({ v: 'news' }); else renderMain();
  }
  function viewArticle(main) {
    const n = getNews(S.view.id);
    if (!n) { go({ v: 'news' }); return; }
    const ctx = { section: n, path: 'news.' + n.id, autoSlug: o => { if (!o._slugManual && !S.pubIds.has(o.id)) o.slug = uniqueNewsSlug(o.title, o.id); } };
    main.append(h('button', { class: 'back', type: 'button', onclick: () => go({ v: 'news' }) }, ic('back'), 'Все новости'));
    main.append(card(n.title || 'Новость', NEWS_FIELDS.map(f => renderField(f, n, ctx)),
      h('div', { class: 'btns' },
        n.published !== false ? h('a', { class: 'btn btn-sm', href: '../' + R.newsPath(S.content) + '/' + n.slug + '/', target: '_blank', rel: 'noopener' }, 'На сайте') : null,
        h('button', { class: 'btn btn-sm', type: 'button', onclick: () => dupNews(n) }, 'Дублировать'),
        h('button', { class: 'btn btn-sm btn-danger', type: 'button', onclick: () => delNews(n) }, 'Удалить'))));
  }

  /* --- медиатека --- */
  let mediaFilter = 'all', mediaQuery = '';
  async function viewMedia(main) {
    const grid = h('div', { class: 'media-grid' }, h('p', null, 'Загружаю список файлов…'));
    const upload = h('button', { class: 'btn btn-main', type: 'button', onclick: async () => {
      const files = await pickFiles('', true);
      if (!files.length) return;
      const paths = await uploadAny(files);
      if (paths.length) { touch(true); toast('Загружено: ' + paths.length + '. Файлы уйдут на сайт при публикации, если их где-то использовать. Скопируйте путь или выберите их в нужном поле.'); renderMain(); }
    } }, ic('plus'), 'Загрузить файлы');
    const tabs = h('div', { class: 'tabs' }, [['all', 'Все'], ['image', 'Фото'], ['video', 'Видео'], ['file', 'Документы']].map(([k, l]) =>
      h('button', { type: 'button', class: mediaFilter === k ? 'on' : '', onclick: () => { mediaFilter = k; renderMain(); } }, l)));
    main.append(card('Медиатека', [h('div', { class: 'toolbar' }, tabs,
      h('div', { class: 'search' }, ic('search'), h('input', { class: 'inp', type: 'search', placeholder: 'Поиск по имени', value: mediaQuery, oninput: e => { mediaQuery = e.target.value; draw(); } })),
      h('button', { class: 'btn', type: 'button', onclick: () => { S.media = null; renderMain(); } }, 'Обновить'), upload),
      h('p', { class: 'hint' }, 'Новые файлы попадут на сайт при публикации, только если они где-то используются. Удалённые файлы пропадут из репозитория при публикации.'), grid]));
    let arr;
    try { arr = (await loadMedia()).slice(); } catch (e) { grid.innerHTML = ''; grid.append(h('p', { class: 'err' }, 'Не получилось загрузить список: ' + e.message)); return; }
    Object.keys(S.pending).forEach(p => arr.unshift({ path: p, name: p.split('/').pop(), size: S.pending[p].size, url: S.pending[p].dataUrl, isNew: true }));
    function draw() {
      grid.innerHTML = '';
      const q = mediaQuery.toLowerCase();
      const items = arr.filter(f => (mediaFilter === 'all' || kindOf(f.path) === mediaFilter) && (!q || f.name.toLowerCase().includes(q)));
      if (!items.length) grid.append(h('p', { class: 'muted' }, 'Ничего нет.'));
      items.forEach(f => {
        const k = kindOf(f.path), used = usageCount(f.path), del = !!S.deletes[f.path];
        grid.append(h('div', { class: 'm-card' + (del ? ' del' : '') },
          h('div', { class: 'm-prev' }, k === 'image' ? h('img', { src: f.isNew ? f.url : (f.url || srcFor(f.path)), alt: '', loading: 'lazy' }) : ic(k === 'video' ? 'video' : 'file'),
            f.isNew ? h('span', { class: 'new' }, 'новое') : null),
          h('div', { class: 'm-info' }, h('b', { title: f.path }, f.name), h('small', null, (f.size ? sizeText(f.size) + ' · ' : '') + (used ? 'используется: ' + used : 'не используется'))),
          h('div', { class: 'm-act' },
            h('button', { class: 'icon-btn', type: 'button', title: 'Скопировать путь', onclick: () => { navigator.clipboard?.writeText(f.path).then(() => toast('Путь скопирован: ' + f.path), () => toast(f.path)); } }, ic('copy')),
            f.isNew ? h('button', { class: 'icon-btn danger', type: 'button', title: 'Убрать', onclick: () => { delete S.pending[f.path]; touch(true); renderMain(); } }, ic('trash')) :
              h('button', { class: 'icon-btn danger', type: 'button', title: del ? 'Не удалять' : 'Удалить из репозитория', disabled: S.mode !== 'github' || null, onclick: () => {
                if (del) delete S.deletes[f.path];
                else { if (used && !confirm('Файл используется на сайте (' + used + ' раз). Если удалить, там появятся пустые места. Удалить?')) return; S.deletes[f.path] = true; }
                touch(true); draw();
              } }, ic(del ? 'undo' : 'trash')))));
      });
    }
    draw();
  }

  /* --- страница --- */
  function viewPage(main) {
    const p = getPage(S.view.page) || getPage('home');
    const isHome = p.id === 'home';
    main.append(card(p.title || 'Страница', [
      ...PAGE_FIELDS.map(f => renderField(f, p, { section: p, path: 'page.' + p.id })),
      isHome ? h('p', { class: 'hint' }, 'Это главная страница: её адрес — корень сайта.') : renderField(T('slug', 'Адрес страницы', 'Латиницей: например o-nas → сайт/o-nas/', { slug: true }), p, {}),
      isHome ? null : renderField(B('show', 'Страница опубликована', 'Снимите — страница пропадёт с сайта, но останется здесь', true), p, {})],
      h('div', { class: 'btns' },
        h('a', { class: 'btn btn-sm', href: '../' + (p.slug ? p.slug + '/' : ''), target: '_blank', rel: 'noopener' }, 'На сайте'),
        h('button', { class: 'btn btn-sm', type: 'button', onclick: () => { S.content.menu.push({ label: p.title, link: { type: 'page', page: p.id }, footer: true }); touch(true); toast('Добавлено в меню'); } }, 'Добавить в меню'),
        h('button', { class: 'btn btn-sm', type: 'button', onclick: () => dupPage(p) }, 'Дублировать'),
        isHome ? null : h('button', { class: 'btn btn-sm btn-danger', type: 'button', onclick: () => delPage(p) }, 'Удалить'))));
    main.append(card('Разделы страницы', [
      h('div', { class: 'sec-grid' }, p.sections.map((s, i) => h('button', { class: 'sec-card' + (s.show === false ? ' off' : ''), type: 'button', onclick: () => go({ v: 'section', page: p.id, id: s.id }) },
        h('span', { class: 'num' }, i + 1), h('b', null, sectionName(s)), h('small', null, (R.TYPE_NAMES[s.type] || s.type) + (s.show === false ? ' · скрыт' : ''))))),
      h('button', { class: 'btn btn-main', type: 'button', onclick: () => addSection(p.id) }, ic('plus'), 'Добавить раздел')]));
  }
  function addPage() {
    const body = h('div', { class: 'form' });
    const title = h('input', { class: 'inp', type: 'text', placeholder: 'Например: О нас', value: '' });
    const tpl = h('select', { class: 'sel' }, h('option', { value: 'text' }, 'Текстовая (заголовок и свободные блоки)'), h('option', { value: 'empty' }, 'Пустая'),
      pages().map(p => h('option', { value: 'copy:' + p.id }, 'Копия страницы «' + (p.title || p.slug) + '»')));
    const inMenu = h('input', { type: 'checkbox', checked: true });
    body.append(wrap({ label: 'Название' }, title), wrap({ label: 'Начать с' }, tpl), h('label', { class: 'check' }, inMenu, 'Добавить в меню'));
    const close = modal('Новая страница', body, [h('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Отмена'),
      h('button', { class: 'btn btn-main', type: 'button', onclick: () => {
        const t = title.value.trim() || 'Новая страница';
        const p = { id: uid('p'), title: t, slug: uniqueSlug(t), show: true, seoTitle: '', seoDescription: '', sections: [] };
        if (tpl.value === 'text') p.sections = [{ id: 'tekst', type: 'blocks', show: true, title: t, eyebrow: '', lead: '', blocks: [{ type: 'text', text: '' }] }];
        if (tpl.value.startsWith('copy:')) p.sections = clone(getPage(tpl.value.slice(5)).sections);
        pages().push(p);
        if (inMenu.checked) S.content.menu.push({ label: t, link: { type: 'page', page: p.id }, footer: true });
        close(); touch(true); go({ v: 'page', page: p.id });
      } }, 'Создать')]);
    setTimeout(() => title.focus(), 50);
  }
  function dupPage(p) {
    const c = clone(p); c.id = uid('p'); c.title = (p.title || 'Страница') + ' (копия)'; c.slug = uniqueSlug(c.title); c.show = true;
    pages().push(c); touch(true); go({ v: 'page', page: c.id });
  }
  function delPage(p) {
    if (!confirm('Удалить страницу «' + p.title + '» со всеми разделами? Пункты меню, которые на неё вели, тоже уберутся.')) return;
    S.content.pages = pages().filter(x => x !== p);
    S.content.menu = S.content.menu.filter(m => !(m.link && (m.link.type === 'page' || m.link.type === 'section') && m.link.page === p.id));
    touch(true); go({ v: 'page', page: 'home' });
  }

  /* --- раздел --- */
  function addSection(pageId) {
    const grid = h('div', { class: 'type-grid' });
    const close = modal('Какой раздел добавить?', grid, null, true);
    Object.entries(TYPES).forEach(([t, def]) => grid.append(h('button', { class: 'type-card', type: 'button', onclick: () => {
      const p = getPage(pageId);
      const s = Object.assign({ id: '', type: t, show: true }, def.make());
      s.id = uniqueId(s.title || R.TYPE_NAMES[t] || t, p.sections.map(x => x.id));
      const ci = p.sections.findIndex(x => x.type === 'contacts');
      if (ci < 0) p.sections.push(s); else p.sections.splice(ci, 0, s);
      close(); touch(true); go({ v: 'section', page: pageId, id: s.id });
    } }, h('b', null, R.TYPE_NAMES[t] || t), h('small', null, def.desc))));
  }
  function viewSection(main) {
    const p = getPage(S.view.page), s = getSection(S.view.page, S.view.id);
    if (!p || !s) { go({ v: 'page', page: S.view.page || 'home' }); return; }
    const t = TYPES[s.type] || { fields: [] };
    const idx = p.sections.indexOf(s);
    const anchor = h('input', { class: 'inp mono', type: 'text', value: s.id, onchange: e => {
      const nid = uniqueId(e.target.value, p.sections.filter(x => x !== s).map(x => x.id));
      const old = s.id; s.id = nid;
      const fix = l => { if (l && l.type === 'section' && l.page === p.id && l.anchor === old) l.anchor = nid; };
      JSON.stringify(S.content, (k, v) => { if (v && typeof v === 'object' && v.type === 'section') fix(v); return v; });
      S.view.id = nid; touch(true); renderMain();
    } });
    main.append(h('button', { class: 'back', type: 'button', onclick: () => go({ v: 'page', page: p.id }) }, ic('back'), p.title));
    main.append(card(sectionName(s), [
      h('div', { class: 'row2' },
        renderField(B('show', 'Показывать на сайте', null, true), s, {}),
        wrap({ label: 'Адрес раздела (якорь)', hint: 'Для ссылок: сайт/#' + s.id }, anchor)),
      h('details', { class: 'style-box', open: S.open['style:' + s.id] || null, ontoggle: e => { if (S.open['style:' + s.id] !== e.target.open) { S.open['style:' + s.id] = e.target.open; renderMain(); } } },
        h('summary', null, ic('palette'), 'Оформление раздела: фон, отступы, видимость', hasStyle(s) ? h('i', { class: 'dot', title: 'Оформление изменено' }) : null),
        S.open['style:' + s.id] ? h('div', { class: 'style-b' }, STYLE_FIELDS.map(f => renderField(f, s.style = s.style || {}, { section: s, path: s.id + '.style' }))) : null),
      ...t.fields.map(f => renderField(f, s, { section: s, path: p.id + '.' + s.id }))],
      h('div', { class: 'btns' },
        h('span', { class: 'muted' }, R.TYPE_NAMES[s.type] || s.type),
        h('button', { class: 'btn btn-sm', type: 'button', onclick: () => {
          const c = clone(s); c.id = uniqueId(s.id + '-kopiya', p.sections.map(x => x.id)); p.sections.splice(idx + 1, 0, c); touch(true); go({ v: 'section', page: p.id, id: c.id });
        } }, 'Дублировать'),
        pages().length > 1 ? h('select', { class: 'sel sel-sm', onchange: e => {
          const to = getPage(e.target.value); if (!to) return;
          p.sections.splice(idx, 1); s.id = uniqueId(s.id, to.sections.map(x => x.id)); to.sections.push(s); touch(true); go({ v: 'section', page: to.id, id: s.id });
        } }, h('option', { value: '' }, 'Перенести на…'), pages().filter(x => x !== p).map(x => h('option', { value: x.id }, x.title))) : null,
        h('button', { class: 'btn btn-sm btn-danger', type: 'button', onclick: () => {
          if (!confirm('Удалить раздел «' + sectionName(s) + '»? Его можно просто скрыть.')) return;
          p.sections.splice(idx, 1); touch(true); go({ v: 'page', page: p.id });
        } }, 'Удалить'))));
  }
  function hasStyle(s) { const st = s.style || {}; return Object.keys(st).some(k => st[k] && st[k] !== 'auto' && st[k] !== 'normal' && st[k] !== 'left' && !(st[k] && typeof st[k] === 'object' && !st[k].src)); }

  /* ================= предпросмотр ================= */

  function previewTarget() {
    const v = S.view, c = S.content;
    if (v.v === 'article') { const n = getNews(v.id); if (n) return { kind: 'article', item: n }; }
    if (v.v === 'news') return { kind: 'news' };
    const p = getPage(v.page || S.lastPage) || getPage('home');
    return { kind: 'page', page: p };
  }
  function previewHtml(target) {
    const c = R.migrate(clone(S.content));
    if (target.kind === 'page') target = { kind: 'page', page: c.pages.find(p => p.id === target.page.id) || c.pages[0] };
    if (target.kind === 'article') target = { kind: 'article', item: c.news.find(n => n.id === target.item.id) || target.item };
    let html = R.page(c, target, { base: siteRoot(), noSync: true, preview: true });
    Object.keys(S.pending).forEach(p => { html = html.split(p).join(S.pending[p].dataUrl); });
    return html;
  }
  function wireFrame(frame) {
    frame.addEventListener('load', () => {
      const doc = frame.contentDocument;
      if (!doc) return;
      const pv = S._pvScroll;
      if (S._pvAnchor) { const el = doc.getElementById(S._pvAnchor); if (el) el.scrollIntoView(); S._pvAnchor = null; }
      else if (pv) frame.contentWindow.scrollTo(0, pv);
      frame.contentWindow.addEventListener('scroll', () => { S._pvScroll = frame.contentWindow.scrollY; }, { passive: true });
      doc.addEventListener('click', e => {
        const a = e.target.closest('a[href]');
        if (!a) return;
        const raw = a.getAttribute('href');
        if (/^(tel:|mailto:)/.test(raw)) { e.preventDefault(); return; }
        if (/^https?:/.test(raw) && !raw.startsWith(siteRoot())) { e.preventDefault(); window.open(raw, '_blank', 'noopener'); return; }
        e.preventDefault();
        const rel = new URL(raw, siteRoot()).href.slice(siteRoot().length);
        const [pathPart, hash] = rel.split('#');
        const np = R.newsPath(S.content);
        if (!pathPart || pathPart === 'index.html') { S._pvAnchor = hash || null; S._pvScroll = 0; if (S.view.v !== 'page' && S.view.v !== 'section' || S.view.page !== 'home') { go({ v: 'page', page: 'home' }); } else updatePreview(true); return; }
        const seg = pathPart.replace(/\/$/, '').split('/');
        if (seg[0] === np && seg[1]) { const n = S.content.news.find(x => x.slug === seg[1]); if (n) { S._pvScroll = 0; go({ v: 'article', id: n.id }); } return; }
        if (seg[0] === np) { S._pvScroll = 0; go({ v: 'news' }); return; }
        const p = pages().find(x => x.slug === seg[0]);
        if (p) { S._pvAnchor = hash || null; S._pvScroll = 0; go({ v: 'page', page: p.id }); }
      }, true);
    });
  }
  function renderPreviewPane() {
    const pv = document.getElementById('pv');
    if (!pv) return;
    const frame = h('iframe', { title: 'Предпросмотр', class: S.device === 'phone' ? 'phone' : '' });
    wireFrame(frame);
    pv.innerHTML = '';
    pv.append(h('div', { class: 'pv-bar' },
      h('b', null, 'Так будет на сайте'),
      h('span', { class: 'sp' }),
      h('button', { class: 'btn btn-sm' + (S.device === 'pc' ? ' on' : ''), type: 'button', onclick: () => { S.device = 'pc'; renderPreviewPane(); } }, 'Компьютер'),
      h('button', { class: 'btn btn-sm' + (S.device === 'phone' ? ' on' : ''), type: 'button', onclick: () => { S.device = 'phone'; renderPreviewPane(); } }, 'Телефон'),
      h('button', { class: 'icon-btn', type: 'button', title: 'Во весь экран', onclick: fullPreview }, ic('ext'))));
    const stage = h('div', { class: 'pv-stage' + (S.device === 'pc' ? ' pc' : '') }, frame);
    pv.append(stage);
    /* «Компьютер»: страница шириной 1280 px, уменьшенная под колонку */
    const fit = () => {
      if (S.device !== 'pc') { frame.removeAttribute('style'); return; }
      const k = Math.min(1, stage.clientWidth / 1280);
      Object.assign(frame.style, { width: '1280px', height: (stage.clientHeight / k) + 'px', transform: 'scale(' + k + ')', transformOrigin: '0 0' });
    };
    new ResizeObserver(fit).observe(stage);
    fit();
    S._frame = frame;
    updatePreview(true);
  }
  let lastTargetKey = '';
  function updatePreview(nav) {
    if (!S.live || !S._frame || !document.body.contains(S._frame)) return;
    const t = previewTarget();
    const key = t.kind + ':' + (t.page?.id || t.item?.id || '');
    if (key !== lastTargetKey) { S._pvScroll = 0; lastTargetKey = key; }
    if (nav && S.view.v === 'section') S._pvAnchor = S.view.id;
    S._frame.srcdoc = previewHtml(t);
  }
  function toggleLive() {
    S.live = !S.live;
    if (!S.live) S._frame = null;
    if (S.live && window.innerWidth < 1100) { S.live = false; fullPreview(); return; }
    renderAll();
  }
  function fullPreview() {
    const frame = h('iframe', { title: 'Предпросмотр сайта' });
    wireFrame(frame);
    const close = () => { box.remove(); document.removeEventListener('keydown', esc); };
    const esc = e => { if (e.key === 'Escape') close(); };
    const bPc = h('button', { class: 'btn btn-sm on', type: 'button', onclick: () => { frame.classList.remove('phone'); bPc.classList.add('on'); bPh.classList.remove('on'); } }, 'Компьютер');
    const bPh = h('button', { class: 'btn btn-sm', type: 'button', onclick: () => { frame.classList.add('phone'); bPh.classList.add('on'); bPc.classList.remove('on'); } }, 'Телефон');
    const box = h('div', { class: 'prev' },
      h('div', { class: 'prev-bar' }, h('b', null, 'Предпросмотр: так сайт будет выглядеть после публикации'), h('span', { class: 'sp' }), bPc, bPh,
        h('button', { class: 'btn btn-sm', type: 'button', onclick: close }, 'Закрыть')),
      h('div', { class: 'prev-stage' }, frame));
    document.body.append(box);
    document.addEventListener('keydown', esc);
    if (S.view.v === 'section') S._pvAnchor = S.view.id;
    frame.srcdoc = previewHtml(previewTarget());
  }

  /* ================= публикация ================= */

  function cleanCopy(c) {
    return JSON.parse(JSON.stringify(c, (k, v) => (k.startsWith('_') ? undefined : v)));
  }
  function check() {
    const probs = [];
    if (!S.content.site.phone) probs.push('Не указан телефон.');
    const slugs = {};
    pages().forEach(p => { if (p.id !== 'home') { if (!p.slug) probs.push('У страницы «' + p.title + '» нет адреса.'); if (slugs[p.slug]) probs.push('Две страницы с адресом «' + p.slug + '».'); slugs[p.slug] = 1; }
      const ids = {}; p.sections.forEach(s => { if (ids[s.id]) probs.push('На странице «' + p.title + '» два раздела с адресом «' + s.id + '».'); ids[s.id] = 1; }); });
    const ns = {}; S.content.news.forEach(n => { if (!n.slug) probs.push('У новости «' + n.title + '» нет адреса.'); if (ns[n.slug]) probs.push('Две новости с адресом «' + n.slug + '».'); ns[n.slug] = 1; });
    return probs;
  }
  async function publish() {
    if (S.mode !== 'github') { toast('Чтобы публиковать, войдите с токеном GitHub.', true); return; }
    snapshot();
    const probs = check();
    if (probs.length && !confirm(probs.join('\n') + '\n\nВсё равно опубликовать?')) return;
    try {
      busy('Проверяю, не менялся ли сайт…');
      const f = await readFile('content.json');
      if (f.sha !== S.contentSha && !confirm('После того как вы открыли админку, кто-то уже опубликовал изменения. Если продолжить, они будут заменены вашими. Продолжить?')) { busy(); return; }
      busy('Собираю страницы…');
      const c = cleanCopy(S.content);
      c.meta.updatedAt = new Date().toISOString();
      const built = R.build(c);
      const gen = built.map(x => x.path);
      const old = S.content.meta.generated || ['index.html'];
      c.meta.generated = gen;
      const json = JSON.stringify(c, null, 2) + '\n';
      const tree = [{ path: 'content.json', mode: '100644', type: 'blob', content: json }]
        .concat(built.map(x => ({ path: x.path, mode: '100644', type: 'blob', content: x.html })));
      const removals = old.filter(p => !gen.includes(p) && /(^|\/)index\.html$|^sitemap\.xml$/.test(p)).concat(Object.keys(S.deletes));
      removals.forEach(p => tree.push({ path: p, mode: '100644', type: 'blob', sha: null }));
      const uploads = usedPaths();
      const ref = await gh(repoPath() + '/git/ref/heads/' + S.gh.branch);
      const base = ref.object.sha;
      const commit = await gh(repoPath() + '/git/commits/' + base);
      for (let i = 0; i < uploads.length; i++) {
        busy('Отправляю файлы: ' + (i + 1) + ' из ' + uploads.length + '…');
        const b = await gh(repoPath() + '/git/blobs', { method: 'POST', body: { content: S.pending[uploads[i]].b64, encoding: 'base64' } });
        tree.push({ path: uploads[i], mode: '100644', type: 'blob', sha: b.sha });
      }
      busy('Сохраняю ' + built.length + ' страниц…');
      const t = await gh(repoPath() + '/git/trees', { method: 'POST', body: { base_tree: commit.tree.sha, tree } });
      const cm = await gh(repoPath() + '/git/commits', { method: 'POST', body: { message: 'Обновление сайта через админку', tree: t.sha, parents: [base] } });
      await gh(repoPath() + '/git/refs/heads/' + S.gh.branch, { method: 'PATCH', body: { sha: cm.sha } });
      const fresh = await readFile('content.json', cm.sha).catch(() => null);
      busy();
      S.contentSha = fresh ? fresh.sha : S.contentSha;
      S.content.meta.updatedAt = c.meta.updatedAt;
      S.content.meta.generated = gen;
      S.original = norm(S.content);
      rememberPublished();
      S.snap = JSON.stringify(S.content);
      S.pending = {}; S.deletes = {}; S.media = null;
      S.dirty = false;
      clearDraft();
      renderAll();
      toast('Опубликовано. Сайт обновится через 1–2 минуты.');
    } catch (e) {
      busy();
      let msg = e.message;
      if (e.status === 403 || e.status === 404) msg = 'GitHub не дал записать файлы. Проверьте, что у токена есть право «Contents: Read and write» для этого репозитория. (' + e.message + ')';
      if (e.status === 409 || e.status === 422) msg = 'Репозиторий изменился во время публикации или файл уже удалён. Нажмите «Опубликовать» ещё раз. (' + e.message + ')';
      toast('Не получилось опубликовать: ' + msg, true);
    }
  }

  /* ================= история, копии, выход ================= */

  async function history() {
    document.querySelector('.more-menu')?.classList.remove('open');
    if (S.mode !== 'github') { toast('История доступна после входа с токеном.', true); return; }
    const body = h('div', { class: 'hist' }, h('p', null, 'Загружаю…'));
    const close = modal('История версий', body, null, true);
    try {
      const commits = await gh(repoPath() + '/commits?path=content.json&sha=' + encodeURIComponent(S.gh.branch) + '&per_page=40');
      body.innerHTML = '';
      body.append(h('p', { class: 'hint' }, 'Каждая публикация — отдельная версия. Откройте любую, посмотрите в предпросмотре и опубликуйте, чтобы вернуть её на сайт.'));
      commits.forEach((cm, i) => body.append(h('div', { class: 'hist-row' },
        h('div', null, h('b', null, new Date(cm.commit.author.date).toLocaleString('ru-RU')), h('small', null, cm.commit.message.split('\n')[0] + ' · ' + (cm.commit.author.name || ''))),
        i === 0 ? h('span', { class: 'b-ok' }, 'Сейчас на сайте') : h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => {
          if (S.dirty && !confirm('Несохранённые правки заменятся этой версией (их можно вернуть кнопкой «Отменить»). Продолжить?')) return;
          busy('Загружаю версию…');
          try {
            const f = await readFile('content.json', cm.sha);
            snapshot();
            S.content = R.migrate(JSON.parse(f.text));
            S.content.meta.generated = JSON.parse(S.original).meta.generated;
            busy(); close(); touch(true); renderAll();
            toast('Версия открыта. Нажмите «Опубликовать», чтобы вернуть её на сайт.');
          } catch (e) { busy(); toast('Не получилось: ' + e.message, true); }
        } }, 'Открыть'))));
    } catch (e) { body.innerHTML = ''; body.append(h('p', { class: 'err' }, 'Не получилось загрузить историю: ' + e.message)); }
  }
  function backup() {
    document.querySelector('.more-menu')?.classList.remove('open');
    const blob = new Blob([JSON.stringify(cleanCopy(S.content), null, 2)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: 'blago-daryu-' + today() + '.json' });
    document.body.append(a); a.click(); a.remove();
  }
  async function restore() {
    document.querySelector('.more-menu')?.classList.remove('open');
    const files = await pickFiles('.json,application/json', false);
    if (!files[0]) return;
    try {
      const c = JSON.parse(await files[0].text());
      if (!c.site || !(c.pages || c.sections)) throw new Error('Это не похоже на копию сайта.');
      if (!confirm('Заменить всё содержимое админки этой копией? Сайт изменится только после «Опубликовать». Отменить можно кнопкой «Отменить».')) return;
      snapshot();
      const gen = S.content.meta.generated;
      S.content = R.migrate(c);
      S.content.meta.generated = gen;
      touch(true); renderAll(); toast('Копия загружена.');
    } catch (e) { toast('Не получилось: ' + e.message, true); }
  }
  function logout() {
    if (S.dirty && !confirm('Есть неопубликованные изменения. Они останутся в черновике на этом устройстве. Выйти?')) return;
    try { localStorage.removeItem(AUTH_KEY); sessionStorage.removeItem(AUTH_KEY); } catch (e) {}
    S.mode = null; S.content = null; S.gh.token = '';
    renderLogin();
  }

  /* ================= клавиши и запуск ================= */

  document.addEventListener('keydown', e => {
    if (!S.content) return;
    const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); if (S.dirty) publish(); return; }
    if (inField) return;
    if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.more-menu')) document.querySelector('.more-menu')?.classList.remove('open'); });
  window.addEventListener('beforeunload', e => { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });

  (async function boot() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY) || 'null'); } catch (e) {}
    if (saved && saved.token && saved.repo) {
      app.innerHTML = '<div class="login"><div class="login-card"><p>Вхожу…</p></div></div>';
      try { await login(saved.token, saved.repo, saved.branch, !!localStorage.getItem(AUTH_KEY)); start(); }
      catch (e) { renderLogin(e.message); }
    } else renderLogin();
  })();
})();
