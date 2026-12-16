/* Cairo Kings Player Hub — app
 * Plain JavaScript, no build step. All text from the database is inserted
 * as text (never as HTML).
 */
(() => {
'use strict';

const CFG = window.KINGS_CONFIG;
const I18N = window.KINGS_I18N;
const TZ = 'Africa/Cairo';
const POSITIONS = ['QB', 'C', 'WR', 'Slot', 'Rusher', 'LB', 'Corner', 'Safety'];

// ---------------------------------------------------------------- storage
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
};

// ---------------------------------------------------------------- i18n
let lang = store.get('kings_lang', 'en') === 'ar' ? 'ar' : 'en';
function t(key, vars) {
  let s = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, v) => (vars[v] != null ? String(vars[v]) : m));
  return s;
}
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
const locale = () => (lang === 'ar' ? 'ar-EG' : 'en-GB');

// ---------------------------------------------------------------- supabase
const sb = window.supabase.createClient(
  CFG.supabaseUrl, CFG.supabaseKey,
  CFG.testToken ? { accessToken: async () => CFG.testToken } : { auth: { persistSession: true, autoRefreshToken: true } }
);
const Auth = {
  async user() {
    if (CFG.testToken) {
      const b = CFG.testToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const p = JSON.parse(atob(b));
      return { id: p.sub, email: p.email };
    }
    const { data } = await sb.auth.getSession();
    return data.session ? data.session.user : null;
  },
  signIn: (email, password) => sb.auth.signInWithPassword({ email, password }),
  signUp: (email, password) => sb.auth.signUp({ email, password }),
  signOut: () => (CFG.testToken ? Promise.resolve() : sb.auth.signOut()),
  setPassword: (password) => sb.auth.updateUser({ password })
};
async function q(p) {
  const { data, error } = await p;
  if (error) throw error;
  return data;
}

// ---------------------------------------------------------------- DOM helpers
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  let value;
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'value') value = v;
      else if (k === 'checked') el.checked = !!v;
      else if (k === 'selected') el.selected = !!v;
      else if (k === 'disabled') el.disabled = !!v;
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  add(el, kids);
  if (value != null) el.value = value;
  return el;
}
function add(el, kids) {
  for (const c of [kids].flat(Infinity)) {
    if (c == null || c === false) continue;
    el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
const ICONS = {
  crown: 'M3 18 L5 7 L9.5 12 L12 5 L14.5 12 L19 7 L21 18 Z',
  home: 'M3 11 L12 4 L21 11 M5 10 V20 H10 V14 H14 V20 H19 V10',
  cal: 'M4 6 H20 V20 H4 Z M4 10 H20 M8 3 V7 M16 3 V7',
  book: 'M4 5 C4 4 5 4 6 4 H11 V19 H6 C5 19 4 19.5 4 20 Z M20 5 C20 4 19 4 18 4 H13 V19 H18 C19 19 20 19.5 20 20 Z',
  quiz: 'M9.5 9 C9.5 7.3 10.6 6.5 12 6.5 C13.4 6.5 14.5 7.4 14.5 8.8 C14.5 10.8 12 10.8 12 13 M12 16.5 V17 M12 21 A9 9 0 1 1 12 3 A9 9 0 1 1 12 21',
  pay: 'M3 7 H21 V18 H3 Z M3 11 H21 M7 15 H10',
  team: 'M9 11 A3.5 3.5 0 1 0 9 4 A3.5 3.5 0 1 0 9 11 M3 20 C3 16 6 14 9 14 C12 14 15 16 15 20 M16 4.5 A3.2 3.2 0 0 1 16 11 M17.5 14.3 C19.8 15 21 17 21 20',
  back: 'M15 5 L8 12 L15 19',
  chev: 'M9 5 L16 12 L9 19'
};
function crownLogo(cls) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1584 800');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Cairo Kings');
  if (cls) svg.setAttribute('class', cls);
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', 'M0 0 L398 348 L796 0 L1194 348 L1584 0 L1584 800 L0 800 Z');
  p.setAttribute('fill', 'var(--crown)');
  svg.appendChild(p);
  return svg;
}
function icon(name, cls) {
  if (name === 'crown') return crownLogo(cls);
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', name === 'crown' ? 'currentColor' : 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', name === 'crown' ? '0' : '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  if (cls) svg.setAttribute('class', cls);
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', ICONS[name]);
  svg.appendChild(p);
  if (name === 'crown') svg.style.color = 'var(--gold)';
  return svg;
}
let toastTimer;
function toast(msg, isErr) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'show' + (isErr ? ' err' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, isErr ? 6000 : 2600);
}
function errMsg(e) {
  if (!e) return t('error_generic');
  const m = e.message || String(e);
  if (/row-level security|permission denied|42501/i.test(m)) return t('error_permission');
  if (/Failed to fetch|NetworkError/i.test(m)) return t('error_network');
  return m;
}
const showErr = (e) => { console.error(e); toast(errMsg(e), true); };
function busy(btn, fn) {
  return async (ev) => {
    if (ev) ev.preventDefault();
    if (btn.disabled) return;
    btn.disabled = true;
    try { await fn(ev); } catch (e) { showErr(e); } finally { btn.disabled = false; }
  };
}
function chip(text, cls) { return h('span', { class: 'chip ' + (cls || '') }, text); }
function field(label, input, hint) {
  return h('label', { class: 'field' }, h('span', null, label), input, hint ? h('div', { class: 'muted small', style: 'margin-top:4px' }, hint) : null);
}
function select(options, value, attrs) {
  return h('select', Object.assign({ value }, attrs || {}),
    options.map(([v, label]) => h('option', { value: v }, label)));
}
function initials(name) {
  return (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}
function avatarEl(name, url, cls) {
  const a = h('span', { class: 'avatar ' + (cls || '') });
  if (url) a.appendChild(h('img', { src: url, alt: '' }));
  else a.textContent = initials(name);
  return a;
}
function backLink(href, label) {
  return h('a', { class: 'back', href }, icon('back'), label || t('back'));
}
function safeFileName(name) {
  return (name || 'file').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-60);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast(t('copied')); }
  catch (e) { window.prompt(t('copy_this'), text); }
}
function waLink(phone, text) {
  let digits = (phone || '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = '2' + digits; // Egyptian mobile
  return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(text);
}

// ---------------------------------------------------------------- dates & money
function cairoParts(date) {
  const p = {};
  for (const x of new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).formatToParts(date)) p[x.type] = x.value;
  return p;
}
function tzOffsetMs(date) {
  const p = cairoParts(date);
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - Math.floor(date.getTime() / 1000) * 1000;
}
function cairoInputToISO(v) {
  if (!v) return null;
  const [d, tm] = v.split('T');
  const [Y, M, D] = d.split('-').map(Number);
  const [hh, mm] = (tm || '00:00').split(':').map(Number);
  const guess = Date.UTC(Y, M - 1, D, hh, mm);
  let ts = guess - tzOffsetMs(new Date(guess));
  ts = guess - tzOffsetMs(new Date(ts));
  return new Date(ts).toISOString();
}
function isoToCairoInput(iso) {
  if (!iso) return '';
  const p = cairoParts(new Date(iso));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
function cairoToday() {
  const p = cairoParts(new Date());
  return `${p.year}-${p.month}-${p.day}`;
}
const currentMonth = () => cairoToday().slice(0, 7) + '-01';
function fmt(d, opts) { return new Intl.DateTimeFormat(locale(), Object.assign({ timeZone: TZ }, opts)).format(new Date(d)); }
const fmtDateTime = (d) => fmt(d, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const fmtTime = (d) => fmt(d, { hour: '2-digit', minute: '2-digit' });
const fmtDay = (d) => fmt(d, { weekday: 'short', day: 'numeric', month: 'short' });
function fmtMonth(m) {
  return new Intl.DateTimeFormat(locale(), { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(String(m).slice(0, 10) + 'T12:00:00Z'));
}
function fmtDateOnly(d) {
  return new Intl.DateTimeFormat(locale(), { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(String(d).slice(0, 10) + 'T12:00:00Z'));
}
function daysBetween(a, b) { return Math.round((new Date(String(b).slice(0, 10) + 'T00:00:00Z') - new Date(String(a).slice(0, 10) + 'T00:00:00Z')) / 86400000); }
const money = (n) => new Intl.NumberFormat(locale()).format(n || 0) + ' ' + t('egp');
function recentMonths(n) {
  const out = [];
  const [Y, M] = cairoToday().split('-').map(Number);
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.UTC(Y, M - 1 - i, 1));
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}
function nextMonths(n) {
  const out = [];
  const [Y, M] = cairoToday().split('-').map(Number);
  for (let i = 1; i <= n; i++) out.push(new Date(Date.UTC(Y, M - 1 + i, 1)).toISOString().slice(0, 10));
  return out;
}

function duesSummary(dues) {
  const unpaid = dues.filter((d) => (d.status === 'owed' || d.status === 'partial') && d.amount_due > d.amount_paid);
  const balance = unpaid.reduce((s, d) => s + (d.amount_due - d.amount_paid), 0);
  const oldest = unpaid.map((d) => d.month).sort()[0] || null;
  const days = oldest ? Math.max(0, daysBetween(oldest, cairoToday())) : 0;
  return { balance, oldest, days, unpaid };
}
function attendancePct(rows) {
  const counted = rows.filter((r) => r.status !== 'excused');
  if (!counted.length) return null;
  return Math.round(100 * counted.filter((r) => r.status === 'present' || r.status === 'late').length / counted.length);
}

// ---------------------------------------------------------------- state
const S = { user: null, staff: null, player: null, roster: null };
const isStaff = () => !!S.staff;
const isOwner = () => !!(S.staff && S.staff.role === 'owner');
const isPlayer = () => !!S.player;
function myPositions() {
  return (S.player && S.player.positions || []).map((p) => p.toLowerCase());
}
async function loadIdentity() {
  S.user = await Auth.user();
  S.staff = null; S.player = null; S.roster = null;
  if (!S.user) return;
  S.staff = await q(sb.from('staff').select('role,display_name').eq('user_id', S.user.id).maybeSingle());
  S.player = await q(sb.from('players').select('*').eq('auth_user_id', S.user.id).maybeSingle());
  if (S.player && S.player.status === 'left') S.player = null;
}
async function roster(force) {
  if (!S.roster || force) S.roster = await q(sb.rpc('get_roster'));
  return S.roster;
}
const nameMap = async () => Object.fromEntries((await roster()).map((p) => [p.id, p.full_name]));
const signedCache = new Map();
async function signedUrl(bucket, path) {
  if (!path) return null;
  const key = bucket + '/' + path;
  const hit = signedCache.get(key);
  if (hit && hit.exp > Date.now()) return hit.url;
  try {
    const { data, error } = await sb.storage.from(bucket).createSignedUrl(path, 3600);
    if (error) return null;
    signedCache.set(key, { url: data.signedUrl, exp: Date.now() + 3000 * 1000 });
    return data.signedUrl;
  } catch (e) { return null; }
}
async function upload(bucket, path, file, maxMb) {
  if (file.size > maxMb * 1024 * 1024) throw new Error(t('file_too_big', { mb: maxMb }));
  const { error } = await sb.storage.from(bucket).upload(path, file, { upsert: false, contentType: file.type || undefined });
  if (error) throw error;
  return path;
}

// ---------------------------------------------------------------- shell
const app = document.getElementById('app');
function navItems() {
  const items = [];
  if (isPlayer()) {
    items.push(['#/home', 'home', t('nav_home')], ['#/schedule', 'cal', t('nav_schedule')],
      ['#/playbook', 'book', t('nav_playbook')], ['#/quizzes', 'quiz', t('nav_quizzes')],
      ['#/payments', 'pay', t('nav_payments')]);
  } else {
    items.push(['#/schedule', 'cal', t('nav_schedule')], ['#/playbook', 'book', t('nav_playbook')]);
  }
  if (isStaff()) items.push(['#/admin', 'team', t('nav_team')]);
  return items;
}
function shell(content, active) {
  const name = (S.player && S.player.full_name) || (S.staff && S.staff.display_name) || S.user.email;
  const top = h('header', { class: 'topbar' },
    h('a', { class: 'brand', href: isPlayer() ? '#/home' : '#/admin', style: 'text-decoration:none;color:inherit' }, crownLogo(), h('div', null, h('div', { class: 'word' }, 'Cairo Kings'), h('small', null, t('app_subtitle')))),
    h('div', { class: 'spacer' }),
    h('button', { class: 'iconbtn', onclick: toggleLang, 'aria-label': 'Language' }, lang === 'ar' ? 'EN' : 'ع'),
    h('a', { href: '#/profile', 'aria-label': t('profile'), style: 'text-decoration:none' }, avatarEl(name, S.avatarUrl))
  );
  const nav = h('nav', { class: 'nav' }, h('div', { class: 'nav-inner' },
    navItems().map(([href, ic, label]) => h('a', { href, class: active && href.startsWith(active) ? 'active' : '' }, icon(ic), label))));
  return h('div', { class: 'shell' }, top, h('main', null, content), nav);
}
function toggleLang() {
  lang = lang === 'ar' ? 'en' : 'ar';
  store.set('kings_lang', lang);
  applyLang();
  route();
}
function loading() { return h('div', { class: 'empty' }, t('loading')); }

// ---------------------------------------------------------------- router
const routes = [];
function on(pattern, fn, opts) { routes.push({ re: new RegExp('^' + pattern + '$'), fn, opts: opts || {} }); }
let routeToken = 0;
async function route() {
  const token = ++routeToken;
  const hash = location.hash.replace(/^#/, '') || '/';
  if (!S.user) return renderAuth();
  if (!isStaff() && !isPlayer()) return renderClaim();
  let match = null, r;
  for (r of routes) { match = hash.match(r.re); if (match) break; }
  if (!match) { location.hash = isPlayer() ? '#/home' : '#/admin'; return; }
  if (r.opts.staff && !isStaff()) { location.hash = '#/home'; return; }
  if (r.opts.owner && !isOwner()) { location.hash = '#/admin'; return; }
  if (r.opts.player && !isPlayer()) { location.hash = isStaff() ? '#/admin' : '#/home'; return; }
  const container = h('div');
  app.replaceChildren(shell(container, '#/' + hash.split('/')[1]));
  container.appendChild(loading());
  window.scrollTo(0, 0);
  try {
    const view = await r.fn(...match.slice(1));
    if (token !== routeToken) return;
    container.replaceChildren(view);
  } catch (e) {
    if (token !== routeToken) return;
    console.error(e);
    container.replaceChildren(h('div', { class: 'card danger' }, h('h3', null, t('error_title')), h('p', null, errMsg(e)),
      h('button', { class: 'btn', onclick: () => route() }, t('retry'))));
  }
}
window.addEventListener('hashchange', route);

// ---------------------------------------------------------------- auth screens
function renderAuth() {
  let mode = 'signin';
  const err = h('div', { class: 'formerr' });
  const email = h('input', { type: 'email', autocomplete: 'email', required: true });
  const pass = h('input', { type: 'password', autocomplete: 'current-password', required: true, minlength: 8 });
  const pass2 = h('input', { type: 'password', autocomplete: 'new-password', minlength: 8 });
  const confirmWrap = field(t('password_repeat'), pass2);
  const submit = h('button', { class: 'btn primary block', type: 'submit' });
  const tabs = h('div', { class: 'tabs' });
  const hint = h('p', { class: 'muted small' });
  function paint() {
    tabs.replaceChildren(
      h('button', { type: 'button', class: mode === 'signin' ? 'on' : '', onclick: () => { mode = 'signin'; paint(); } }, t('sign_in')),
      h('button', { type: 'button', class: mode === 'signup' ? 'on' : '', onclick: () => { mode = 'signup'; paint(); } }, t('create_account')));
    confirmWrap.style.display = mode === 'signup' ? '' : 'none';
    pass.setAttribute('autocomplete', mode === 'signup' ? 'new-password' : 'current-password');
    submit.textContent = mode === 'signup' ? t('create_account') : t('sign_in');
    hint.textContent = mode === 'signup' ? t('signup_hint') : t('signin_hint');
    err.textContent = '';
  }
  const form = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      err.textContent = '';
      if (mode === 'signup' && pass.value !== pass2.value) { err.textContent = t('passwords_differ'); return; }
      if (pass.value.length < 8) { err.textContent = t('password_short'); return; }
      submit.disabled = true;
      try {
        const em = email.value.trim().toLowerCase();
        const res = mode === 'signup' ? await Auth.signUp(em, pass.value) : await Auth.signIn(em, pass.value);
        if (res.error) throw res.error;
        if (mode === 'signup' && !res.data.session) { err.textContent = t('signup_needs_confirm'); return; }
        await boot();
      } catch (e2) {
        err.textContent = /invalid login/i.test(e2.message || '') ? t('bad_login') : errMsg(e2);
      } finally { submit.disabled = false; }
    }
  }, field(t('email'), email), field(t('password'), pass), confirmWrap, err, submit);
  paint();
  app.replaceChildren(h('div', { class: 'auth' },
    h('div', { class: 'logo' }, crownLogo(), h('h1', null, 'Cairo Kings'), h('div', { class: 'tag' }, t('app_subtitle'))),
    tabs, form, hint,
    h('div', { style: 'text-align:center;margin-top:24px' }, h('button', { class: 'iconbtn', onclick: toggleLangAuth }, lang === 'ar' ? 'English' : 'العربية')),
    h('div', { class: 'slogan' }, 'All Hail the Kings')));
}
function toggleLangAuth() { lang = lang === 'ar' ? 'en' : 'ar'; store.set('kings_lang', lang); applyLang(); route(); }

function renderClaim() {
  const code = h('input', { type: 'text', autocomplete: 'one-time-code', placeholder: 'ABCD2345', style: 'text-transform:uppercase;letter-spacing:.15em;font-weight:700', maxlength: 12 });
  const err = h('div', { class: 'formerr' });
  const btn = h('button', { class: 'btn primary block', type: 'submit' }, t('claim_button'));
  const form = h('form', {
    onsubmit: busy(btn, async () => {
      err.textContent = '';
      try {
        await q(sb.rpc('claim_player', { p_code: code.value.trim() }));
      } catch (e) { err.textContent = errMsg(e); return; }
      await loadIdentity();
      toast(t('claim_done'));
      location.hash = '#/home';
      route();
    })
  }, field(t('invite_code'), code), err, btn);
  app.replaceChildren(h('div', { class: 'auth' },
    h('div', { class: 'logo' }, crownLogo(), h('h1', null, t('claim_title'))),
    h('p', { class: 'muted' }, t('claim_text')), h('p', { class: 'small muted' }, t('signed_in_as', { email: S.user.email })),
    form,
    h('div', { style: 'text-align:center;margin-top:24px' }, h('button', { class: 'btn ghost', onclick: signOut }, t('sign_out')))));
}
async function signOut() {
  await Auth.signOut();
  S.user = null; S.staff = null; S.player = null; S.avatarUrl = null;
  location.hash = '';
  route();
}

// ---------------------------------------------------------------- owner: mark a month paid / unpaid
// One row per player-month. Tapping a status saves straight away.
function feeEditor(player, month, existing, opts) {
  opts = opts || {};
  let cur = existing ? Object.assign({}, existing) : null;
  const defaultDue = () => (cur && cur.amount_due > 0 ? cur.amount_due : player.monthly_fee);
  const dueIn = h('input', { type: 'number', min: 0, step: 1, inputmode: 'numeric', value: defaultDue(), 'aria-label': t('due') });
  const partIn = h('input', { type: 'number', min: 0, step: 1, inputmode: 'numeric', placeholder: t('amount_paid'), value: cur && cur.status === 'partial' ? cur.amount_paid : '' });
  const partSave = h('button', { class: 'btn small primary', type: 'button' }, t('save'));
  const partWrap = h('span', { class: 'row', style: (cur && cur.status === 'partial') ? '' : 'display:none' }, t('amount_paid') + ':', partIn, partSave);
  const status = h('span');
  const seg = h('div', { class: 'seg' });
  const OPTS = [['paid', t('mark_paid')], ['owed', t('mark_unpaid')], ['partial', t('mark_part')], ['excused', t('st_excused')], ['exempt', t('st_exempt')]];
  async function save(st, due, paid) {
    const row = { player_id: player.id, month, amount_due: due, amount_paid: paid, status: st, updated_at: new Date().toISOString(),
      note: st === 'excused' ? t('excused_note') : null };
    const saved = await q(sb.from('dues').upsert(row, { onConflict: 'player_id,month' }).select('*').single());
    cur = saved;
    paint();
    if (opts.onSaved) opts.onSaved(saved);
    toast(t('fee_marked', { name: player.full_name.split(' ')[0], month: fmtMonth(month), status: t('st_' + st) }));
  }
  function paint() {
    seg.replaceChildren(...OPTS.map(([st, label]) => {
      const b = h('button', { type: 'button', class: cur && cur.status === st ? 'on ' + st : '' }, label);
      b.addEventListener('click', busy(b, async () => {
        const due = parseInt(dueIn.value, 10) || player.monthly_fee;
        if (st === 'partial') { partWrap.style.display = ''; partIn.focus(); return; }
        partWrap.style.display = 'none';
        if (st === 'paid') await save('paid', due, due);
        else if (st === 'owed') await save('owed', due, 0);
        else await save(st, 0, 0);
      }));
      return b;
    }));
    status.replaceChildren(cur ? (cur.amount_due ? t('paid_of', { paid: money(cur.amount_paid), due: money(cur.amount_due) }) : '') : t('not_recorded'));
    if (cur && cur.amount_due > 0) dueIn.value = cur.amount_due;
  }
  partSave.addEventListener('click', busy(partSave, async () => {
    const due = parseInt(dueIn.value, 10) || player.monthly_fee;
    const paid = parseInt(partIn.value, 10) || 0;
    if (paid <= 0) { toast(t('enter_amount'), true); return; }
    await save(paid >= due ? 'paid' : 'partial', due, Math.min(paid, due));
  }));
  paint();
  return h('div', { class: 'fee-row' },
    h('div', { class: 'row between', style: 'margin-bottom:8px' },
      h('div', { class: 'title' }, opts.label || player.full_name),
      h('span', { class: 'muted small' }, opts.sub || '')),
    seg,
    h('div', { class: 'meta' }, t('due') + ':', dueIn, h('span', null, t('egp')), h('span', { style: 'flex:1' }), status),
    h('div', { class: 'meta' }, partWrap));
}

// ---------------------------------------------------------------- shared pieces
function eventTypeLabel(e) { return t('type_' + e.type); }
function divisionLabel(d) { return d === 'all' ? t('div_all') : t('div_x', { d }); }
function rsvpButtons(ev, current, onChange) {
  const wrap = h('div', { class: 'btnrow', style: 'margin-top:10px' });
  const paint = (cur) => {
    wrap.replaceChildren(...['yes', 'maybe', 'no'].map((r) => {
      const b = h('button', { class: 'btn small' + (cur === r ? ' sel-' + r : '') }, t('rsvp_' + r));
      b.addEventListener('click', busy(b, async () => {
        await q(sb.from('rsvps').upsert({ event_id: ev.id, player_id: S.player.id, response: r, updated_at: new Date().toISOString() }, { onConflict: 'event_id,player_id' }));
        paint(r);
        if (onChange) onChange(r);
        toast(t('rsvp_saved'));
      }));
      return b;
    }));
  };
  paint(current);
  return wrap;
}
function eventCard(ev, myRsvp, withRsvp) {
  const past = new Date(ev.starts_at) < new Date(Date.now() - 2 * 3600 * 1000);
  return h('div', { class: 'card' + (ev.cancelled ? ' danger' : '') },
    h('div', { class: 'row between' },
      h('div', null, h('div', { class: 'muted small' }, eventTypeLabel(ev), ' · ', divisionLabel(ev.division)),
        h('h3', null, ev.title)),
      ev.cancelled ? chip(t('cancelled'), 'cancelled') : (myRsvp ? chip(t('rsvp_' + myRsvp), myRsvp) : null)),
    h('div', null, fmtDateTime(ev.starts_at), ev.ends_at ? ' – ' + fmtTime(ev.ends_at) : ''),
    ev.meet_at ? h('div', { class: 'muted small' }, t('meet_at', { time: fmtTime(ev.meet_at) })) : null,
    ev.location ? h('div', { class: 'muted small' }, ev.location) : null,
    ev.opponent ? h('div', { class: 'small' }, t('vs'), ' ', h('strong', null, ev.opponent)) : null,
    ev.notes ? h('p', { class: 'small', style: 'margin-top:8px;white-space:pre-wrap' }, ev.notes) : null,
    ev.type === 'game' && !ev.cancelled && !past ? gameChecklist() : null,
    withRsvp && !ev.cancelled && !past ? rsvpButtons(ev, myRsvp) : null);
}
function gameChecklist() {
  return h('details', { style: 'margin-top:10px' }, h('summary', { class: 'small', style: 'cursor:pointer;color:var(--gold)' }, t('gameday_title')),
    h('ul', { class: 'small', style: 'margin:8px 0 0;padding-inline-start:20px' },
      ['gd_jersey', 'gd_shorts', 'gd_belt', 'gd_nojewel', 'gd_cleats', 'gd_water', 'gd_early'].map((k) => h('li', null, t(k)))));
}
function announcementCard(a) {
  return h('div', { class: 'card' },
    h('div', { class: 'row between' }, h('h3', null, a.title), a.pinned ? chip(t('pinned'), 'gold') : null),
    h('div', { class: 'muted small', style: 'margin-bottom:6px' }, fmtDay(a.created_at), ' · ', divisionLabel(a.division)),
    h('p', { style: 'white-space:pre-wrap;margin:0' }, a.body));
}
function statusChip(st) { return chip(t('st_' + st), st); }

// ---------------- QR check-in helpers
// Same window as the database: from 90 min before meet/start until the end
// (or 3 h after the start). The database has the final say.
function checkinWindow(ev) {
  const start = new Date(ev.starts_at).getTime();
  const first = ev.meet_at ? Math.min(new Date(ev.meet_at).getTime(), start) : start;
  return { opens: first - 90 * 60000, closes: ev.ends_at ? new Date(ev.ends_at).getTime() : start + 3 * 3600000 };
}
function checkinOpen(ev) {
  const w = checkinWindow(ev), n = Date.now();
  return !ev.cancelled && n >= w.opens && n <= w.closes;
}
function checkinErr(e) {
  const k = (((e && e.message) || '').match(/checkin_[a-z_]+/) || [])[0];
  return k ? t(k) : errMsg(e);
}
function checkinUrl(code) {
  return location.origin + location.pathname + '#/checkin/' + code;
}
function qrSvg(text) {
  const qr = window.qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount(), pad = 4, size = n + pad * 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += 'M' + (c + pad) + ' ' + (r + pad) + 'h1v1h-1z';
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + size + ' ' + size);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', t('qr_alt'));
  const bg = document.createElementNS(NS, 'rect');
  bg.setAttribute('width', size); bg.setAttribute('height', size); bg.setAttribute('fill', '#fff');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d); p.setAttribute('fill', '#000');
  svg.append(bg, p);
  return svg;
}
const spacedCode = (c) => (c ? c.slice(0, 3) + ' ' + c.slice(3) : '');

// ================================================================ PLAYER VIEWS
on('/home', async () => {
  const now = new Date().toISOString();
  const [events, dues, anns, quizzes, attempts] = await Promise.all([
    q(sb.from('events').select('*').gte('starts_at', new Date(Date.now() - 2 * 3600 * 1000).toISOString()).eq('cancelled', false).order('starts_at').limit(1)),
    q(sb.from('dues').select('*').eq('player_id', S.player.id)),
    q(sb.from('announcements').select('*').order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(5)),
    q(sb.from('quizzes').select('*').eq('published', true).order('created_at', { ascending: false })),
    q(sb.from('quiz_attempts').select('quiz_id').eq('player_id', S.player.id))
  ]);
  const p = S.player;
  const out = h('div');
  out.appendChild(h('div', { class: 'card hero' },
    h('div', { class: 'muted small' }, t('welcome_back')),
    h('h1', { style: 'margin:2px 0 8px' }, p.full_name),
    h('div', { class: 'row wrap' }, chip(t('div_x', { d: p.division }), 'gold'),
      p.jersey_number != null ? chip('#' + p.jersey_number) : null,
      ...(p.positions || []).map((x) => chip(x)))));

  // next event
  out.appendChild(h('h2', null, t('next_up')));
  if (events.length) {
    const ev = events[0];
    const mine = await q(sb.from('rsvps').select('response').eq('event_id', ev.id).eq('player_id', p.id).maybeSingle());
    if (checkinOpen(ev)) {
      const a = await q(sb.from('attendance').select('status,checked_in_at').eq('event_id', ev.id).eq('player_id', p.id).maybeSingle());
      out.appendChild(a && a.checked_in_at
        ? h('div', { class: 'card ok row between' },
          h('div', null, h('strong', null, t('checked_in_title')), h('div', { class: 'muted small' }, t('arrived_at', { time: fmtTime(a.checked_in_at) }))),
          statusChip(a.status))
        : h('a', { class: 'card tap warn checkin-cta', href: '#/checkin' },
          h('div', { class: 'grow' }, h('strong', null, t('checkin_cta')), h('div', { class: 'muted small' }, t('checkin_cta_sub'))),
          icon('chev', 'chev')));
    }
    out.appendChild(eventCard(ev, mine && mine.response, true));
  } else out.appendChild(h('div', { class: 'card muted' }, t('no_events')));

  // payments
  const sum = duesSummary(dues);
  out.appendChild(h('h2', null, t('nav_payments')));
  const blocked = sum.days >= CFG.blockAfterDays;
  out.appendChild(h('a', { class: 'card tap ' + (sum.balance ? (blocked ? 'danger' : 'warn') : 'ok'), href: '#/payments' },
    h('div', { class: 'row between' },
      h('div', null, h('div', { class: 'muted small' }, sum.balance ? t('balance_due') : t('all_paid')),
        h('div', { class: 'big' }, money(sum.balance))),
      icon('chev', 'chev')),
    sum.balance ? h('div', { class: 'small' }, t('oldest_unpaid', { month: fmtMonth(sum.oldest), days: sum.days })) : null,
    blocked ? h('div', { class: 'small', style: 'color:var(--red);margin-top:4px' }, t('blocked_note')) : null));

  // quizzes to do
  const done = new Set(attempts.map((a) => a.quiz_id));
  const todo = quizzes.filter((z) => !done.has(z.id));
  if (todo.length) {
    out.appendChild(h('h2', null, t('quizzes_todo')));
    out.appendChild(h('div', { class: 'list' }, todo.slice(0, 3).map((z) => h('a', { class: 'item', href: '#/quiz/' + z.id },
      h('div', { class: 'grow' }, h('div', { class: 'title' }, z.title),
        z.due_at ? h('div', { class: 'muted small' }, t('due_by', { date: fmtDay(z.due_at) })) : null),
      chip(t('cat_' + z.category)), icon('chev', 'chev')))));
  }

  out.appendChild(h('h2', null, t('announcements')));
  if (anns.length) anns.forEach((a) => out.appendChild(announcementCard(a)));
  else out.appendChild(h('div', { class: 'card muted' }, t('no_announcements')));
  void now;
  return out;
}, { player: true });

on('/schedule', async () => {
  const since = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
  const [events, rsvps, att] = await Promise.all([
    q(sb.from('events').select('*').gte('starts_at', since).order('starts_at').limit(40)),
    isPlayer() ? q(sb.from('rsvps').select('event_id,response').eq('player_id', S.player.id)) : [],
    isPlayer() ? q(sb.from('attendance').select('event_id,status,checked_in_at').eq('player_id', S.player.id)) : []
  ]);
  const mine = Object.fromEntries(rsvps.map((r) => [r.event_id, r.response]));
  const out = h('div', null, h('h1', null, t('nav_schedule')));
  if (isStaff()) out.appendChild(h('a', { class: 'btn small', href: '#/admin/events', style: 'margin-bottom:12px' }, t('manage_events')));
  if (!events.length) out.appendChild(h('div', { class: 'card muted' }, t('no_events')));
  events.forEach((ev) => out.appendChild(eventCard(ev, mine[ev.id], isPlayer())));

  if (isPlayer()) {
    out.appendChild(h('h2', null, t('my_attendance')));
    const pct = attendancePct(att);
    if (!att.length) out.appendChild(h('div', { class: 'card muted' }, t('no_attendance')));
    else {
      const evIds = att.map((a) => a.event_id);
      const evs = await q(sb.from('events').select('id,title,starts_at,type').in('id', evIds).order('starts_at', { ascending: false }).limit(15));
      const st = Object.fromEntries(att.map((a) => [a.event_id, a.status]));
      const arrived = Object.fromEntries(att.filter((a) => a.checked_in_at).map((a) => [a.event_id, a.checked_in_at]));
      out.appendChild(h('div', { class: 'grid2', style: 'margin-bottom:12px' },
        h('div', { class: 'kpi' }, h('div', { class: 'label' }, t('attendance_rate')), h('div', { class: 'value' }, pct == null ? '–' : pct + '%')),
        h('div', { class: 'kpi' }, h('div', { class: 'label' }, t('sessions_recorded')), h('div', { class: 'value' }, String(att.length)))));
      out.appendChild(h('div', { class: 'list' }, evs.map((e) => h('div', { class: 'item' },
        h('div', { class: 'grow' }, h('div', { class: 'title ellipsis' }, e.title),
          h('div', { class: 'muted small' }, fmtDay(e.starts_at), arrived[e.id] ? ' · ' + t('arrived_at', { time: fmtTime(arrived[e.id]) }) : '')),
        statusChip(st[e.id])))));
    }
  }
  return out;
});

// Player arrives here by scanning the coach's QR (#/checkin/CODE),
// or from Home to type the code by hand (#/checkin).
on('/checkin(?:/([A-Za-z0-9]{4,12}))?', async (code) => {
  const out = h('div', null, backLink('#/home', t('nav_home')), h('h1', null, t('checkin_title')));
  const result = h('div');
  const input = h('input', { type: 'text', inputmode: 'text', autocomplete: 'off', autocapitalize: 'characters', maxlength: 8,
    placeholder: 'ABC 234', class: 'code-input', 'aria-label': t('checkin_code') });
  const btn = h('button', { class: 'btn primary block', type: 'submit' }, t('checkin_button'));
  const err = h('div', { class: 'formerr' });
  function showResult(r) {
    const late = r.status === 'late';
    result.replaceChildren(h('div', { class: 'card checkin-done ' + (late ? 'is-late' : 'is-ontime') },
      h('div', { class: 'tick', 'aria-hidden': 'true' }, '✓'),
      h('div', { class: 'big' }, r.already ? t('checkin_already') : t('checkin_success')),
      h('div', { class: 'title', style: 'margin:6px 0 2px' }, r.title),
      h('div', { class: 'muted' }, t('arrived_at', { time: fmtTime(r.checked_in_at) })),
      h('div', { style: 'margin-top:10px' }, statusChip(r.status)),
      late && !r.already ? h('p', { class: 'small muted', style: 'margin:10px 0 0' }, t('checkin_late_note')) : null));
    form.style.display = 'none';
  }
  async function submit(c) {
    err.textContent = '';
    try {
      const r = await q(sb.rpc('check_in', { p_code: c }));
      showResult(r);
      if (location.hash !== '#/checkin') history.replaceState(null, '', '#/checkin');
      return true;
    } catch (e) {
      err.textContent = checkinErr(e);
      return false;
    }
  }
  const form = h('form', {
    class: 'card',
    onsubmit: busy(btn, async () => {
      const c = input.value.replace(/[^A-Za-z0-9]/g, '');
      if (c.length !== 6) { err.textContent = t('checkin_bad_code'); return; }
      await submit(c);
    })
  }, h('p', { class: 'muted small' }, t('checkin_how')), field(t('checkin_code'), input), err, btn);
  add(out, [result, form]);
  if (code) {
    result.replaceChildren(h('div', { class: 'card muted' }, t('checkin_working')));
    const ok = await submit(code);
    if (!ok) result.replaceChildren();
  }
  return out;
}, { player: true });

on('/playbook', async () => {
  const plays = await q(sb.from('plays').select('id,name,side,division,formation,tags,install_week,published,assignments').order('side').order('name'));
  let side = store.get('pb_side', 'all');
  let onlyMine = store.get('pb_mine', '0') === '1';
  const out = h('div', null, h('h1', null, t('nav_playbook')));
  if (isStaff()) out.appendChild(h('a', { class: 'btn small', href: '#/admin/plays', style: 'margin-bottom:12px' }, t('manage_playbook')));
  const filters = h('div', { class: 'filters' });
  const list = h('div');
  const mine = myPositions();
  const weekAgo = new Date(Date.now() - 8 * 86400000).toISOString().slice(0, 10);
  function paint() {
    filters.replaceChildren(
      ...['all', 'offense', 'defense', 'special'].map((s) => h('button', { class: side === s ? 'on' : '', onclick: () => { side = s; store.set('pb_side', s); paint(); } }, t('side_' + s))),
      isPlayer() ? h('button', { class: onlyMine ? 'on' : '', onclick: () => { onlyMine = !onlyMine; store.set('pb_mine', onlyMine ? '1' : '0'); paint(); } }, t('my_positions')) : null);
    const shown = plays.filter((p) => (side === 'all' || p.side === side) &&
      (!onlyMine || Object.keys(p.assignments || {}).some((k) => mine.includes(k.toLowerCase()))));
    list.replaceChildren(shown.length ? h('div', { class: 'list' }, shown.map((p) => h('a', { class: 'item', href: '#/play/' + p.id },
      h('div', { class: 'grow' },
        h('div', { class: 'title' }, p.name),
        h('div', { class: 'muted small' }, [t('side_' + p.side), p.formation, divisionLabel(p.division)].filter(Boolean).join(' · '))),
      p.install_week && p.install_week >= weekAgo ? chip(t('new_this_week'), 'new') : null,
      !p.published ? chip(t('draft')) : null,
      icon('chev', 'chev')))) : h('div', { class: 'card muted' }, t('no_plays')));
  }
  paint();
  add(out, [filters, list]);
  return out;
});

on('/play/([0-9a-f-]+)', async (id) => {
  const p = await q(sb.from('plays').select('*').eq('id', id).single());
  const out = h('div', null, backLink('#/playbook', t('nav_playbook')), h('h1', null, p.name),
    h('div', { class: 'row wrap', style: 'margin-bottom:12px' }, chip(t('side_' + p.side), 'gold'),
      p.formation ? chip(p.formation) : null, chip(divisionLabel(p.division)), ...(p.tags || []).map((x) => chip(x))));
  if (p.diagram_path) {
    const url = await signedUrl('playbook', p.diagram_path);
    if (url) {
      out.appendChild(/\.pdf$/i.test(p.diagram_path)
        ? h('a', { class: 'btn block', href: url, target: '_blank', rel: 'noopener', style: 'margin-bottom:12px' }, t('open_diagram'))
        : h('a', { href: url, target: '_blank', rel: 'noopener' }, h('img', { class: 'diagram', src: url, alt: p.name, style: 'margin-bottom:12px' })));
    }
  }
  if (p.description) out.appendChild(h('div', { class: 'card' }, h('p', { style: 'white-space:pre-wrap;margin:0' }, p.description)));
  const entries = Object.entries(p.assignments || {});
  if (entries.length) {
    const mine = myPositions();
    out.appendChild(h('h2', null, t('assignments')));
    out.appendChild(h('div', { class: 'card', style: 'padding:4px' }, h('table', { class: 'assign' },
      entries.map(([pos, job]) => h('tr', { class: mine.includes(pos.toLowerCase()) ? 'mine' : '' }, h('td', null, pos), h('td', null, String(job)))))));
    if (isPlayer()) out.appendChild(h('p', { class: 'muted small' }, t('highlight_note')));
  }
  if (isStaff()) out.appendChild(h('a', { class: 'btn', href: '#/admin/play/' + p.id }, t('edit')));
  return out;
});

on('/quizzes', async () => {
  const [quizzes, attempts] = await Promise.all([
    q(sb.from('quizzes').select('*').eq('published', true).order('created_at', { ascending: false })),
    q(sb.from('quiz_attempts').select('quiz_id,score,total').eq('player_id', S.player.id))
  ]);
  const best = {};
  attempts.forEach((a) => { if (!best[a.quiz_id] || a.score / a.total > best[a.quiz_id].score / best[a.quiz_id].total) best[a.quiz_id] = a; });
  const out = h('div', null, h('h1', null, t('nav_quizzes')));
  if (!quizzes.length) { out.appendChild(h('div', { class: 'card muted' }, t('no_quizzes'))); return out; }
  out.appendChild(h('div', { class: 'list' }, quizzes.map((z) => {
    const b = best[z.id];
    return h('a', { class: 'item', href: '#/quiz/' + z.id },
      h('div', { class: 'grow' }, h('div', { class: 'title' }, z.title),
        h('div', { class: 'muted small' }, t('cat_' + z.category), z.due_at ? ' · ' + t('due_by', { date: fmtDay(z.due_at) }) : '')),
      b ? chip(b.score + '/' + b.total, b.score === b.total ? 'paid' : 'partial') : chip(t('not_done'), 'new'),
      icon('chev', 'chev'));
  })));
  return out;
}, { player: true });

on('/quiz/([0-9a-f-]+)', async (id) => {
  const [quiz, questions] = await Promise.all([
    q(sb.from('quizzes').select('*').eq('id', id).single()),
    q(sb.from('quiz_questions').select('*').eq('quiz_id', id).order('sort_order').order('id'))
  ]);
  const out = h('div', null, backLink('#/quizzes', t('nav_quizzes')), h('h1', null, quiz.title));
  if (quiz.description) out.appendChild(h('p', { class: 'muted' }, quiz.description));
  if (!questions.length) { out.appendChild(h('div', { class: 'card muted' }, t('quiz_empty'))); return out; }
  const answers = {};
  const blocks = [];
  for (const [i, qq] of questions.entries()) {
    const img = qq.image_path ? await signedUrl('playbook', qq.image_path) : null;
    const opts = (qq.options || []).map((o, j) => {
      const input = h('input', { type: 'radio', name: 'q' + qq.id, value: j, onchange: () => { answers[qq.id] = j; } });
      return h('label', { class: 'opt' }, input, h('span', null, String(o)));
    });
    const block = h('div', { class: 'card' }, h('div', { class: 'muted small' }, t('question_n', { n: i + 1, total: questions.length })),
      h('h3', { style: 'margin:4px 0 6px' }, qq.prompt), img ? h('img', { class: 'diagram', src: img, alt: '', style: 'margin:8px 0' }) : null, opts,
      h('div', { class: 'small explain', style: 'margin-top:8px' }));
    blocks.push({ qq, block, opts });
    out.appendChild(block);
  }
  const btn = h('button', { class: 'btn primary block' }, t('submit_answers'));
  const result = h('div');
  btn.addEventListener('click', busy(btn, async () => {
    const missing = questions.filter((qq) => answers[qq.id] == null).length;
    if (missing && !window.confirm(t('unanswered_confirm', { n: missing }))) return;
    const res = await q(sb.rpc('submit_quiz', { p_quiz: id, p_answers: answers }));
    const byQ = Object.fromEntries(res.results.map((r) => [r.question_id, r]));
    blocks.forEach(({ qq, block, opts }) => {
      const r = byQ[qq.id];
      if (!r) return;
      opts.forEach((o, j) => {
        o.querySelector('input').disabled = true;
        if (j === r.correct_index) o.classList.add('right');
        else if (j === r.chosen) o.classList.add('wrong');
      });
      const ex = block.querySelector('.explain');
      ex.replaceChildren(h('strong', { style: 'color:' + (r.is_correct ? 'var(--green)' : 'var(--red)') }, r.is_correct ? t('correct') : t('incorrect')),
        r.explanation ? ' ' + r.explanation : '');
    });
    btn.remove();
    const perfect = res.score === res.total;
    result.replaceChildren(h('div', { class: 'card ' + (perfect ? 'ok' : 'warn') },
      h('div', { class: 'muted small' }, t('your_score')), h('div', { class: 'big' }, res.score + ' / ' + res.total),
      h('p', { style: 'margin:6px 0 10px' }, perfect ? t('perfect') : t('review_wrong')),
      h('div', { class: 'btnrow' }, h('a', { class: 'btn', href: '#/quizzes' }, t('back_to_quizzes')),
        h('button', { class: 'btn', onclick: () => route() }, t('try_again')))));
    result.scrollIntoView({ behavior: 'smooth' });
  }));
  add(out, [btn, result]);
  return out;
}, { player: true });

on('/payments', async () => {
  const [dues, subs] = await Promise.all([
    q(sb.from('dues').select('*').eq('player_id', S.player.id).order('month', { ascending: false })),
    q(sb.from('payment_submissions').select('*').eq('player_id', S.player.id).order('submitted_at', { ascending: false }).limit(20))
  ]);
  const p = S.player;
  const sum = duesSummary(dues);
  const out = h('div', null, h('h1', null, t('nav_payments')));
  const blocked = sum.days >= CFG.blockAfterDays;
  const nearBlock = !blocked && sum.days >= CFG.blockAfterDays - 15;
  out.appendChild(h('div', { class: 'card ' + (sum.balance ? (blocked ? 'danger' : 'warn') : 'ok') },
    h('div', { class: 'muted small' }, sum.balance ? t('balance_due') : t('all_paid')),
    h('div', { class: 'big' }, money(sum.balance)),
    h('div', { class: 'small muted' }, t('your_rate', { amount: money(p.monthly_fee) }), p.fee_category !== 'standard' ? ' · ' + t('fee_' + p.fee_category) : ''),
    sum.balance ? h('div', { class: 'small', style: 'margin-top:6px' }, t('oldest_unpaid', { month: fmtMonth(sum.oldest), days: sum.days })) : null,
    blocked ? h('p', { class: 'small', style: 'color:var(--red);margin:6px 0 0' }, t('blocked_note')) : null,
    nearBlock ? h('p', { class: 'small', style: 'color:var(--amber);margin:6px 0 0' }, t('near_block_note', { days: CFG.blockAfterDays - sum.days })) : null));

  // how to pay
  const ip = CFG.instapay || {};
  out.appendChild(h('h2', null, t('how_to_pay')));
  out.appendChild(h('div', { class: 'card stack' },
    h('p', { style: 'margin:0' }, t('due_on_1st')),
    ip.handle ? h('div', { class: 'row between' }, h('div', null, h('div', { class: 'muted small' }, 'InstaPay'), h('div', { class: 'code' }, ip.handle)),
      h('button', { class: 'btn small', onclick: () => copyText(ip.handle) }, t('copy'))) : h('p', { class: 'muted small', style: 'margin:0' }, t('instapay_ask')),
    ip.accountName ? h('div', { class: 'small muted' }, t('account_name'), ': ', ip.accountName) : null,
    ip.phone ? h('div', { class: 'small muted' }, t('phone'), ': ', ip.phone) : null,
    h('p', { class: 'small muted', style: 'margin:0' }, t('cash_note'))));

  // I've paid form
  out.appendChild(h('h2', null, t('ive_paid')));
  const monthOpts = Array.from(new Set([...sum.unpaid.map((d) => d.month), ...recentMonths(4), ...nextMonths(1)])).sort().reverse();
  const defaultMonth = sum.oldest || currentMonth();
  const dueFor = (m) => { const d = dues.find((x) => x.month === m); return d ? Math.max(0, d.amount_due - d.amount_paid) || p.monthly_fee : p.monthly_fee; };
  const monthSel = select(monthOpts.map((m) => [m, fmtMonth(m)]), defaultMonth);
  const amount = h('input', { type: 'number', min: 1, step: 1, inputmode: 'numeric', value: dueFor(defaultMonth) || '' });
  monthSel.addEventListener('change', () => { amount.value = dueFor(monthSel.value) || ''; });
  const method = select([['instapay', 'InstaPay'], ['cash', t('cash')]], 'instapay');
  const file = h('input', { type: 'file', accept: 'image/*,application/pdf' });
  const note = h('input', { type: 'text', maxlength: 200, placeholder: t('optional') });
  const err = h('div', { class: 'formerr' });
  const send = h('button', { class: 'btn primary block', type: 'submit' }, t('send_for_confirm'));
  const form = h('form', {
    class: 'card',
    onsubmit: busy(send, async () => {
      err.textContent = '';
      const amt = parseInt(amount.value, 10);
      if (!amt || amt <= 0) { err.textContent = t('enter_amount'); return; }
      const f = file.files[0];
      if (method.value === 'instapay' && !f) { err.textContent = t('need_receipt'); return; }
      let path = null;
      if (f) path = await upload('receipts', `${S.user.id}/${Date.now()}-${safeFileName(f.name)}`, f, 5);
      await q(sb.from('payment_submissions').insert({ player_id: p.id, month: monthSel.value, amount: amt, method: method.value, receipt_path: path, player_note: note.value.trim() || null }));
      toast(t('submitted_ok'));
      route();
    })
  }, h('p', { class: 'small muted' }, t('ive_paid_text')),
  h('div', { class: 'inline-fields' }, field(t('month'), monthSel), field(t('amount_egp'), amount)),
  field(t('method'), method), field(t('receipt'), file, t('receipt_hint')), field(t('note'), note), err, send);
  out.appendChild(form);

  if (subs.length) {
    out.appendChild(h('h2', null, t('my_submissions')));
    out.appendChild(h('div', { class: 'list' }, subs.map((s) => h('div', { class: 'item' },
      h('div', { class: 'grow' }, h('div', { class: 'title' }, money(s.amount), ' · ', fmtMonth(s.month)),
        h('div', { class: 'muted small' }, fmtDay(s.submitted_at), ' · ', s.method === 'cash' ? t('cash') : 'InstaPay',
          s.review_note ? ' · ' + s.review_note : '')),
      chip(t('sub_' + s.status), s.status)))));
  }

  out.appendChild(h('h2', null, t('history')));
  if (!dues.length) out.appendChild(h('div', { class: 'card muted' }, t('no_dues')));
  else out.appendChild(h('div', { class: 'list' }, dues.map((d) => h('div', { class: 'item' },
    h('div', { class: 'grow' }, h('div', { class: 'title' }, fmtMonth(d.month)),
      h('div', { class: 'muted small' }, d.amount_due ? t('paid_of', { paid: money(d.amount_paid), due: money(d.amount_due) }) : (d.note || ''))),
    statusChip(d.status)))));
  return out;
}, { player: true });

on('/profile', async () => {
  const out = h('div', null, h('h1', null, t('profile')));
  const p = S.player;
  if (p) {
    const photoUrl = await signedUrl('avatars', p.photo_path);
    S.avatarUrl = photoUrl;
    const photoInput = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', style: 'display:none' });
    const photoBtn = h('button', { class: 'btn small', onclick: () => photoInput.click() }, t('change_photo'));
    photoInput.addEventListener('change', busy(photoBtn, async () => {
      const f = photoInput.files[0];
      if (!f) return;
      const path = await upload('avatars', `${S.user.id}/avatar-${Date.now()}-${safeFileName(f.name)}`, f, 2);
      await q(sb.rpc('update_my_profile', { p_phone: p.phone, p_bio: p.bio, p_emergency_name: p.emergency_contact_name, p_emergency_phone: p.emergency_contact_phone, p_photo_path: path }));
      await loadIdentity();
      toast(t('saved'));
      route();
    }));
    out.appendChild(h('div', { class: 'card row' }, avatarEl(p.full_name, photoUrl, 'lg'),
      h('div', { class: 'grow' }, h('h3', null, p.full_name), h('div', { class: 'muted small' }, S.user.email),
        h('div', { class: 'row wrap', style: 'margin:6px 0' }, chip(t('div_x', { d: p.division }), 'gold'), p.jersey_number != null ? chip('#' + p.jersey_number) : null,
          ...(p.positions || []).map((x) => chip(x))),
        photoBtn, photoInput)));
    const phone = h('input', { type: 'tel', value: p.phone || '', autocomplete: 'tel' });
    const bio = h('textarea', { maxlength: 400, placeholder: t('bio_placeholder') }, p.bio || '');
    const en = h('input', { type: 'text', value: p.emergency_contact_name || '' });
    const ep = h('input', { type: 'tel', value: p.emergency_contact_phone || '' });
    const save = h('button', { class: 'btn primary', type: 'submit' }, t('save'));
    out.appendChild(h('h2', null, t('my_details')));
    out.appendChild(h('form', {
      class: 'card',
      onsubmit: busy(save, async () => {
        await q(sb.rpc('update_my_profile', { p_phone: phone.value.trim() || null, p_bio: bio.value.trim() || null, p_emergency_name: en.value.trim() || null, p_emergency_phone: ep.value.trim() || null, p_photo_path: null }));
        await loadIdentity();
        toast(t('saved'));
      })
    }, field(t('phone'), phone), field(t('about_me'), bio),
    h('div', { class: 'inline-fields' }, field(t('emergency_name'), en), field(t('emergency_phone'), ep)),
    h('p', { class: 'muted small' }, t('emergency_note')), save));
    out.appendChild(h('p', { class: 'muted small' }, t('profile_locked_note')));
  } else {
    out.appendChild(h('div', { class: 'card' }, h('h3', null, (S.staff && S.staff.display_name) || ''), h('div', { class: 'muted' }, S.user.email),
      h('div', { style: 'margin-top:6px' }, chip(t('role_' + S.staff.role), 'gold'))));
  }
  // password
  if (!CFG.testToken) {
    const np = h('input', { type: 'password', autocomplete: 'new-password', minlength: 8 });
    const pbtn = h('button', { class: 'btn', type: 'submit' }, t('change_password'));
    out.appendChild(h('h2', null, t('security')));
    out.appendChild(h('form', {
      class: 'card',
      onsubmit: busy(pbtn, async () => {
        if (np.value.length < 8) { toast(t('password_short'), true); return; }
        const { error } = await Auth.setPassword(np.value);
        if (error) throw error;
        np.value = '';
        toast(t('password_changed'));
      })
    }, field(t('new_password'), np), pbtn));
  }
  out.appendChild(h('div', { class: 'btnrow', style: 'margin-top:12px' },
    h('button', { class: 'btn', onclick: toggleLang }, lang === 'ar' ? 'English' : 'العربية'),
    h('button', { class: 'btn danger', onclick: signOut }, t('sign_out'))));
  return out;
});

// ================================================================ STAFF / ADMIN VIEWS
on('/admin', async () => {
  const today = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
  const [ros, next] = await Promise.all([
    roster(true),
    q(sb.from('events').select('*').gte('starts_at', today).eq('cancelled', false).order('starts_at').limit(1))
  ]);
  const out = h('div', null, h('h1', null, t('nav_team')));
  const active = ros.filter((p) => p.status === 'active');
  const kpis = [
    [t('active_div', { d: 'A' }), active.filter((p) => p.division === 'A').length + ' / 15'],
    [t('active_div', { d: 'B' }), active.filter((p) => p.division === 'B').length + ' / 15'],
    [t('accounts_linked'), active.filter((p) => p.has_account).length + ' / ' + active.length]
  ];
  if (isOwner()) {
    const [pend, dues] = await Promise.all([
      q(sb.from('payment_submissions').select('id').eq('status', 'pending')),
      q(sb.from('dues').select('amount_due,amount_paid,status').in('status', ['owed', 'partial']))
    ]);
    kpis.push([t('pending_payments'), String(pend.length)],
      [t('outstanding_total'), money(dues.reduce((s, d) => s + Math.max(0, d.amount_due - d.amount_paid), 0))]);
  }
  out.appendChild(h('div', { class: 'grid2', style: 'margin-bottom:12px' }, kpis.map(([l, v]) => h('div', { class: 'kpi' }, h('div', { class: 'label' }, l), h('div', { class: 'value' }, v)))));
  if (next.length) {
    const ev = next[0];
    const rs = await q(sb.from('rsvps').select('response').eq('event_id', ev.id));
    const c = (r) => rs.filter((x) => x.response === r).length;
    out.appendChild(h('a', { class: 'card tap', href: '#/admin/event/' + ev.id },
      h('div', { class: 'muted small' }, t('next_up'), ' · ', divisionLabel(ev.division)), h('h3', null, ev.title), h('div', { class: 'small' }, fmtDateTime(ev.starts_at)),
      h('div', { class: 'row wrap', style: 'margin-top:8px' }, chip(t('rsvp_yes') + ' ' + c('yes'), 'yes'), chip(t('rsvp_maybe') + ' ' + c('maybe'), 'maybe'), chip(t('rsvp_no') + ' ' + c('no'), 'no'))));
  }
  const links = [
    ['#/admin/roster', t('roster'), t('roster_sub')],
    ['#/admin/events', t('events_attendance'), t('events_sub')],
    ['#/admin/announcements', t('announcements'), t('announcements_sub')],
    ['#/admin/plays', t('nav_playbook'), t('playbook_sub')],
    ['#/admin/quizzes', t('nav_quizzes'), t('quizzes_sub')]
  ];
  if (isOwner()) links.unshift(['#/admin/payments', t('nav_payments'), t('payments_sub')]);
  out.appendChild(h('div', { class: 'list' }, links.map(([href, title, sub]) => h('a', { class: 'item', href },
    h('div', { class: 'grow' }, h('div', { class: 'title' }, title), h('div', { class: 'muted small' }, sub)), icon('chev', 'chev')))));
  return out;
}, { staff: true });

// ---------------- roster
on('/admin/roster', async () => {
  const ros = await roster(true);
  const full = isOwner() ? Object.fromEntries((await q(sb.from('players').select('id,invite_code,email,monthly_fee,fee_category'))).map((p) => [p.id, p])) : {};
  let div = store.get('ros_div', 'all');
  let showAll = false;
  const searchBox = h('input', { type: 'text', placeholder: t('search_name') });
  const filters = h('div', { class: 'filters' });
  const list = h('div');
  function paint() {
    filters.replaceChildren(...['all', 'A', 'B'].map((d) => h('button', { class: div === d ? 'on' : '', onclick: () => { div = d; store.set('ros_div', d); paint(); } }, d === 'all' ? t('div_all') : t('div_x', { d }))),
      h('button', { class: showAll ? 'on' : '', onclick: () => { showAll = !showAll; paint(); } }, t('show_inactive')));
    const s = searchBox.value.trim().toLowerCase();
    const rows = ros.filter((p) => (div === 'all' || p.division === div) && (showAll || p.status === 'active') && (!s || p.full_name.toLowerCase().includes(s)));
    list.replaceChildren(h('div', { class: 'muted small', style: 'margin-bottom:8px' }, t('n_players', { n: rows.length })),
      rows.length ? h('div', { class: 'list' }, rows.map((p) => {
        const f = full[p.id];
        const inner = [avatarEl(p.full_name),
          h('div', { class: 'grow' },
            h('div', { class: 'title' }, p.full_name, p.jersey_number != null ? ' #' + p.jersey_number : ''),
            h('div', { class: 'muted small ellipsis' }, t('div_x', { d: p.division }), ' · ', (p.positions || []).join(', ')),
            !isOwner() && (p.phone || p.emergency_contact_phone) ? h('div', { class: 'small' }, p.phone ? h('a', { href: 'tel:' + p.phone }, p.phone) : '',
              p.emergency_contact_phone ? h('span', { class: 'muted' }, ' · ', t('emergency_short'), ': ', p.emergency_contact_name || '', ' ', h('a', { href: 'tel:' + p.emergency_contact_phone }, p.emergency_contact_phone)) : '') : null),
          p.status !== 'active' ? chip(t('status_' + p.status)) : null,
          p.has_account ? chip(t('linked'), 'paid') : chip(t('not_linked')),
          isOwner() ? icon('chev', 'chev') : null];
        void f;
        return isOwner() ? h('a', { class: 'item', href: '#/admin/player/' + p.id }, inner) : h('div', { class: 'item' }, inner);
      })) : h('div', { class: 'card muted' }, t('no_results')));
  }
  searchBox.addEventListener('input', paint);
  paint();
  return h('div', null, backLink('#/admin', t('nav_team')), h('div', { class: 'row between' }, h('h1', null, t('roster')),
    isOwner() ? h('a', { class: 'btn small primary', href: '#/admin/player/new' }, t('add_player')) : null),
  searchBox, h('div', { style: 'height:10px' }), filters, list);
}, { staff: true });

on('/admin/player/(new|[0-9a-f-]+)', async (id) => {
  const isNew = id === 'new';
  const p = isNew ? { division: 'B', positions: [], fee_category: 'standard', monthly_fee: 1000, status: 'active' }
    : await q(sb.from('players').select('*').eq('id', id).single());
  const name = h('input', { type: 'text', value: p.full_name || '', required: true });
  const email = h('input', { type: 'email', value: p.email || '' });
  const phone = h('input', { type: 'tel', value: p.phone || '' });
  const division = select([['A', t('div_x', { d: 'A' })], ['B', t('div_x', { d: 'B' })]], p.division);
  const jersey = h('input', { type: 'number', min: 0, max: 99, value: p.jersey_number == null ? '' : p.jersey_number });
  const posBoxes = POSITIONS.map((pos) => h('label', { class: 'check', style: 'margin:0' }, h('input', { type: 'checkbox', value: pos, checked: (p.positions || []).some((x) => x.toLowerCase() === pos.toLowerCase()) }), pos));
  const extraPos = (p.positions || []).filter((x) => !POSITIONS.some((pp) => pp.toLowerCase() === x.toLowerCase()));
  const feeCat = select(['standard', 'hardship', 'player_coach', 'exempt'].map((c) => [c, t('fee_' + c)]), p.fee_category);
  const fee = h('input', { type: 'number', min: 0, step: 1, value: p.monthly_fee });
  feeCat.addEventListener('change', () => { fee.value = { standard: 1000, hardship: 500, player_coach: 500, exempt: 0 }[feeCat.value]; });
  const status = select(['active', 'inactive', 'left'].map((s) => [s, t('status_' + s)]), p.status);
  const joined = h('input', { type: 'date', value: p.joined_on || '' });
  const err = h('div', { class: 'formerr' });
  const save = h('button', { class: 'btn primary block', type: 'submit' }, isNew ? t('add_player') : t('save'));
  const form = h('form', {
    class: 'card',
    onsubmit: busy(save, async () => {
      err.textContent = '';
      const positions = posBoxes.map((l) => l.querySelector('input')).filter((i) => i.checked).map((i) => i.value).concat(extraPos);
      const row = {
        full_name: name.value.trim(), email: email.value.trim().toLowerCase() || null, phone: phone.value.trim() || null,
        division: division.value, positions, jersey_number: jersey.value === '' ? null : parseInt(jersey.value, 10),
        fee_category: feeCat.value, monthly_fee: parseInt(fee.value, 10) || 0, status: status.value, joined_on: joined.value || null
      };
      if (!row.full_name) { err.textContent = t('name_required'); return; }
      if (isNew) {
        const created = await q(sb.from('players').insert(row).select('id').single());
        S.roster = null;
        toast(t('saved'));
        location.hash = '#/admin/player/' + created.id;
      } else {
        await q(sb.from('players').update(row).eq('id', p.id));
        S.roster = null;
        toast(t('saved'));
        route();
      }
    })
  },
  field(t('full_name'), name), field(t('email'), email, t('email_hint')), field(t('phone'), phone),
  h('div', { class: 'inline-fields' }, field(t('division'), division), field(t('jersey'), jersey)),
  h('div', { class: 'field' }, h('span', { class: 'muted small', style: 'display:block;margin-bottom:6px' }, t('positions')),
    h('div', { style: 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px' }, posBoxes),
    extraPos.length ? h('div', { class: 'muted small', style: 'margin-top:6px' }, t('other_positions'), ': ', extraPos.join(', ')) : null),
  h('div', { class: 'inline-fields', style: 'margin-top:12px' }, field(t('fee_category'), feeCat), field(t('monthly_fee'), fee)),
  h('div', { class: 'inline-fields' }, field(t('status'), status), field(t('joined_on'), joined)),
  err, save);

  const out = h('div', null, backLink('#/admin/roster', t('roster')), h('h1', null, isNew ? t('add_player') : p.full_name));
  if (!isNew) {
    const link = location.origin + location.pathname;
    const msg = t('invite_message', { name: p.full_name.split(' ')[0], link, code: p.invite_code });
    out.appendChild(h('div', { class: 'card' },
      h('div', { class: 'row between' }, h('div', null, h('div', { class: 'muted small' }, t('invite_code')), h('div', { class: 'code', style: 'font-size:22px' }, p.invite_code)),
        p.auth_user_id ? chip(t('linked'), 'paid') : chip(t('not_linked'))),
      h('p', { class: 'small muted', style: 'margin:8px 0' }, p.auth_user_id ? t('linked_note') : (p.email ? t('invite_note_email') : t('invite_note_noemail'))),
      h('div', { class: 'btnrow' },
        h('button', { class: 'btn small', onclick: () => copyText(msg) }, t('copy_invite')),
        h('a', { class: 'btn small', href: waLink(p.phone, msg), target: '_blank', rel: 'noopener' }, t('send_whatsapp')),
        (() => {
          const b = h('button', { class: 'btn small danger' }, p.auth_user_id ? t('unlink_account') : t('new_code'));
          b.addEventListener('click', busy(b, async () => {
            if (!window.confirm(p.auth_user_id ? t('unlink_confirm') : t('new_code_confirm'))) return;
            const code = Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[x % 31]).join('');
            await q(sb.from('players').update({ auth_user_id: null, invite_code: code }).eq('id', p.id));
            S.roster = null;
            toast(t('saved'));
            route();
          }));
          return b;
        })())));
    // fees (owner): balance + one-tap marking per month
    const dues = await q(sb.from('dues').select('*').eq('player_id', p.id).order('month', { ascending: false }));
    const balCard = h('div');
    const paintBal = () => {
      const sum = duesSummary(dues);
      balCard.replaceChildren(h('div', { class: 'card ' + (sum.balance ? (sum.days >= CFG.blockAfterDays ? 'danger' : 'warn') : 'ok') }, h('div', { class: 'row between' },
        h('div', null, h('div', { class: 'muted small' }, sum.balance ? t('balance_due') : t('all_paid')), h('div', { class: 'big' }, money(sum.balance))),
        sum.balance ? h('div', { class: 'small muted', style: 'max-width:50%' }, t('oldest_unpaid', { month: fmtMonth(sum.oldest), days: sum.days })) : null)));
    };
    paintBal();
    out.appendChild(balCard);
    const months = Array.from(new Set([...nextMonths(1), ...recentMonths(6), ...dues.map((d) => String(d.month).slice(0, 10))])).sort().reverse();
    const dmap = Object.fromEntries(dues.map((d) => [String(d.month).slice(0, 10), d]));
    out.appendChild(h('h2', null, t('fees_by_month')));
    out.appendChild(h('p', { class: 'muted small' }, t('quick_mark_hint')));
    out.appendChild(h('div', { class: 'list' }, months.map((m) => feeEditor(p, m, dmap[m], {
      label: fmtMonth(m),
      onSaved: (saved) => {
        const i = dues.findIndex((d) => String(d.month).slice(0, 10) === m);
        if (i >= 0) dues[i] = saved; else dues.push(saved);
        paintBal();
      }
    }))));
    out.appendChild(h('h2', null, t('player_details')));
  }
  out.appendChild(form);
  return out;
}, { owner: true });

// ---------------- events
on('/admin/events', async () => {
  const since = new Date(Date.now() - 45 * 86400000).toISOString();
  const events = await q(sb.from('events').select('*').gte('starts_at', since).order('starts_at', { ascending: false }));
  const now = Date.now();
  const upcoming = events.filter((e) => new Date(e.starts_at).getTime() > now - 3 * 3600 * 1000).reverse();
  const past = events.filter((e) => new Date(e.starts_at).getTime() <= now - 3 * 3600 * 1000);
  const item = (e) => h('a', { class: 'item', href: '#/admin/event/' + e.id },
    h('div', { class: 'grow' }, h('div', { class: 'title ellipsis' }, e.title), h('div', { class: 'muted small' }, fmtDateTime(e.starts_at), ' · ', divisionLabel(e.division))),
    e.cancelled ? chip(t('cancelled'), 'cancelled') : chip(eventTypeLabel(e)), icon('chev', 'chev'));
  return h('div', null, backLink('#/admin', t('nav_team')),
    h('div', { class: 'row between' }, h('h1', null, t('events_attendance')), h('a', { class: 'btn small primary', href: '#/admin/event-edit/new' }, t('add_event'))),
    h('h2', null, t('upcoming')), upcoming.length ? h('div', { class: 'list' }, upcoming.map(item)) : h('div', { class: 'card muted' }, t('no_events')),
    h('h2', null, t('recent_past')), past.length ? h('div', { class: 'list' }, past.map(item)) : h('div', { class: 'card muted' }, t('none')));
}, { staff: true });

on('/admin/event-edit/(new|[0-9a-f-]+)', async (id) => {
  const isNew = id === 'new';
  const e = isNew ? { type: 'practice', division: 'B', location: 'Nile Courts, Bahr El Aazam' } : await q(sb.from('events').select('*').eq('id', id).single());
  const type = select(['practice', 'game', 'tryout', 'other'].map((x) => [x, t('type_' + x)]), e.type);
  const division = select([['A', t('div_x', { d: 'A' })], ['B', t('div_x', { d: 'B' })], ['all', t('div_all')]], e.division);
  const title = h('input', { type: 'text', value: e.title || '', placeholder: t('event_title_ph') });
  const starts = h('input', { type: 'datetime-local', value: isoToCairoInput(e.starts_at), required: true });
  const ends = h('input', { type: 'datetime-local', value: isoToCairoInput(e.ends_at) });
  const meet = h('input', { type: 'datetime-local', value: isoToCairoInput(e.meet_at) });
  const loc = h('input', { type: 'text', value: e.location || '' });
  const opp = h('input', { type: 'text', value: e.opponent || '' });
  const notes = h('textarea', null, e.notes || '');
  const lateAfter = h('input', { type: 'number', min: 0, max: 120, value: e.late_after_min != null ? e.late_after_min : 10 });
  const repeat = h('input', { type: 'number', min: 1, max: 12, value: 1 });
  const save = h('button', { class: 'btn primary block', type: 'submit' }, t('save'));
  const err = h('div', { class: 'formerr' });
  const form = h('form', {
    class: 'card',
    onsubmit: busy(save, async () => {
      err.textContent = '';
      if (!starts.value) { err.textContent = t('start_required'); return; }
      const base = {
        type: type.value, division: division.value,
        title: title.value.trim() || (t('type_' + type.value) + ' · ' + divisionLabel(division.value)),
        starts_at: cairoInputToISO(starts.value), ends_at: cairoInputToISO(ends.value), meet_at: cairoInputToISO(meet.value),
        location: loc.value.trim() || null, opponent: opp.value.trim() || null, notes: notes.value.trim() || null,
        late_after_min: Math.max(0, Math.min(120, Number.isFinite(parseInt(lateAfter.value, 10)) ? parseInt(lateAfter.value, 10) : 10))
      };
      if (isNew) {
        const n = Math.max(1, Math.min(12, parseInt(repeat.value, 10) || 1));
        const rows = [];
        for (let i = 0; i < n; i++) {
          const shift = (iso) => (iso ? new Date(new Date(iso).getTime() + i * 7 * 86400000).toISOString() : null);
          rows.push(Object.assign({}, base, { starts_at: shift(base.starts_at), ends_at: shift(base.ends_at), meet_at: shift(base.meet_at) }));
        }
        await q(sb.from('events').insert(rows));
        toast(t('saved'));
        location.hash = '#/admin/events';
      } else {
        await q(sb.from('events').update(base).eq('id', e.id));
        toast(t('saved'));
        location.hash = '#/admin/event/' + e.id;
      }
    })
  },
  h('div', { class: 'inline-fields' }, field(t('type'), type), field(t('division'), division)),
  field(t('title'), title, t('title_hint')),
  field(t('starts'), starts, t('cairo_time')), h('div', { class: 'inline-fields' }, field(t('ends'), ends), field(t('meet_time'), meet)),
  field(t('late_after'), lateAfter, t('late_after_hint')),
  field(t('location'), loc), field(t('opponent'), opp), field(t('notes'), notes),
  isNew ? field(t('repeat_weekly'), repeat, t('repeat_hint')) : null, err, save);
  return h('div', null, backLink(isNew ? '#/admin/events' : '#/admin/event/' + id, t('back')), h('h1', null, isNew ? t('add_event') : t('edit_event')), form);
}, { staff: true });

on('/admin/event/([0-9a-f-]+)', async (id) => {
  const [e, rsvps, att, ros] = await Promise.all([
    q(sb.from('events').select('*').eq('id', id).single()),
    q(sb.from('rsvps').select('*').eq('event_id', id)),
    q(sb.from('attendance').select('*').eq('event_id', id)),
    roster(true)
  ]);
  const players = ros.filter((p) => p.status === 'active' && (e.division === 'all' || p.division === e.division));
  const rmap = Object.fromEntries(rsvps.map((r) => [r.player_id, r]));
  const amap = Object.fromEntries(att.map((a) => [a.player_id, a.status]));
  const arrived = Object.fromEntries(att.filter((a) => a.checked_in_at).map((a) => [a.player_id, a.checked_in_at]));
  const out = h('div', null, backLink('#/admin/events', t('events_attendance')), h('h1', null, e.title));
  if (!e.cancelled && Date.now() <= checkinWindow(e).closes) {
    out.appendChild(h('a', { class: 'btn primary block', href: '#/admin/checkin/' + e.id, style: 'margin-bottom:12px' }, t('show_qr')));
  }
  out.appendChild(h('div', { class: 'card' }, h('div', null, fmtDateTime(e.starts_at), e.ends_at ? ' – ' + fmtTime(e.ends_at) : ''),
    h('div', { class: 'muted small' }, eventTypeLabel(e), ' · ', divisionLabel(e.division), e.location ? ' · ' + e.location : ''),
    e.cancelled ? h('div', { style: 'margin-top:6px' }, chip(t('cancelled'), 'cancelled')) : null,
    h('div', { class: 'btnrow', style: 'margin-top:10px' },
      h('a', { class: 'btn small', href: '#/admin/event-edit/' + e.id }, t('edit')),
      (() => {
        const b = h('button', { class: 'btn small' }, e.cancelled ? t('restore') : t('cancel_event'));
        b.addEventListener('click', busy(b, async () => {
          await q(sb.from('events').update({ cancelled: !e.cancelled }).eq('id', e.id));
          route();
        }));
        return b;
      })(),
      (() => {
        const b = h('button', { class: 'btn small danger' }, t('delete'));
        b.addEventListener('click', busy(b, async () => {
          if (!window.confirm(t('delete_event_confirm'))) return;
          await q(sb.from('events').delete().eq('id', e.id));
          location.hash = '#/admin/events';
        }));
        return b;
      })())));
  const c = (r) => players.filter((p) => rmap[p.id] && rmap[p.id].response === r).length;
  const noResp = players.filter((p) => !rmap[p.id]).length;
  out.appendChild(h('h2', null, t('rsvps')));
  out.appendChild(h('div', { class: 'row wrap', style: 'margin-bottom:10px' }, chip(t('rsvp_yes') + ' ' + c('yes'), 'yes'), chip(t('rsvp_maybe') + ' ' + c('maybe'), 'maybe'),
    chip(t('rsvp_no') + ' ' + c('no'), 'no'), chip(t('no_response') + ' ' + noResp)));
  if (e.type === 'game' && c('yes') < 6) out.appendChild(h('div', { class: 'card warn small' }, t('forfeit_warning')));

  out.appendChild(h('h2', null, t('attendance')));
  const sels = {};
  const tbl = h('div', { class: 'list' }, players.map((p) => {
    const r = rmap[p.id];
    const sel = select([['', '–'], ['present', t('st_present')], ['late', t('st_late')], ['absent', t('st_absent')], ['excused', t('st_excused')]], amap[p.id] || '', { style: 'width:auto;min-width:120px' });
    sels[p.id] = sel;
    return h('div', { class: 'item' }, h('div', { class: 'grow' }, h('div', { class: 'title ellipsis' }, p.full_name),
      h('div', { class: 'muted small' }, r ? t('rsvp_' + r.response) + (r.note ? ' · ' + r.note : '') : t('no_response'),
        arrived[p.id] ? h('span', { class: 'arrived' }, ' · ' + t('scanned_at', { time: fmtTime(arrived[p.id]) })) : null)), sel);
  }));
  const allPresent = h('button', { class: 'btn small', onclick: () => Object.entries(sels).forEach(([pid, s]) => { if (!s.value) s.value = (rmap[pid] && rmap[pid].response === 'no') ? 'absent' : 'present'; }) }, t('fill_from_rsvp'));
  const saveAtt = h('button', { class: 'btn primary block' }, t('save_attendance'));
  saveAtt.addEventListener('click', busy(saveAtt, async () => {
    const rows = Object.entries(sels).filter(([, s]) => s.value).map(([pid, s]) => ({ event_id: e.id, player_id: pid, status: s.value, recorded_at: new Date().toISOString() }));
    const cleared = Object.entries(sels).filter(([pid, s]) => !s.value && amap[pid]).map(([pid]) => pid);
    if (rows.length) await q(sb.from('attendance').upsert(rows, { onConflict: 'event_id,player_id' }));
    if (cleared.length) await q(sb.from('attendance').delete().eq('event_id', e.id).in('player_id', cleared));
    toast(t('attendance_saved', { n: rows.length }));
    route();
  }));
  add(out, [h('div', { style: 'margin-bottom:10px' }, allPresent), players.length ? tbl : h('div', { class: 'card muted' }, t('no_players_div')), saveAtt]);
  return out;
}, { staff: true });

// ---------------- QR check-in screen (shown on the coach's phone)
on('/admin/checkin/([0-9a-f-]+)', async (id) => {
  const tok = routeToken;
  const alive = () => tok === routeToken;
  const [e, ros] = await Promise.all([q(sb.from('events').select('*').eq('id', id).single()), roster(true)]);
  const players = ros.filter((p) => p.status === 'active' && (e.division === 'all' || p.division === e.division));
  const names = Object.fromEntries(ros.map((p) => [p.id, p.full_name]));

  const qrBox = h('div', { class: 'qr-box' });
  const codeEl = h('div', { class: 'qr-code' });
  const bar = h('div', { class: 'qr-bar' }, h('i'));
  const state = h('div', { class: 'muted small qr-state' });
  const count = h('div', { class: 'big' });
  const arrivals = h('div');
  const missing = h('div');
  const panel = h('div', { class: 'qr-panel' }, qrBox, codeEl, bar, h('p', { class: 'small', style: 'margin:10px 0 0;color:#333' }, t('qr_instructions')));

  let tokenTimer = null, pollTimer = null, wake = null, lastCode = null;
  async function keepAwake() {
    try { if (navigator.wakeLock && document.visibilityState === 'visible') wake = await navigator.wakeLock.request('screen'); } catch (x) { /* not supported */ }
  }
  function stop() {
    clearTimeout(tokenTimer); clearInterval(pollTimer);
    try { if (wake) wake.release(); } catch (x) { /* ignore */ }
    document.removeEventListener('visibilitychange', onVis);
  }
  function onVis() { if (!alive()) return stop(); if (document.visibilityState === 'visible') { keepAwake(); refreshToken(); poll(); } }

  async function refreshToken() {
    clearTimeout(tokenTimer);
    if (!alive()) return stop();
    let next = 5;
    try {
      const r = await q(sb.rpc('checkin_token', { p_event: id }));
      if (!alive()) return stop();
      state.textContent = '';
      if (r.cancelled) {
        qrBox.replaceChildren(h('div', { class: 'qr-closed' }, t('cancelled')));
        codeEl.textContent = ''; bar.style.visibility = 'hidden'; next = 60;
      } else if (!r.open) {
        const opensMs = new Date(r.opens_at).getTime();
        qrBox.replaceChildren(h('div', { class: 'qr-closed' }, Date.now() < opensMs
          ? t('checkin_opens_at', { time: fmtDateTime(r.opens_at) }) : t('checkin_closed_now')));
        codeEl.textContent = ''; bar.style.visibility = 'hidden';
        next = Date.now() < opensMs ? Math.min(60, Math.max(5, (opensMs - Date.now()) / 1000 + 1)) : 300;
      } else {
        if (r.code !== lastCode) {
          lastCode = r.code;
          qrBox.replaceChildren(qrSvg(checkinUrl(r.code)));
          codeEl.textContent = spacedCode(r.code);
        }
        bar.style.visibility = '';
        const secs = Math.max(1, Number(r.refresh_in) || 30);
        const fill = bar.firstChild;
        fill.style.transition = 'none';
        fill.style.width = (100 * secs / 30) + '%';
        void fill.offsetWidth;
        fill.style.transition = 'width ' + secs + 's linear';
        fill.style.width = '0%';
        next = secs + 0.3;
      }
    } catch (x) {
      if (!alive()) return stop();
      state.textContent = t('checkin_reconnecting');
      next = 5;
    }
    tokenTimer = setTimeout(refreshToken, next * 1000);
  }

  async function poll() {
    if (!alive()) return stop();
    try {
      const rows = await q(sb.from('attendance').select('player_id,status,checked_in_at').eq('event_id', id));
      if (!alive()) return stop();
      const scanned = rows.filter((r) => r.checked_in_at).sort((a, b) => b.checked_in_at.localeCompare(a.checked_in_at));
      const here = new Set(rows.filter((r) => r.status === 'present' || r.status === 'late').map((r) => r.player_id));
      count.textContent = t('here_count', { n: here.size, total: players.length });
      arrivals.replaceChildren(scanned.length
        ? h('div', { class: 'list' }, scanned.map((r) => h('div', { class: 'item' },
          h('div', { class: 'grow' }, h('div', { class: 'title ellipsis' }, names[r.player_id] || '?')),
          h('span', { class: 'muted small' }, fmtTime(r.checked_in_at)), statusChip(r.status))))
        : h('div', { class: 'card muted' }, t('no_scans_yet')));
      const notYet = players.filter((p) => !rows.some((r) => r.player_id === p.id));
      missing.replaceChildren(notYet.length
        ? h('details', { class: 'card' }, h('summary', { class: 'small', style: 'cursor:pointer' }, t('not_yet', { n: notYet.length })),
          h('p', { class: 'small muted', style: 'margin:8px 0 0' }, notYet.map((p) => p.full_name).join(' · ')))
        : null);
    } catch (x) { /* keep the last list; the next poll retries */ }
  }

  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('hashchange', function once() { window.removeEventListener('hashchange', once); stop(); });
  keepAwake();
  refreshToken();
  poll();
  pollTimer = setInterval(poll, 5000);

  return h('div', { class: 'qr-screen' }, backLink('#/admin/event/' + id, e.title),
    h('h1', { style: 'margin-bottom:4px' }, t('checkin_title')),
    h('div', { class: 'muted small', style: 'margin-bottom:12px' }, fmtDateTime(e.starts_at), ' · ', divisionLabel(e.division),
      ' · ', t('late_after_short', { n: e.late_after_min != null ? e.late_after_min : 10 })),
    panel, state,
    h('h2', null, t('arrivals')), count, h('div', { style: 'height:10px' }), arrivals, missing,
    h('a', { class: 'btn block', href: '#/admin/event/' + id }, t('fix_attendance')));
}, { staff: true });

// ---------------- announcements
on('/admin/announcements', async () => {
  const anns = await q(sb.from('announcements').select('*').order('created_at', { ascending: false }).limit(50));
  const title = h('input', { type: 'text', required: true, maxlength: 120 });
  const body = h('textarea', { required: true });
  const division = select([['all', t('div_all')], ['A', t('div_x', { d: 'A' })], ['B', t('div_x', { d: 'B' })]], 'all');
  const pinned = h('input', { type: 'checkbox' });
  const post = h('button', { class: 'btn primary block', type: 'submit' }, t('post'));
  const form = h('form', {
    class: 'card',
    onsubmit: busy(post, async () => {
      if (!title.value.trim() || !body.value.trim()) return;
      await q(sb.from('announcements').insert({ title: title.value.trim(), body: body.value.trim(), division: division.value, pinned: pinned.checked, created_by: S.user.id }));
      toast(t('posted'));
      route();
    })
  }, field(t('title'), title), field(t('message'), body), field(t('audience'), division),
  h('label', { class: 'check' }, pinned, t('pin_top')), post);
  const list = h('div', null, anns.map((a) => {
    const card = announcementCard(a);
    const actions = h('div', { class: 'btnrow', style: 'margin-top:10px' });
    const pin = h('button', { class: 'btn small' }, a.pinned ? t('unpin') : t('pin'));
    pin.addEventListener('click', busy(pin, async () => { await q(sb.from('announcements').update({ pinned: !a.pinned }).eq('id', a.id)); route(); }));
    const del = h('button', { class: 'btn small danger' }, t('delete'));
    del.addEventListener('click', busy(del, async () => { if (!window.confirm(t('delete_confirm'))) return; await q(sb.from('announcements').delete().eq('id', a.id)); route(); }));
    add(actions, [pin, del]);
    card.appendChild(actions);
    return card;
  }));
  return h('div', null, backLink('#/admin', t('nav_team')), h('h1', null, t('announcements')), form, h('h2', null, t('posted_list')),
    anns.length ? list : h('div', { class: 'card muted' }, t('no_announcements')));
}, { staff: true });

// ---------------- playbook admin
on('/admin/plays', async () => {
  const plays = await q(sb.from('plays').select('id,name,side,division,formation,published,install_week').order('side').order('name'));
  return h('div', null, backLink('#/admin', t('nav_team')),
    h('div', { class: 'row between' }, h('h1', null, t('nav_playbook')), h('a', { class: 'btn small primary', href: '#/admin/play/new' }, t('add_play'))),
    plays.length ? h('div', { class: 'list' }, plays.map((p) => h('a', { class: 'item', href: '#/admin/play/' + p.id },
      h('div', { class: 'grow' }, h('div', { class: 'title' }, p.name), h('div', { class: 'muted small' }, [t('side_' + p.side), p.formation, divisionLabel(p.division)].filter(Boolean).join(' · '))),
      p.published ? chip(t('published'), 'paid') : chip(t('draft')), icon('chev', 'chev')))) : h('div', { class: 'card muted' }, t('no_plays_admin')));
}, { staff: true });

on('/admin/play/(new|[0-9a-f-]+)', async (id) => {
  const isNew = id === 'new';
  const p = isNew ? { id: crypto.randomUUID(), side: 'offense', division: 'all', assignments: {}, tags: [], published: false }
    : await q(sb.from('plays').select('*').eq('id', id).single());
  const name = h('input', { type: 'text', value: p.name || '', required: true });
  const side = select(['offense', 'defense', 'special'].map((s) => [s, t('side_' + s)]), p.side);
  const division = select([['all', t('div_all')], ['A', t('div_x', { d: 'A' })], ['B', t('div_x', { d: 'B' })]], p.division);
  const formation = h('input', { type: 'text', value: p.formation || '', placeholder: 'Trips Right' });
  const desc = h('textarea', null, p.description || '');
  const assign = h('textarea', { style: 'min-height:150px;font-family:ui-monospace,monospace', placeholder: 'QB: 3-step drop, read X then C\nWR: Go route\nC: 5-yard hitch' },
    Object.entries(p.assignments || {}).map(([k, v]) => k + ': ' + v).join('\n'));
  const tags = h('input', { type: 'text', value: (p.tags || []).join(', '), placeholder: 'red zone, 3rd down' });
  const install = h('input', { type: 'date', value: p.install_week || '' });
  const published = h('input', { type: 'checkbox', checked: p.published });
  const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,application/pdf' });
  const curUrl = p.diagram_path ? await signedUrl('playbook', p.diagram_path) : null;
  const save = h('button', { class: 'btn primary block', type: 'submit' }, t('save'));
  const err = h('div', { class: 'formerr' });
  const form = h('form', {
    class: 'card',
    onsubmit: busy(save, async () => {
      err.textContent = '';
      const a = {};
      for (const line of assign.value.split('\n')) {
        const i = line.indexOf(':');
        if (i > 0) { const k = line.slice(0, i).trim(); const v = line.slice(i + 1).trim(); if (k && v) a[k] = v; }
      }
      const row = {
        name: name.value.trim(), side: side.value, division: division.value, formation: formation.value.trim() || null,
        description: desc.value.trim() || null, assignments: a, tags: tags.value.split(',').map((s) => s.trim()).filter(Boolean),
        install_week: install.value || null, published: published.checked
      };
      if (!row.name) { err.textContent = t('name_required'); return; }
      const f = file.files[0];
      if (f) row.diagram_path = await upload('playbook', `plays/${p.id}/${Date.now()}-${safeFileName(f.name)}`, f, 10);
      if (isNew) await q(sb.from('plays').insert(Object.assign({ id: p.id }, row)));
      else await q(sb.from('plays').update(row).eq('id', p.id));
      toast(t('saved'));
      location.hash = '#/play/' + p.id;
    })
  },
  field(t('play_name'), name), h('div', { class: 'inline-fields' }, field(t('side'), side), field(t('division'), division)),
  field(t('formation'), formation), field(t('description'), desc),
  field(t('assignments'), assign, t('assign_hint')), field(t('tags'), tags),
  field(t('diagram'), file, curUrl ? t('diagram_replace') : t('diagram_hint')),
  curUrl && !/\.pdf$/i.test(p.diagram_path) ? h('img', { class: 'diagram', src: curUrl, alt: '', style: 'margin-bottom:12px;max-height:220px;object-fit:contain' }) : null,
  field(t('install_week'), install, t('install_hint')),
  h('label', { class: 'check' }, published, t('publish_to_players')), err, save);
  const out = h('div', null, backLink('#/admin/plays', t('nav_playbook')), h('h1', null, isNew ? t('add_play') : t('edit_play')), form);
  if (!isNew) {
    const del = h('button', { class: 'btn danger' }, t('delete_play'));
    del.addEventListener('click', busy(del, async () => {
      if (!window.confirm(t('delete_confirm'))) return;
      await q(sb.from('plays').delete().eq('id', p.id));
      location.hash = '#/admin/plays';
    }));
    out.appendChild(del);
  }
  return out;
}, { staff: true });

// ---------------- quizzes admin
on('/admin/quizzes', async () => {
  const [quizzes, attempts] = await Promise.all([
    q(sb.from('quizzes').select('*').order('created_at', { ascending: false })),
    q(sb.from('quiz_attempts').select('quiz_id,player_id'))
  ]);
  const takers = {};
  attempts.forEach((a) => { (takers[a.quiz_id] = takers[a.quiz_id] || new Set()).add(a.player_id); });
  return h('div', null, backLink('#/admin', t('nav_team')),
    h('div', { class: 'row between' }, h('h1', null, t('nav_quizzes')), h('a', { class: 'btn small primary', href: '#/admin/quiz/new' }, t('add_quiz'))),
    quizzes.length ? h('div', { class: 'list' }, quizzes.map((z) => h('a', { class: 'item', href: '#/admin/quiz/' + z.id },
      h('div', { class: 'grow' }, h('div', { class: 'title' }, z.title), h('div', { class: 'muted small' }, t('cat_' + z.category), ' · ', divisionLabel(z.division), ' · ', t('n_done', { n: takers[z.id] ? takers[z.id].size : 0 }))),
      z.published ? chip(t('published'), 'paid') : chip(t('draft')), icon('chev', 'chev')))) : h('div', { class: 'card muted' }, t('no_quizzes_admin')));
}, { staff: true });

on('/admin/quiz/(new|[0-9a-f-]+)', async (id) => {
  const isNew = id === 'new';
  const z = isNew ? { category: 'playbook', division: 'all', published: false } : await q(sb.from('quizzes').select('*').eq('id', id).single());
  const title = h('input', { type: 'text', value: z.title || '', required: true });
  const desc = h('input', { type: 'text', value: z.description || '' });
  const cat = select(['playbook', 'rules', 'other'].map((c) => [c, t('cat_' + c)]), z.category);
  const division = select([['all', t('div_all')], ['A', t('div_x', { d: 'A' })], ['B', t('div_x', { d: 'B' })]], z.division);
  const due = h('input', { type: 'date', value: z.due_at ? isoToCairoInput(z.due_at).slice(0, 10) : '' });
  const published = h('input', { type: 'checkbox', checked: z.published });
  const save = h('button', { class: 'btn primary block', type: 'submit' }, isNew ? t('create_quiz') : t('save'));
  const form = h('form', {
    class: 'card',
    onsubmit: busy(save, async () => {
      const row = { title: title.value.trim(), description: desc.value.trim() || null, category: cat.value, division: division.value,
        due_at: due.value ? cairoInputToISO(due.value + 'T23:59') : null, published: published.checked };
      if (!row.title) return;
      if (isNew) {
        const c = await q(sb.from('quizzes').insert(row).select('id').single());
        toast(t('saved'));
        location.hash = '#/admin/quiz/' + c.id;
      } else {
        await q(sb.from('quizzes').update(row).eq('id', z.id));
        toast(t('saved'));
        route();
      }
    })
  }, field(t('title'), title), field(t('description'), desc),
  h('div', { class: 'inline-fields' }, field(t('category'), cat), field(t('division'), division)),
  field(t('due_date'), due), h('label', { class: 'check' }, published, t('publish_to_players')), save);
  const out = h('div', null, backLink('#/admin/quizzes', t('nav_quizzes')), h('h1', null, isNew ? t('add_quiz') : z.title), form);
  if (isNew) return out;

  // questions
  const [qs, keys, attempts, ros] = await Promise.all([
    q(sb.from('quiz_questions').select('*').eq('quiz_id', z.id).order('sort_order').order('id')),
    q(sb.from('quiz_answer_keys').select('*')),
    q(sb.from('quiz_attempts').select('*').eq('quiz_id', z.id).order('submitted_at', { ascending: false })),
    roster()
  ]);
  const kmap = Object.fromEntries(keys.map((k) => [k.question_id, k]));
  out.appendChild(h('h2', null, t('questions_n', { n: qs.length })));
  qs.forEach((qq, i) => {
    const k = kmap[qq.id];
    const del = h('button', { class: 'btn small danger' }, t('delete'));
    del.addEventListener('click', busy(del, async () => { if (!window.confirm(t('delete_confirm'))) return; await q(sb.from('quiz_questions').delete().eq('id', qq.id)); route(); }));
    out.appendChild(h('div', { class: 'card' }, h('div', { class: 'muted small' }, '#' + (i + 1)), h('h3', null, qq.prompt),
      h('ol', { style: 'margin:6px 0;padding-inline-start:22px' }, (qq.options || []).map((o, j) => h('li', { style: k && k.correct_index === j ? 'color:var(--green);font-weight:700' : '' }, String(o)))),
      k && k.explanation ? h('div', { class: 'small muted' }, k.explanation) : null,
      !k ? h('div', { class: 'small', style: 'color:var(--red)' }, t('no_answer_set')) : null, h('div', { style: 'margin-top:8px' }, del)));
  });
  const prompt = h('textarea', { required: true, style: 'min-height:60px', placeholder: t('prompt_ph') });
  const opts = h('textarea', { required: true, placeholder: 'Go\nSlant\nOut\nHitch' });
  const correct = h('input', { type: 'number', min: 1, max: 6, value: 1 });
  const expl = h('input', { type: 'text', placeholder: t('optional') });
  const img = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp' });
  const addBtn = h('button', { class: 'btn primary block', type: 'submit' }, t('add_question'));
  const qerr = h('div', { class: 'formerr' });
  out.appendChild(h('h2', null, t('add_question')));
  out.appendChild(h('form', {
    class: 'card',
    onsubmit: busy(addBtn, async () => {
      qerr.textContent = '';
      const options = opts.value.split('\n').map((s) => s.trim()).filter(Boolean);
      const ci = parseInt(correct.value, 10) - 1;
      if (options.length < 2) { qerr.textContent = t('need_two_options'); return; }
      if (!(ci >= 0 && ci < options.length)) { qerr.textContent = t('correct_out_of_range'); return; }
      const qid = crypto.randomUUID();
      let image_path = null;
      if (img.files[0]) image_path = await upload('playbook', `quizzes/${z.id}/${Date.now()}-${safeFileName(img.files[0].name)}`, img.files[0], 10);
      await q(sb.from('quiz_questions').insert({ id: qid, quiz_id: z.id, prompt: prompt.value.trim(), options, sort_order: qs.length, image_path }));
      await q(sb.from('quiz_answer_keys').insert({ question_id: qid, correct_index: ci, explanation: expl.value.trim() || null }));
      toast(t('saved'));
      route();
    })
  }, field(t('question'), prompt), field(t('options_one_per_line'), opts),
  h('div', { class: 'inline-fields' }, field(t('correct_option_no'), correct), field(t('image'), img)),
  field(t('explanation'), expl, t('explanation_hint')), qerr, addBtn));

  // results
  const names = Object.fromEntries(ros.map((p) => [p.id, p.full_name]));
  const best = {};
  attempts.forEach((a) => { if (!best[a.player_id] || a.score > best[a.player_id].score) best[a.player_id] = a; });
  const eligible = ros.filter((p) => p.status === 'active' && (z.division === 'all' || p.division === z.division));
  const notDone = eligible.filter((p) => !best[p.id]);
  out.appendChild(h('h2', null, t('results')));
  out.appendChild(h('div', { class: 'list' }, Object.values(best).sort((a, b) => b.score - a.score).map((a) => h('div', { class: 'item' },
    h('div', { class: 'grow' }, h('div', { class: 'title' }, names[a.player_id] || '?'), h('div', { class: 'muted small' }, fmtDay(a.submitted_at))),
    chip(a.score + '/' + a.total, a.score === a.total ? 'paid' : 'partial')))));
  if (!Object.keys(best).length) out.appendChild(h('div', { class: 'card muted' }, t('no_attempts')));
  if (notDone.length) out.appendChild(h('div', { class: 'card warn small' }, h('strong', null, t('not_done_yet', { n: notDone.length })), ' ', notDone.map((p) => p.full_name).join(', ')));
  const delQ = h('button', { class: 'btn danger', style: 'margin-top:12px' }, t('delete_quiz'));
  delQ.addEventListener('click', busy(delQ, async () => { if (!window.confirm(t('delete_confirm'))) return; await q(sb.from('quizzes').delete().eq('id', z.id)); location.hash = '#/admin/quizzes'; }));
  out.appendChild(delQ);
  return out;
}, { staff: true });

// ---------------- payments admin (owner)
on('/admin/payments', async () => {
  const [subs, players, allDues] = await Promise.all([
    q(sb.from('payment_submissions').select('*').eq('status', 'pending').order('submitted_at')),
    q(sb.from('players').select('id,full_name,division,monthly_fee,status').order('full_name')),
    q(sb.from('dues').select('*'))
  ]);
  const pname = Object.fromEntries(players.map((p) => [p.id, p]));
  const out = h('div', null, backLink('#/admin', t('nav_team')), h('h1', null, t('nav_payments')));

  // pending submissions
  out.appendChild(h('h2', null, t('to_confirm', { n: subs.length })));
  if (!subs.length) out.appendChild(h('div', { class: 'card muted' }, t('nothing_pending')));
  for (const s of subs) {
    const url = s.receipt_path ? await signedUrl('receipts', s.receipt_path) : null;
    const note = h('input', { type: 'text', placeholder: t('note_to_player') });
    const ok = h('button', { class: 'btn primary small' }, t('confirm'));
    const no = h('button', { class: 'btn danger small' }, t('reject'));
    ok.addEventListener('click', busy(ok, async () => { await q(sb.rpc('review_payment', { p_submission: s.id, p_approve: true, p_note: note.value.trim() || null })); toast(t('payment_confirmed')); route(); }));
    no.addEventListener('click', busy(no, async () => {
      if (!note.value.trim() && !window.confirm(t('reject_no_note'))) return;
      await q(sb.rpc('review_payment', { p_submission: s.id, p_approve: false, p_note: note.value.trim() || null })); toast(t('payment_rejected')); route();
    }));
    out.appendChild(h('div', { class: 'card' },
      h('div', { class: 'row between' }, h('div', null, h('h3', null, (pname[s.player_id] || {}).full_name || '?'),
        h('div', { class: 'muted small' }, fmtMonth(s.month), ' · ', s.method === 'cash' ? t('cash') : 'InstaPay', ' · ', fmtDay(s.submitted_at))),
      h('div', { class: 'big', style: 'font-size:22px' }, money(s.amount))),
      s.player_note ? h('p', { class: 'small', style: 'margin:6px 0' }, '“', s.player_note, '”') : null,
      url ? (/\.(pdf|heic)$/i.test(s.receipt_path) ? h('a', { class: 'btn small', href: url, target: '_blank', rel: 'noopener' }, t('open_receipt'))
        : h('a', { href: url, target: '_blank', rel: 'noopener' }, h('img', { class: 'diagram', src: url, alt: t('receipt'), style: 'max-height:260px;object-fit:contain;margin:8px 0' })))
        : h('div', { class: 'muted small', style: 'margin:6px 0' }, t('no_receipt')),
      h('div', { style: 'margin-top:8px' }, note), h('div', { class: 'btnrow', style: 'margin-top:8px' }, ok, no)));
  }

  // monthly fees grid
  let month = store.get('dues_month', currentMonth());
  const monthSel = select(Array.from(new Set([...nextMonths(1), ...recentMonths(8)])).sort().reverse().map((m) => [m, fmtMonth(m)]), month);
  const grid = h('div');
  const gridSearch = h('input', { type: 'text', placeholder: t('search_name') });
  let gridDiv = 'all';
  const gridFilters = h('div', { class: 'filters' });
  function paintGrid() {
    const dues = allDues.filter((d) => String(d.month).slice(0, 10) === month);
    const dmap = Object.fromEntries(dues.map((d) => [d.player_id, d]));
    const sq = gridSearch.value.trim().toLowerCase();
    const shown = players.filter((p) => (p.status === 'active' || dmap[p.id]) && (gridDiv === 'all' || p.division === gridDiv) && (!sq || p.full_name.toLowerCase().includes(sq)));
    const missing = players.filter((p) => !dmap[p.id] && p.status === 'active');
    gridFilters.replaceChildren(...['all', 'A', 'B'].map((d) => h('button', { class: gridDiv === d ? 'on' : '', onclick: () => { gridDiv = d; paintGrid(); } }, d === 'all' ? t('div_all') : t('div_x', { d }))));
    const gen = h('button', { class: 'btn small' }, t('create_month_fees', { n: missing.length }));
    gen.disabled = !missing.length;
    gen.addEventListener('click', busy(gen, async () => {
      if (!window.confirm(t('create_month_confirm', { n: missing.length, month: fmtMonth(month) }))) return;
      const rows = missing.map((p) => ({ player_id: p.id, month, amount_due: p.monthly_fee, amount_paid: 0, status: p.monthly_fee === 0 ? 'exempt' : 'owed' }));
      await q(sb.from('dues').insert(rows));
      toast(t('saved'));
      route();
    }));
    const done = dues.filter((d) => d.status === 'paid').length;
    grid.replaceChildren(
      h('div', { class: 'row wrap', style: 'margin-bottom:10px;justify-content:space-between' },
        h('span', { class: 'small' }, t('month_progress', { paid: done, total: players.filter((p) => p.status === 'active').length })), gen),
      gridFilters,
      h('div', { class: 'list' }, shown.length ? shown.map((p) => feeEditor(p, month, dmap[p.id], {
        sub: t('div_x', { d: p.division }) + ' · ' + money(p.monthly_fee),
        onSaved: (saved) => {
          const i = allDues.findIndex((x) => x.player_id === p.id && String(x.month).slice(0, 10) === month);
          if (i >= 0) allDues[i] = saved; else allDues.push(saved);
          paintOwing();
        }
      })) : h('div', { class: 'empty' }, t('no_results'))),
      h('p', { class: 'muted small' }, t('month_fees_hint')));
  }
  gridSearch.addEventListener('input', paintGrid);
  monthSel.addEventListener('change', () => { month = monthSel.value; store.set('dues_month', month); paintGrid(); });
  paintGrid();
  out.appendChild(h('h2', null, t('monthly_fees')));
  out.appendChild(h('p', { class: 'muted small' }, t('quick_mark_hint')));
  out.appendChild(h('div', { class: 'inline-fields' }, field(t('month'), monthSel), field(t('search_name'), gridSearch)));
  out.appendChild(grid);
  // outstanding by player
  const owingBox = h('div');
  function paintOwing() {
  const byPlayer = {};
  allDues.forEach((d) => {
    if ((d.status === 'owed' || d.status === 'partial') && d.amount_due > d.amount_paid) {
      const b = byPlayer[d.player_id] = byPlayer[d.player_id] || { owed: 0, oldest: d.month };
      b.owed += d.amount_due - d.amount_paid;
      if (d.month < b.oldest) b.oldest = d.month;
    }
  });
  const owing = Object.entries(byPlayer).map(([pid, b]) => Object.assign({ pid, days: daysBetween(b.oldest, cairoToday()) }, b)).sort((a, b) => b.days - a.days);
  owingBox.replaceChildren(h('h2', null, t('outstanding_by_player', { total: money(owing.reduce((s, x) => s + x.owed, 0)) })),
    owing.length ? h('div', { class: 'list' }, owing.map((o) => h('a', { class: 'item', href: '#/admin/player/' + o.pid },
    h('div', { class: 'grow' }, h('div', { class: 'title' }, (pname[o.pid] || {}).full_name || '?'),
      h('div', { class: 'muted small' }, t('since_month', { month: fmtMonth(o.oldest), days: o.days }))),
    o.days >= CFG.blockAfterDays ? chip(t('blocked'), 'owed') : (o.days >= 31 ? chip(t('talk_to_them'), 'partial') : null),
    h('strong', null, money(o.owed))))) : h('div', { class: 'card ok' }, t('nobody_owes')));
  }
  paintOwing();

  out.appendChild(owingBox);
  return out;
}, { owner: true });

// ---------------------------------------------------------------- boot
async function boot() {
  applyLang();
  try {
    await loadIdentity();
    if (S.player && S.player.photo_path) S.avatarUrl = await signedUrl('avatars', S.player.photo_path);
  } catch (e) {
    console.error(e);
    app.replaceChildren(h('div', { class: 'auth' }, h('div', { class: 'card danger' }, h('h3', null, t('error_title')), h('p', null, errMsg(e)),
      h('button', { class: 'btn', onclick: boot }, t('retry')))));
    return;
  }
  route();
}
if (!CFG.testToken) {
  sb.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') { S.user = null; route(); }
  });
}
boot();
})();
