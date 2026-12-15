// RivalUp — Twin Islands v3 Full-Stack PWA Frontend (Zero external dependencies)
import {
  avatarCharacterSvg,
  seasonParticlesSvg,
  duoBridgeAndSharedSvg,
  personalIslandZoomSvg,
  transportBadgeSvg,
  runSeasonalMiniGame,
} from './world_art.js?v=3.5';

const DOW = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const HABIT_EMOJIS = ['🏋️', '👟', '📚', '📵', '📖', '🥗', '🧘', '💧', '🏃', '🎸', '✍️', '🧠', '🚴', '☀️'];
const HABIT_ACCENTS = ['#FF5E7A', '#3FB8FF', '#FFB547', '#8C6CFF', '#B15CFF', '#3DCB7A', '#F97316', '#0EA5E9'];

const TIME_THEMES = {
  dawn:   { id: 'dawn',   label: 'Dawn',   icon: '🌅', top: '#FFD9E8', mid: '#FFEBDD', dark: false, sun: { x: 200, y: 220, r: 20, c: '#FFE27A' }, moon: null, birds: true, fireflies: false },
  day:    { id: 'day',    label: 'Day',    icon: '☀️', top: '#CFE3FF', mid: '#E1F1FF', dark: false, sun: { x: 200, y: 196, r: 20, c: '#FFE066' }, moon: null, birds: true, fireflies: false },
  sunset: { id: 'sunset', label: 'Sunset', icon: '🌇', top: '#E2D1FF', mid: '#FFDCC8', dark: false, sun: { x: 200, y: 222, r: 22, c: '#FFD25A' }, moon: null, birds: true, fireflies: true },
  night:  { id: 'night',  label: 'Night',  icon: '🌙', top: '#1C2453', mid: '#39407E', dark: true,  sun: null, moon: { x: 210, y: 192, r: 19, c: '#FFF3B0' }, birds: false, fireflies: true },
};

const ISLE_L = { cx: 88, ty: 332 };
const ISLE_R = { cx: 312, ty: 320 };

function safeGet(key, fallback = null) {
  try { return window.localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
function safeSet(key, val) {
  try { window.localStorage.setItem(key, val); } catch {}
}
function safeRemove(key) {
  try { window.localStorage.removeItem(key); } catch {}
}

const storedLock = safeGet('rivalup_player_locked', null);
const initialPaired = (storedLock === 'p1' || storedLock === 'p2') ? storedLock : null;

const ui = {
  tab: 'island',
  lastTab: null,
  pairedPlayer: initialPaired,
  activePlayer: initialPaired || 'p1',
  dayMode: 'today',
  timeMode: 'auto',
  soundOn: safeGet('rivalup_sound', '1') !== '0',
  mapWeek: null,
  calMonth: null,
  calView: 'bars', // 'bars' | 'solo'
  soloPlayer: initialPaired || 'p1',
  studioTab: 'avatar', // 'avatar' | 'decor' | 'titles' | 'colors' | 'recolor'
  showMath: false,
  roccoIdx: 0,
  roccoOverride: null,
  bubble: null,
  gain: null,
  islandZoom: 1.08,
  islandPanX: 0,
  islandPanY: 0,
  selectedSharedDecor: null,
};

let serverState = null;

function getSeason() {
  return serverState?.autoSeason || {
    id: 'spring_bloom', label: 'Spring Bloom', emoji: '🌸', dark: false,
    skyTop: '#CBE6FF', skyMid: '#FFE6F0', grass: '#9FD994', grassHi: '#C1EAB7',
    lip: '#84C67D', canopy: '#74C27D', canopyHi: '#9EE0A5', water: '#7CCDF5',
    accent: '#F472B6', flowers: ['#F472B6', '#FBD98C', '#C4B5FD'], particleType: 'petals',
    journeyBg: 'linear-gradient(180deg,#CBE6FF,#FFE6F0,#EAF9E7)', journeyTerrain: ['Cliffs', 'Cove', 'Ridge'],
  };
}

// Check URL pairing (?player=p1|p2&invite=...) and lock this device
try {
  const params = new URLSearchParams(location.search);
  const p = params.get('player');
  if (p === 'p1' || p === 'p2') {
    ui.pairedPlayer = p;
    ui.activePlayer = p;
    ui.soloPlayer = p;
    safeSet('rivalup_player_locked', p);
    safeSet('rivalup_player', p);
    if (window.history?.replaceState) {
      window.history.replaceState({}, '', location.pathname);
    }
  }
} catch {}

// ---------- Utilities ----------
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function hexRgba(hex, a) {
  const c = (hex || '#3B82F6').replace('#', '');
  return `rgba(${parseInt(c.slice(0, 2), 16)},${parseInt(c.slice(2, 4), 16)},${parseInt(c.slice(4, 6), 16)},${a})`;
}
function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}
function fmtDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function addDays(s, n) {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return fmtDate(d);
}
function weekStartOf(s) {
  const d = parseDate(s);
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  return fmtDate(d);
}
function weekDates(ws) {
  return Array.from({ length: 7 }, (_, i) => addDays(ws, i));
}
function shortDate(s) {
  return parseDate(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
function timeAgo(iso) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.round(hrs / 24)}d`;
}
function autoTimeId() {
  const h = new Date().getHours();
  if (h >= 5 && h < 8) return 'dawn';
  if (h >= 8 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'sunset';
  return 'night';
}
const getTheme = () => TIME_THEMES[ui.timeMode === 'auto' ? autoTimeId() : ui.timeMode] || TIME_THEMES.day;
if (ui.activePlayer !== 'p1' && ui.activePlayer !== 'p2') ui.activePlayer = 'p1';
const getPlayer = (id) => serverState.players.find((p) => p.id === id) || serverState.players[0];
const otherId = (id = ui.activePlayer) => (id === 'p1' ? 'p2' : 'p1');
const selectedDate = () => (ui.dayMode === 'today' ? serverState.todayStr : serverState.yesterdayStr);
const isDateEditable = () => (ui.dayMode === 'today' ? serverState.editability.today.editable : serverState.editability.yesterday.editable);
const playerPaint = (p) => p.colorGradient || p.color;

// Every habit is worth difficulty x 7 per week. Weekly habits (50/50 model): half is spread across
// sessions (rounded to 0.5), the other half is a bonus paid on the session that hits the target.
const habitWeekTotal = (difficulty) => Number(difficulty || 1) * 7;
const roundHalf = (v) => Math.round(v * 2) / 2;
const isCumulativeWeekly = (h) => Boolean(h && h.cadence === 'weekly' && h.kind === 'numeric' && Math.max(1, Number(h.target_count || 1)) === 1);
const ddStakes = (difficulty) => ({ win: Number(difficulty || 1) * 4, loss: -Number(difficulty || 1) * 2 });

function weeklyNumericTotal(habitId, playerId) {
  const dates = new Set(serverState?.weekDates || []);
  return (serverState?.checkins || [])
    .filter((c) => c.habit_id === habitId && c.player_id === playerId && (c.status === 'progress' || c.status === 'completed') && dates.has(c.date_str))
    .reduce((sum, c) => sum + Math.max(0, Number(c.numeric_value || 0)), 0);
}

function isWeeklyHabitDone(h, playerId) {
  if (isCumulativeWeekly(h)) {
    return weeklyNumericTotal(h.id, playerId) >= Math.max(1, Number(h.target_value || 1));
  }
  const target = Math.max(1, Number(h.target_count || 1));
  const dates = new Set(serverState?.weekDates || []);
  const cnt = (serverState?.checkins || []).filter(
    (c) => c.habit_id === h.id && c.player_id === playerId && dates.has(c.date_str) && c.status === 'completed'
  ).length;
  return cnt >= target;
}

function weeklySessionPts(difficulty, targetCount, sessionNumber) {
  const total = habitWeekTotal(difficulty);
  const target = Math.max(1, Number(targetCount || 1));
  if (sessionNumber < 1 || sessionNumber > target) return 0;
  const pool = total / 2;
  let per = roundHalf(pool / target);
  if (per * (target - 1) > pool) per = Math.floor((pool / target) * 2) / 2;
  if (sessionNumber < target) return per;
  return pool - per * (target - 1) + (total - pool);
}
// e.g. "3.5/session + 10.5 bonus" (or "½ at 50% · 14 total" for cumulative weekly numeric)
function sessionPtsLabel(difficulty, targetCount, kind = 'check') {
  const target = Math.max(1, Number(targetCount || 1));
  const total = habitWeekTotal(difficulty);
  if (target === 1) {
    return kind === 'numeric' ? `+${roundHalf(total / 2)} at ½ · ${total} total` : `${total} in one go`;
  }
  const per = weeklySessionPts(difficulty, target, 1);
  return `${per}/session + ${total / 2} bonus`;
}

function avatarHtml(p, cls = '') {
  const ini = esc((p.name || '?').trim().charAt(0).toUpperCase());
  return `<span class="avatar-circle ${cls}" style="background:${playerPaint(p)}">${ini}</span>`;
}

function getVariantValue(p, slot) {
  const list = serverState.catalog.variants[slot] || [];
  const eqId = p.equippedVariants?.[slot];
  return (list.find((v) => v.id === eqId) || list[0])?.value;
}

// ---------- Web Audio SFX ----------
let audioCtx = null;
function tone(freq, dur = 0.1, gain = 0.045, delay = 0, type = 'sine') {
  if (!ui.soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audioCtx.currentTime + delay;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  } catch {}
}
const sfxCoin = () => { tone(988, 0.07, 0.04); tone(1319, 0.25, 0.04, 0.07); };
const sfxClear = () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.15, 0.035, i * 0.065));
const sfxTick = () => tone(880, 0.045, 0.024, 0, 'triangle');
const sfxBloop = () => { tone(440, 0.06, 0.03, 0, 'triangle'); tone(660, 0.09, 0.03, 0.05, 'triangle'); };
const sfxItem = () => [392, 523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.14, 0.035, i * 0.09));
const sfxBlip = () => tone(1200, 0.02, 0.006, 0, 'sine');

// ---------- FX: Confetti, Toast, Sheets, Banners ----------
function confetti(color = '#3B82F6') {
  const c = document.getElementById('fx-canvas');
  const ctx = c.getContext('2d');
  c.width = innerWidth;
  c.height = innerHeight;
  const cols = [color, '#86EFAC', '#F9A8D4', '#FDE68A', '#5EEAD4', '#FFFFFF'];
  const bits = Array.from({ length: 56 }, () => ({
    x: c.width * (0.2 + Math.random() * 0.6),
    y: c.height * 0.38,
    vx: (Math.random() - 0.5) * 13,
    vy: -6 - Math.random() * 9,
    s: 6 + Math.random() * 6,
    c: cols[Math.floor(Math.random() * cols.length)],
    r: Math.random() * 360,
    vr: (Math.random() - 0.5) * 16,
    a: 1,
  }));
  let frame = 0;
  const tick = () => {
    ctx.clearRect(0, 0, c.width, c.height);
    for (const b of bits) {
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.34;
      b.r += b.vr;
      b.a -= 0.015;
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.a);
      ctx.translate(b.x, b.y);
      ctx.rotate((b.r * Math.PI) / 180);
      ctx.fillStyle = b.c;
      ctx.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.66);
      ctx.restore();
    }
    if (++frame < 75) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, c.width, c.height);
  };
  requestAnimationFrame(tick);
}

let toastTimer = null;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}

function openSheet(html) {
  document.getElementById('sheet-content').innerHTML = html;
  document.getElementById('sheet-backdrop').classList.remove('hidden');
}
function closeSheet() {
  document.getElementById('sheet-backdrop').classList.add('hidden');
}
function closeOverlay() {
  document.getElementById('overlay-layer').classList.add('hidden');
}
function showBanner(emoji, title, sub, color) {
  const el = document.getElementById('clear-banner');
  el.innerHTML = `
    <div class="anim-banner" style="text-align:center">
      <div style="display:inline-flex;flex-direction:column;align-items:center;padding:20px 32px;border-radius:28px;background:#fff;box-shadow:0 24px 60px rgba(15,23,42,.2)">
        <div style="font-size:38px;line-height:1">${emoji}</div>
        <div style="font-size:20px;font-weight:800;margin-top:8px">${esc(title)}</div>
        ${sub ? `<div style="font-size:14px;font-weight:800;margin-top:2px;color:${color}">${esc(sub)}</div>` : ''}
      </div>
    </div>`;
  el.classList.remove('hidden');
  clearTimeout(showBanner.t);
  showBanner.t = setTimeout(() => el.classList.add('hidden'), 1350);
}

// ---------- API & Live SSE ----------
async function api(url, body = null) {
  const opts = body
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    : { method: 'GET' };
  const res = await fetch(url, opts);
  const rawText = await res.text();
  let data = null;
  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    throw new Error(res.ok ? 'Invalid server response' : `Server waking up (${res.status}) — please retry in a moment`);
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

async function refreshState(retries = 2) {
  let lastErr = null;
  for (let i = 0; i <= retries; i++) {
    try {
      const data = await api(`/api/state?viewer=${encodeURIComponent(ui.activePlayer || 'p1')}`);
      applyState(data);
      return;
    } catch (err) {
      lastErr = err;
      if (i < retries) await new Promise((r) => setTimeout(r, 850));
    }
  }
  throw lastErr;
}

function applyState(next) {
  if (!next || !Array.isArray(next.players) || !next.players.length) return;
  serverState = next;
  if (!ui.mapWeek) ui.mapWeek = next.currentWeek;
  if (!ui.calMonth) ui.calMonth = next.todayStr.slice(0, 7);
  if (!ui.bubble) {
    const latestChat = (next.feed || []).find((f) => f.type === 'banter' || f.type === 'cheer');
    if (latestChat) ui.bubble = { playerId: latestChat.actor_id, text: latestChat.text };
  }
  render();
}

function startSse() {
  try {
    const es = new EventSource('/api/events');
    es.addEventListener('update', () => {
      refreshState().catch(() => {});
    });
  } catch {}
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ---------- Minimal Flat SVG Art (Twin Islands + All 9 Decor + Custom Variants) ----------
const ICONS = {
  island: () => `<svg viewBox="0 0 24 24" width="23" height="23"><path d="M3 11 Q5 17 10 19 Q12 23 13 23 Q14 19 17 17 Q21 15 21 11 Z" fill="#B48B6B"/><ellipse cx="12" cy="11" rx="9" ry="3" fill="#A6DA9C"/><rect x="8.3" y="7" width="1.6" height="4" fill="#8B6B4E"/><circle cx="9" cy="6" r="3.2" fill="#7CC583"/><path d="M14 10.5 L16.5 7 L19 10.5 Z" fill="#F97316"/></svg>`,
  growth: () => `<svg viewBox="0 0 24 24" width="23" height="23"><rect x="4" y="3.5" width="16" height="18.5" rx="4" fill="#FFF3D6" stroke="rgba(15,23,42,.2)" stroke-width="1.2"/><rect x="8" y="1.5" width="8" height="4" rx="1.6" fill="#FF8A3D"/><path d="M7.5 11.5 l2 2 3.8-4.2" fill="none" stroke="#16A34A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.5 11.5 H17 M7.5 17 H17" stroke="#475569" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  map: () => `<svg viewBox="0 0 24 24" width="23" height="23"><path d="M3 6 L9 4 L15 6 L21 4 L21 18 L15 20 L9 18 L3 20 Z" fill="#FFE2A8" stroke="rgba(15,23,42,.2)" stroke-width="1.2" stroke-linejoin="round"/><path d="M9 4 V18 M15 6 V20" stroke="rgba(15,23,42,.2)" stroke-width="1.1"/><path d="M5 15 Q8 10 11 12 T18 8" fill="none" stroke="#EC4899" stroke-width="1.8" stroke-dasharray="1.8 2.2" stroke-linecap="round"/></svg>`,
  studio: () => `<svg viewBox="0 0 24 24" width="23" height="23"><path d="M2 20 L12 4 L22 20 Z" fill="#FF8A3D"/><path d="M12 4 L9 20 H15 Z" fill="#FFE066"/></svg>`,
  crown: (w = 22, h = 15, c = '#F59E0B') => `<svg viewBox="0 0 30 20" width="${w}" height="${h}" style="display:inline-block"><path d="M3 17 L5 5 L11 11 L15 2 L19 11 L25 5 L27 17 Z" fill="${c}" stroke="rgba(15,23,42,.25)" stroke-width="1.4" stroke-linejoin="round"/><circle cx="15" cy="12" r="2" fill="#EC4899"/></svg>`,
  star: (on = true, s = 16) => `<svg viewBox="0 0 20 20" width="${s}" height="${s}" style="display:inline-block"><path d="M10 1.8 L12.6 7.1 L18.4 7.8 L14.1 11.8 L15.3 17.6 L10 14.7 L4.7 17.6 L5.9 11.8 L1.6 7.8 L7.4 7.1 Z" fill="${on ? '#FBBF24' : '#E2E8F0'}"/></svg>`,
  chest: (w = 36, h = 32) => `<svg viewBox="0 0 32 28" width="${w}" height="${h}"><rect x="3" y="12" width="26" height="14" rx="3" fill="#C97A3D"/><path d="M3 13 Q3 3 16 3 Q29 3 29 13 Z" fill="#E59A52"/><rect x="3" y="11" width="26" height="4" fill="#FBBF24"/><rect x="13" y="12" width="6" height="7" rx="1.5" fill="#FBBF24"/></svg>`,
  leaf: () => `<svg viewBox="0 0 40 40" width="40" height="40"><circle cx="20" cy="20" r="20" fill="#E3F4EC"/><path d="M12 27 C12 17 19 11.5 28.5 11.5 C28.5 21.5 22 27.5 12.5 27.5 Z" fill="#5BB98B"/><path d="M13 27 L22.5 18" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>`,
};

function cloudSvg(circles, fill) {
  return circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y + 1.5}" r="${r + 0.8}" fill="rgba(15,23,42,.06)"/>`).join('')
    + circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
}
function sunSvg(s) {
  return `<g transform="translate(${s.x},${s.y})"><circle r="${s.r * 2.5}" fill="${s.c}" opacity=".16"/><circle r="${s.r * 1.55}" fill="${s.c}" opacity=".24"/><circle r="${s.r}" fill="${s.c}"/></g>`;
}
function moonSvg(m) {
  const r = m.r;
  return `<g transform="translate(${m.x},${m.y})"><circle r="${r * 2.3}" fill="${m.c}" opacity=".12"/><path d="M${r * 0.3} ${-r} A ${r} ${r} 0 1 0 ${r * 0.3} ${r} A ${r * 0.42} ${r} 0 1 1 ${r * 0.3} ${-r} Z" fill="${m.c}"/></g>`;
}
function isTree(x, y, s, S, wilt) {
  const c = wilt ? '#CDB48A' : S.canopy;
  const hi = wilt ? '#DCC7A2' : S.canopyHi;
  const extra = wilt ? '' : S.id === 'quiet_winter'
    ? `<ellipse cx="0" cy="-27" rx="6.5" ry="2.6" fill="#fff" opacity=".95"/>`
    : S.id === 'spring_bloom'
      ? `<circle cx="4.5" cy="-20" r="1.5" fill="${S.accent}"/><circle cx="-3.5" cy="-15.5" r="1.3" fill="${S.accent}"/><circle cx="1" cy="-25" r="1.2" fill="${S.accent}"/>`
      : S.id === 'twilight_dusk'
        ? `<circle cx="3.5" cy="-20" r="1.4" fill="#38BDF8"/><circle cx="-4" cy="-16" r="1.2" fill="#C084FC"/>`
        : '';
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-1.3" y="-10" width="2.6" height="11" rx="1.3" fill="#8B6B4E"/><circle cx="0" cy="-19" r="10" fill="${c}"/><circle cx="-3" cy="-22.5" r="5" fill="${hi}" opacity=".75"/>${extra}</g>`;
}
function flowerSvg(x, y, c) {
  return `<g transform="translate(${x},${y})"><line x1="0" y1="0" x2="0" y2="-4.5" stroke="#6DAE6E" stroke-width="1.2" stroke-linecap="round"/><circle cx="0" cy="-6.3" r="2.2" fill="${c}"/><circle cx="0" cy="-6.3" r=".75" fill="#fff" opacity=".85"/></g>`;
}
function bushSvg(x, y, S) {
  const c = S.id === 'crisp_autumn' ? '#C9A35E' : S.id === 'twilight_dusk' ? '#4F46E5' : '#6DB87A';
  return `<g transform="translate(${x},${y})"><circle cx="-3.5" cy="-2.6" r="3.4" fill="${c}"/><circle cx="3.5" cy="-2.6" r="3.4" fill="${c}"/><circle cx="0" cy="-4.4" r="4.4" fill="${c}"/><circle cx="1.5" cy="-5.5" r="1" fill="#FBD98C"/></g>`;
}
function weedSvg(x, y) {
  return `<path transform="translate(${x},${y})" d="M0 0 Q-1 -5 -4 -6 M0 0 Q1 -5 4 -4 M0 0 Q0 -4 .5 -7" stroke="#A89060" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
}
function buildingSvg(tier, x, y, roofColor, isNight) {
  const win = isNight ? '#FCD98B' : '#CFE8F7';
  if (tier === 0) return `<g transform="translate(${x},${y})"><rect x="-1" y="-12" width="2" height="12" fill="#8B6B4E"/><rect x="-8" y="-18" width="16" height="7" rx="2" fill="#FFF7ED"/><path d="M0 -2 Q-4 -6 -6 -3 Q-3 -1 0 -2 Z M0 -2 Q4 -7 6 -4 Q3 -1 0 -2 Z" fill="#7CC583"/></g>`;
  if (tier === 1) return `<g transform="translate(${x},${y})"><path d="M-14 0 L0 -22 L14 0 Z" fill="${roofColor}"/><path d="M0 -22 L-4 0 L4 0 Z" fill="#FFF7ED" opacity=".85"/></g>`;
  if (tier === 2) return `<g transform="translate(${x},${y})"><rect x="6" y="-30" width="4.5" height="9" fill="#C9A27E"/><rect x="-13" y="-18" width="26" height="18" rx="2" fill="#FFF7ED"/><rect x="2" y="-18" width="11" height="18" fill="#F1E6D6"/><path d="M-17 -16 L0 -32 L17 -16 Z" fill="${roofColor}"/><rect x="-3" y="-9" width="6" height="9" rx="1.5" fill="#C9A27E"/><rect x="-10" y="-14" width="5" height="5" rx="1" fill="${win}"/><rect x="6" y="-14" width="5" height="5" rx="1" fill="${win}"/></g>`;
  if (tier === 3) return `<g transform="translate(${x},${y})"><path d="M-10 0 L-6.5 -32 L6.5 -32 L10 0 Z" fill="#FFFDF8"/><path d="M0 -32 L6.5 -32 L10 0 L0 0 Z" fill="#EFE7DA"/><path d="M-8.5 -32 L0 -41 L8.5 -32 Z" fill="${roofColor}"/><rect x="-2.6" y="-8" width="5.2" height="8" rx="1.3" fill="#C9A27E"/><circle cx="0" cy="-20" r="2.4" fill="${win}"/><g transform="translate(0,-33)"><g class="anim-spin-fast">${[0, 90, 180, 270].map((a) => `<rect x="-2.2" y="-21" width="4.4" height="18" rx="2" fill="#FFFFFF" opacity=".95" transform="rotate(${a})"/>`).join('')}</g><circle r="2.6" fill="${roofColor}"/></g></g>`;
  return `<g transform="translate(${x},${y})"><rect x="-23" y="-34" width="10" height="34" fill="#F1EDFB"/><path d="M-25 -34 L-18 -46 L-11 -34 Z" fill="${roofColor}"/><rect x="13" y="-34" width="10" height="34" fill="#E7E1F6"/><path d="M11 -34 L18 -46 L25 -34 Z" fill="${roofColor}"/><path d="M-15 0 V-26 h5 v4 h5 v-4 h5 v4 h5 v-4 h5 V0 Z" fill="#F1EDFB"/><path d="M-5 0 V-8 A5 5 0 0 1 5 -8 V0 Z" fill="#C9A27E"/><line x1="-18" y1="-46" x2="-18" y2="-53" stroke="#8B6B4E" stroke-width="1"/><path d="M-18 -53 L-11 -51 L-18 -49 Z" fill="#FBD98C" class="anim-flag"/><rect x="-20" y="-26" width="4" height="5" rx="2" fill="${win}"/><rect x="16" y="-26" width="4" height="5" rx="2" fill="${win}"/></g>`;
}
function rainbowSvg(cx, ty) {
  const cols = ['#F7A3A3', '#F9C891', '#F9E59A', '#A8DDB5', '#9DCCF2', '#C7B6F2'];
  return `<g opacity=".78">${cols.map((c, i) => `<path d="M${cx - (74 - i * 3.4)} ${ty} A${74 - i * 3.4} ${74 - i * 3.4} 0 0 1 ${cx + 74 - i * 3.4} ${ty}" fill="none" stroke="${c}" stroke-width="3.4"/>`).join('')}</g>`;
}
function decorSvg(id, x, y, p, isNight = false) {
  const color = p.color;
  const balCols = getVariantValue(p, 'balloon') || ['#F4849F', '#FBD98C'];
  const waterCol = getVariantValue(p, 'water') || '#9EDCF5';
  if (id === 'd_mailbox') return `<g transform="translate(${x},${y})"><rect x="-.9" y="-10" width="1.8" height="10" fill="#8B6B4E"/><rect x="-5.5" y="-16" width="11" height="7" rx="3.5" fill="${color}"/><rect x="4" y="-21" width="1.2" height="6" fill="#E07A55"/><rect x="4" y="-21" width="4" height="2.6" fill="#E07A55"/></g>`;
  if (id === 'd_lantern') return `<g transform="translate(${x},${y})">${isNight ? `<circle cx="0" cy="-14" r="14" fill="#FDE047" opacity=".28"/>` : ''}<rect x="-1" y="-12" width="2" height="12" fill="#8B6B4E"/><rect x="-4" y="-18" width="8" height="7" rx="2" fill="#FBBF24"/><rect x="-2" y="-16" width="4" height="3.5" rx="1" fill="#FEF9C3"/></g>`;
  if (id === 'd_balloon') return `<g transform="translate(${x},${y})"><g class="anim-floaty"><path d="M0 0 Q5 -20 8 -38" fill="none" stroke="#94A3B8" stroke-width=".9"/><rect x="5" y="-43" width="6" height="4.5" rx="1.2" fill="#C9A27E"/><ellipse cx="8" cy="-57" rx="10.5" ry="12" fill="${balCols[0]}"/><path d="M8 -69 Q3 -57 8 -45 Q13 -57 8 -69 Z" fill="${balCols[1]}" opacity=".9"/><ellipse cx="4" cy="-61" rx="2.2" ry="3.5" fill="#fff" opacity=".45"/></g></g>`;
  if (id === 'd_fountain') return `<g transform="translate(${x},${y})"><ellipse cx="0" cy="-2" rx="10" ry="3.6" fill="#DCE3EE"/><ellipse cx="0" cy="-2.6" rx="7.5" ry="2" fill="${waterCol}"/><rect x="-1.5" y="-11" width="3" height="8.5" fill="#DCE3EE"/><path d="M0 -11.5 Q-5 -18 -8 -5 M0 -11.5 Q5 -18 8 -5" fill="none" stroke="${waterCol}" stroke-width="1.5" stroke-linecap="round"/></g>`;
  if (id === 'd_sakura_arch') return `<g transform="translate(${x},${y})"><path d="M-11 0 V-13 A11 11 0 0 1 11 -13 V0" fill="none" stroke="#8B6B4E" stroke-width="2.2"/><circle cx="-9" cy="-14" r="4" fill="#F9A8D4"/><circle cx="0" cy="-23" r="4.5" fill="#F472B6"/><circle cx="9" cy="-14" r="4" fill="#F9A8D4"/></g>`;
  if (id === 'd_observatory') return `<g transform="translate(${x},${y})"><rect x="-10" y="-12" width="20" height="12" rx="2" fill="#E2E8F0"/><path d="M-11 -12 A11 11 0 0 1 11 -12 Z" fill="#6366F1"/><line x1="3" y1="-19" x2="12" y2="-26" stroke="#FDE047" stroke-width="2.2" stroke-linecap="round"/><circle cx="0" cy="-16" r="2" fill="#FEF08A"/></g>`;
  if (id === 'd_lighthouse') return `<g transform="translate(${x},${y})"><path d="M-6 0 L-4 -26 L4 -26 L6 0 Z" fill="#FFFDF8"/><rect x="-4.5" y="-17" width="9" height="4" fill="#F59E0B"/><rect x="-4" y="-31" width="8" height="5" rx="1" fill="#FDE047"/><path d="M-5 -31 L0 -36 L5 -31 Z" fill="#D97706"/><polygon points="4,-29 34,-37 34,-21" fill="#FDE047" opacity="${isNight ? '.35' : '.18'}"/></g>`;
  if (id === 'd_waterfall') return `<g transform="translate(${x},${y})"><path d="M-5 0 Q-3 22 -4 52 L5 52 Q6 22 4 0 Z" fill="${waterCol}" opacity=".85"/><path d="M-1 4 V48" stroke="#fff" stroke-width="1.4" stroke-dasharray="4 5" opacity=".7"/></g>`;
  if (id === 'd_rainbow') return `<g transform="translate(${x},${y}) scale(.36)">${rainbowSvg(0, 0)}</g>`;
  return '';
}

function islandGroup(p, cx, ty, isNight, S, { showAvatar = true } = {}) {
  const st = p.island;
  const rx = 64;
  const k = rx / 84;
  const X = (v) => +(cx + v * k).toFixed(1);
  const rockCols = getVariantValue(p, 'rock') || ['#B48B6B', '#9F7759'];
  const roofCol = getVariantValue(p, 'roof') || p.color;
  const placed = p.placedDecor || [];
  const out = [];

  if (placed.includes('d_rainbow')) out.push(rainbowSvg(cx, ty + 2));
  out.push(`<path d="M${cx - rx} ${ty} C${cx - rx + 4} ${ty + 42} ${cx - 26} ${ty + 66} ${cx} ${ty + 72} C${cx + 26} ${ty + 66} ${cx + rx - 4} ${ty + 42} ${cx + rx} ${ty} Z" fill="${rockCols[0]}"/>`);
  out.push(`<path d="M${cx + 8} ${ty + 6} C${cx + 34} ${ty + 10} ${cx + rx - 6} ${ty + 6} ${cx + rx} ${ty} C${cx + rx - 4} ${ty + 42} ${cx + 26} ${ty + 66} ${cx} ${ty + 72} C${cx + 14} ${ty + 54} ${cx + 16} ${ty + 28} ${cx + 8} ${ty + 6} Z" fill="${rockCols[1]}" opacity=".75"/>`);
  if (placed.includes('d_waterfall')) out.push(decorSvg('d_waterfall', X(18), ty + 10, p, isNight));
  out.push(`<ellipse cx="${cx}" cy="${ty + 3}" rx="${rx}" ry="13.5" fill="${S.lip}"/><ellipse cx="${cx}" cy="${ty}" rx="${rx}" ry="12.5" fill="${S.grass}"/><ellipse cx="${cx - 12}" cy="${ty - 3}" rx="${rx * 0.48}" ry="4" fill="${S.grassHi}" opacity=".7"/>`);
  [[-56, -3], [-40, -8], [44, -7], [58, -2], [26, -10]].slice(0, st.trees).forEach(([dx, dy]) => out.push(isTree(X(dx), ty + dy, 0.78, S, st.wilted)));
  [[66, 1], [-66, 2], [8, -8], [-12, -9]].slice(0, st.bushes).forEach(([dx, dy]) => out.push(bushSvg(X(dx), ty + dy, S)));
  out.push(buildingSvg(st.tier, X(-24), ty + 2, roofCol, isNight));
  if (placed.includes('d_lighthouse')) out.push(decorSvg('d_lighthouse', X(48), ty + 1, p, isNight));
  if (placed.includes('d_observatory')) out.push(decorSvg('d_observatory', X(18), ty - 4, p, isNight));
  if (placed.includes('d_sakura_arch')) out.push(decorSvg('d_sakura_arch', X(8), ty + 5, p, isNight));
  if (placed.includes('d_mailbox')) out.push(decorSvg('d_mailbox', X(-62), ty + 6, p, isNight));
  if (placed.includes('d_lantern')) out.push(decorSvg('d_lantern', X(-48), ty + 9, p, isNight));
  if (placed.includes('d_fountain')) out.push(decorSvg('d_fountain', X(38), ty + 7, p, isNight));
  [[-10, 8], [14, 9], [32, 7]].slice(0, st.weeds).forEach(([dx, dy]) => out.push(weedSvg(X(dx), ty + dy)));
  [[-44, 9], [-30, 10], [-8, 10], [6, 11], [20, 9], [54, 6]].slice(0, st.flowers).forEach(([dx, dy], i) => out.push(flowerSvg(X(dx), ty + dy, S.flowers[i % S.flowers.length])));
  if (placed.includes('d_balloon')) out.push(decorSvg('d_balloon', X(60), ty - 2, p, isNight));
  // Render player's customizable Avatar right on their island!
  if (showAvatar) {
    out.push(avatarCharacterSvg(p, { x: X(16), y: ty + 6, scale: 0.78, pose: 'idle' }));
  }
  return out.join('');
}

function homeSceneSvg(t, S, leftP, rightP, world, isDarkSky) {
  const isNight = Boolean(isDarkSky);
  const sunObj = t.sun || { x: 200, y: 196, r: 20, c: S.id === 'golden_sunset' ? '#FBBF24' : '#FFE066' };
  const moonObj = t.moon || { x: 210, y: 192, r: 19, c: '#FFF3B0' };
  const mini = (x, y, s, delay = 0) => `
    <g transform="translate(${x},${y}) scale(${s})" opacity="${isNight ? '.42' : '.64'}">
      <g class="anim-floaty" style="animation-delay:${delay}s">
        <path d="M-22 0 C-19 14 -8 22 0 26 C8 22 19 14 22 0 Z" fill="#C49A76"/>
        <path d="M3 2 C12 4 19 2 22 0 C19 14 8 22 0 26 C5 18 6 10 3 2 Z" fill="#A37A58" opacity=".78"/>
        <ellipse cx="0" cy="1.8" rx="22" ry="6.2" fill="${S.lip}"/>
        <ellipse cx="0" cy="0" rx="22" ry="5.6" fill="${S.grass}"/>
        <ellipse cx="-5" cy="-1.2" rx="9" ry="2.2" fill="${S.grassHi}" opacity=".7"/>
        ${isTree(-5, 0, 0.52, S, false)}
      </g>
    </g>`;
  const starsSvg = isNight
    ? [[38, 174], [92, 168], [148, 184], [254, 172], [312, 180], [364, 168], [70, 214], [336, 224]].map(([x, y], i) =>
        `<circle class="anim-star" style="animation-delay:${(i * 0.45).toFixed(2)}s" cx="${x}" cy="${y}" r="${i % 2 ? 1.5 : 1.1}" fill="#FEF9C3"/>`
      ).join('')
    : '';
  const birdsSvg = (!isNight && t.birds !== false)
    ? `<g stroke="#64748B" stroke-width="1.35" fill="none" stroke-linecap="round" opacity=".55">
        <path d="M18 206 Q23 201 28 206 Q33 201 38 206"/>
        <path d="M40 214 Q44 210 48 214 Q52 210 56 214"/>
        <path d="M324 192 Q328 188 332 192 Q336 188 340 192" opacity=".75"/>
      </g>`
    : '';
  const cloudFill = isNight ? '#CBD5E1' : '#FFFFFF';
  return `
  <svg viewBox="0 150 400 330" style="width:100%;height:100%;display:block;overflow:visible">
    ${starsSvg}
    ${seasonParticlesSvg(S, 400, 150, 330)}
    ${!isNight ? sunSvg(sunObj) : moonSvg(moonObj)}
    ${birdsSvg}
    ${mini(42, 226, 0.78, 0)}${mini(362, 206, 0.64, -1.1)}
    <g opacity="${isNight ? 0.22 : 0.92}">
      <g class="anim-cloud">${cloudSvg([[18, 214, 10], [32, 207, 13], [48, 214, 10]], cloudFill)}</g>
      <g class="anim-cloud-slow" style="animation-delay:-28s">${cloudSvg([[10, 258, 8], [23, 252, 11], [37, 258, 8]], cloudFill)}</g>
      <g class="anim-cloud" style="animation-delay:-18s" opacity=".88">${cloudSvg([[186, 238, 8.5], [199, 231, 11.5], [212, 238, 8.5]], cloudFill)}</g>
    </g>
    <g class="anim-island">
      ${duoBridgeAndSharedSvg({
        world,
        season: S,
        p1: leftP,
        p2: rightP,
        leftPlayer: leftP,
        rightPlayer: rightP,
        isNight,
        leftAnchor: { x: ISLE_L.cx + 58, y: ISLE_L.ty + 2 },
        rightAnchor: { x: ISLE_R.cx - 58, y: ISLE_R.ty + 2 },
      })}
      ${islandGroup(leftP, ISLE_L.cx, ISLE_L.ty, isNight, S, { showAvatar: world.bridge.waitingPlayerId !== leftP.id })}
      ${islandGroup(rightP, ISLE_R.cx, ISLE_R.ty, isNight, S, { showAvatar: world.bridge.waitingPlayerId !== rightP.id })}
    </g>
  </svg>`;
}

function islandFocusSvg(p, t) {
  const S = getSeason();
  const isNight = t.id === 'night' || S.dark;
  return personalIslandZoomSvg(p, S, isNight, getVariantValue, {
    rainbowSvg,
    isTree,
    bushSvg,
    buildingSvg,
    decorSvg,
    weedSvg,
    flowerSvg,
  });
}

// ---------- Typewriter Island Tip ----------
let typeTimer = null;
let lastTyped = '';
function getTipLines() {
  const me = getPlayer(ui.activePlayer);
  const rv = getPlayer(otherId());
  const a = serverState.scores[me.id];
  const b = serverState.scores[rv.id];
  const w = serverState.world;
  const br = w.bridge;
  const S = getSeason();
  const diff = Math.abs(a.totalPoints - b.totalPoints);
  const lines = [];
  if (br.fogActive) {
    lines.push(`🌫️ Fog alert! The bridge has ${br.cracks} crack${br.cracks > 1 ? 's' : ''}. Both players complete ALL daily duo habits today to patch 1 crack!`);
  } else if (!br.isComplete) {
    lines.push(`🌉 Bridge building: ${br.segmentsBuilt}/${br.segmentsRequired} segments! Complete all daily duo habits together to unlock the Shared Island.`);
  } else if (w.tempIsland?.isActive) {
    lines.push(`${w.tempIsland.meta.emoji} ${w.tempIsland.meta.name} is docked (${w.tempIsland.hoursLeft}h left)! Dig the 5×5 grid & challenge ${rv.name} in ${w.tempIsland.meta.miniGame.name}!`);
  }
  if (a.totalPoints > b.totalPoints) lines.push(`Your island is booming, ${me.name}! You're ${diff} pts ahead of ${rv.name} this week.`);
  else if (a.totalPoints < b.totalPoints) lines.push(`${rv.name}'s island is ${diff} pts ahead. Hit a 🌟 Stretch Goal or ⚡ Weekly Double Down to surge back!`);
  else lines.push(`Dead even! Whoever clears the next habit takes the crown. 👑`);
  lines.push(`${S.emoji} Automatic Season: ${S.label} (${serverState.autoSeason.daysUntilNext}d until ${S.nextSeasonEmoji} ${S.nextSeasonLabel}).`);
  lines.push(`Mystery Side-Quest (${a.quest.title}, +4 pts): ${a.quest.label}`);
  return lines;
}
function runTypewriter() {
  const el = document.getElementById('rocco-text');
  if (!el) return;
  const lines = getTipLines();
  const line = ui.roccoOverride || lines[ui.roccoIdx % lines.length];
  clearInterval(typeTimer);
  if (lastTyped === line) {
    el.textContent = line;
    return;
  }
  let i = 0;
  el.textContent = '';
  typeTimer = setInterval(() => {
    i += 2;
    el.textContent = line.slice(0, i);
    if (i % 6 === 0) sfxBlip();
    if (i >= line.length) {
      clearInterval(typeTimer);
      lastTyped = line;
    }
  }, 22);
}

// ---------- Topbar Helper ----------
function topbarHtml(dark = false, extraRight = '') {
  const me = getPlayer(ui.activePlayer);
  return `
    <div class="topbar">
      <div id="profile-chip" class="switch-chip ${dark ? 'dark' : ''}" title="Locked to ${esc(me.name)} on this phone">
        ${avatarHtml(me, 'avatar-sm')}
        <span>${esc(me.name)}</span>
      </div>
      <div class="topbar-right">
        ${extraRight}
        <button id="settings-btn" class="icon-pill ${dark ? 'dark' : ''}" title="Settings & Pair">⚙️</button>
      </div>
    </div>`;
}

// =========================================================================
// TAB 1: ISLANDS (Home / Twin Islands + Shared Space + Temporary Island)
// =========================================================================
function renderIslands() {
  const t = getTheme();
  const S = getSeason();
  const manualTime = ui.timeMode !== 'auto';
  const isDarkSky = manualTime ? t.dark : (S.dark || t.dark);
  const skyTop = manualTime ? t.top : (t.dark ? t.top : S.skyTop);
  const skyMid = manualTime ? t.mid : (t.dark ? t.mid : S.skyMid);
  const seasonThemeCfg = serverState.config?.seasonTheme || 'auto';
  const me = getPlayer(ui.activePlayer);
  const rv = getPlayer(otherId());
  const myS = serverState.scores[me.id];
  const rvS = serverState.scores[rv.id];
  const tot = Math.max(1, myS.totalPoints + rvS.totalPoints);
  const myPct = Math.round((myS.totalPoints / tot) * 100);
  const daysLeft = Math.max(1, 7 - serverState.weekDates.indexOf(serverState.todayStr));
  const w = serverState.world;
  const br = w.bridge;
  const sh = w.sharedIsland;
  const activeMon = sh.monuments.find((m) => m.isActive);

  const greeting = (() => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; })();
  const mood = br.fogActive ? ['Bridge cracked — fog rolled in', '🌫️']
    : w.pause.isPaused ? ['Pause Pact active — resting', '⏸️']
    : myS.totalPoints > rvS.totalPoints ? ['Your island is thriving', '🌿']
    : myS.totalPoints < rvS.totalPoints ? ['Your island is growing', '🌱']
    : ['Neck and neck today', '🌼'];

  const event = br.fogActive
    ? ['🛠️', `<b>${br.cracks} bridge crack${br.cracks > 1 ? 's' : ''}</b> blocking the Shared Island. Both hit all daily duo habits today to patch 1 crack!`]
    : !br.isComplete
      ? ['🌉', `<b>Bridge ${br.segmentsBuilt}/${br.segmentsRequired} built!</b> Complete daily duo habits together to unlock the Shared Island.`]
      : w.tempIsland?.isActive
        ? [w.tempIsland.meta.emoji, `<b>${esc(w.tempIsland.meta.name)} docked (${w.tempIsland.hoursLeft}h left)!</b> Tap it to excavate, shop, and duel ${esc(rv.name)}.`]
        : activeMon
          ? [activeMon.emoji, `<b>Building ${esc(activeMon.name)} (${activeMon.pct}%)</b> on your Shared Island · ${w.bank.materials} Mats · ${w.bank.keystones} Keys.`]
          : ['🏛️', `<b>All Monuments complete!</b> Keep your duo streak alive for weekly Seasonal Islands.`];

  const timeBar = `
    <div class="time-bar ${isDarkSky ? 'dark' : ''}">
      ${['dawn', 'day', 'sunset', 'night'].map((id) => `<button data-time="${id}" class="time-btn ${ui.timeMode === id ? 'active' : ''}" title="${TIME_THEMES[id].label}">${TIME_THEMES[id].icon}</button>`).join('')}
      <button data-time="auto" class="time-auto ${ui.timeMode === 'auto' ? 'active' : ''}">Auto</button>
    </div>`;

  const seasonBar = `
    <div class="season-bar ${isDarkSky ? 'dark' : ''}">
      <button data-season="auto" class="season-chip ${seasonThemeCfg === 'auto' ? 'active' : ''}" title="Automatic weekly season">✨ Auto</button>
      ${serverState.catalog.seasons.map((se) => `
        <button data-season="${se.id}" class="season-chip ${seasonThemeCfg === se.id ? 'active' : ''}" title="${esc(se.label)}">
          ${se.emoji} ${esc(se.label.split(' ')[1] || se.label)}
        </button>`).join('')}
    </div>`;

  const pct = (v, total) => ((v / total) * 100).toFixed(2);
  const Y = (y) => pct(y - 150, 330);

  const isleOverlay = (p, I) => `
    <button data-visit="${p.id}" class="island-hit" title="Zoom into ${esc(p.name)}'s island" style="left:${pct(I.cx - 68, 400)}%;top:${Y(I.ty - 84)}%;width:${pct(136, 400)}%;height:${pct(186, 330)}%"></button>
    ${ui.bubble?.playerId === p.id ? `<div class="speech-bubble anim-pop" style="left:${pct(I.cx, 400)}%;top:${Y(I.ty - 82)}%">${esc(ui.bubble.text)}</div>` : ''}
    ${ui.gain?.playerId === p.id ? `<div class="gain-float anim-float" style="left:${pct(I.cx, 400)}%;top:${Y(I.ty - 52)}%">🌱 +${ui.gain.pts}</div>` : ''}
    <div class="island-pill" style="left:${pct(I.cx, 400)}%;top:${Y(I.ty + 78)}%">
      <span class="island-badge" style="color:${p.color}">⚡ ${esc(p.name)} · Lv ${p.prestige.metrics.level}</span>
      <span class="island-title-mini">${esc(p.titleName)}</span>
    </div>`;

  const bridgeChipText = w.pause.isPaused
    ? '⏸️ Paused'
    : !br.isComplete
      ? `🌉 Build ${br.segmentsBuilt}/${br.segmentsRequired}`
      : br.fogActive
        ? `🌫️ ${br.cracks} Crack${br.cracks > 1 ? 's' : ''}`
        : `🏛️ Shared · 🔥${br.streakDays}d`;

  return `
    <div class="home-hero">
      <div class="sky-wash" style="background:linear-gradient(180deg, ${skyTop} 0%, ${skyMid} 58%, rgba(255,255,255,0) 100%)"></div>
      <div class="page-pad" style="position:relative">
        ${topbarHtml(isDarkSky, timeBar)}
        <div style="margin-top:18px;${isDarkSky ? 'color:#C4B5FD' : ''}" class="eyebrow">${greeting}, ${esc(me.name)}</div>
        <h1 class="page-title" style="${isDarkSky ? 'color:#fff' : ''}">${mood[0]} ${mood[1]}</h1>
      </div>

      <section class="nx-card card-pad" style="position:relative;margin:12px 16px 0">
        <div class="scoreboard-row">
          ${[[me, myS, false], [rv, rvS, true]].map(([p, s, right]) => `
            <div class="score-side ${right ? 'right' : ''}">
              ${avatarHtml(p)}
              <div style="min-width:0">
                <div style="font-size:11px;font-weight:800;color:#64748B;white-space:nowrap">${esc(p.name)}${s.totalPoints > (right ? myS.totalPoints : rvS.totalPoints) ? ' 👑' : ''}</div>
                <div class="score-num tabular-nums" style="color:${p.color}">${s.totalPoints}<span style="font-size:12px;color:#94A3B8;font-weight:700"> pts</span></div>
              </div>
            </div>`).join('<div style="font-size:10px;font-weight:800;letter-spacing:.14em;color:#CBD5E1">VS</div>')}
        </div>
        <div class="tug-track">
          <div style="width:${myPct}%;background:${playerPaint(me)};transition:width .6s ease"></div>
          <div class="tug-divider"></div>
          <div style="flex:1;background:${playerPaint(rv)};transition:width .6s ease"></div>
        </div>
        <div style="margin-top:8px;display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#64748B">
          <span>Season ${serverState.config.seasonNum} · Week ${serverState.currentWeekMeta.week_in_season} · ${S.emoji} ${S.label}</span>
          <span>${daysLeft} days left</span>
        </div>
      </section>

      ${seasonBar}

      <div class="island-canvas">
        ${homeSceneSvg(t, S, me, rv, w, isDarkSky)}
        ${isleOverlay(me, ISLE_L)}
        ${isleOverlay(rv, ISLE_R)}
        ${w.tempIsland?.isActive ? `
          <button id="open-temp-island" class="temp-isle-chip anim-bounce" style="top:${Y(214)}%">
            ${w.tempIsland.meta.emoji} ${esc(w.tempIsland.meta.name)} · ${w.tempIsland.hoursLeft}h
          </button>` : ''}
        <button id="open-shared-island" class="shared-hit" style="left:50%;top:${Y(384)}%;background:${br.fogActive ? '#FEE2E2' : '#FFF7ED'};color:${br.fogActive ? '#B91C1C' : '#C2410C'};border:1px solid rgba(15,23,42,.1)">
          ${bridgeChipText}
        </button>
      </div>

      <section class="page-pad" style="padding-top:4px;padding-bottom:10px">
        <div class="grid-2">
          <button id="open-shared-card" class="nx-card" style="padding:11px 12px;text-align:left;background:${br.fogActive ? '#FEF2F2' : '#FFFDF7'}">
            <div style="font-size:10px;font-weight:800;color:${br.fogActive ? '#DC2626' : '#C2410C'}">SHARED ISLAND · STG ${sh.stage}/6</div>
            <div style="font-size:13px;font-weight:800;margin-top:2px">${br.fogActive ? `🌫️ Repair ${br.cracks} Crack${br.cracks > 1 ? 's' : ''}` : activeMon ? `${activeMon.emoji} ${esc(activeMon.name)} (${activeMon.pct}%)` : '🏛️ Atoll Complete'}</div>
            <div style="font-size:10px;color:#64748B;margin-top:2px">🪙 ${w.bank.duoCoins} · 🧱 ${w.bank.materials} · 🪨 ${w.bank.rareMaterials} · 🗝️ ${w.bank.keystones}</div>
          </button>
          <button id="open-temp-card" class="nx-card" style="padding:11px 12px;text-align:left;background:${w.tempIsland?.isActive ? 'linear-gradient(155deg,#FEF3C7,#FFFBEB)' : '#F8FAFC'}">
            <div style="font-size:10px;font-weight:800;color:#B45309">TEMP ISLAND · ${S.emoji}</div>
            <div style="font-size:13px;font-weight:800;margin-top:2px">${w.tempIsland?.isActive ? `${w.tempIsland.meta.emoji} ${esc(w.tempIsland.meta.name)}` : `🗼 ${br.weeklyAdvanceCount}/${br.tempIslandChargeTarget} Duo Days`}</div>
            <div style="font-size:10px;color:#64748B;margin-top:2px">${w.tempIsland?.isActive ? `⛏️ ${w.tempIsland.dugCount}/25 dug · 🎮 1v1 Duel` : 'Charge Lighthouse for 72h Isle'}</div>
          </button>
        </div>
      </section>

      <section class="event-banner">
        <div class="event-icon">${event[0]}</div>
        <p style="margin:0;font-size:13px;line-height:1.35;color:#E2E8F0">${event[1]}</p>
      </section>
      <p style="text-align:center;font-size:11px;font-weight:700;color:#94A3B8;margin:10px 0 0">Tap any island to zoom in · Tap center for Shared Island & Monuments</p>
    </div>`;
}

// =========================================================================
// TAB 2: GROWTH (Hold-to-Log Rings, Lineup, Mystery Quest, Score Math)
// =========================================================================
function renderGrowth() {
  const me = getPlayer(ui.activePlayer);
  const rv = getPlayer(otherId());
  const myS = serverState.scores[me.id];
  const rvS = serverState.scores[rv.id];
  const ds = selectedDate();
  const open = isDateEditable();

  const approvedMine = serverState.habits.filter((h) => h.approval_status === 'approved' && (h.owner_id === 'shared' || h.owner_id === me.id));
  const dailyMine = approvedMine.filter((h) => h.cadence === 'daily');
  const weeklyMine = approvedMine.filter((h) => h.cadence === 'weekly');
  const pendingCount = serverState.habits.filter((h) => h.approval_status === 'pending' || h.approval_status === 'pending_delete').length;
  const myBudget = serverState.budgets[me.id];
  const cap = serverState.budgets.cap;
  const br = serverState.world.bridge;

  const clearedDailyToday = dailyMine.filter((h) =>
    serverState.checkins.some((c) => c.habit_id === h.id && c.player_id === me.id && c.date_str === serverState.todayStr && c.status === 'completed')
  ).length;
  const clearedWeeklyCount = weeklyMine.filter((h) => isWeeklyHabitDone(h, me.id)).length;
  const chestReady = me.chestKeys > 0;
  const dailyChestEarnedToday = me.lastChestKeyDate === serverState.todayStr;
  const weeklyChestEarnedThisWeek = me.lastWeeklyChestWeek === serverState.currentWeek;

  const myActiveDD = myS.doubleDown || null;
  const rvActiveDD = rvS.doubleDown || null;
  const ddInfo = serverState.doubleDownInfo || {
    currentWeek: serverState.currentWeek,
    nextWeek: serverState.nextWeek || serverState.currentWeek,
    currentWeekLock: { open: false, label: 'Locked' },
    nextWeekLock: { open: true, label: 'Open until Mon 12:00 PM' },
    currentWeekRevealed: true,
    nextWeekRevealed: false,
  };
  const nextWeek = ddInfo.nextWeek;
  const myNextDD = (serverState.doubleDowns || []).find((d) => d.player_id === me.id && d.week_start === nextWeek) || null;
  const rvNextDD = (serverState.doubleDowns || []).find((d) => d.player_id === rv.id && d.week_start === nextWeek) || null;
  const myNextDDHabit = myNextDD ? serverState.habits.find((h) => h.id === myNextDD.habit_id) : null;

  const habitInfo = (h) => {
    const chk = serverState.checkins.find((c) => c.habit_id === h.id && c.player_id === me.id && c.date_str === ds);
    const done = chk?.status === 'completed';
    const slipped = chk?.status === 'slipped';
    const isCumWk = isCumulativeWeekly(h);
    const wkNumTotal = isCumWk ? weeklyNumericTotal(h.id, me.id) : 0;
    const stretchVal = Number(h.stretch_value || 0);
    const targetVal = Math.max(1, Number(h.target_value || 1));
    const stretchHit = isCumWk
      ? (stretchVal > targetVal && wkNumTotal >= stretchVal)
      : (done && h.kind === 'numeric' && stretchVal > targetVal && Number(chk?.numeric_value || 0) >= stretchVal);
    const isThisWeekDD = Boolean(myActiveDD && myActiveDD.habit_id === h.id);
    const datesSet = new Set(serverState.weekDates || []);
    const wkDone = serverState.checkins.filter((c) => c.habit_id === h.id && c.player_id === me.id && datesSet.has(c.date_str) && c.status === 'completed').length;
    const rivalDone = h.owner_id === 'shared' && (
      h.cadence === 'weekly'
        ? isWeeklyHabitDone(h, rv.id)
        : serverState.checkins.some((c) => c.habit_id === h.id && c.player_id === rv.id && c.date_str === ds && c.status === 'completed')
    );
    return { chk, done, slipped, isCumWk, wkNumTotal, stretchHit, isThisWeekDD, wkDone, rivalDone };
  };

  const dailyRingHtml = (h) => {
    const { chk, done, slipped, stretchHit, isThisWeekDD } = habitInfo(h);
    const pctv = done ? 1 : (h.kind === 'numeric' && chk?.status === 'progress') ? Math.min(0.99, (chk.numeric_value || 0) / Math.max(1, h.target_value)) : 0;
    const shortTitle = h.title.split(' ').slice(0, 2).join(' ');
    const label = (h.kind === 'numeric' && !done && chk?.status === 'progress') ? `${Math.round(pctv * 100)}%` : shortTitle;
    const r = 26;
    const C = 2 * Math.PI * r;
    const off = C * (1 - pctv);
    return `
      <button data-hold="${h.id}" ${done ? 'data-done="1"' : ''} ${!open ? 'disabled' : ''} class="ring-btn">
        <div class="ring-wrap">
          <svg viewBox="0 0 64 64" width="66" height="66" style="transform:rotate(-90deg)">
            <circle cx="32" cy="32" r="${r}" fill="none" stroke="#E9EEF5" stroke-width="7"/>
            <circle class="ring-fg" data-c="${C.toFixed(1)}" data-off="${off.toFixed(1)}" cx="32" cy="32" r="${r}" fill="none" stroke="${stretchHit ? '#F59E0B' : done ? '#22C55E' : h.accent}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>
          </svg>
          <div class="ring-inner" style="background:${hexRgba(h.accent, 0.14)}">${h.emoji || '⭐'}</div>
          ${stretchHit ? `<span class="ring-chip" style="background:#F59E0B;color:#fff">🌟</span>` : isThisWeekDD ? `<span class="ring-chip" style="background:#FACC15;color:#0F172A">⚡</span>` : ''}
          ${slipped ? `<span class="ring-chip" style="background:#EF4444;color:#fff">slip</span>` : ''}
        </div>
        <span class="ring-label">${esc(label)}</span>
      </button>`;
  };

  const weeklyRingHtml = (h) => {
    const { done, isCumWk, wkNumTotal, stretchHit, wkDone } = habitInfo(h);
    const targetVal = Math.max(1, Number(h.target_value || 1));
    const targetCnt = Math.max(1, Number(h.target_count || 1));
    const weekComplete = isCumWk ? wkNumTotal >= targetVal : wkDone >= targetCnt;
    const pctv = isCumWk
      ? Math.min(1, wkNumTotal / targetVal)
      : Math.min(1, wkDone / targetCnt);
    const shortTitle = h.title.split(' ').slice(0, 2).join(' ');
    const subLabel = isCumWk
      ? `${wkNumTotal.toLocaleString()}/${targetVal.toLocaleString()}`
      : `${wkDone}/${targetCnt}×`;
    const r = 26;
    const C = 2 * Math.PI * r;
    const off = C * (1 - pctv);
    return `
      <button data-hold="${h.id}" ${(!isCumWk && done) ? 'data-done="1"' : ''} ${!open ? 'disabled' : ''} class="ring-btn">
        <div class="ring-wrap">
          <svg viewBox="0 0 64 64" width="66" height="66" style="transform:rotate(-90deg)">
            <circle cx="32" cy="32" r="${r}" fill="none" stroke="#E9EEF5" stroke-width="7"/>
            <circle class="ring-fg" data-c="${C.toFixed(1)}" data-off="${off.toFixed(1)}" cx="32" cy="32" r="${r}" fill="none" stroke="${stretchHit ? '#F59E0B' : weekComplete ? '#22C55E' : h.accent}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>
          </svg>
          <div class="ring-inner" style="background:${hexRgba(h.accent, 0.14)}">${h.emoji || '⭐'}</div>
          ${stretchHit ? `<span class="ring-chip" style="background:#F59E0B;color:#fff">🌟</span>` : weekComplete ? `<span class="ring-chip" style="background:#22C55E;color:#fff">✓</span>` : `<span class="ring-chip" style="background:#0F172A;color:#fff">${esc(subLabel)}</span>`}
        </div>
        <span class="ring-label">${esc(shortTitle)}</span>
      </button>`;
  };

  const dailyRowHtml = (h) => {
    const { done, slipped, stretchHit, isThisWeekDD, rivalDone } = habitInfo(h);
    const reward = h.difficulty + (h.owner_id === 'shared' ? 1 : 0);
    const hasStretch = h.kind === 'numeric' && Number(h.stretch_value || 0) > Number(h.target_value || 0);
    const metaTxt = h.kind === 'numeric'
      ? `+${reward} pts · ½ at ${Number(h.target_value / 2).toLocaleString()} ${esc(h.unit || '')}`
      : `+${reward} pts`;
    return `
      <div class="habit-row">
        <div class="habit-icon-box" style="background:${hexRgba(h.accent, 0.15)}">${h.emoji || '⭐'}</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${esc(h.title)}${h.owner_id === 'shared' ? '<span class="pill-vs">DUO</span>' : ''}${isThisWeekDD ? '<span class="pill-stretch" style="background:#FEF08A;color:#854D0E">⚡ DD</span>' : ''}${hasStretch ? `<span class="pill-stretch">🌟 ${Number(h.stretch_value).toLocaleString()}</span>` : ''}
          </div>
          <div style="font-size:11px;font-weight:600;color:#64748B">
            ${['', 'Easy', 'Med', 'Hard'][h.difficulty]} · ${metaTxt}${rivalDone ? ` · <span style="color:${rv.color}">${esc(rv.name)} ✓</span>` : ''}
          </div>
        </div>
        ${done
          ? `<span style="font-size:11px;font-weight:800;color:${stretchHit ? '#D97706' : '#16A34A'}">${stretchHit ? '🌟 Stretch!' : '✓ Done'}</span>`
          : open && h.kind === 'avoid'
            ? `<button data-slip="${h.id}" data-status="${slipped ? 'uncheck' : 'slipped'}" class="dd-btn" style="${slipped ? 'background:#EF4444;color:#fff' : ''}">Slipped</button>`
            : ''}
      </div>`;
  };

  const weeklyRowHtml = (h) => {
    const { done, isCumWk, wkNumTotal, stretchHit, wkDone, rivalDone } = habitInfo(h);
    const targetCnt = Math.max(1, Number(h.target_count || 1));
    const targetVal = Math.max(1, Number(h.target_value || 1));
    const weekTotalPts = habitWeekTotal(h.difficulty);
    const halfPts = roundHalf(weekTotalPts / 2);
    const hasStretch = h.kind === 'numeric' && Number(h.stretch_value || 0) > targetVal;
    const weekComplete = isCumWk ? wkNumTotal >= targetVal : wkDone >= targetCnt;

    let metaTxt = '';
    if (isCumWk) {
      const hitHalf = wkNumTotal >= targetVal * 0.5;
      metaTxt = weekComplete
        ? `✓ ${wkNumTotal.toLocaleString()}/${targetVal.toLocaleString()} ${esc(h.unit || '')} · +${weekTotalPts} pts earned`
        : hitHalf
          ? `${wkNumTotal.toLocaleString()}/${targetVal.toLocaleString()} ${esc(h.unit || '')} · ½ earned (+${halfPts}), +${weekTotalPts - halfPts} left`
          : `${wkNumTotal.toLocaleString()}/${targetVal.toLocaleString()} ${esc(h.unit || '')} · +${halfPts} at 50% · +${weekTotalPts} total`;
    } else {
      const sessionNo = done ? Math.max(1, wkDone) : wkDone + 1;
      const basePts = weeklySessionPts(h.difficulty, targetCnt, sessionNo);
      const reward = basePts + (h.owner_id === 'shared' && basePts > 0 ? 1 : 0);
      const isFinalSession = sessionNo === targetCnt;
      metaTxt = weekComplete && !done
        ? `✓ Week complete · ${wkDone}/${targetCnt} sessions`
        : isFinalSession
          ? `+${reward} pts${targetCnt > 1 ? ' (incl. finish bonus)' : ''} · ${wkDone}/${targetCnt} sessions`
          : `+${reward} pts now · finish ${targetCnt}/${targetCnt} for +${weekTotalPts / 2} bonus · ${wkDone}/${targetCnt} done`;
    }

    return `
      <div class="habit-row">
        <div class="habit-icon-box" style="background:${hexRgba(h.accent, 0.15)}">${h.emoji || '⭐'}</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${esc(h.title)}${h.owner_id === 'shared' ? '<span class="pill-vs">DUO</span>' : ''}${hasStretch ? `<span class="pill-stretch">🌟 ${Number(h.stretch_value).toLocaleString()}</span>` : ''}
          </div>
          <div style="font-size:11px;font-weight:600;color:#64748B">
            ${['', 'Easy', 'Med', 'Hard'][h.difficulty]} · ${metaTxt}${rivalDone ? ` · <span style="color:${rv.color}">${esc(rv.name)} ✓</span>` : ''}
          </div>
        </div>
        ${weekComplete
          ? `<span style="font-size:11px;font-weight:800;color:${stretchHit ? '#D97706' : '#16A34A'}">${stretchHit ? '🌟 Stretch!' : '✓ Week done'}</span>`
          : isCumWk && open
            ? `<button data-open-num="${h.id}" class="dd-btn" style="background:#EFF6FF;color:#1D4ED8">+ Log</button>`
            : done
              ? `<span style="font-size:11px;font-weight:800;color:#16A34A">✓ Today</span>`
              : ''}
      </div>`;
  };

  const dayLetters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const ddDotsHtml = (dd) => {
    if (!dd || !Array.isArray(dd.days) || !dd.days.length) return '';
    return `
      <div style="display:flex;gap:5px;margin-top:8px">
        ${dd.days.map((d, i) => {
          const bg = d.state === 'completed' ? '#22C55E'
            : d.state === 'missed' ? '#EF4444'
            : d.state === 'paused' ? '#94A3B8'
            : '#E2E8F0';
          const fg = (d.state === 'completed' || d.state === 'missed' || d.state === 'paused') ? '#FFFFFF' : '#64748B';
          return `<span title="${d.date}: ${d.state}" style="width:24px;height:24px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;background:${bg};color:${fg}">${d.state === 'paused' ? '⏸' : dayLetters[i]}</span>`;
        }).join('')}
      </div>`;
  };

  const ddStatusPill = (dd) => {
    if (!dd) return '';
    if (dd.status === 'won') return `<span class="rarity-pill rarity-mythic">🏆 WON +${dd.delta}</span>`;
    if (dd.status === 'lost') return `<span class="rarity-pill" style="background:#FEE2E2;color:#B91C1C">💥 MISSED ${dd.delta}</span>`;
    if (dd.status === 'void') return `<span class="rarity-pill" style="background:#E2E8F0;color:#475569">⏸️ VOID</span>`;
    return `<span class="rarity-pill rarity-rare">⚡ ${dd.daysCompleted}/${dd.daysRequired}</span>`;
  };

  const rvCurrentDDTxt = (() => {
    if (!rvActiveDD) return `${esc(rv.name)}: No Double Down this week`;
    if (rvActiveDD.hidden || !rvActiveDD.revealed) return `${esc(rv.name)}: 🔒 Committed (reveals Mon 12:00 PM)`;
    const st = rvActiveDD.status === 'won' ? `Won +${rvActiveDD.delta}`
      : rvActiveDD.status === 'lost' ? `Missed ${rvActiveDD.delta}`
      : `${rvActiveDD.daysCompleted}/${rvActiveDD.daysRequired} days`;
    return `${esc(rv.name)}: ${rvActiveDD.habitEmoji || '⚡'} ${esc(rvActiveDD.habitTitle)} (${st})`;
  })();

  const dayLabel = `${ui.dayMode === 'today' ? 'TODAY' : 'YESTERDAY'} · ${parseDate(ds).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase()}`;
  const lineupBtn = `
    <button id="open-lineup" class="nx-btn" style="background:#fff;border-radius:999px;padding:6px 11px;font-size:11px;font-weight:800;color:#0F172A">
      📋 Lineup (${myBudget}/${cap})${pendingCount ? ` <span style="background:#EF4444;color:#fff;padding:0 5px;border-radius:999px;font-size:10px">${pendingCount}</span>` : ''}
    </button>`;

  const q = myS.quest;
  const qPct = Math.round((q.progress / Math.max(1, q.target)) * 100);

  return `
    <div class="page-pad section-stack">
      ${topbarHtml(false, lineupBtn)}
      <div>
        <div class="eyebrow">${dayLabel}</div>
        <h1 class="page-title">Today's growth 🌱</h1>
        <p class="page-sub"><span style="color:${me.color}">${esc(me.name)} ${myS.totalPoints} pts</span> · <span style="color:${rv.color}">${esc(rv.name)} ${rvS.totalPoints} pts</span> this week</p>
      </div>

      <section class="nx-card card-pad">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <strong style="font-size:14px">${ui.dayMode === 'today' ? "Today's" : "Yesterday's"} daily habits</strong>
          <span style="font-size:11px;font-weight:800;color:var(--teal)">Hold ring to log</span>
        </div>
        ${dailyMine.length
          ? `<div class="rings-grid">${dailyMine.map(dailyRingHtml).join('')}</div>`
          : `<div style="font-size:12px;color:#64748B;padding:12px 0">No daily habits yet — add one in 📋 Lineup.</div>`}
        <div style="margin-top:14px;display:flex;align-items:center;justify-content:space-between;gap:8px">
          <div class="seg-pill">
            <button data-day="today" class="seg-opt ${ui.dayMode === 'today' ? 'active' : ''}">Today</button>
            <button data-day="yesterday" class="seg-opt ${ui.dayMode === 'yesterday' ? 'active' : ''}">Yesterday</button>
          </div>
          <span style="font-size:11px;font-weight:600;color:#94A3B8;text-align:right">
            ${ui.dayMode === 'yesterday' ? serverState.editability.yesterday.label : 'Tap countable rings for Stretch 🌟'}
          </span>
        </div>
      </section>

      ${weeklyMine.length ? `
        <section class="nx-card card-pad">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="font-size:14px">📅 This week's habits</strong>
            <span style="font-size:11px;font-weight:800;color:${clearedWeeklyCount >= weeklyMine.length ? '#16A34A' : '#64748B'}">${clearedWeeklyCount}/${weeklyMine.length} done this week</span>
          </div>
          <div class="rings-grid">${weeklyMine.map(weeklyRingHtml).join('')}</div>
          <div style="margin-top:8px;border-top:1px solid #F1F5F9;padding-top:4px">
            ${weeklyMine.map(weeklyRowHtml).join('')}
          </div>
        </section>` : ''}

      <section>
        <button id="rocco-box" class="tip-box">
          <div style="width:42px;height:42px;border-radius:999px;background:#fff;padding:1px;flex-shrink:0;box-shadow:0 2px 6px rgba(15,23,42,.08)">${ICONS.leaf()}</div>
          <div style="flex:1;min-width:0">
            <div style="font-size:10px;font-weight:800;letter-spacing:.14em;color:#C2741F">ISLAND TIP</div>
            <p id="rocco-text" style="margin:3px 0 0;font-size:13px;font-weight:600;line-height:1.35;color:#334155;min-height:36px"></p>
          </div>
          <span style="position:absolute;bottom:8px;right:12px;color:#F59E0B;font-size:10px">▼</span>
        </button>
        <div class="banter-strip">
          ${[['👏 GG!', 'Your island is glowing — respect! 👏'], ['🔥 Duo time', "Let's hit all our duo habits today! 🔥"], ['🌟 Stretched!', 'Crushed a stretch goal today 🌟'], ['⛏️ Dig time', 'Temporary Island excavation awaits! ⛏️']].map(([l, txt]) => `<button data-banter="${esc(txt)}" class="banter-chip">${l}</button>`).join('')}
        </div>
      </section>

      <section class="nx-card card-pad" style="background:linear-gradient(135deg,#FFFBEB,#FEF3C7)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <span style="font-size:11px;font-weight:800;letter-spacing:.1em;color:#B45309">⚡ WEEKLY DOUBLE DOWN (7/7)</span>
          ${myActiveDD ? ddStatusPill(myActiveDD) : (ddInfo.currentWeekLock.open ? `<span class="rarity-pill" style="background:#FEF08A;color:#854D0E">GRACE OPEN</span>` : `<span style="font-size:11px;font-weight:700;color:#92400E">No active bet</span>`)}
        </div>
        ${myActiveDD ? `
          <div style="margin-top:6px;display:flex;justify-content:space-between;align-items:center;gap:8px">
            <div>
              <div style="font-size:14px;font-weight:800;color:#0F172A">${myActiveDD.habitEmoji || '⚡'} ${esc(myActiveDD.habitTitle)}</div>
              <div style="font-size:11px;font-weight:700;color:#78350F">Hit all ${myActiveDD.daysRequired} days: +${myActiveDD.winBonus} pts · Miss any day: ${myActiveDD.lossPenalty} pts</div>
            </div>
            ${ddInfo.currentWeekLock.open ? `<button data-dd-open="${serverState.currentWeek}" class="btn-soft" style="background:#fff;color:#92400E;padding:6px 10px;font-size:11px">Edit</button>` : ''}
          </div>
          ${ddDotsHtml(myActiveDD)}
        ` : ddInfo.currentWeekLock.open ? `
          <div style="margin-top:6px;display:flex;justify-content:space-between;align-items:center;gap:8px">
            <div style="font-size:12px;color:#78350F">Monday grace window open until 12:00 PM! Bet on 1 daily habit for 7/7 (+4/+8/+12 win · -2/-4/-6 miss).</div>
            <button data-dd-open="${serverState.currentWeek}" class="nx-btn btn-primary" style="padding:8px 12px;font-size:11px;flex-shrink:0">Pick Now</button>
          </div>
        ` : `
          <div style="font-size:12px;color:#78350F;margin-top:4px">No Double Down locked for this week. Declare next week's bet below before Monday 12:00 PM!</div>
        `}
        <div style="font-size:11px;font-weight:700;color:#92400E;margin-top:8px">${rvCurrentDDTxt}</div>

        <div style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(180,83,9,.18);display:flex;justify-content:space-between;align-items:center;gap:8px">
          <div style="min-width:0">
            <div style="font-size:10px;font-weight:800;letter-spacing:.1em;color:#B45309">NEXT WEEK (${nextWeek}) · BLIND REVEAL MON 12 PM</div>
            <div style="font-size:12px;font-weight:800;color:#0F172A;margin-top:2px">
              ${myNextDDHabit
                ? `🔒 ${myNextDDHabit.emoji || '⚡'} ${esc(myNextDDHabit.title)} (+${ddStakes(myNextDDHabit.difficulty).win} / ${ddStakes(myNextDDHabit.difficulty).loss})`
                : 'Not committed yet'}
            </div>
            ${rvNextDD ? `<div style="font-size:10px;font-weight:700;color:#92400E;margin-top:2px">${esc(rv.name)}: 🔒 Committed for next week</div>` : ''}
          </div>
          <button data-dd-open="${nextWeek}" class="nx-btn" style="background:#fff;color:#92400E;border-radius:12px;padding:8px 11px;font-size:11px;font-weight:800;flex-shrink:0">${myNextDDHabit ? 'Change' : '⚡ Commit'}</button>
        </div>
      </section>

      ${dailyMine.length ? `
        <section class="nx-card card-pad">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <strong style="font-size:14px">Daily Habits & Stretch</strong>
            <span style="font-size:11px;font-weight:700;color:#64748B">🌟 ${me.stretch.totalStretchStars} stars</span>
          </div>
          ${dailyMine.map(dailyRowHtml).join('')}
        </section>` : ''}

      <section class="nx-card card-pad" style="background:linear-gradient(135deg,#F5F3FF,#EFF6FF)">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:11px;font-weight:800;letter-spacing:.1em;color:#6D28D9">${q.emoji} MYSTERY SIDE-QUEST · +${q.bonus} PTS</span>
          <span class="rarity-pill ${q.completed ? 'rarity-mythic' : 'rarity-rare'}">${q.completed ? '✓ EARNED' : 'LIVE'}</span>
        </div>
        <div style="font-size:14px;font-weight:800;margin-top:4px">${esc(q.title)}</div>
        <div style="font-size:12px;color:#475569;margin-top:2px">${esc(q.description)}</div>
        <div class="bar-track" style="margin-top:8px;background:rgba(255,255,255,.8)">
          <div class="bar-fill" style="width:${qPct}%;background:${q.completed ? '#16A34A' : '#7C3AED'}"></div>
        </div>
        <div style="font-size:11px;font-weight:700;color:#6D28D9;margin-top:4px">${esc(q.label)}</div>
      </section>

      <section class="nx-card card-pad">
        <button id="toggle-math" style="width:100%;display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:800">
          <span>🧮 Transparent Score Breakdown</span>
          <span style="color:#64748B;font-size:11px">${ui.showMath ? 'Hide ▲' : 'Show math ▼'}</span>
        </button>
        ${ui.showMath ? `
          <div style="margin-top:10px;font-size:12px;display:grid;grid-template-columns:1.4fr .8fr .8fr;gap:6px;border-top:1px solid #F1F5F9;padding-top:10px" class="tabular-nums">
            <div style="font-weight:800;color:#64748B">Component</div>
            <div style="font-weight:800;text-align:right;color:${me.color}">${esc(me.name)}</div>
            <div style="font-weight:800;text-align:right;color:${rv.color}">${esc(rv.name)}</div>
            <div>Base (40 cap)</div><div style="text-align:right">+${myS.basePoints}</div><div style="text-align:right">+${rvS.basePoints}</div>
            <div>Shared H2H (+1)</div><div style="text-align:right">+${myS.sharedBonus}</div><div style="text-align:right">+${rvS.sharedBonus}</div>
            <div>Hot Streak (+1)</div><div style="text-align:right">+${myS.streakBonus}</div><div style="text-align:right">+${rvS.streakBonus}</div>
            <div>Stretch Bonus 🌟</div><div style="text-align:right">+${myS.stretchBonus || 0}</div><div style="text-align:right">+${rvS.stretchBonus || 0}</div>
            <div>Double Down</div><div style="text-align:right">${myS.doubleDownDelta >= 0 ? '+' : ''}${myS.doubleDownDelta}</div><div style="text-align:right">${rvS.doubleDownDelta >= 0 ? '+' : ''}${rvS.doubleDownDelta}</div>
            <div>Mystery Quest</div><div style="text-align:right">+${myS.questBonus}</div><div style="text-align:right">+${rvS.questBonus}</div>
            <div style="font-weight:800;border-top:1px solid #E2E8F0;padding-top:6px">Total Match Score</div>
            <div style="font-weight:800;text-align:right;border-top:1px solid #E2E8F0;padding-top:6px;color:${me.color}">${myS.totalPoints}</div>
            <div style="font-weight:800;text-align:right;border-top:1px solid #E2E8F0;padding-top:6px;color:${rv.color}">${rvS.totalPoints}</div>
          </div>` : ''}
      </section>

      <section class="nx-card card-pad" style="display:flex;align-items:center;gap:12px">
        <div style="flex:1;display:flex;flex-direction:column;gap:10px">
          <div>
            <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800">
              <span>Daily chest (🔑 ${me.chestKeys} ready)</span>
              <span style="color:${dailyChestEarnedToday ? '#16A34A' : '#64748B'}">${dailyChestEarnedToday ? '✓ Key earned today' : `${clearedDailyToday}/${dailyMine.length} daily today`}</span>
            </div>
            <div class="bar-track" style="margin-top:6px">
              <div class="bar-fill" style="width:${Math.round((clearedDailyToday / Math.max(1, dailyMine.length)) * 100)}%;background:linear-gradient(90deg,#34D399,#14B8A6)"></div>
            </div>
          </div>
          ${weeklyMine.length ? `
            <div>
              <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800">
                <span>Weekly chest</span>
                <span style="color:${weeklyChestEarnedThisWeek ? '#16A34A' : '#64748B'}">${weeklyChestEarnedThisWeek ? '✓ Key earned this week' : `${clearedWeeklyCount}/${weeklyMine.length} weekly done`}</span>
              </div>
              <div class="bar-track" style="margin-top:6px">
                <div class="bar-fill" style="width:${Math.round((clearedWeeklyCount / Math.max(1, weeklyMine.length)) * 100)}%;background:linear-gradient(90deg,#60A5FA,#6366F1)"></div>
              </div>
            </div>` : ''}
        </div>
        <button id="chest-btn" class="${chestReady ? 'anim-bounce' : ''}" style="padding:6px;border-radius:16px;background:#FFF6EA;opacity:${chestReady ? 1 : 0.6}">${ICONS.chest()}</button>
      </section>

      <section class="grid-2">
        <button id="open-shared-card" style="text-align:left;border-radius:22px;padding:14px;background:${br.fogActive ? 'linear-gradient(160deg,#FEE2E2,#FECACA)' : 'linear-gradient(160deg,#FFF1E2,#FFE0C7)'}">
          <div style="font-size:10px;font-weight:800;letter-spacing:.12em;color:${br.fogActive ? '#B91C1C' : '#C2410C'}">DUO BRIDGE PACT</div>
          <div style="font-size:19px;font-weight:800;margin-top:2px">${br.fogActive ? `🌫️ ${br.cracks} crack${br.cracks > 1 ? 's' : ''}` : br.isComplete ? `🔥 ${br.streakDays}d streak` : `🌉 ${br.segmentsBuilt}/${br.segmentsRequired} built`}</div>
          <div style="font-size:10px;font-weight:700;color:#7C2D12;margin-top:6px">Today: ${br.todayStatus.completedTogether}/${br.todayStatus.total} duo habits · ${br.pactMultiplier}×</div>
          <div style="font-size:10px;font-weight:800;color:#9A3412;margin-top:4px">Shared Island & Pause ›</div>
        </button>
        <button id="open-wager" style="text-align:left;border-radius:22px;padding:14px;background:#0F172A;color:#fff">
          <div style="font-size:10px;font-weight:800;letter-spacing:.12em;color:#5EEAD4">THIS WEEK'S BET</div>
          <div style="font-size:14px;font-weight:700;line-height:1.3;margin-top:4px;min-height:38px">${esc(serverState.currentWeekMeta.wager)}</div>
          <div style="font-size:11px;font-weight:700;color:#94A3B8;margin-top:8px">Edit / Standings ›</div>
        </button>
      </section>
    </div>`;
}

// =========================================================================
// TAB 3: JOURNEY (Adventure Map, Rivalry Bars / Solo 12-Wk Calendar, Board)
// =========================================================================
function heatColor(hex, pts) {
  if (!pts || pts <= 0) return '#F1F5F9';
  return hexRgba(hex, pts <= 2 ? 0.35 : pts <= 5 ? 0.6 : pts <= 8 ? 0.82 : 1);
}

function renderJourney() {
  const me = getPlayer(ui.activePlayer);
  const rv = getPlayer(otherId());
  const wkEntry = serverState.weeklyHistory.find((w) => w.weekStart === ui.mapWeek) || serverState.weeklyHistory[serverState.weeklyHistory.length - 1];
  const dates = weekDates(wkEntry.weekStart);
  const xs = [28, 66, 76, 40, 24, 58, 76];
  const H = 620;
  const top = 115;
  const gap = 62;
  const ys = dates.map((_, i) => H - 105 - i * gap);
  const pathD = ys.map((y, i) => `${i ? 'L' : 'M'}${((xs[i] / 100) * 360).toFixed(1)} ${y}`).join(' ') + ` L180 ${top - 48}`;
  const wkWinner = wkEntry.isCurrent ? null : (wkEntry.match.winnerId === 'p1' || wkEntry.match.winnerId === 'p2') ? getPlayer(wkEntry.match.winnerId) : null;
  const S = getSeason();
  const myJ = me.journey;
  const unlockedTransports = (myJ.transports || []).filter((t) => t.unlocked);
  const bestTransport = unlockedTransports[unlockedTransports.length - 1] || { id: 'tr_rope_raft', name: 'Rope & Raft', emoji: '🪢' };
  const progIdx = Math.min(6, Math.max(0, myJ.currentNodeIndex || 0));
  const avatarX = (xs[progIdx] / 100) * 360;
  const avatarY = ys[progIdx] - 28;

  const nodes = dates.map((ds, i) => {
    const future = ds > serverState.todayStr;
    const today = ds === serverState.todayStr;
    const vMe = wkEntry[me.id]?.perDay[ds]?.totalPoints || 0;
    const vRv = wkEntry[rv.id]?.perDay[ds]?.totalPoints || 0;
    const dayWin = vMe === vRv ? null : vMe > vRv ? me : rv;
    const both = vMe >= 5 && vRv >= 5;
    return `
      <button data-day-detail="${ds}" ${future ? 'disabled' : ''} class="map-node" style="left:${xs[i]}%;top:${ys[i]}px">
        ${today ? `<span class="anim-pulse-ring" style="position:absolute;inset:0;border-radius:999px;border:3px solid #fff"></span>` : ''}
        <div class="map-node-ring" style="background:${future ? '#E2E8F0' : `linear-gradient(135deg, ${heatColor(me.color, vMe)} 50%, ${heatColor(rv.color, vRv)} 50%)`}">
          <div class="map-node-core">
            ${future ? '<span style="font-size:12px">🔒</span>' : `<span style="font-size:9px;color:#64748B">${DOW[i]}</span><span style="font-size:11px">${parseDate(ds).getDate()}</span>`}
          </div>
        </div>
        ${dayWin && !future ? `<div class="anim-floaty" style="position:absolute;top:-12px;left:50%;transform:translateX(-50%)">${ICONS.crown(20, 14, dayWin.color)}</div>` : ''}
        ${both && !future ? `<div style="position:absolute;right:-6px;top:-4px">${ICONS.star(true, 18)}</div>` : ''}
        ${!future ? `<div style="position:absolute;left:50%;transform:translateX(-50%);bottom:-20px;white-space:nowrap;padding:1px 7px;border-radius:999px;background:#fff;border:1px solid rgba(15,23,42,.08);font-size:10px;font-weight:800"><span style="color:${me.color}">${vMe}</span> · <span style="color:${rv.color}">${vRv}</span></div>` : ''}
      </button>`;
  }).join('');

  // Monthly Rivalry Calendar (Rivalry Bars vs Solo 12-Week)
  const [Y, M] = ui.calMonth.split('-').map(Number);
  const pad = (n) => String(n).padStart(2, '0');
  const dim = new Date(Y, M, 0).getDate();
  const firstDs = `${Y}-${pad(M)}-01`;
  const lastDs = `${Y}-${pad(M)}-${pad(dim)}`;
  const monthName = new Date(Y, M - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const calWeeks = [];
  for (let ws = weekStartOf(firstDs); ws <= lastDs; ws = addDays(ws, 7)) calWeeks.push(ws);

  let mTMe = 0, mTRv = 0, mWMe = 0, mWRv = 0, mBoth = 0;
  const barH = (v) => (v > 0 ? Math.max(16, Math.min(100, Math.round((v / 12) * 100))) : 0);

  const calRows = calWeeks.map((ws) => {
    const hWk = serverState.weeklyHistory.find((w) => w.weekStart === ws);
    const cells = weekDates(ws).map((ds) => {
      const inMonth = ds.slice(0, 7) === ui.calMonth;
      const future = ds > serverState.todayStr;
      const today = ds === serverState.todayStr;
      const hm = serverState.heatmap[ds];
      const vMe = hm ? (hm[me.id]?.totalPoints || 0) : (hWk?.[me.id]?.perDay[ds]?.totalPoints || 0);
      const vRv = hm ? (hm[rv.id]?.totalPoints || 0) : (hWk?.[rv.id]?.perDay[ds]?.totalPoints || 0);
      const win = vMe === vRv ? null : vMe > vRv ? me : rv;
      const both = vMe >= 5 && vRv >= 5;
      if (inMonth && !future) {
        mTMe += vMe;
        mTRv += vRv;
        if (vMe > vRv) mWMe += 1;
        else if (vRv > vMe) mWRv += 1;
        if (both) mBoth += 1;
      }
      const bar = (v, c) => v > 0
        ? `<div class="cal-bar" style="height:${barH(v)}%;background:${c}"></div>`
        : `<div class="cal-bar" style="height:4px;background:rgba(15,23,42,.12)"></div>`;
      return `
        <button data-day-detail="${ds}" ${future ? 'disabled' : ''} class="cal-cell" style="opacity:${inMonth ? 1 : 0.32}">
          <div class="cal-bars" style="${today ? 'box-shadow:0 0 0 2.5px #F97316;' : ''}background:${future ? '#F8FAFC' : win ? hexRgba(win.color, 0.14) : '#F8FAFC'}">
            ${both && !future ? `<span style="position:absolute;top:-7px;left:50%;transform:translateX(-50%)">${ICONS.star(true, 14)}</span>` : ''}
            ${future ? '' : bar(vMe, me.color) + bar(vRv, rv.color)}
          </div>
          <span style="font-size:10px;font-weight:800;${today ? 'padding:0 5px;border-radius:999px;background:#F97316;color:#fff' : 'color:#475569'}">${parseDate(ds).getDate()}</span>
        </button>`;
    }).join('');

    const done = ws < serverState.currentWeek;
    const live = ws === serverState.currentWeek;
    const wWin = done && hWk && (hWk.match.winnerId === 'p1' || hWk.match.winnerId === 'p2') ? getPlayer(hWk.match.winnerId) : null;
    const scoreTxt = hWk ? `${hWk[me.id].totalPoints}·${hWk[rv.id].totalPoints}` : shortDate(ws);
    return `
      <div class="cal-row">
        <div class="cal-wk-badge" style="background:${wWin ? wWin.color : live ? '#FACC15' : '#F1F5F9'};color:${wWin ? '#fff' : '#0F172A'}">
          ${wWin ? ICONS.crown(18, 12, '#FFF') : live ? '<span>LIVE</span>' : '<span style="opacity:.5">SOON</span>'}
          <span>${scoreTxt}</span>
        </div>
        <div class="cal-days">${cells}</div>
      </div>`;
  }).join('');

  // Solo 12-week heatmap (84 days grouped by 12 weeks x 7 days)
  const soloP = getPlayer(ui.soloPlayer);
  const allHmDates = Object.keys(serverState.heatmap).sort();
  const soloCols = [];
  for (let i = 0; i < allHmDates.length; i += 7) {
    const colDates = allHmDates.slice(i, i + 7);
    soloCols.push(`<div class="solo-col">${colDates.map((ds) => {
      const pts = serverState.heatmap[ds]?.[soloP.id]?.totalPoints || 0;
      const future = ds > serverState.todayStr;
      return `<button data-day-detail="${ds}" ${future ? 'disabled' : ''} class="solo-cell" title="${ds}: ${pts} pts" style="background:${future ? '#F8FAFC' : heatColor(soloP.color, pts)}"></button>`;
    }).join('')}</div>`);
  }

  const mMe = me.prestige.metrics;
  const mRv = rv.prestige.metrics;
  const statRows = [
    ['Points grown', mMe.totalPoints, mRv.totalPoints],
    ['Days won', mMe.daysWon, mRv.daysWon],
    ['Best streak', mMe.bestStreak, mRv.bestStreak],
    ['⚡ Double Downs won', mMe.doubleDownsWon, mRv.doubleDownsWon],
    ['Shared clears', mMe.sharedClears, mRv.sharedClears],
  ];

  const openProofs = serverState.feed.filter((f) => f.type === 'proof_request' && f.target_id === me.id && !f.resolved);
  const myProofTokens = serverState.proofTokensRemaining[me.id];

  return `
    <div class="page-pad section-stack">
      ${topbarHtml(false)}
      <div>
        <h1 class="page-title">Journey</h1>
        <p class="page-sub" style="color:var(--teal)">${S.emoji} ${S.label} · ${bestTransport.emoji} ${esc(bestTransport.name)}</p>
      </div>

      <section class="nx-card card-pad" style="background:${S.dark ? 'linear-gradient(135deg,#1E1B4B,#4C1D95)' : 'linear-gradient(135deg,#FFFDF7,#F0FDFA)'};color:${S.dark ? '#fff' : '#0F172A'}">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <strong style="font-size:14px">${S.emoji} ${serverState.config?.seasonTheme === 'auto' ? 'Auto Season' : 'Theme'}: ${esc(S.label)}</strong>
          <span style="font-size:10px;font-weight:800;padding:3px 8px;border-radius:999px;background:${S.dark ? 'rgba(255,255,255,.16)' : '#E0F2FE'};color:${S.dark ? '#E9D5FF' : '#0369A1'}">${serverState.autoSeason.daysUntilNext}d → ${S.nextSeasonEmoji} ${esc(S.nextSeasonLabel)}</span>
        </div>
        <div style="font-size:11px;opacity:.85;margin-top:4px">${esc(S.subtitle)} · Tap any season to switch or use Auto</div>
        <div style="display:flex;gap:5px;margin-top:8px;overflow-x:auto">
          <button data-season="auto" style="flex-shrink:0;padding:4px 9px;border-radius:999px;font-size:10px;font-weight:800;background:${(serverState.config?.seasonTheme || 'auto') === 'auto' ? (S.dark ? '#FDE047' : '#0F172A') : (S.dark ? 'rgba(255,255,255,.12)' : '#F1F5F9')};color:${(serverState.config?.seasonTheme || 'auto') === 'auto' ? (S.dark ? '#0F172A' : '#fff') : (S.dark ? '#CBD5E1' : '#64748B')}">✨ Auto</button>
          ${serverState.catalog.seasons.map((se) => `
            <button data-season="${se.id}" style="flex-shrink:0;padding:4px 9px;border-radius:999px;font-size:10px;font-weight:800;background:${serverState.config?.seasonTheme === se.id ? (S.dark ? '#FDE047' : '#0F172A') : (S.dark ? 'rgba(255,255,255,.12)' : '#F1F5F9')};color:${serverState.config?.seasonTheme === se.id ? (S.dark ? '#0F172A' : '#fff') : (S.dark ? '#CBD5E1' : '#64748B')}">${se.emoji} ${se.label.split(' ')[1] || se.label}</button>
          `).join('')}
        </div>
      </section>

      <section class="nx-card card-pad">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <strong style="font-size:13px">🧭 Weekly Trek · Node ${myJ.nodeProgress.toFixed(1)} / 7.0</strong>
          <span style="font-size:11px;font-weight:800;color:var(--teal)">${myJ.completedTreks} Treks Done</span>
        </div>
        <div class="bar-track" style="margin-top:8px;height:9px">
          <div class="bar-fill" style="width:${Math.min(100, Math.round((myJ.nodeProgress / 7) * 100))}%;background:linear-gradient(90deg,#14B8A6,#F59E0B)"></div>
        </div>
        <div style="display:flex;gap:6px;overflow-x:auto;margin-top:10px;padding-bottom:2px">
          ${(myJ.transports || []).map((tr) => `
            <div style="flex-shrink:0;padding:6px 10px;border-radius:14px;border:1px solid rgba(15,23,42,.08);background:${tr.unlocked ? '#F0FDFA' : '#F8FAFC'};opacity:${tr.unlocked ? 1 : 0.55};font-size:10px;font-weight:800">
              ${tr.unlocked ? tr.emoji : '🔒'} ${esc(tr.name)}
              <div style="font-size:9px;font-weight:600;color:#64748B">${tr.unlocked ? (tr.bonusStop || 'Equipped') : `Trek ${tr.needTreks}`}</div>
            </div>`).join('')}
        </div>
        ${myJ.reachedSummit && !myJ.summitClaimedThisWeek ? `
          <button id="claim-summit-btn" class="nx-btn btn-primary" style="width:100%;margin-top:10px">🏔️ Claim Weekly Summit Chest (+30 💧 & Transport Progress)</button>
        ` : myJ.summitClaimedThisWeek ? `<div style="margin-top:8px;font-size:11px;font-weight:800;color:#16A34A;text-align:center">✓ Weekly Summit Chest claimed! Next route opens Monday.</div>` : ''}
      </section>

      <div class="grid-4">
        ${serverState.weeklyHistory.slice(-4).map((w) => {
          const sel = w.weekStart === wkEntry.weekStart;
          const winP = !w.isCurrent && w.match.winnerId !== 'draw' ? getPlayer(w.match.winnerId) : null;
          return `
            <button data-world="${w.weekStart}" class="nx-btn" style="position:relative;flex-direction:column;border-radius:18px;padding:10px 4px;background:${sel ? 'linear-gradient(180deg,#2DD4BF,#0F8B8D)' : '#fff'};color:${sel ? '#fff' : '#0F172A'}">
              ${w.isCurrent ? `<span style="position:absolute;top:-7px;padding:1px 6px;border-radius:999px;background:#22C55E;color:#fff;font-size:8px;font-weight:800">NOW</span>` : ''}
              <span style="font-size:14px;font-weight:800">W${w.weekInSeason}</span>
              <span style="height:15px;display:flex;align-items:center">${winP ? ICONS.crown(18, 12, winP.color) : w.isCurrent ? '<span style="font-size:9px;font-weight:800">LIVE</span>' : '<span style="font-size:9px">DRAW</span>'}</span>
            </button>`;
        }).join('')}
      </div>

      <section class="nx-card world-map" style="background:${S.journeyBg}">
        <svg viewBox="0 0 360 ${H}" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%">
          ${seasonParticlesSvg(S, 360, 0, H)}
          ${cloudSvg([[-10, H - 40, 34], [40, H - 30, 38], [100, H - 44, 30], [160, H - 28, 40], [220, H - 42, 32], [280, H - 30, 38], [340, H - 44, 34], [380, H - 30, 30]], S.dark ? 'rgba(255,255,255,.15)' : '#FFFFFF')}
          <text x="16" y="${H - 120}" font-size="10" font-weight="800" fill="${S.dark ? '#E9D5FF' : '#475569'}" opacity=".8">LEG 1 · 🪢 ${esc(S.journeyTerrain[0])}</text>
          <text x="16" y="${H - 270}" font-size="10" font-weight="800" fill="${S.dark ? '#BAE6FD' : '#0369A1'}" opacity=".8">LEG 2 · ⛵ ${esc(S.journeyTerrain[1])}</text>
          <text x="16" y="${H - 420}" font-size="10" font-weight="800" fill="${S.dark ? '#FDE68A' : '#B45309'}" opacity=".8">LEG 3 · 🪂 ${esc(S.journeyTerrain[2])}</text>
          <path d="${pathD}" fill="none" stroke="rgba(15,23,42,.2)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          <path d="${pathD}" fill="none" stroke="#FFF0D2" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          <path d="${pathD}" fill="none" stroke="${S.accent}" stroke-width="2.8" stroke-dasharray="3 8" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
          ${wkEntry.isCurrent ? `
            <g>
              ${transportBadgeSvg(bestTransport.id, avatarX, avatarY + 6)}
              ${avatarCharacterSvg(me, { x: avatarX, y: avatarY + 4, scale: 0.85, pose: 'idle' })}
            </g>` : ''}
        </svg>
        <div style="position:absolute;left:50%;transform:translateX(-50%);top:${top - 102}px;display:flex;flex-direction:column;align-items:center">
          <svg viewBox="0 0 100 84" width="96" height="76" style="overflow:visible">
            <path d="M10 34 Q16 58 40 66 Q50 82 56 82 Q62 66 74 58 Q88 50 90 34 Z" fill="#B48B6B"/>
            <ellipse cx="50" cy="34" rx="40" ry="11" fill="${S.grass}"/>
            ${isTree(26, 34, 0.6, S, false)}
            ${buildingSvg(2, 54, 36, wkWinner ? wkWinner.color : '#FF8A3D', S.dark)}
            <line x1="76" y1="32" x2="76" y2="6" stroke="#475569" stroke-width="2.5"/>
            <path d="M77 6 L94 11 L77 17 Z" fill="${wkWinner ? wkWinner.color : '#FFFFFF'}" class="anim-flag"/>
          </svg>
          <div style="padding:3px 10px;border-radius:999px;background:#fff;font-size:11px;font-weight:800;box-shadow:0 3px 10px rgba(15,23,42,.08);white-space:nowrap">
            WEEK ${wkEntry.weekInSeason} ${wkEntry.isCurrent ? `· ${S.emoji} ${S.label}` : wkWinner ? `· ${esc(wkWinner.name)} 👑` : '· DRAW'}
          </div>
        </div>
        ${nodes}
        <div style="position:absolute;bottom:12px;left:12px;right:12px;display:flex;justify-content:space-between;gap:8px">
          <div style="padding:5px 10px;border-radius:12px;background:#fff;font-size:11px;font-weight:800"><span style="color:${me.color}">${esc(me.name)} ${wkEntry[me.id].totalPoints}</span> · <span style="color:${rv.color}">${esc(rv.name)} ${wkEntry[rv.id].totalPoints}</span></div>
          <div style="padding:5px 10px;border-radius:12px;background:#fff;font-size:10px;font-weight:800;max-width:46%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">🤝 ${esc(wkEntry.wager)}</div>
        </div>
      </section>

      <section class="nx-card" style="overflow:hidden">
        <div style="height:82px;display:flex;align-items:center;justify-content:space-between;padding:0 18px;position:relative;background:linear-gradient(90deg, ${me.color} 50%, ${rv.color} 50%)">
          <div style="display:flex;align-items:center;gap:8px;color:#fff">
            ${avatarHtml(me, 'avatar-lg')}
            <div><div style="font-size:14px;font-weight:800">${esc(me.name)}</div><div style="font-size:10px;opacity:.9">${esc(me.titleName)}</div></div>
          </div>
          <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:42px;height:42px;border-radius:999px;background:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-style:italic;font-size:13px;box-shadow:0 4px 12px rgba(15,23,42,.2)">VS</div>
          <div style="display:flex;align-items:center;gap:8px;color:#fff;flex-direction:row-reverse;text-align:right">
            ${avatarHtml(rv, 'avatar-lg')}
            <div><div style="font-size:14px;font-weight:800">${esc(rv.name)}</div><div style="font-size:10px;opacity:.9">${esc(rv.titleName)}</div></div>
          </div>
        </div>
        <div class="card-pad section-stack" style="gap:9px">
          <div style="text-align:center;font-size:11px;font-weight:800;letter-spacing:.14em;color:#64748B">SEASON RIVALRY</div>
          ${statRows.map(([label, x, y]) => {
            const mx = Math.max(1, x, y);
            return `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800">
                  <span style="color:${me.color}">${x}${x > y ? ' ★' : ''}</span>
                  <span style="font-size:11px;color:#475569">${label}</span>
                  <span style="color:${rv.color}">${y > x ? '★ ' : ''}${y}</span>
                </div>
                <div style="margin-top:4px;display:grid;grid-template-columns:1fr 1fr;gap:4px">
                  <div class="bar-track" style="display:flex;justify-content:flex-end"><div class="bar-fill" style="width:${Math.round((x / mx) * 100)}%;background:${playerPaint(me)}"></div></div>
                  <div class="bar-track"><div class="bar-fill" style="width:${Math.round((y / mx) * 100)}%;background:${playerPaint(rv)}"></div></div>
                </div>
              </div>`;
          }).join('')}
        </div>
      </section>

      <section class="nx-card" style="overflow:hidden;background:#FFFDF7">
        <div class="cal-head">
          ${ui.calView === 'bars' ? `<button data-month="-1" class="icon-pill">◀</button>` : '<span style="width:34px"></span>'}
          <div style="text-align:center">
            <div style="font-size:17px;font-weight:800">${ui.calView === 'bars' ? monthName : '12-Week Solo Heatmap'}</div>
            <div style="margin-top:5px">
              <div class="seg-pill" style="background:rgba(255,255,255,.24)">
                <button data-calview="bars" class="seg-opt ${ui.calView === 'bars' ? 'active' : ''}" style="${ui.calView !== 'bars' ? 'color:#fff' : ''}">Rivalry Bars</button>
                <button data-calview="solo" class="seg-opt ${ui.calView === 'solo' ? 'active' : ''}" style="${ui.calView !== 'solo' ? 'color:#fff' : ''}">Solo 12-Wk</button>
              </div>
            </div>
          </div>
          ${ui.calView === 'bars' ? `<button data-month="1" class="icon-pill">▶</button>` : '<span style="width:34px"></span>'}
        </div>

        <div class="card-pad section-stack">
          ${ui.calView === 'bars' ? `
            <div class="grid-3">
              <div style="border-radius:16px;padding:9px;text-align:center;background:${me.color};color:#fff">
                <div style="font-size:17px;font-weight:800">${mTMe} pts</div>
                <div style="font-size:9px;font-weight:700;opacity:.92">${esc(me.name)} · ${mWMe}d won</div>
              </div>
              <div style="border-radius:16px;padding:9px;text-align:center;background:#FEF3C7;color:#92400E">
                <div style="font-size:17px;font-weight:800">⭐ ${mBoth}</div>
                <div style="font-size:9px;font-weight:700">Both 5+ pts</div>
              </div>
              <div style="border-radius:16px;padding:9px;text-align:center;background:${rv.color};color:#fff">
                <div style="font-size:17px;font-weight:800">${mTRv} pts</div>
                <div style="font-size:9px;font-weight:700;opacity:.92">${esc(rv.name)} · ${mWRv}d won</div>
              </div>
            </div>
            <div style="display:flex;gap:6px"><div style="width:48px"></div><div class="cal-days" style="text-align:center;font-size:9px;font-weight:800;color:var(--teal)">${DOW.map((d) => `<span>${d}</span>`).join('')}</div></div>
            <div style="display:flex;flex-direction:column;gap:4px">${calRows}</div>
          ` : `
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div class="seg-pill">
                <button data-solop="${me.id}" class="seg-opt ${ui.soloPlayer === me.id ? 'active' : ''}">${esc(me.name)}</button>
                <button data-solop="${rv.id}" class="seg-opt ${ui.soloPlayer === rv.id ? 'active' : ''}">${esc(rv.name)}</button>
              </div>
              <span style="font-size:11px;font-weight:700;color:#64748B">Last 12 weeks (tap any day)</span>
            </div>
            <div class="solo-grid">${soloCols.join('')}</div>
          `}
        </div>
      </section>

      <section class="nx-card card-pad section-stack" style="background:#FFFDF7">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <strong style="font-size:16px">Message Board</strong>
          <span style="font-size:11px;font-weight:800;color:#64748B">📸 ${myProofTokens}/3 proof calls left</span>
        </div>

        ${openProofs.map((f) => `
          <div style="border-radius:18px;padding:12px;background:#FEF3C7;border:1px solid #FDE68A">
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:34px;height:34px;border-radius:999px;background:#EF4444;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;flex-shrink:0">!</div>
              <div style="flex:1">
                <div style="font-size:11px;font-weight:800;color:#92400E">PROOF QUEST from ${esc(getPlayer(f.actor_id).name)}</div>
                <div style="font-size:12px;font-weight:700">${esc(f.text)}</div>
              </div>
            </div>
            <button data-open-proof="${f.id}" class="nx-btn" style="margin-top:9px;width:100%;padding:9px;border-radius:14px;background:#fff;font-size:12px;font-weight:800">📸 Upload proof photo or receipt</button>
          </div>`).join('')}

        <div style="display:flex;flex-direction:column;gap:9px">
          ${serverState.feed.filter((f) => f.type !== 'proof_request' || f.resolved).slice(0, 12).map((f) => {
            const ac = getPlayer(f.actor_id) || me;
            const isMine = ac.id === me.id;
            const canChallenge = f.type === 'checkin' && !isMine && myProofTokens > 0;
            return `
              <div class="chat-row ${isMine ? 'mine' : ''}">
                ${avatarHtml(ac, 'avatar-sm')}
                <div class="chat-bubble" style="background:${hexRgba(ac.color, 0.12)}">
                  <div style="font-size:10px;font-weight:800;color:${ac.color}">${esc(ac.name)} · <span style="opacity:.65">${timeAgo(f.created_at)}</span></div>
                  <div style="font-size:12px;font-weight:600;margin-top:2px;line-height:1.35">${esc(f.text)}</div>
                  ${f.photo_url ? `<img src="${esc(f.photo_url)}" alt="Proof" class="chat-photo"/>` : ''}
                  ${canChallenge ? `<button data-call-bs="${f.checkin_id || f.id}" data-habit="${f.habit_id}" style="margin-top:6px;padding:3px 8px;border-radius:999px;background:#fff;font-size:10px;font-weight:800;color:#B45309;border:1px solid rgba(15,23,42,.08)">📸 Pics or it didn't happen!</button>` : ''}
                </div>
              </div>`;
          }).join('')}
        </div>

        <form id="banter-form" class="chat-composer">
          <input id="banter-input" class="input-field" maxlength="200" placeholder="Send a cheeky taunt or cheer…" />
          <button type="submit" class="nx-btn btn-dark" style="padding:0 16px">Send</button>
        </form>
        <div class="banter-strip" style="padding-top:2px">
          ${[['👏 GG', 'GG, your island is looking sharp 👏'], ['🔥 On fire', "You're on fire today 🔥"], ['👀 Slacking?', 'I spot weeds on your island… slacking? 👀'], ['🤝 Duo Flame', "Let's both hit 30 base pts for the bridge 🤝"]].map(([l, txt]) => `<button data-banter="${esc(txt)}" class="banter-chip">${l}</button>`).join('')}
        </div>
      </section>
    </div>`;
}

// =========================================================================
// TAB 4: STUDIO (Zoomable Personal Island + Avatar Wardrobe + Prestige)
// =========================================================================
function renderStudio() {
  const me = getPlayer(ui.activePlayer);
  const t = getTheme();
  const S = getSeason();
  const m = me.prestige.metrics;
  const zones = me.island.zones || { unlockedZones: [], nextZone: null, totalZones: 5 };

  const progBar = (prog) => {
    if (!prog) return '';
    const pct = Math.min(100, Math.round((prog.cur / Math.max(1, prog.target)) * 100));
    return `
      <div style="margin-top:6px">
        <div class="bar-track" style="height:5px"><div class="bar-fill" style="width:${pct}%;background:#0F8B8D"></div></div>
        <div style="font-size:9px;font-weight:800;color:#64748B;margin-top:2px">${prog.cur}/${prog.target}</div>
      </div>`;
  };

  let panel = '';
  if (ui.studioTab === 'avatar') {
    const baseOpts = serverState.catalog.avatarBaseOptions;
    const loadout = me.avatar.loadout;
    const unlockedSet = new Set(me.avatar.unlockedIds || []);
    const slots = [
      ['headwear', '🧢 Headwear'],
      ['outfit', '👕 Outfit'],
      ['backCape', '🎒 Back / Cape'],
      ['heldItem', '🏮 Held Item'],
      ['flair', '👑 Flair'],
      ['companion', '🦋 Companion'],
    ];
    panel = `
      <div style="display:flex;align-items:center;gap:14px;padding:10px;border-radius:18px;background:linear-gradient(135deg,#F0FDFA,#FEFCE8);margin-bottom:12px">
        <svg viewBox="-30 -50 60 58" width="76" height="74" style="flex-shrink:0;overflow:visible">${avatarCharacterSvg(me, { x: 0, y: 0, scale: 1.25 })}</svg>
        <div style="flex:1;min-width:0">
          <div style="font-size:14px;font-weight:800">${esc(me.name)}'s Explorer Avatar</div>
          <div style="font-size:11px;color:#475569;margin-top:2px">Starts basic — unlock all 6 gear slots via Treks, Monuments, Seasonal Shops, Excavation & Stretch Stars!</div>
          <div style="font-size:10px;font-weight:800;color:var(--teal);margin-top:4px">${unlockedSet.size} / ${serverState.catalog.avatarItems.length} gear items unlocked</div>
        </div>
      </div>

      <div class="section-stack" style="gap:10px;margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid #F1F5F9">
        <strong style="font-size:12px">Starter Base (Always Free)</strong>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <span style="font-size:11px;font-weight:700;color:#64748B">Skin</span>
          <div style="display:flex;gap:6px">
            ${baseOpts.skinTones.map((hex) => `<button data-av-base="skinTone" data-av-val="${hex}" style="width:24px;height:24px;border-radius:999px;background:${hex};border:${loadout.base.skinTone === hex ? '2.5px solid #0F172A' : '2px solid #fff'};box-shadow:0 1px 4px rgba(0,0,0,.15)"></button>`).join('')}
          </div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <span style="font-size:11px;font-weight:700;color:#64748B">Hair Color</span>
          <div style="display:flex;gap:6px">
            ${baseOpts.hairColors.map((hex) => `<button data-av-base="hairColor" data-av-val="${hex}" style="width:22px;height:22px;border-radius:999px;background:${hex};border:${loadout.base.hairColor === hex ? '2.5px solid #0F8B8D' : '2px solid #fff'}"></button>`).join('')}
          </div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          ${baseOpts.hairStyles.map((hs) => `<button data-av-base="hairStyle" data-av-val="${hs.id}" class="btn-soft" style="padding:5px 9px;font-size:10px;${loadout.base.hairStyle === hs.id ? 'background:#0F172A;color:#fff' : ''}">${hs.name}</button>`).join('')}
        </div>
      </div>

      <div class="section-stack" style="gap:12px">
        ${slots.map(([slotKey, heading]) => {
          const items = serverState.catalog.avatarItems.filter((it) => it.slot === slotKey);
          const equippedId = loadout[`${slotKey}Id`];
          return `
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <span style="font-size:11px;font-weight:800;color:#475569">${heading}</span>
                ${equippedId ? `<button data-av-equip="${slotKey}" data-av-item="" style="font-size:10px;font-weight:800;color:#94A3B8">Clear</button>` : '<span style="font-size:10px;color:#94A3B8">Empty</span>'}
              </div>
              <div class="grid-2">
                ${items.map((it) => {
                  const unlocked = unlockedSet.has(it.id);
                  const eq = equippedId === it.id;
                  const canBuyDrops = !unlocked && it.source === 'dewdrops';
                  return `
                    <button ${canBuyDrops ? `data-av-buy="${it.id}"` : `data-av-equip="${slotKey}" data-av-item="${it.id}"`} ${!unlocked && !canBuyDrops ? 'disabled' : ''} class="studio-card ${eq ? 'equipped' : ''} ${!unlocked && !canBuyDrops ? 'locked' : ''}">
                      <div style="display:flex;align-items:center;gap:7px">
                        <span style="font-size:20px;${unlocked || canBuyDrops ? '' : 'filter:grayscale(1);opacity:.45'}">${it.emoji}</span>
                        <div style="min-width:0">
                          <div style="font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${unlocked ? esc(it.name) : `🔒 ${esc(it.name)}`}</div>
                          <div style="font-size:9px;font-weight:700;color:${eq ? '#EA580C' : unlocked ? '#16A34A' : canBuyDrops ? '#0284C7' : '#64748B'}">${eq ? '✓ Equipped' : unlocked ? 'Tap to wear' : canBuyDrops ? `💧 ${it.cost} Dewdrops` : esc(it.reqLabel)}</div>
                        </div>
                      </div>
                    </button>`;
                }).join('')}
              </div>
            </div>`;
        }).join('')}
      </div>`;
  } else if (ui.studioTab === 'decor') {
    panel = `
      <div style="font-size:12px;font-weight:800;margin-bottom:8px">Personal Island Decor & Landmarks <span style="font-weight:600;color:#64748B">· tap unlocked items to place</span></div>
      <div class="grid-2">
        ${me.prestige.decor.map((d) => {
          const placed = me.placedDecor.includes(d.id);
          return `
            <button data-equip-kind="decor" data-equip-id="${d.id}" ${!d.unlocked ? 'disabled' : ''} class="studio-card ${placed ? 'equipped' : ''} ${!d.unlocked ? 'locked' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start">
                <svg viewBox="${d.id === 'd_balloon' ? '-22 -74 52 80' : d.id === 'd_waterfall' ? '-14 -4 28 60' : d.id === 'd_rainbow' ? '-30 -32 60 36' : '-22 -38 44 44'}" width="46" height="46" style="overflow:visible;${d.unlocked ? '' : 'opacity:.35;filter:grayscale(1)'}">${decorSvg(d.id, 0, 0, me, false)}</svg>
                <span class="rarity-pill rarity-${d.rarity}">${d.rarity}</span>
              </div>
              <div style="font-size:12px;font-weight:800;margin-top:4px">${d.unlocked ? esc(d.name) : `🔒 ${esc(d.name)}`}</div>
              <div style="font-size:10px;color:#64748B;margin-top:2px">${d.unlocked ? (placed ? '✓ Placed on island' : esc(d.desc)) : esc(d.reqLabel)}</div>
              ${!d.unlocked ? progBar(d.progress) : ''}
            </button>`;
        }).join('')}
      </div>
      <div style="margin-top:10px;border-radius:16px;padding:10px 12px;background:#F8FAFC;font-size:11px;line-height:1.45;color:#475569">
        <strong>Personal Island Zones (${zones.unlockedZones.length}/${zones.totalZones}):</strong> ${zones.unlockedZones.map((z) => z.name).join(' → ')}${zones.nextZone ? ` · Next at Lv ${zones.nextZone.minLevel}: <b>${zones.nextZone.name}</b>` : ' · All 5 zones unlocked!'}
      </div>`;
  } else if (ui.studioTab === 'titles') {
    panel = `
      <div style="font-size:12px;font-weight:800;margin-bottom:8px">Player Titles <span style="font-weight:600;color:#64748B">· flex under your name & island</span></div>
      <div class="grid-2">
        ${me.prestige.titles.map((tit) => {
          const eq = me.titleId === tit.id;
          return `
            <button data-equip-kind="title" data-equip-id="${tit.id}" ${!tit.unlocked ? 'disabled' : ''} class="studio-card ${eq ? 'equipped' : ''} ${!tit.unlocked ? 'locked' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span class="rarity-pill rarity-${tit.rarity}">${tit.rarity}</span>
                ${eq ? '<span style="font-size:10px;font-weight:800;color:#EA580C">✓ Active</span>' : ''}
              </div>
              <div style="font-size:12px;font-weight:800;margin-top:6px">${tit.unlocked ? esc(tit.name) : `🔒 ${esc(tit.name)}`}</div>
              <div style="font-size:10px;color:#64748B;margin-top:2px">${esc(tit.reqLabel)}</div>
              ${!tit.unlocked ? progBar(tit.progress) : ''}
            </button>`;
        }).join('')}
      </div>`;
  } else if (ui.studioTab === 'colors') {
    panel = `
      <div style="font-size:12px;font-weight:800;margin-bottom:8px">Signature & Prestige Colors <span style="font-weight:600;color:#64748B">· scoreboard & heatmap</span></div>
      <div class="grid-2">
        ${me.prestige.colors.map((c) => {
          const eq = me.colorId === c.id;
          return `
            <button data-equip-kind="color" data-equip-id="${c.id}" ${!c.unlocked ? 'disabled' : ''} class="studio-card ${eq ? 'equipped' : ''} ${!c.unlocked ? 'locked' : ''}">
              <div style="display:flex;align-items:center;justify-content:space-between">
                <span style="width:28px;height:28px;border-radius:999px;background:${c.gradient || c.hex};border:2px solid #fff;box-shadow:0 2px 6px rgba(15,23,42,.16)"></span>
                <span class="rarity-pill rarity-${c.rarity}">${c.source === 'merit' ? 'PRESTIGE' : 'FREE'}</span>
              </div>
              <div style="font-size:12px;font-weight:800;margin-top:6px">${c.unlocked ? esc(c.name) : `🔒 ${esc(c.name)}`}</div>
              <div style="font-size:10px;color:#64748B;margin-top:2px">${eq ? '✓ Equipped' : c.reqLabel ? esc(c.reqLabel) : 'Basic palette'}</div>
              ${!c.unlocked ? progBar(c.progress) : ''}
            </button>`;
        }).join('')}
      </div>`;
  } else {
    const slots = [
      ['roof', '🏠 Building Roof Paint'],
      ['balloon', '🎈 Balloon Palette'],
      ['rock', '🪨 Island Cliff Stone'],
      ['water', '⛲ Fountain & Water Tint'],
    ];
    panel = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <strong style="font-size:12px">Customize Unlocked Island Variants</strong>
        <span style="padding:3px 9px;border-radius:999px;background:#E0F2FE;color:#0369A1;font-size:11px;font-weight:800">💧 ${me.dewdrops} Dewdrops</span>
      </div>
      <div class="section-stack" style="gap:12px">
        ${slots.map(([slot, heading]) => `
          <div>
            <div style="font-size:11px;font-weight:800;color:#475569;margin-bottom:6px">${heading}</div>
            <div class="grid-2">
              ${serverState.catalog.variants[slot].map((v) => {
                const owned = me.ownedVariants.includes(v.id);
                const eq = me.equippedVariants?.[slot] === v.id;
                const swatch = Array.isArray(v.value)
                  ? `linear-gradient(135deg,${v.value[0]} 50%,${v.value[1]} 50%)`
                  : v.value || me.color;
                return `
                  <button data-equip-kind="variant" data-equip-slot="${slot}" data-equip-id="${v.id}" class="studio-card ${eq ? 'equipped' : ''}">
                    <div style="display:flex;align-items:center;gap:8px">
                      <span style="width:22px;height:22px;border-radius:999px;background:${swatch};border:2px solid #fff;box-shadow:0 1px 4px rgba(15,23,42,.15);flex-shrink:0"></span>
                      <div style="min-width:0">
                        <div style="font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(v.name)}</div>
                        <div style="font-size:10px;font-weight:700;color:${eq ? '#EA580C' : owned ? '#16A34A' : '#0284C7'}">${eq ? '✓ Equipped' : owned ? 'Owned · Tap to use' : `💧 ${v.cost} Dewdrops`}</div>
                      </div>
                    </div>
                  </button>`;
              }).join('')}
            </div>
          </div>`).join('')}
      </div>`;
  }

  return `
    <div class="page-pad section-stack">
      ${topbarHtml(false)}
      <div>
        <h1 class="page-title">Island Studio</h1>
        <p class="page-sub" style="color:var(--teal)">Zoom into your personal island & dress your Explorer Avatar</p>
      </div>

      <section class="nx-card" style="overflow:hidden">
        <div id="studio-zoom-stage" class="zoom-stage" style="background:linear-gradient(180deg, ${S.skyTop}, ${S.skyMid})">
          <div class="rays" style="opacity:.22"></div>
          <div id="studio-zoom-viewport" class="zoom-viewport" style="transform:translate(${ui.islandPanX}px,${ui.islandPanY}px) scale(${ui.islandZoom})">
            ${islandFocusSvg(me, t)}
          </div>
          <div style="position:absolute;top:10px;left:10px;z-index:6;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.92);font-size:11px;font-weight:800;box-shadow:var(--shadow-sm)">Lv ${m.level} · ${zones.unlockedZones.length}/${zones.totalZones} Zones</div>
          <div style="position:absolute;top:10px;right:10px;z-index:6;display:flex;gap:5px">
            <span style="padding:4px 9px;border-radius:999px;background:rgba(255,255,255,.92);font-size:11px;font-weight:800;box-shadow:var(--shadow-sm)">💧 ${me.dewdrops}</span>
            <span style="padding:4px 9px;border-radius:999px;background:rgba(255,255,255,.92);font-size:11px;font-weight:800;box-shadow:var(--shadow-sm)">🔑 ${me.chestKeys}</span>
          </div>
          <div style="position:absolute;bottom:10px;left:10px;z-index:6;padding:3px 9px;border-radius:999px;background:rgba(15,23,42,.65);color:#fff;font-size:10px;font-weight:700">Drag to pan · ${Math.round(ui.islandZoom * 100)}%</div>
          <div class="zoom-controls">
            <button id="zoom-out" class="zoom-btn" title="Zoom out">−</button>
            <button id="zoom-reset" class="zoom-btn" style="font-size:11px" title="Reset view">↺</button>
            <button id="zoom-in" class="zoom-btn" title="Zoom in">+</button>
          </div>
        </div>
        <div style="padding:10px 14px;display:flex;align-items:center;gap:10px;background:${playerPaint(me)};color:#fff">
          <span style="font-size:15px;font-weight:800">${esc(me.name)}</span>
          <div class="bar-track" style="flex:1;height:10px;background:rgba(255,255,255,.3)"><div class="bar-fill" style="width:${Math.round(m.xp * 100)}%;background:#FDE047"></div></div>
          <span style="font-size:11px;font-weight:800">${m.totalPoints} XP</span>
        </div>
      </section>

      <div class="seg-pill" style="width:100%;display:grid;grid-template-columns:repeat(5,1fr);background:#fff;padding:4px;box-shadow:var(--shadow-sm)">
        ${[['avatar', 'Avatar'], ['decor', 'Decor'], ['titles', 'Titles'], ['colors', 'Colors'], ['recolor', 'Paint']].map(([id, lbl]) => `
          <button data-studiotab="${id}" class="seg-opt ${ui.studioTab === id ? 'active' : ''}" style="padding:5px 4px;font-size:10px;${ui.studioTab === id ? 'background:#0F172A;color:#fff' : ''}">${lbl}</button>`).join('')}
      </div>

      <section class="nx-card card-pad">${panel}</section>

      <section class="nx-card card-pad" style="display:flex;align-items:center;gap:12px;background:linear-gradient(155deg,#FFF5D6,#FFE4CC)">
        <div class="${me.chestKeys > 0 ? 'anim-bounce' : ''}">${ICONS.chest(48, 42)}</div>
        <div style="flex:1">
          <strong style="font-size:15px">Daily Treasure Chest</strong>
          <div style="font-size:11px;color:#78350F;margin-top:2px">Clear all daily habits for a key. 4% lucky jackpot for Star Observatory!</div>
        </div>
        <button id="chest-btn" class="nx-btn" style="background:#fff;border-radius:14px;padding:9px 13px;font-size:12px;font-weight:800">OPEN (${me.chestKeys})</button>
      </section>

      <section class="nx-card card-pad section-stack" style="gap:8px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <strong style="font-size:16px">Trophy Room</strong>
          <button id="sound-btn" class="btn-soft">${ui.soundOn ? '🔊 Sound On' : '🔇 Muted'}</button>
        </div>
        ${serverState.weeklyHistory.map((w) => {
          const wp = !w.isCurrent && w.match.winnerId !== 'draw' ? getPlayer(w.match.winnerId) : null;
          return `
            <div style="display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:16px;background:${wp ? hexRgba(wp.color, 0.12) : '#F8FAFC'}">
              <div style="font-size:22px">${w.isCurrent ? '⏳' : wp ? '🏆' : '🤝'}</div>
              <div style="flex:1;min-width:0">
                <div style="font-size:12px;font-weight:800">S${w.seasonNum} W${w.weekInSeason} · ${w.isCurrent ? 'In progress' : wp ? `${esc(wp.name)} won (${w.p1.totalPoints}–${w.p2.totalPoints})` : `Draw (${w.p1.totalPoints}–${w.p2.totalPoints})`}</div>
                <div style="font-size:11px;color:#64748B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(w.wager)}${w.match.tieBreaker && !w.isCurrent ? ` · ${esc(w.match.tieBreaker)}` : ''}</div>
              </div>
              ${!w.isCurrent ? `<button data-paid="${w.weekStart}" class="nx-btn" style="border-radius:999px;padding:5px 10px;font-size:10px;font-weight:800;background:${w.wagerPaid ? '#22C55E' : '#fff'};color:${w.wagerPaid ? '#fff' : '#0F172A'}">${w.wagerPaid ? '✓ PAID' : 'OWED'}</button>` : ''}
            </div>`;
        }).join('')}
      </section>
    </div>`;
}

// =========================================================================
// SHEETS & OVERLAYS (Visit Zoom, Shared Island, Temp Island, Numeric Stretch, Lineup)
// =========================================================================
function bindPanZoomStage(stageId, viewportId, initZoom = 1.15) {
  const stage = document.getElementById(stageId);
  const vp = document.getElementById(viewportId);
  if (!stage || !vp) return;
  let z = initZoom;
  let px = stageId === 'studio-zoom-stage' ? ui.islandPanX : 0;
  let py = stageId === 'studio-zoom-stage' ? ui.islandPanY : 0;
  let dragging = false;
  let sx = 0, sy = 0;

  const apply = () => {
    z = Math.max(0.95, Math.min(2.3, z));
    px = Math.max(-130, Math.min(130, px));
    py = Math.max(-90, Math.min(90, py));
    vp.style.transform = `translate(${px}px,${py}px) scale(${z})`;
    if (stageId === 'studio-zoom-stage') {
      ui.islandZoom = z;
      ui.islandPanX = px;
      ui.islandPanY = py;
    }
  };
  stage.onpointerdown = (e) => {
    if (e.target.closest('button')) return;
    dragging = true;
    sx = e.clientX - px;
    sy = e.clientY - py;
    stage.setPointerCapture?.(e.pointerId);
  };
  stage.onpointermove = (e) => {
    if (!dragging) return;
    px = e.clientX - sx;
    py = e.clientY - sy;
    apply();
  };
  stage.onpointerup = () => { dragging = false; };
  stage.onpointercancel = () => { dragging = false; };
  const zin = stage.querySelector('#zoom-in, #vzoom-in');
  const zout = stage.querySelector('#zoom-out, #vzoom-out');
  const zres = stage.querySelector('#zoom-reset, #vzoom-reset');
  if (zin) zin.onclick = () => { z += 0.25; apply(); sfxTick(); };
  if (zout) zout.onclick = () => { z -= 0.25; apply(); sfxTick(); };
  if (zres) zres.onclick = () => { z = 1.08; px = 0; py = 0; apply(); sfxTick(); };
}

function openVisitSheet(pid) {
  const p = getPlayer(pid);
  const me = getPlayer(ui.activePlayer);
  const mine = pid === me.id;
  const st = p.island;
  const S = getSeason();
  const t = getTheme();
  const zones = st.zones?.unlockedZones || [];
  sfxBloop();
  const tile = (label, big, sub) => `
    <div style="border-radius:16px;border:1px solid rgba(15,23,42,.07);padding:10px;background:#fff">
      <div style="font-size:10px;font-weight:800;color:#64748B">${label}</div>
      <div style="font-size:16px;font-weight:800;margin-top:2px">${big}</div>
      <div style="font-size:10px;color:#64748B">${sub}</div>
    </div>`;
  openSheet(`
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div>
        <div style="font-size:20px;font-weight:800">${mine ? 'Your Personal Island' : `${esc(p.name)}'s Island`}</div>
        <div style="font-size:12px;font-weight:700;color:${p.color}">${esc(p.titleName)} · Lv ${p.prestige.metrics.level} · ${zones.length}/5 Zones</div>
      </div>
      <button id="sh-close" class="icon-pill">✕</button>
    </div>
    <div id="visit-zoom-stage" class="zoom-stage" style="height:260px;border-radius:20px;background:linear-gradient(180deg,${S.skyTop},${S.skyMid})">
      <div id="visit-zoom-vp" class="zoom-viewport" style="transform:scale(1.22)">${islandFocusSvg(p, t)}</div>
      <div class="zoom-controls">
        <button id="vzoom-out" class="zoom-btn">−</button>
        <button id="vzoom-reset" class="zoom-btn" style="font-size:11px">↺</button>
        <button id="vzoom-in" class="zoom-btn">+</button>
      </div>
    </div>
    <div class="grid-2">
      ${tile('🌳 TREES', st.trees, `${st.streak}-day active streak`)}
      ${tile('🗺️ ZONES', `${zones.length}/5`, zones[zones.length - 1]?.name || 'Starter Cove')}
      ${tile('🏗️ BUILDING', esc(st.tierName), st.nextTierName ? `${st.toNext} hard clears → ${st.nextTierName}` : 'Max tier!')}
      ${tile('🌟 STRETCH', p.stretch.totalStretchStars, 'Lifetime standout days')}
    </div>
    ${mine
      ? `<button id="visit-edit" class="nx-btn btn-primary" style="width:100%">✨ Open Full Island & Avatar Studio</button>`
      : `<button id="visit-cheer" class="nx-btn btn-primary" style="width:100%">👋 Leave a Cheer on ${esc(p.name)}'s Island</button>`}`);
  bindPanZoomStage('visit-zoom-stage', 'visit-zoom-vp', 1.22);
  document.getElementById('sh-close').onclick = closeSheet;
  const edit = document.getElementById('visit-edit');
  if (edit) edit.onclick = () => { closeSheet(); ui.tab = 'camp'; render(); scrollTo({ top: 0 }); };
  const cheer = document.getElementById('visit-cheer');
  if (cheer) cheer.onclick = async () => {
    const msg = `Visited your zoomed-in island and left a cheer 👋 That ${st.tierName.toLowerCase()} looks awesome!`;
    closeSheet();
    ui.bubble = { playerId: me.id, text: `Nice island, ${p.name}! 👋` };
    const r = await api('/api/banter', { actorId: me.id, text: msg, type: 'cheer' });
    sfxCoin();
    toast(`Cheer sent to ${p.name}!`);
    applyState(r.state);
  };
}

function openSharedIslandSheet() {
  const me = getPlayer(ui.activePlayer);
  const rv = getPlayer(otherId());
  const w = serverState.world;
  const br = w.bridge;
  const sh = w.sharedIsland;
  const S = getSeason();
  const activeMon = sh.monuments.find((m) => m.isActive);
  const pause = w.pause;
  sfxBloop();

  openSheet(`
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div>
        <div style="font-size:19px;font-weight:800">🏛️ Shared Island & Bridge Pact</div>
        <div style="font-size:11px;color:#64748B">Stage ${sh.stage}/6 · Only Duo habits build & repair the bridge</div>
      </div>
      <button id="sh-close" class="icon-pill">✕</button>
    </div>

    ${br.fogActive ? `
      <div style="border-radius:16px;padding:12px;background:#FEF2F2;border:1px solid #FECACA;color:#991B1B;font-size:12px">
        <strong>🌫️ Bridge Cracked (${br.cracks}/${br.maxCracks}) — Shared Island Locked!</strong>
        <div style="margin-top:3px">Complete <b>all daily duo habits together</b> to repair 1 crack/day and clear the fog.</div>
      </div>` : !br.isComplete ? `
      <div style="border-radius:16px;padding:12px;background:#FFF7ED;border:1px solid #FED7AA;color:#9A3412;font-size:12px">
        <strong>🌉 Bridge Under Construction (${br.segmentsBuilt}/${br.segmentsRequired} days)</strong>
        <div style="margin-top:3px">Hit all daily duo habits together to unlock your Shared Island & Monuments!</div>
      </div>` : `
      <div style="border-radius:16px;padding:10px 12px;background:#ECFDF5;color:#065F46;font-size:11px;font-weight:700">
        ✅ Bridge Intact · 🔥 ${br.streakDays}d Duo Streak (+${br.streakBonusPct}%) · Pact ${br.pactMultiplier}× · Hit all duo habits = Advance · Hit some = Hold Steady · Miss all = Crack
      </div>`}

    <div class="grid-4" style="text-align:center">
      ${[['🪙', w.bank.duoCoins, 'Duo Coins'], ['🧱', w.bank.materials, 'Materials'], ['🪨', w.bank.rareMaterials, 'Rare Mats'], ['🗝️', w.bank.keystones, 'Keystones']].map(([ic, v, lbl]) => `
        <div style="border-radius:14px;padding:8px 4px;background:#F8FAFC;border:1px solid rgba(15,23,42,.06)">
          <div style="font-size:15px;font-weight:800">${ic} ${v}</div>
          <div style="font-size:9px;font-weight:700;color:#64748B">${lbl}</div>
        </div>`).join('')}
    </div>

    ${w.activeBlessing ? `
      <div style="border-radius:14px;padding:9px 12px;background:#FEF3C7;font-size:11px;font-weight:700;color:#92400E">
        ${w.activeBlessing.emoji} Active Blessing: <b>${esc(w.activeBlessing.name)}</b> — ${esc(w.activeBlessing.desc)}
      </div>` : ''}

    <div style="border-radius:16px;padding:10px 12px;background:${pause.isPaused ? '#EFF6FF' : '#F8FAFC'};display:flex;align-items:center;justify-content:space-between;gap:8px">
      <div style="font-size:11px">
        <strong>⏸️ Mutual Pause Pact</strong>
        <div style="color:#64748B">${pause.isPaused ? 'Active — bridge & streak safely frozen.' : pause.requestedBy ? (pause.requestedBy === me.id ? `Waiting for ${esc(rv.name)} to confirm pause…` : `${esc(rv.name)} requested a Pause Pact!`) : 'Freeze cracks & fog together for travel/sick days.'}</div>
      </div>
      ${pause.isPaused
        ? `<button id="pause-resume" class="btn-soft" style="background:#0F172A;color:#fff">Resume</button>`
        : pause.requestedBy === me.id
          ? `<button id="pause-cancel" class="btn-soft">Cancel</button>`
          : `<button id="pause-req" class="btn-soft" style="background:#2563EB;color:#fff">${pause.requestedBy ? 'Accept Pause' : 'Request'}</button>`}
    </div>

    <div>
      <strong style="font-size:13px">Monuments (Grow Your Shared Island)</strong>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
        ${sh.monuments.map((m) => `
          <div style="border-radius:16px;padding:10px 12px;background:${m.completed ? '#ECFDF5' : m.isActive ? '#FFF7ED' : '#F8FAFC'};border:1px solid ${m.isActive ? '#FB923C' : 'rgba(15,23,42,.07)'}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <div style="font-size:13px;font-weight:800">${m.emoji} ${esc(m.name)} ${m.completed ? '✓' : m.isActive ? `(${m.pct}%)` : ''}</div>
              ${m.completed
                ? `<span class="rarity-pill rarity-mythic">BUILT</span>`
                : m.isActive
                  ? `<button data-mon-contribute="${m.id}" ${!br.sharedAccessible ? 'disabled' : ''} class="nx-btn btn-primary" style="padding:6px 11px;font-size:11px">Build +</button>`
                  : `<button data-mon-select="${m.id}" ${!br.sharedAccessible ? 'disabled' : ''} class="btn-soft" style="padding:5px 9px;font-size:10px">Focus</button>`}
            </div>
            <div style="font-size:10px;color:#475569;margin-top:3px"><b>Perk:</b> ${esc(m.perk)} · <b>Expands:</b> ${esc(m.expansionName)}</div>
            ${!m.completed ? `
              <div class="bar-track" style="margin-top:6px;height:6px"><div class="bar-fill" style="width:${m.pct}%;background:#F97316"></div></div>
              <div style="font-size:10px;font-weight:700;color:#64748B;margin-top:4px">🧱 ${m.materialsPaid}/${m.materials} · 🗝️ ${m.keystonesPaid}/${m.keystones} · 🪨 ${m.rareMaterialsPaid}/${m.rareMaterials}</div>
            ` : ''}
          </div>`).join('')}
      </div>
    </div>

    <div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <strong style="font-size:13px">Shared Island Decor (Either Player Can Move)</strong>
        <span style="font-size:10px;color:#64748B">Tap pin, then tap land to move</span>
      </div>
      <div id="shared-canvas" class="shared-stage-box" style="margin-top:8px;background:linear-gradient(180deg,${S.skyTop} 0%, ${S.grass} 55%, ${S.lip} 100%)">
        <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:.22;font-size:12px;font-weight:800;pointer-events:none">SHARED ISLAND STAGE ${sh.stage}</div>
        ${sh.placedDecor.map((pd) => {
          const item = serverState.catalog.sharedDecor.find((x) => x.id === pd.id);
          return `<button data-shared-pin="${pd.id}" class="shared-decor-pin ${ui.selectedSharedDecor === pd.id ? 'selected' : ''}" style="left:${pd.x}%;top:${pd.y}%">${item?.emoji || '✨'}</button>`;
        }).join('')}
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
        ${serverState.catalog.sharedDecor.map((sd) => {
          const owned = sh.ownedDecor.includes(sd.id);
          const placed = sh.placedDecor.some((p) => p.id === sd.id);
          return `<button data-shared-toggle="${sd.id}" ${!owned || !br.sharedAccessible ? 'disabled' : ''} class="btn-soft" style="padding:6px 10px;font-size:11px;${placed ? 'background:#FFF7ED;border:1px solid #FB923C;color:#C2410C' : ''}">${owned ? sd.emoji : '🔒'} ${esc(sd.name)}</button>`;
        }).join('')}
      </div>
    </div>

    <button id="open-milestones-link" class="btn-soft" style="width:100%">🏆 Real-Life Duo Milestones ›</button>`);

  document.getElementById('sh-close').onclick = closeSheet;
  document.getElementById('open-milestones-link').onclick = () => openMilestonesSheet();

  const pauseReq = document.getElementById('pause-req');
  if (pauseReq) pauseReq.onclick = async () => {
    const r = await api('/api/duo/pause', { playerId: me.id, action: 'request' });
    sfxBloop();
    applyState(r.state);
    openSharedIslandSheet();
  };
  const pauseCancel = document.getElementById('pause-cancel');
  if (pauseCancel) pauseCancel.onclick = async () => {
    const r = await api('/api/duo/pause', { playerId: me.id, action: 'cancel' });
    applyState(r.state);
    openSharedIslandSheet();
  };
  const pauseResume = document.getElementById('pause-resume');
  if (pauseResume) pauseResume.onclick = async () => {
    const r = await api('/api/duo/pause', { playerId: me.id, action: 'resume' });
    sfxCoin();
    applyState(r.state);
    openSharedIslandSheet();
  };

  document.querySelectorAll('[data-mon-select]').forEach((el) => {
    el.onclick = async () => {
      try {
        const r = await api('/api/duo/monument', { playerId: me.id, action: 'select', monumentId: el.dataset.monSelect });
        sfxTick();
        applyState(r.state);
        openSharedIslandSheet();
      } catch (err) { toast(err.message); }
    };
  });
  document.querySelectorAll('[data-mon-contribute]').forEach((el) => {
    el.onclick = async () => {
      try {
        const r = await api('/api/duo/monument', { playerId: me.id, action: 'contribute', monumentId: el.dataset.monContribute });
        sfxCoin();
        if (r.justCompleted) {
          sfxClear();
          confetti('#F59E0B');
          showBanner(r.monument.emoji, `${r.monument.name} Built!`, `Shared Island expanded!`, '#D97706');
        } else {
          toast('Contributed to Monument! 🧱');
        }
        applyState(r.state);
        openSharedIslandSheet();
      } catch (err) { toast(err.message); }
    };
  });

  document.querySelectorAll('[data-shared-toggle]').forEach((el) => {
    el.onclick = async () => {
      try {
        const r = await api('/api/duo/shared-decor', { action: 'toggle', decorId: el.dataset.sharedToggle });
        sfxTick();
        applyState(r.state);
        openSharedIslandSheet();
      } catch (err) { toast(err.message); }
    };
  });
  document.querySelectorAll('[data-shared-pin]').forEach((el) => {
    el.onclick = (e) => {
      e.stopPropagation();
      ui.selectedSharedDecor = ui.selectedSharedDecor === el.dataset.sharedPin ? null : el.dataset.sharedPin;
      openSharedIslandSheet();
    };
  });
  const sharedCanvas = document.getElementById('shared-canvas');
  if (sharedCanvas) {
    sharedCanvas.onclick = async (e) => {
      if (!ui.selectedSharedDecor || !br.sharedAccessible) return;
      const rect = sharedCanvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      try {
        const r = await api('/api/duo/shared-decor', { action: 'move', decorId: ui.selectedSharedDecor, x, y });
        ui.selectedSharedDecor = null;
        sfxTick();
        applyState(r.state);
        openSharedIslandSheet();
      } catch (err) { toast(err.message); }
    };
  }
}

function openTempIslandSheet() {
  const me = getPlayer(ui.activePlayer);
  const rv = getPlayer(otherId());
  const w = serverState.world;
  const br = w.bridge;
  const ti = w.tempIsland;
  const S = getSeason();
  sfxBloop();

  if (!ti || !ti.isActive) {
    const hasLh = w.sharedIsland.monuments.find((m) => m.id === 'm_lighthouse')?.completed;
    openSheet(`
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div style="font-size:19px;font-weight:800">${S.tempIsland.emoji} ${esc(S.tempIsland.name)}</div>
        <button id="sh-close" class="icon-pill">✕</button>
      </div>
      <div style="border-radius:18px;padding:16px;background:#F8FAFC;text-align:center">
        <div style="font-size:38px">${hasLh ? '🗼' : '🌫️'}</div>
        <div style="font-size:14px;font-weight:800;margin-top:6px">${hasLh ? `Lighthouse Charging: ${br.weeklyAdvanceCount} / ${br.tempIslandChargeTarget} Duo Days` : 'Build The Lighthouse First!'}</div>
        <p style="font-size:12px;color:#64748B;margin:6px 0 0">${hasLh ? `Hit 4 complete duo days this week to summon ${S.tempIsland.name} for 72 hours (5×5 excavation, seasonal shop, 1v1 ${S.tempIsland.miniGame.name} duel, and ${S.tempIsland.blessing.name} blessing).` : 'Finish Monument #1 (The Lighthouse) on your Shared Island to summon weekly Seasonal Temporary Islands!'}</p>
      </div>`);
    document.getElementById('sh-close').onclick = closeSheet;
    return;
  }

  const myShovels = ti.shovels[me.id] || 0;
  const myScore = me.id === 'p1' ? ti.miniGame.p1Score : ti.miniGame.p2Score;
  const rvScore = rv.id === 'p1' ? ti.miniGame.p1Score : ti.miniGame.p2Score;
  const lootIcon = (loot) => loot === 'relic' ? '✨' : loot === 'rare_mat' ? '🪨' : loot === 'coins' ? '🪙' : '·';

  openSheet(`
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div>
        <div style="font-size:19px;font-weight:800">${ti.meta.emoji} ${esc(ti.meta.name)}</div>
        <div style="font-size:11px;color:#64748B">${S.emoji} ${S.label} · ⏱ ${ti.hoursLeft}h remaining · 🪙 ${w.bank.duoCoins} Duo Coins</div>
      </div>
      <button id="sh-close" class="icon-pill">✕</button>
    </div>

    ${!ti.canBoard ? `
      <div style="border-radius:14px;padding:10px 12px;background:#FEF2F2;color:#991B1B;font-size:12px;font-weight:700">
        🌫️ Bridge has ${br.cracks} crack${br.cracks > 1 ? 's' : ''}! Repair the bridge before this island drifts away in ${ti.hoursLeft}h!
      </div>` : ''}

    <div style="border-radius:18px;padding:12px;background:#FFFBEB;border:1px solid #FDE68A">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <strong style="font-size:13px">⛏️ Shared 5×5 Excavation (${ti.dugCount}/25)</strong>
        <span style="padding:3px 9px;border-radius:999px;background:#fff;font-size:11px;font-weight:800;color:#B45309">Shovels: ${myShovels}</span>
      </div>
      ${ti.relicHint ? `<div style="font-size:10px;font-weight:800;color:#6D28D9;margin-bottom:6px">🔭 Observatory Radar: Hidden Relic in the ${ti.relicHint}!</div>` : ''}
      <div class="exc-grid">
        ${ti.grid.map((tile) => `
          <button data-dig="${tile.idx}" ${tile.dug || !ti.canBoard || myShovels <= 0 ? 'disabled' : ''} class="exc-tile ${tile.dug ? `dug glim-${tile.glimmer}` : ''}">
            <span>${tile.dug ? lootIcon(tile.loot) : '🏝️'}</span>
            ${tile.dug ? `<span class="exc-hint-dot">${tile.glimmer === 'hot' ? '🔥' : tile.glimmer === 'warm' ? '✨' : ''}</span>` : ''}
          </button>`).join('')}
      </div>
      <div style="font-size:10px;color:#78350F;margin-top:6px">High-chance push-your-luck grid (25 squares): 🔥 = Relic adjacent · ✨ = Rare Mat adjacent · Dig 10+ tiles for Blessing!</div>
    </div>

    <div style="border-radius:18px;padding:12px;background:linear-gradient(135deg,#EEF2FF,#F5F3FF);border:1px solid #DDD6FE">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <strong style="font-size:13px">🎮 1v1 Partner Mini-Game: ${esc(ti.miniGame.name)}</strong>
        <span class="rarity-pill rarity-epic">+30 🪙 / +2 ⛏️</span>
      </div>
      <div style="font-size:11px;color:#475569;margin-top:3px">${esc(ti.miniGame.instructions)}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12px;font-weight:800">
        <span style="color:${me.color}">${esc(me.name)}: ${myScore !== null && myScore !== undefined ? myScore : 'Not played'}</span>
        <span style="color:${rv.color}">${esc(rv.name)}: ${rvScore !== null && rvScore !== undefined ? (ti.miniGame.settled ? rvScore : 'Ready ✓') : 'Waiting…'}</span>
      </div>
      ${myScore === null || myScore === undefined
        ? `<button id="play-minigame-btn" ${!ti.canBoard ? 'disabled' : ''} class="nx-btn btn-primary" style="width:100%;margin-top:8px">Play ${ti.miniGame.emoji} ${esc(ti.miniGame.name)} (${ti.miniGame.durationSec}s)</button>`
        : ti.miniGame.settled
          ? `<div style="margin-top:8px;font-size:11px;font-weight:800;color:#6D28D9;text-align:center">${ti.miniGame.winnerId === 'draw' ? '🤝 Exact tie! Both earned +25 Duo Coins & +2 Shovels!' : `👑 ${esc(getPlayer(ti.miniGame.winnerId)?.name || 'Winner')} won the Weekly Duel Crown!`}</div>`
          : `<div style="margin-top:8px;font-size:11px;font-weight:700;color:#64748B;text-align:center">Your score (${myScore}) is locked in! Waiting for ${esc(rv.name)} to play.</div>`}
    </div>

    <div style="border-radius:16px;padding:10px 12px;background:${ti.blessingClaimed ? '#ECFDF5' : '#F8FAFC'};font-size:11px">
      <strong>${ti.meta.blessing.emoji} Seasonal Blessing: ${esc(ti.meta.blessing.name)}</strong> ${ti.blessingClaimed ? '<span style="color:#16A34A;font-weight:800">✓ ACTIVE</span>' : '<span style="color:#64748B">(Dig 10 tiles or both play mini-game)</span>'}
      <div style="color:#475569;margin-top:2px">${esc(ti.meta.blessing.desc)}</div>
    </div>

    <div>
      <strong style="font-size:13px">🛍️ Seasonal Limited Shop (🪙 ${w.bank.duoCoins} Duo Coins)</strong>
      <div class="grid-2" style="margin-top:8px">
        ${ti.shopOffers.map((of) => `
          <button data-temp-buy="${of.id}" ${of.bought || !ti.canBoard || w.bank.duoCoins < of.cost ? 'disabled' : ''} class="studio-card ${of.bought ? 'equipped' : ''}">
            <div style="font-size:20px">${of.emoji}</div>
            <div style="font-size:11px;font-weight:800;margin-top:4px">${esc(of.name)}</div>
            <div style="font-size:10px;font-weight:700;color:${of.bought ? '#16A34A' : '#D97706'};margin-top:2px">${of.bought ? '✓ Purchased' : `🪙 ${of.cost} Duo Coins`}</div>
          </button>`).join('')}
      </div>
    </div>`);

  document.getElementById('sh-close').onclick = closeSheet;

  document.querySelectorAll('[data-dig]').forEach((el) => {
    el.onclick = async () => {
      try {
        const r = await api('/api/temp-island/dig', { playerId: me.id, tileIdx: Number(el.dataset.dig) });
        if (r.relicItem) { sfxItem(); confetti('#F59E0B'); showBanner(r.relicItem.emoji, 'SEASONAL RELIC!', r.relicItem.name, '#D97706'); }
        else if (r.tile.loot !== 'empty') sfxCoin();
        else sfxTick();
        toast(r.rewardText);
        applyState(r.state);
        openTempIslandSheet();
      } catch (err) { toast(err.message); }
    };
  });

  document.querySelectorAll('[data-temp-buy]').forEach((el) => {
    el.onclick = async () => {
      try {
        const r = await api('/api/temp-island/shop', { playerId: me.id, offerId: el.dataset.tempBuy });
        sfxCoin();
        toast(`Unlocked ${r.offer.emoji} ${r.offer.name}!`);
        applyState(r.state);
        openTempIslandSheet();
      } catch (err) { toast(err.message); }
    };
  });

  const playBtn = document.getElementById('play-minigame-btn');
  if (playBtn) {
    playBtn.onclick = () => {
      closeSheet();
      const ov = document.getElementById('overlay-layer');
      ov.innerHTML = `<div id="mg-box" class="nx-card anim-page" style="width:100%;max-width:390px;padding:16px"></div>`;
      ov.classList.remove('hidden');
      runSeasonalMiniGame({
        mountEl: document.getElementById('mg-box'),
        miniGame: ti.miniGame,
        season: S,
        sfx: { tick: sfxTick, coin: sfxCoin },
        onFinish: async (finalScore) => {
          closeOverlay();
          try {
            const r = await api('/api/temp-island/minigame', { playerId: me.id, score: finalScore });
            sfxClear();
            confetti('#A855F7');
            showBanner(ti.miniGame.emoji, `Score: ${finalScore}!`, r.settledNow ? 'Match settled — rewards granted!' : `Waiting for ${rv.name}'s turn`, '#7C3AED');
            applyState(r.state);
            setTimeout(() => openTempIslandSheet(), 1400);
          } catch (err) { toast(err.message); }
        },
      });
    };
  }
}

function openDoubleDownSheet(targetWeek) {
  const me = getPlayer(ui.activePlayer);
  const rv = getPlayer(otherId());
  const isCurrentWk = targetWeek === serverState.currentWeek;
  const dailyHabits = serverState.habits.filter(
    (h) => h.approval_status === 'approved' && h.cadence === 'daily' && (h.owner_id === 'shared' || h.owner_id === me.id)
  );
  const existing = (serverState.doubleDowns || []).find((d) => d.player_id === me.id && d.week_start === targetWeek) || null;
  const rvPick = (serverState.doubleDowns || []).find((d) => d.player_id === rv.id && d.week_start === targetWeek) || null;

  openSheet(`
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div style="font-size:18px;font-weight:800">⚡ Weekly Double Down</div>
      <button id="sh-close" class="icon-pill">✕</button>
    </div>
    <div style="border-radius:16px;padding:12px;background:#FFFBEB;border:1px solid #FDE68A;font-size:12px;color:#78350F;line-height:1.45">
      <div style="font-weight:800;color:#92400E">${isCurrentWk ? `This week (${targetWeek}) · Grace until Mon 12:00 PM` : `Next week (starts Mon ${targetWeek})`}</div>
      <div style="margin-top:4px">Pick <b>1 daily habit</b> to hit all <b>7/7 days</b> Mon–Sun (full completions only; Mutual Pause days are excused). Blind reveal at <b>Monday 12:00 PM</b>!</div>
      ${rvPick ? `<div style="margin-top:5px;font-weight:800;color:#B45309">🔒 ${esc(rv.name)} has already committed a secret pick!</div>` : ''}
    </div>
    ${dailyHabits.length ? `
      <div style="display:flex;flex-direction:column;gap:8px">
        ${dailyHabits.map((h) => {
          const st = ddStakes(h.difficulty);
          const selected = existing && existing.habit_id === h.id;
          const doneMon = isCurrentWk && serverState.checkins.some((c) => c.habit_id === h.id && c.player_id === me.id && c.date_str === targetWeek && c.status === 'completed');
          return `
            <button data-dd-pick="${h.id}" ${doneMon && !selected ? 'disabled' : ''} style="display:flex;align-items:center;gap:10px;padding:12px;border-radius:16px;text-align:left;background:${selected ? '#FEF3C7' : '#F8FAFC'};border:2px solid ${selected ? '#F59E0B' : 'transparent'};opacity:${doneMon && !selected ? 0.5 : 1}">
              <div class="habit-icon-box" style="background:${hexRgba(h.accent, 0.16)}">${h.emoji || '⭐'}</div>
              <div style="flex:1;min-width:0">
                <div style="font-size:13px;font-weight:800;color:#0F172A">${esc(h.title)}${selected ? ' ✓' : ''}</div>
                <div style="font-size:11px;font-weight:700;color:#64748B">${['', 'Easy', 'Med', 'Hard'][h.difficulty]} · ${doneMon && !selected ? 'Already logged Monday' : `Win 7/7: +${st.win} pts · Miss: ${st.loss} pts`}</div>
              </div>
              <span style="font-size:11px;font-weight:800;color:${selected ? '#B45309' : '#0F8B8D'}">${selected ? 'LOCKED' : 'PICK'}</span>
            </button>`;
        }).join('')}
      </div>
    ` : `<div style="font-size:12px;color:#64748B;text-align:center;padding:12px">Add at least one daily habit in 📋 Lineup first!</div>`}
    ${existing ? `<button id="dd-cancel-btn" class="btn-danger" style="width:100%;padding:11px">Cancel Double Down for ${isCurrentWk ? 'This' : 'Next'} Week</button>` : ''}
  `);

  document.getElementById('sh-close').onclick = closeSheet;
  document.querySelectorAll('[data-dd-pick]').forEach((el) => {
    el.onclick = async () => {
      try {
        const r = await api('/api/double-down', {
          habitId: el.dataset.ddPick,
          playerId: ui.activePlayer,
          weekStart: targetWeek,
          action: 'set',
        });
        sfxCoin();
        closeSheet();
        toast('⚡ Double Down committed! (Blind reveal Mon 12:00 PM)');
        applyState(r.state);
      } catch (err) { toast(err.message); }
    };
  });
  const cancelBtn = document.getElementById('dd-cancel-btn');
  if (cancelBtn) {
    cancelBtn.onclick = async () => {
      try {
        const r = await api('/api/double-down', {
          playerId: ui.activePlayer,
          weekStart: targetWeek,
          action: 'cancel',
        });
        sfxTick();
        closeSheet();
        toast('Double Down cancelled');
        applyState(r.state);
      } catch (err) { toast(err.message); }
    };
  }
}

function openNumericSheet(habitId) {
  const h = serverState.habits.find((x) => x.id === habitId);
  if (!h) return;
  const ds = selectedDate();
  const ex = serverState.checkins.find((c) => c.habit_id === h.id && c.player_id === ui.activePlayer && c.date_str === ds);
  const isCumWk = isCumulativeWeekly(h);
  const datesSet = new Set(serverState.weekDates || []);
  const otherDaysTotal = isCumWk
    ? serverState.checkins
      .filter((c) => c.habit_id === h.id && c.player_id === ui.activePlayer && (c.status === 'progress' || c.status === 'completed') && datesSet.has(c.date_str) && c.date_str !== ds)
      .reduce((sum, c) => sum + Math.max(0, Number(c.numeric_value || 0)), 0)
    : 0;
  const step = h.unit === 'steps' ? 1000 : h.target_value >= 100 ? 10 : 5;
  const stretchTarget = Number(h.stretch_value || 0);
  const hasStretch = stretchTarget > Number(h.target_value || 0);
  const remainingNeeded = Math.max(step, Number(h.target_value || 1) - otherDaysTotal);
  let val = ex?.numeric_value
    ? Number(ex.numeric_value)
    : isCumWk
      ? Math.min(Number(h.target_value || 1), remainingNeeded)
      : Number(h.target_value || 1);
  let note = ex?.note || '';

  const draw = () => {
    const projectedTotal = isCumWk ? otherDaysTotal + val : val;
    const hit = projectedTotal >= h.target_value;
    const hitHalf = projectedTotal >= h.target_value / 2;
    const hitStretch = hasStretch && projectedTotal >= stretchTarget;
    const weekTotalPts = habitWeekTotal(h.difficulty);
    const halfPts = isCumWk ? roundHalf(weekTotalPts / 2) : h.difficulty / 2;
    const fullPts = isCumWk ? weekTotalPts : h.difficulty;
    const showHalfBar = h.cadence !== 'weekly' || isCumWk;

    openSheet(`
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div style="font-size:19px;font-weight:800">${h.emoji || '⭐'} ${esc(h.title)}</div>
        <button id="sh-close" class="icon-pill">✕</button>
      </div>
      <div style="border-radius:20px;background:#F8FAFC;padding:16px;text-align:center">
        <div style="font-size:11px;font-weight:800;letter-spacing:.12em;color:var(--teal)">
          ${isCumWk ? 'WEEKLY GOAL' : h.cadence === 'weekly' ? 'GOAL PER SESSION' : 'DAILY GOAL'} ${Number(h.target_value).toLocaleString()} ${esc(h.unit).toUpperCase()}
        </div>
        ${isCumWk ? `
          <div style="font-size:11px;font-weight:700;color:#64748B;margin-top:4px">
            Earlier this week: <b>${otherDaysTotal.toLocaleString()}</b> + ${ui.dayMode === 'today' ? 'Today' : 'Yesterday'}: <b>${val.toLocaleString()}</b> = <b style="color:${hit ? '#16A34A' : '#0F172A'}">${projectedTotal.toLocaleString()} / ${Number(h.target_value).toLocaleString()} ${esc(h.unit)}</b>
          </div>` : h.cadence === 'weekly' ? (() => {
          const target = Math.max(1, Number(h.target_count || 1));
          const wkDone = serverState.checkins.filter((c) => c.habit_id === h.id && c.player_id === ui.activePlayer && datesSet.has(c.date_str) && c.status === 'completed' && c.date_str !== ds).length;
          const sessionNo = wkDone + 1;
          const pts = weeklySessionPts(h.difficulty, target, sessionNo);
          return `<div style="font-size:11px;font-weight:700;color:#64748B;margin-top:3px">${sessionNo <= target ? `Session ${sessionNo} of ${target} this week · +${pts} pts if you hit it` : `Week complete (${target}/${target}) · extra sessions pay 0`}</div>`;
        })() : ''}
        <div style="display:flex;align-items:center;justify-content:center;gap:14px;margin-top:10px">
          <button id="num-minus" class="icon-pill" style="width:46px;height:46px;font-size:22px;font-weight:800">−</button>
          <div class="tabular-nums" style="font-size:36px;font-weight:800;min-width:130px">${val.toLocaleString()}</div>
          <button id="num-plus" class="icon-pill" style="width:46px;height:46px;font-size:22px;font-weight:800">+</button>
        </div>
        ${isCumWk ? `<div style="font-size:10px;font-weight:700;color:#94A3B8;margin-top:2px">${ui.dayMode === 'today' ? "Today's" : "Yesterday's"} ${esc(h.unit || 'amount')}</div>` : ''}
        <div class="bar-track" style="margin-top:12px;height:10px;background:#fff;position:relative">
          <div class="bar-fill" style="width:${Math.min(100, Math.round((projectedTotal / Math.max(1, h.target_value)) * 100))}%;background:${hit ? '#22C55E' : h.accent}"></div>
          ${showHalfBar ? '<div style="position:absolute;left:50%;top:-3px;bottom:-3px;width:2px;background:#0F172A;opacity:.35"></div>' : ''}
        </div>
        ${showHalfBar ? `
          <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#64748B;margin-top:6px">
            <span style="color:${hitHalf ? '#16A34A' : '#64748B'}">${hitHalf ? '✓' : '○'} ½ at ${Number(h.target_value / 2).toLocaleString()}: +${halfPts} pts</span>
            <span style="color:${hit ? '#16A34A' : '#64748B'}">${hit ? '✓' : '○'} Full at ${Number(h.target_value).toLocaleString()}: +${fullPts} pts</span>
          </div>` : ''}
        ${hasStretch ? `
          <div style="margin-top:12px;padding:10px;border-radius:14px;background:${hitStretch ? '#FEF3C7' : '#FFFDF7'};border:1px solid ${hitStretch ? '#F59E0B' : 'rgba(15,23,42,.08)'}">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:800;color:#B45309">
              <span>🌟 OPTIONAL STRETCH: ${stretchTarget.toLocaleString()} ${esc(h.unit)}</span>
              <span>${hitStretch ? '✓ BONUS EARNED!' : '+1 pt · +8 💧 · +0.35 Trek'}</span>
            </div>
            <div class="bar-track" style="margin-top:6px;height:7px;background:#fff"><div class="bar-fill" style="width:${Math.min(100, Math.round((projectedTotal / stretchTarget) * 100))}%;background:linear-gradient(90deg,#F59E0B,#FDE047)"></div></div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
              <span style="font-size:10px;color:#78350F">Standout-${isCumWk ? 'week' : 'day'} bonus only (never required!)</span>
              ${!hitStretch ? `<button id="num-stretch-jump" class="btn-soft" style="padding:3px 8px;font-size:10px;background:#FEF3C7;color:#92400E">Set ${Math.max(0, stretchTarget - otherDaysTotal).toLocaleString()}</button>` : ''}
            </div>
          </div>` : ''}
      </div>
      <input id="num-note" class="input-field" placeholder="Optional quick note…" value="${esc(note)}"/>
      <div style="display:flex;gap:8px">
        ${ex ? `<button id="num-clear" class="btn-danger" style="padding:12px 14px">Clear</button>` : ''}
        <button id="num-save" class="nx-btn btn-primary" style="flex:1">${hitStretch ? 'Log Stretch Goal! 🌟' : hit ? (isCumWk ? 'Finish Weekly Goal! 🌱' : 'Log & Grow Island 🌱') : (showHalfBar && hitHalf) ? `Save Halfway (+${halfPts} pts)` : 'Save Progress'}</button>
      </div>`);
    document.getElementById('sh-close').onclick = closeSheet;
    document.getElementById('num-note').oninput = (e) => { note = e.target.value; };
    document.getElementById('num-minus').onclick = () => { val = Math.max(0, val - step); sfxTick(); draw(); };
    document.getElementById('num-plus').onclick = () => { val += step; sfxTick(); draw(); };
    const sj = document.getElementById('num-stretch-jump');
    if (sj) sj.onclick = () => { val = Math.max(0, stretchTarget - otherDaysTotal); sfxCoin(); draw(); };
    const clr = document.getElementById('num-clear');
    if (clr) clr.onclick = () => { closeSheet(); submitCheckin(h.id, 'uncheck', 0); };
    document.getElementById('num-save').onclick = () => {
      closeSheet();
      submitCheckin(h.id, val <= 0 ? 'uncheck' : hit ? 'completed' : 'progress', val, note);
    };
  };
  draw();
}

const HABIT_TEMPLATES = [
  { label: '📖 Read 10p', title: 'Read 10 pages', emoji: '📖', kind: 'numeric', cadence: 'daily', targetCount: 7, targetValue: 10, stretchOn: true, stretchValue: 50, unit: 'pages', difficulty: 2, accent: '#3FB8FF' },
  { label: '👟 10k Steps', title: '10k Steps', emoji: '👟', kind: 'numeric', cadence: 'daily', targetCount: 7, targetValue: 10000, stretchOn: true, stretchValue: 15000, unit: 'steps', difficulty: 2, accent: '#3DCB7A' },
  { label: '🏋️ Gym 3×/wk', title: 'Gym Workout', emoji: '🏋️', kind: 'check', cadence: 'weekly', targetCount: 3, targetValue: 1, stretchOn: false, stretchValue: 0, unit: '', difficulty: 3, accent: '#FF5E7A' },
  { label: '📵 No Scroll', title: 'No Doomscrolling', emoji: '📵', kind: 'avoid', cadence: 'daily', targetCount: 7, targetValue: 1, stretchOn: false, stretchValue: 0, unit: '', difficulty: 2, accent: '#8C6CFF' },
  { label: '💧 Water 2L', title: 'Drink 2L Water', emoji: '💧', kind: 'numeric', cadence: 'daily', targetCount: 7, targetValue: 2, stretchOn: true, stretchValue: 3, unit: 'liters', difficulty: 1, accent: '#0EA5E9' },
];

function closeHabitWizard() {
  document.getElementById('habit-wizard')?.remove();
}

function openHabitWizard(existingHabit = null) {
  const me = getPlayer(ui.activePlayer);
  const rv = getPlayer(otherId());
  const cap = serverState.budgets.cap;
  const openWin = serverState.config.transferWindowOpen;
  const isEdit = Boolean(existingHabit);

  const oldWkPts = existingHabit ? habitWeekTotal(existingHabit.difficulty) : 0;
  const oldInMyBudget = existingHabit && (existingHabit.owner_id === me.id || existingHabit.owner_id === 'shared');
  const baseUsed = Math.max(0, (serverState.budgets[me.id] || 0) - (oldInMyBudget ? oldWkPts : 0));

  const w = {
    step: 1,
    ownerId: existingHabit ? existingHabit.owner_id : me.id,
    title: existingHabit?.title || '',
    emoji: existingHabit?.emoji || '📖',
    kind: existingHabit?.kind || 'check',
    cadence: existingHabit?.cadence || 'daily',
    targetCount: Number(existingHabit?.target_count || 3),
    targetValue: Number(existingHabit?.target_value || 10),
    unit: existingHabit?.unit || 'pages',
    stretchOn: Boolean(existingHabit && existingHabit.kind === 'numeric' && Number(existingHabit.stretch_value || 0) > Number(existingHabit.target_value || 0)),
    stretchValue: Number(existingHabit?.stretch_value || 50),
    difficulty: Number(existingHabit?.difficulty || 2),
    accent: existingHabit?.accent || '#3FB8FF',
  };

  closeHabitWizard();
  const root = document.createElement('div');
  root.id = 'habit-wizard';
  root.className = 'wiz-overlay';
  document.body.appendChild(root);

  const calcCost = () => habitWeekTotal(w.difficulty);

  const draw = () => {
    const isDuo = w.ownerId === 'shared';
    const newPts = calcCost();
    const projected = baseUsed + newPts;
    const overCap = projected > cap;
    const hasStretch = w.kind === 'numeric' && w.stretchOn && Number(w.stretchValue) > Number(w.targetValue);
    const isCumWk = w.cadence === 'weekly' && w.kind === 'numeric' && Number(w.targetCount) === 1;
    const freqLabel = w.cadence === 'daily' ? 'Daily' : isCumWk ? 'Weekly total' : `${w.targetCount}×/wk`;
    const diffName = ['', 'Easy', 'Medium', 'Hard'][w.difficulty];
    const perCheckLabel = w.cadence === 'weekly'
      ? `${sessionPtsLabel(w.difficulty, w.targetCount, w.kind)}${isDuo ? ' (+1 Duo)' : ''}`
      : `+${w.difficulty + (isDuo ? 1 : 0)} pt${w.difficulty + (isDuo ? 1 : 0) > 1 ? 's' : ''}/day`;

    let stepBody = '';
    if (w.step === 1) {
      stepBody = `
        <div>
          <label class="wiz-label">WHO IS THIS FOR?</label>
          <div class="wiz-seg-2">
            <button type="button" data-wiz-owner="${me.id}" class="wiz-seg-btn ${!isDuo ? 'active' : ''}">🌱 Personal (${esc(me.name)})</button>
            <button type="button" data-wiz-owner="shared" class="wiz-seg-btn ${isDuo ? 'active duo' : ''}">🌉 Duo Pact (Bridge)</button>
          </div>
          ${isDuo ? `<div style="margin-top:8px;padding:9px 11px;border-radius:12px;background:#FFF7ED;border:1px solid #FED7AA;font-size:11px;font-weight:700;color:#9A3412">🤝 Duo habits build & repair the Shared Bridge, need ${esc(rv.name)}'s approval, and start tomorrow.</div>` : ''}
        </div>

        ${!isEdit ? `
          <div>
            <label class="wiz-label">QUICK TEMPLATES (OPTIONAL)</label>
            <div class="wiz-tpl-strip">
              ${HABIT_TEMPLATES.map((tpl, idx) => `<button type="button" data-wiz-tpl="${idx}" class="wiz-tpl-chip">${tpl.label}</button>`).join('')}
            </div>
          </div>` : ''}

        <div>
          <label class="wiz-label" for="wiz-title">HABIT NAME</label>
          <input id="wiz-title" class="input-field" maxlength="60" placeholder="e.g. Read 10 pages, Polish 30 min, Gym" value="${esc(w.title)}" style="font-size:15px;padding:12px 14px" />
        </div>

        <div>
          <label class="wiz-label">ICON</label>
          <div class="wiz-emoji-grid">
            ${HABIT_EMOJIS.map((em) => `<button type="button" data-wiz-emoji="${em}" class="wiz-emoji-btn ${w.emoji === em ? 'active' : ''}">${em}</button>`).join('')}
          </div>
        </div>`;
    } else if (w.step === 2) {
      stepBody = `
        <div>
          <label class="wiz-label">HOW DO YOU TRACK IT?</label>
          <div class="wiz-cards-3">
            ${[
              ['check', '✓', 'Check-in', 'Simple yes/no'],
              ['numeric', '🔢', 'Countable', 'Pages, min, steps…'],
              ['avoid', '🚫', 'Avoid', 'Stay clean'],
            ].map(([k, ic, title, sub]) => `
              <button type="button" data-wiz-kind="${k}" class="wiz-pick-card ${w.kind === k ? 'active' : ''}">
                <div style="font-size:22px">${ic}</div>
                <div style="font-size:12px;font-weight:800;margin-top:4px">${title}</div>
                <div style="font-size:10px;color:#64748B;margin-top:1px">${sub}</div>
              </button>`).join('')}
          </div>
        </div>

        <div>
          <label class="wiz-label">SCHEDULE</label>
          <div class="wiz-seg-2">
            <button type="button" data-wiz-cadence="daily" class="wiz-seg-btn ${w.cadence === 'daily' ? 'active' : ''}">☀️ Every Day (7×/wk)</button>
            <button type="button" data-wiz-cadence="weekly" class="wiz-seg-btn ${w.cadence === 'weekly' ? 'active' : ''}">📅 Weekly Goal</button>
          </div>
          ${w.cadence === 'weekly' ? `
            <div style="margin-top:10px">
              <div style="font-size:11px;font-weight:700;color:#64748B">${w.kind === 'numeric' ? 'Weekly total (accumulates across days) or sessions/week?' : 'How many sessions per week?'}</div>
              <div class="wiz-num-pills">
                ${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" data-wiz-count="${n}" class="wiz-num-pill ${w.targetCount === n ? 'active' : ''}">${n === 1 && w.kind === 'numeric' ? 'Total' : `${n}×`}</button>`).join('')}
              </div>
              <div style="margin-top:8px;padding:8px 10px;border-radius:12px;background:#F0FDFA;font-size:11px;font-weight:700;color:#0F766E">
                Worth the same as a daily habit: ${habitWeekTotal(w.difficulty)} pts/wk. ${isCumWk
                  ? `Log any amount across the week (e.g. 10 min Tue + 20 min Thu) — earn +${roundHalf(habitWeekTotal(w.difficulty) / 2)} at 50% and the rest at 100%.`
                  : w.targetCount > 1
                    ? `Half is earned across your sessions (+${weeklySessionPts(w.difficulty, w.targetCount, 1)} each), the other half (+${habitWeekTotal(w.difficulty) / 2}) as a bonus when you hit ${w.targetCount}/${w.targetCount}.`
                    : 'All of it is earned in your one session.'} Hit it 2+ weeks in a row for a +3 weekly streak bonus.
              </div>
            </div>` : ''}
        </div>

        ${w.kind === 'numeric' ? `
          <div style="border-radius:18px;padding:12px;background:#F8FAFC;border:1px solid #E2E8F0;display:flex;flex-direction:column;gap:12px">
            <div class="grid-2">
              <div>
                <label class="wiz-label" for="wiz-target-val">${isCumWk ? 'WEEKLY GOAL #' : w.cadence === 'weekly' ? 'GOAL PER SESSION #' : 'DAILY GOAL #'}</label>
                <input id="wiz-target-val" type="number" min="1" class="input-field" value="${w.targetValue}" />
              </div>
              <div>
                <label class="wiz-label" for="wiz-unit">UNIT</label>
                <input id="wiz-unit" class="input-field" maxlength="20" placeholder="pages, km, min" value="${esc(w.unit)}" />
              </div>
            </div>
            <div style="font-size:10px;color:#64748B;margin-top:-6px">${isCumWk ? 'e.g. "Polish 30 min/wk": logs on any days of the week add up toward this goal.' : w.cadence === 'weekly' ? `e.g. "Run 5 km, ${w.targetCount}×/wk": a session counts when you hit this goal that day.` : 'Hit this amount each day to complete the habit.'}</div>

            <div style="border-radius:14px;padding:11px;background:${w.stretchOn ? '#FFFBEB' : '#FFFFFF'};border:1.5px solid ${w.stretchOn ? '#F59E0B' : '#E2E8F0'}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                <div>
                  <div style="font-size:12px;font-weight:800;color:#92400E">🌟 Optional Stretch Goal</div>
                  <div style="font-size:10px;color:#78350F">Standout-${isCumWk ? 'week' : w.cadence === 'weekly' ? 'session' : 'day'} bonus (+1 pt · +8 💧 · never required)</div>
                </div>
                <button type="button" id="wiz-stretch-toggle" class="btn-soft" style="padding:6px 12px;background:${w.stretchOn ? '#F59E0B' : '#E2E8F0'};color:${w.stretchOn ? '#FFFFFF' : '#475569'}">${w.stretchOn ? 'ON' : 'OFF'}</button>
              </div>
              ${w.stretchOn ? `
                <div style="margin-top:10px">
                  <label class="wiz-label" for="wiz-stretch-val" style="color:#92400E">${isCumWk ? 'WEEKLY STRETCH TARGET #' : `STRETCH TARGET ${w.cadence === 'weekly' ? 'PER SESSION ' : ''}#`} (HIGHER THAN ${w.targetValue})</label>
                  <input id="wiz-stretch-val" type="number" min="${Number(w.targetValue) + 1}" class="input-field" value="${w.stretchValue}" />
                </div>` : ''}
            </div>
          </div>` : ''}`;
    } else {
      stepBody = `
        <div>
          <label class="wiz-label">LIVE PREVIEW</label>
          <div class="wiz-preview-card">
            <div class="wiz-ring-mini" style="border-color:${w.accent};background:${hexRgba(w.accent, 0.12)}">${w.emoji}</div>
            <div style="flex:1;min-width:0">
              <div style="font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                ${esc(w.title.trim() || 'Your Habit')}${isDuo ? '<span class="pill-vs">DUO</span>' : ''}${hasStretch ? `<span class="pill-stretch">🌟 ${Number(w.stretchValue).toLocaleString()}</span>` : ''}
              </div>
              <div style="font-size:11px;font-weight:600;color:#64748B;margin-top:2px">
                ${diffName} · ${perCheckLabel} · ${freqLabel}${w.kind === 'numeric' ? ` · ${Number(w.targetValue).toLocaleString()} ${esc(w.unit)}${isCumWk ? '/wk' : w.cadence === 'weekly' ? '/session' : ''}` : ''}
              </div>
            </div>
            <div style="font-size:12px;font-weight:800;color:#0F8B8D;flex-shrink:0">+${newPts}/wk</div>
          </div>
        </div>

        <div style="border-radius:16px;padding:11px 13px;background:${overCap ? '#FEF2F2' : '#F8FAFC'};border:1px solid ${overCap ? '#FECACA' : 'rgba(15,23,42,.08)'}">
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800">
            <span style="color:#475569">${esc(me.name)}'s Weekly Budget</span>
            <span style="color:${overCap ? '#DC2626' : '#0F172A'}">${baseUsed} + ${newPts} = ${projected}/${cap} pts</span>
          </div>
          <div class="bar-track" style="margin-top:7px;height:8px">
            <div class="bar-fill" style="width:${Math.min(100, Math.round((projected / Math.max(1, cap)) * 100))}%;background:${overCap ? '#EF4444' : w.accent}"></div>
          </div>
          ${overCap ? `<div style="font-size:10px;font-weight:700;color:#B91C1C;margin-top:5px">Over the ${cap} pt weekly cap — lower difficulty/frequency or bump the cap in Lineup.</div>` : ''}
        </div>

        <div>
          <label class="wiz-label">DIFFICULTY & POINTS</label>
          <div class="wiz-cards-3">
            ${[
              [1, '🌱', 'Easy', '1 pt'],
              [2, '🔥', 'Medium', '2 pts'],
              [3, '💪', 'Hard', '3 pts'],
            ].map(([d, ic, lbl, pt]) => {
              const wkCost = habitWeekTotal(d);
              const sub = isCumWk
                ? `+${roundHalf(wkCost / 2)} at ½ · ${wkCost}/wk`
                : w.cadence === 'weekly'
                  ? (Number(w.targetCount) > 1 ? `+${weeklySessionPts(d, w.targetCount, 1)}/session · +${wkCost / 2} finish` : `${wkCost} in one go`)
                  : `${pt}/day · ${wkCost}/wk`;
              return `
                <button type="button" data-wiz-diff="${d}" class="wiz-pick-card ${w.difficulty === d ? 'active' : ''}">
                  <div style="font-size:20px">${ic}</div>
                  <div style="font-size:12px;font-weight:800;margin-top:3px">${lbl}</div>
                  <div style="font-size:10px;font-weight:700;color:#0F8B8D;margin-top:2px">${sub}</div>
                </button>`;
            }).join('')}
          </div>
        </div>

        <div>
          <label class="wiz-label">RING COLOR</label>
          <div class="wiz-swatch-row">
            ${HABIT_ACCENTS.map((hex) => `<button type="button" data-wiz-accent="${hex}" class="wiz-swatch ${w.accent === hex ? 'active' : ''}" style="background:${hex}" aria-label="Color ${hex}"></button>`).join('')}
          </div>
        </div>`;
    }

    const nextLabel = w.step === 1
      ? 'Next: Goal & Schedule →'
      : w.step === 2
        ? 'Next: Points & Style →'
        : isEdit
          ? (isDuo ? 'Save Duo Edit (Needs Approval)' : 'Save Habit Changes ✓')
          : (isDuo ? 'Propose Duo Habit 🌉' : 'Add Habit to Lineup ✓');

    root.innerHTML = `
      <div class="wiz-head">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div>
            <div style="font-size:18px;font-weight:800">${isEdit ? '✏️ Edit Habit' : '✨ New Habit'}</div>
            <div style="font-size:11px;color:#64748B">Step ${w.step} of 3 · ${w.step === 1 ? 'Basics & Icon' : w.step === 2 ? 'Goal & Schedule' : 'Points & Ring Style'}</div>
          </div>
          <button type="button" id="wiz-close" class="icon-pill">✕</button>
        </div>
        <div class="wiz-steps">
          <button type="button" data-wiz-step="1" class="wiz-step-pill ${w.step === 1 ? 'now' : 'done'}">${w.step > 1 ? '✓ ' : '1. '}What</button>
          <button type="button" data-wiz-step="2" class="wiz-step-pill ${w.step === 2 ? 'now' : w.step > 2 ? 'done' : ''}">${w.step > 2 ? '✓ ' : '2. '}Goal</button>
          <button type="button" data-wiz-step="3" class="wiz-step-pill ${w.step === 3 ? 'now' : ''}">3. Style</button>
        </div>
      </div>

      <div class="wiz-body">${stepBody}</div>

      <div class="wiz-foot">
        ${w.step > 1 ? `<button type="button" id="wiz-back" class="btn-soft" style="padding:12px 16px">← Back</button>` : ''}
        <button type="button" id="wiz-next" class="nx-btn btn-primary" style="flex:1">${nextLabel}</button>
      </div>`;

    document.getElementById('wiz-close').onclick = () => closeHabitWizard();

    root.querySelectorAll('[data-wiz-step]').forEach((el) => {
      el.onclick = () => {
        const targetStep = Number(el.dataset.wizStep);
        if (targetStep > 1 && !w.title.trim()) {
          toast('Give your habit a name first!');
          return;
        }
        w.step = targetStep;
        sfxTick();
        draw();
      };
    });

    root.querySelectorAll('[data-wiz-owner]').forEach((el) => {
      el.onclick = () => { w.ownerId = el.dataset.wizOwner; sfxTick(); draw(); };
    });
    root.querySelectorAll('[data-wiz-tpl]').forEach((el) => {
      el.onclick = () => {
        const tpl = HABIT_TEMPLATES[Number(el.dataset.wizTpl)];
        if (!tpl) return;
        w.title = tpl.title;
        w.emoji = tpl.emoji;
        w.kind = tpl.kind;
        w.cadence = tpl.cadence;
        w.targetCount = tpl.targetCount;
        w.targetValue = tpl.targetValue;
        w.stretchOn = tpl.stretchOn;
        w.stretchValue = tpl.stretchValue || Math.max(tpl.targetValue * 2, 20);
        w.unit = tpl.unit;
        w.difficulty = tpl.difficulty;
        w.accent = tpl.accent;
        sfxTick();
        draw();
      };
    });
    const titleInput = document.getElementById('wiz-title');
    if (titleInput) titleInput.oninput = (e) => { w.title = e.target.value; };
    root.querySelectorAll('[data-wiz-emoji]').forEach((el) => {
      el.onclick = () => { w.emoji = el.dataset.wizEmoji; sfxTick(); draw(); };
    });

    root.querySelectorAll('[data-wiz-kind]').forEach((el) => {
      el.onclick = () => { w.kind = el.dataset.wizKind; sfxTick(); draw(); };
    });
    const tvInput = document.getElementById('wiz-target-val');
    if (tvInput) tvInput.oninput = (e) => { w.targetValue = Number(e.target.value || 1); };
    const unitInput = document.getElementById('wiz-unit');
    if (unitInput) unitInput.oninput = (e) => { w.unit = e.target.value; };
    const stretchToggle = document.getElementById('wiz-stretch-toggle');
    if (stretchToggle) {
      stretchToggle.onclick = () => {
        w.stretchOn = !w.stretchOn;
        if (w.stretchOn && Number(w.stretchValue) <= Number(w.targetValue)) {
          w.stretchValue = Math.max(Number(w.targetValue) * 2, Number(w.targetValue) + 5);
        }
        sfxTick();
        draw();
      };
    }
    const svInput = document.getElementById('wiz-stretch-val');
    if (svInput) svInput.oninput = (e) => { w.stretchValue = Number(e.target.value || 0); };

    root.querySelectorAll('[data-wiz-cadence]').forEach((el) => {
      el.onclick = () => { w.cadence = el.dataset.wizCadence; sfxTick(); draw(); };
    });
    root.querySelectorAll('[data-wiz-count]').forEach((el) => {
      el.onclick = () => { w.targetCount = Number(el.dataset.wizCount); sfxTick(); draw(); };
    });

    root.querySelectorAll('[data-wiz-diff]').forEach((el) => {
      el.onclick = () => { w.difficulty = Number(el.dataset.wizDiff); sfxTick(); draw(); };
    });
    root.querySelectorAll('[data-wiz-accent]').forEach((el) => {
      el.onclick = () => { w.accent = el.dataset.wizAccent; sfxTick(); draw(); };
    });

    const backBtn = document.getElementById('wiz-back');
    if (backBtn) backBtn.onclick = () => { w.step = Math.max(1, w.step - 1); sfxTick(); draw(); };

    document.getElementById('wiz-next').onclick = async () => {
      if (w.step === 1) {
        if (!w.title.trim()) {
          toast('Give your habit a name first!');
          document.getElementById('wiz-title')?.focus();
          return;
        }
        w.step = 2;
        sfxTick();
        draw();
        return;
      }
      if (w.step === 2) {
        if (w.kind === 'numeric') {
          if (!Number.isFinite(Number(w.targetValue)) || Number(w.targetValue) < 1) {
            toast('Daily goal must be at least 1');
            return;
          }
          if (w.stretchOn && Number(w.stretchValue) <= Number(w.targetValue)) {
            toast('Stretch target must be higher than base goal');
            return;
          }
        }
        w.step = 3;
        sfxTick();
        draw();
        return;
      }
      // Step 3 -> Submit!
      try {
        const nextBtn = document.getElementById('wiz-next');
        if (nextBtn) nextBtn.disabled = true;
        const r = await api('/api/habits', {
          action: isEdit ? 'update' : 'create',
          habitId: existingHabit?.id || undefined,
          playerId: ui.activePlayer,
          ownerId: w.ownerId,
          title: w.title.trim(),
          difficulty: Number(w.difficulty),
          kind: w.kind,
          cadence: w.cadence,
          targetCount: w.cadence === 'daily' ? 7 : Number(w.targetCount || 3),
          targetValue: w.kind === 'numeric' ? Math.max(1, Number(w.targetValue || 1)) : 1,
          stretchValue: (w.kind === 'numeric' && w.stretchOn) ? Number(w.stretchValue || 0) : 0,
          unit: w.kind === 'numeric' ? String(w.unit || '').trim() : '',
          emoji: w.emoji,
          accent: w.accent,
        });
        closeHabitWizard();
        sfxCoin();
        if (isDuo) {
          toast(isEdit ? 'Duo habit edit proposed — awaiting partner approval' : 'Duo habit proposed — awaiting partner approval (starts tomorrow)');
        } else if (openWin) {
          toast(isEdit ? 'Habit updated! ✓' : 'Habit added to your lineup! 🌱');
        } else {
          toast('Proposed — waiting for partner approval');
        }
        applyState(r.state);
        openLineupSheet();
      } catch (err) {
        toast(err.message);
        draw();
      }
    };
  };

  draw();
}

function openLineupSheet() {
  const me = getPlayer(ui.activePlayer);
  const rv = getPlayer(otherId());
  const b = serverState.budgets;
  const openWin = serverState.config.transferWindowOpen;
  const pending = serverState.habits.filter((h) => h.approval_status === 'pending' || h.approval_status === 'pending_delete');

  openSheet(`
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div>
        <div style="font-size:19px;font-weight:800">Lineup, Stretch & Duo Pact</div>
        <div style="font-size:11px;color:#64748B">Duo habit edits always require mutual approval & start next day</div>
      </div>
      <button id="sh-close" class="icon-pill">✕</button>
    </div>

    <div class="grid-2">
      ${[[me, b[me.id]], [rv, b[rv.id]]].map(([p, pts]) => `
        <div style="border-radius:16px;padding:10px;background:#F8FAFC;border:1px solid rgba(15,23,42,.07)">
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800">
            <span style="color:${p.color}">${esc(p.name)}</span>
            <span style="color:${pts > b.cap ? '#DC2626' : '#0F172A'}">${pts}/${b.cap} pts</span>
          </div>
          <div class="bar-track" style="margin-top:6px"><div class="bar-fill" style="width:${Math.min(100, Math.round((pts / b.cap) * 100))}%;background:${pts > b.cap ? '#EF4444' : p.color}"></div></div>
        </div>`).join('')}
    </div>

    <button id="open-add-habit-wiz" class="nx-btn btn-primary" style="width:100%">+ Add New Habit</button>

    <div style="border-radius:16px;padding:11px 12px;background:${openWin ? '#ECFDF5' : '#F8FAFC'};display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div>
        <div style="font-size:12px;font-weight:800">${openWin ? '🟢 Personal Window OPEN' : '🔒 Season Lineup Locked'}</div>
        <div style="font-size:10px;color:#64748B">Duo habits always need both players' approval (effective next day).</div>
      </div>
      <button id="toggle-transfer" class="btn-soft" style="background:#fff">${openWin ? 'Lock' : 'Open'}</button>
    </div>

    ${openWin ? `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;font-weight:700">
        <span>Season Base Cap (${b.cap} pts/wk):</span>
        <div style="display:flex;gap:6px">
          <button data-cap="${Math.max(20, b.cap - 5)}" class="btn-soft">−5</button>
          <button data-cap="${Math.min(60, b.cap + 5)}" class="btn-soft">+5</button>
        </div>
      </div>` : ''}

    ${pending.length ? `
      <div style="border-radius:16px;padding:10px;background:#FEF3C7">
        <div style="font-size:11px;font-weight:800;color:#92400E;margin-bottom:6px">⏳ Pending Mutual Approval</div>
        ${pending.map((h) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid rgba(146,64,14,.12)">
            <div style="font-size:12px;font-weight:700">${h.approval_status === 'pending_delete' ? '🗑️ Remove ' : ''}${h.emoji} ${esc(h.title)} <span style="color:#64748B">(${['', 'Easy', 'Med', 'Hard'][h.difficulty]} · ${h.cadence === 'daily' ? 'Daily' : `${h.target_count}x/wk`}${h.owner_id === 'shared' ? ' · DUO' : ''})</span></div>
            <div style="display:flex;gap:4px">
              <button data-approve="${h.id}" class="btn-soft" style="background:#22C55E;color:#fff;padding:5px 9px">✓</button>
              <button data-reject="${h.id}" class="btn-danger" style="padding:5px 9px">✕</button>
            </div>
          </div>`).join('')}
      </div>` : ''}

    <div style="display:flex;flex-direction:column;gap:6px">
      ${serverState.habits.filter((h) => h.approval_status === 'approved').map((h) => {
        const ownerLabel = h.owner_id === 'shared' ? '🌉 Duo Pact' : getPlayer(h.owner_id)?.name;
        const wkPts = habitWeekTotal(h.difficulty);
        const stretchTxt = h.kind === 'numeric' && Number(h.stretch_value || 0) > Number(h.target_value || 0) ? ` · 🌟 Stretch ${Number(h.stretch_value).toLocaleString()}` : '';
        const canManage = h.owner_id === me.id || h.owner_id === 'shared';
        const cadenceTxt = h.cadence === 'daily'
          ? `Daily (${h.difficulty}/day)`
          : isCumulativeWeekly(h)
            ? `${Number(h.target_value).toLocaleString()} ${esc(h.unit || '')}/wk total (${sessionPtsLabel(h.difficulty, h.target_count, h.kind)})`
            : `${h.target_count}×/wk (${sessionPtsLabel(h.difficulty, h.target_count, h.kind)})`;
        return `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:14px;background:#F8FAFC">
            <div style="min-width:0">
              <div style="font-size:12px;font-weight:800">${h.emoji} ${esc(h.title)}</div>
              <div style="font-size:10px;color:#64748B">${esc(ownerLabel)} · ${['', 'Easy', 'Med', 'Hard'][h.difficulty]} · ${cadenceTxt} = <b>${wkPts} pts/wk</b>${stretchTxt}</div>
            </div>
            ${canManage ? `
              <div style="display:flex;gap:5px;flex-shrink:0">
                <button data-edit-habit="${h.id}" class="btn-soft" style="padding:5px 9px;background:#fff;border:1px solid rgba(15,23,42,.08)" title="Edit habit">✏️</button>
                <button data-del-habit="${h.id}" class="btn-danger" style="padding:5px 9px">Delete</button>
              </div>` : `<span style="font-size:10px;font-weight:700;color:#94A3B8;padding:4px 8px;flex-shrink:0">${esc(rv.name)}'s</span>`}
          </div>`;
      }).join('')}
    </div>`);

  document.getElementById('sh-close').onclick = closeSheet;
  document.getElementById('open-add-habit-wiz').onclick = () => { sfxBloop(); openHabitWizard(null); };
  document.getElementById('toggle-transfer').onclick = async () => {
    const r = await api('/api/season/transfer', { transferWindowOpen: !openWin });
    applyState(r.state);
    openLineupSheet();
  };
  document.querySelectorAll('[data-cap]').forEach((el) => {
    el.onclick = async () => {
      const r = await api('/api/season/transfer', { weeklyBaseBudget: Number(el.dataset.cap) });
      applyState(r.state);
      openLineupSheet();
    };
  });
  document.querySelectorAll('[data-approve]').forEach((el) => {
    el.onclick = async () => {
      const r = await api('/api/habits/approve', { habitId: el.dataset.approve, approve: true });
      sfxCoin();
      toast('Approved! Duo changes start tomorrow.');
      applyState(r.state);
      openLineupSheet();
    };
  });
  document.querySelectorAll('[data-reject]').forEach((el) => {
    el.onclick = async () => {
      const r = await api('/api/habits/approve', { habitId: el.dataset.reject, approve: false });
      toast('Change declined');
      applyState(r.state);
      openLineupSheet();
    };
  });
  document.querySelectorAll('[data-edit-habit]').forEach((el) => {
    el.onclick = () => {
      const habit = serverState.habits.find((x) => x.id === el.dataset.editHabit);
      if (habit) {
        sfxBloop();
        openHabitWizard(habit);
      }
    };
  });
  document.querySelectorAll('[data-del-habit]').forEach((el) => {
    el.onclick = async () => {
      const r = await api('/api/habits', { action: 'delete', habitId: el.dataset.delHabit, playerId: ui.activePlayer });
      toast('Updated — duo deletions need partner approval');
      applyState(r.state);
      openLineupSheet();
    };
  });
}

function openMilestonesSheet() {
  const df = serverState.duoFlame;
  openSheet(`
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div>
        <div style="font-size:19px;font-weight:800">🔥 Duo Bridge Milestones</div>
        <div style="font-size:11px;color:#64748B">Current streak: ${df.currentStreak}d · Best: ${df.bestStreak}d</div>
      </div>
      <button id="sh-close" class="icon-pill">✕</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:8px">
      ${df.milestones.map((ms) => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:16px;background:${ms.unlocked ? '#ECFDF5' : '#F8FAFC'}">
          <div>
            <div style="font-size:12px;font-weight:800">${ms.unlocked ? '🔓' : '🔒'} ${ms.target_weeks}-Week Bridge · ${esc(ms.title)}</div>
            <div style="font-size:12px;color:#334155;margin-top:2px">${esc(ms.reward)}</div>
          </div>
          <div style="display:flex;gap:5px">
            ${ms.unlocked ? `<button data-ms-toggle="${ms.id}" class="btn-soft" style="background:${ms.claimed ? '#22C55E' : '#fff'};color:${ms.claimed ? '#fff' : '#0F172A'}">${ms.claimed ? '✓ Claimed' : 'Claim'}</button>` : ''}
            <button data-ms-del="${ms.id}" class="btn-danger" style="padding:5px 8px">✕</button>
          </div>
        </div>`).join('')}
    </div>
    <form id="ms-form" style="border-top:1px solid #E2E8F0;padding-top:10px;display:flex;flex-direction:column;gap:8px">
      <strong style="font-size:13px">Add Custom Real-Life Milestone</strong>
      <div class="grid-2">
        <input name="targetWeeks" type="number" min="1" max="52" value="6" class="input-field" placeholder="Weeks" />
        <input name="title" class="input-field" placeholder="Milestone name" />
      </div>
      <input name="reward" required class="input-field" placeholder="Real-life reward (e.g. Rooftop drinks 🍹)" />
      <button type="submit" class="nx-btn btn-primary">Add Milestone</button>
    </form>`);
  document.getElementById('sh-close').onclick = closeSheet;
  document.querySelectorAll('[data-ms-toggle]').forEach((el) => {
    el.onclick = async () => {
      const r = await api('/api/milestones', { action: 'toggle', milestoneId: el.dataset.msToggle });
      applyState(r.state);
      openMilestonesSheet();
    };
  });
  document.querySelectorAll('[data-ms-del]').forEach((el) => {
    el.onclick = async () => {
      const r = await api('/api/milestones', { action: 'delete', milestoneId: el.dataset.msDel });
      applyState(r.state);
      openMilestonesSheet();
    };
  });
  document.getElementById('ms-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const r = await api('/api/milestones', {
      action: 'create',
      targetWeeks: Number(fd.get('targetWeeks')),
      title: fd.get('title'),
      reward: fd.get('reward'),
    });
    sfxCoin();
    toast('Duo milestone added!');
    applyState(r.state);
    openMilestonesSheet();
  };
}

function openWagerAndStandingsSheet() {
  const p1 = getPlayer('p1');
  const p2 = getPlayer('p2');
  const s1 = serverState.scores.p1;
  const s2 = serverState.scores.p2;
  const w = s1.totalPoints >= s2.totalPoints ? p1 : p2;
  const l = w.id === 'p1' ? p2 : p1;
  const wS = serverState.scores[w.id];
  const lS = serverState.scores[l.id];

  openSheet(`
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div style="font-size:19px;font-weight:800">Week ${serverState.currentWeekMeta.week_in_season} Standings & Bet</div>
      <button id="sh-close" class="icon-pill">✕</button>
    </div>
    <div style="display:flex;align-items:flex-end;justify-content:center;gap:18px;padding:10px 0">
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px">
        ${avatarHtml(l, 'avatar-lg')}
        <div style="width:92px;height:52px;border-radius:16px 16px 6px 6px;background:${playerPaint(l)};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800">
          <span style="font-size:18px">2nd</span><span style="font-size:11px">${lS.totalPoints} pts</span>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px">
        <div class="anim-floaty">${ICONS.crown(28, 20)}</div>
        ${avatarHtml(w, 'avatar-lg')}
        <div style="width:106px;height:82px;border-radius:16px 16px 6px 6px;background:${playerPaint(w)};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800">
          <span style="font-size:24px">1st</span><span style="font-size:12px">${wS.totalPoints} pts</span>
        </div>
      </div>
    </div>
    <form id="wager-form" style="display:flex;flex-direction:column;gap:8px;border-top:1px solid #E2E8F0;padding-top:12px">
      <label style="font-size:12px;font-weight:800">🤝 Edit This Week's Friendly Bet</label>
      <div style="display:flex;gap:8px">
        <input name="wager" class="input-field" value="${esc(serverState.currentWeekMeta.wager)}" maxlength="120" />
        <button type="submit" class="nx-btn btn-primary" style="padding:0 16px">Save</button>
      </div>
    </form>`);
  document.getElementById('sh-close').onclick = closeSheet;
  document.getElementById('wager-form').onsubmit = async (e) => {
    e.preventDefault();
    const wager = new FormData(e.target).get('wager');
    const r = await api('/api/wager', { weekStart: serverState.currentWeek, wager });
    sfxCoin();
    toast('Weekly bet updated!');
    closeSheet();
    applyState(r.state);
  };
}

function openProofUploadSheet(eventId) {
  let photoDataUrl = '';
  openSheet(`
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div style="font-size:18px;font-weight:800">📸 Answer Proof Challenge</div>
      <button id="sh-close" class="icon-pill">✕</button>
    </div>
    <p style="margin:0;font-size:12px;color:#475569">Snap or choose a photo receipt (or drop a short proof note) to verify your check-in.</p>
    <input id="proof-file" type="file" accept="image/*" capture="environment" class="input-field" />
    <img id="proof-preview" class="chat-photo hidden" alt="Preview" />
    <input id="proof-note" class="input-field" placeholder="Optional note (e.g. Gym selfie in the bag!)" />
    <button id="proof-submit" class="nx-btn btn-primary">Send Receipts & Verify ✅</button>`);
  document.getElementById('sh-close').onclick = closeSheet;
  document.getElementById('proof-file').onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    photoDataUrl = await readFileAsDataUrl(file);
    const img = document.getElementById('proof-preview');
    img.src = photoDataUrl;
    img.classList.remove('hidden');
  };
  document.getElementById('proof-submit').onclick = async () => {
    const note = document.getElementById('proof-note').value;
    closeSheet();
    const r = await api('/api/proof/respond', { eventId, note, photoDataUrl });
    sfxClear();
    confetti('#22C55E');
    showBanner('✅', 'Proof verified!', '', '#16A34A');
    applyState(r.state);
  };
}

function openSettingsSheet() {
  const p1 = getPlayer('p1');
  const p2 = getPlayer('p2');
  const me = getPlayer(ui.activePlayer);
  const rv = getPlayer(otherId());
  const inviteUrl = `${location.origin}/?player=${rv.id}&invite=${encodeURIComponent(serverState.config.inviteCode)}`;
  const subs = serverState.pushSubscribers[ui.activePlayer] || 0;

  openSheet(`
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div style="font-size:19px;font-weight:800">⚙️ Settings & Phone Pairing</div>
      <button id="sh-close" class="icon-pill">✕</button>
    </div>

    <div style="border-radius:16px;padding:10px 12px;background:#F0FDFA;border:1px solid rgba(15,139,141,.18);display:flex;align-items:center;justify-content:space-between;gap:10px">
      <div style="display:flex;align-items:center;gap:9px">
        ${avatarHtml(me, 'avatar-sm')}
        <div>
          <div style="font-size:12px;font-weight:800">Locked to ${esc(me.name)} on this phone</div>
          <div style="font-size:10px;color:#475569">Your island always appears on the left</div>
        </div>
      </div>
      <span style="font-size:14px">🔒</span>
    </div>

    <form id="names-form" class="grid-2">
      <div>
        <label style="font-size:11px;font-weight:800;color:#64748B">Player 1</label>
        <input name="p1Name" class="input-field" value="${esc(p1.name)}" style="margin-top:4px" />
      </div>
      <div>
        <label style="font-size:11px;font-weight:800;color:#64748B">Player 2</label>
        <input name="p2Name" class="input-field" value="${esc(p2.name)}" style="margin-top:4px" />
      </div>
      <button type="submit" class="nx-btn btn-primary" style="grid-column:span 2">Save Names</button>
    </form>

    <div style="border-radius:16px;padding:12px;background:#F8FAFC;display:flex;flex-direction:column;gap:8px">
      <strong style="font-size:13px">📱 Pair ${esc(rv.name)}'s Phone</strong>
      <div style="font-size:11px;color:#475569;word-break:break-all">${esc(inviteUrl)}</div>
      <button id="copy-invite" class="nx-btn btn-dark">Copy ${esc(rv.name)}'s Invite Link</button>
    </div>

    <div style="border-radius:16px;padding:12px;background:#F0FDFA;display:flex;flex-direction:column;gap:8px">
      <strong style="font-size:13px">🔔 Phone Push Notifications (${subs} connected)</strong>
      <div style="font-size:11px;color:#475569">On iPhone: first tap Share → Add to Home Screen, then enable notifications here.</div>
      <div class="grid-2">
        <button id="enable-push" class="nx-btn btn-primary" style="padding:10px">Enable Push</button>
        <button id="test-push" class="btn-soft">Test Buzz 🔔</button>
      </div>
    </div>

    <div class="grid-2" style="border-top:1px solid #E2E8F0;padding-top:12px">
      <button id="clean-day-1" class="btn-danger" style="padding:11px">🧹 Clean Day 1</button>
      <button id="reset-demo" class="btn-soft" style="padding:11px">Reset Demo Data</button>
    </div>

    <div style="text-align:center;padding-top:4px">
      <button id="unpair-phone" style="font-size:11px;font-weight:700;color:#94A3B8;text-decoration:underline;padding:6px 10px">Wrong account? Unpair this phone</button>
    </div>`);

  document.getElementById('sh-close').onclick = closeSheet;
  document.getElementById('names-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const r = await api('/api/settings', { p1Name: fd.get('p1Name'), p2Name: fd.get('p2Name') });
    toast('Player names saved!');
    applyState(r.state);
    closeSheet();
  };
  document.getElementById('copy-invite').onclick = async () => {
    try { await navigator.clipboard.writeText(inviteUrl); toast(`${rv.name}'s invite link copied!`); }
    catch { toast('Copy the link above to share'); }
  };
  document.getElementById('enable-push').onclick = async () => {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        return toast('Add to Home Screen first to enable Push!');
      }
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return toast('Notification permission denied');
      const reg = await navigator.serviceWorker.ready;
      const keyStr = serverState.config.vapidPublicKey;
      const pad = '='.repeat((4 - (keyStr.length % 4)) % 4);
      const bin = atob((keyStr + pad).replace(/-/g, '+').replace(/_/g, '/'));
      const appKey = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey });
      const r = await api('/api/push/subscribe', { playerId: ui.activePlayer, subscription: sub.toJSON() });
      toast('Push notifications enabled! 🔔');
      applyState(r.state);
      openSettingsSheet();
    } catch (err) {
      toast(err.message || 'Could not enable push');
    }
  };
  document.getElementById('test-push').onclick = async () => {
    const r = await api('/api/push/test', { playerId: ui.activePlayer });
    toast(r.sent ? 'Test buzz sent! 🔔' : 'Enable Push on this phone first');
  };
  document.getElementById('clean-day-1').onclick = async () => {
    if (!confirm('Start a clean Season 1 Day 1? (Keeps your names & push setup, clears demo history)')) return;
    const r = await api('/api/clean-day-1', {});
    closeSheet();
    toast('Clean Day 1 ready! 🌱');
    applyState(r.state);
  };
  document.getElementById('reset-demo').onclick = async () => {
    const r = await api('/api/reset-demo', {});
    closeSheet();
    toast('Demo data restored');
    applyState(r.state);
  };
  document.getElementById('unpair-phone').onclick = () => {
    if (!confirm(`Unpair this phone from ${me.name}? You'll pick who's on this phone again.`)) return;
    safeRemove('rivalup_player_locked');
    safeRemove('rivalup_player');
    ui.pairedPlayer = null;
    ui.roccoOverride = null;
    closeSheet();
    toast('Phone unpaired');
    render();
  };
}

function openDayDetailSheet(ds) {
  const me = getPlayer(ui.activePlayer);
  const rv = getPlayer(otherId());
  const hm = serverState.heatmap[ds];
  const dMe = hm?.[me.id] || { totalPoints: 0, items: [] };
  const dRv = hm?.[rv.id] || { totalPoints: 0, items: [] };
  sfxTick();
  openSheet(`
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div style="font-size:18px;font-weight:800">${parseDate(ds).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</div>
      <button id="sh-close" class="icon-pill">✕</button>
    </div>
    <div class="grid-2">
      ${[[me, dMe], [rv, dRv]].map(([p, d]) => `
        <div class="nx-card" style="overflow:hidden;border-radius:18px">
          <div style="padding:12px;background:${playerPaint(p)};color:#fff;display:flex;align-items:center;gap:8px">
            ${avatarHtml(p, 'avatar-sm')}
            <div><div style="font-size:12px;font-weight:800">${esc(p.name)}</div><div style="font-size:15px;font-weight:800">${d.totalPoints} pts</div></div>
          </div>
          <div style="padding:10px;font-size:11px;display:flex;flex-direction:column;gap:4px">
            ${d.items.length ? d.items.map((it) => `<div>✓ ${esc(it.title)} <span style="color:#64748B">+${it.totalPoints}</span></div>`).join('') : '<div style="color:#94A3B8">Rest day 💤</div>'}
          </div>
        </div>`).join('')}
    </div>`);
  document.getElementById('sh-close').onclick = closeSheet;
}

function showChestReveal(reward, me) {
  sfxItem();
  confetti('#FBBF24');
  const ov = document.getElementById('overlay-layer');
  ov.innerHTML = `
    <div class="nx-card anim-page" style="position:relative;width:100%;max-width:350px;overflow:hidden;text-align:center;border-radius:30px;background:linear-gradient(180deg,#E3EEFF,#E8FBF6)">
      <div class="rays"></div>
      <div style="position:relative;padding:24px;display:flex;flex-direction:column;align-items:center;gap:10px">
        <div style="font-size:30px;font-weight:900;font-style:italic">${reward.isJackpot ? 'JACKPOT!! 🌟' : 'YOU GOT IT!'}</div>
        <span class="rarity-pill rarity-${reward.rarity}">✦ ${reward.rarity} ✦</span>
        <div style="width:210px;height:175px">${islandFocusSvg(me, getTheme())}</div>
        <div style="font-size:22px;font-weight:800">${esc(reward.name)}</div>
        <p style="margin:0;font-size:12px;color:#475569">${esc(reward.desc || 'Unlocked in Island Studio!')}</p>
        <button id="ov-close" class="nx-btn btn-primary" style="width:100%;margin-top:4px">AWESOME!</button>
      </div>
    </div>`;
  ov.classList.remove('hidden');
  document.getElementById('ov-close').onclick = () => { closeOverlay(); render(); };
}

// =========================================================================
// ACTIONS & BINDINGS
// =========================================================================
async function submitCheckin(habitId, status, numericValue = 1, note = '') {
  try {
    const r = await api('/api/checkin', {
      habitId,
      playerId: ui.activePlayer,
      dateStr: selectedDate(),
      status,
      numericValue,
      note,
    });
    const me = getPlayer(ui.activePlayer);
    if (r.stretchHit) {
      ui.gain = { playerId: me.id, pts: r.gain || 1 };
      ui.bubble = { playerId: me.id, text: `🌟 Crushed a Stretch Goal!` };
      sfxItem();
      confetti('#F59E0B');
      showBanner('🌟', 'STRETCH GOAL!', r.duoStretchBonus ? 'DUO STRETCH! +15 🪙 & +8 🧱' : '+1 pt · +8 💧 · +0.35 Trek', '#D97706');
      setTimeout(() => { ui.gain = null; render(); }, 1450);
    } else if (r.gain > 0 && status === 'progress') {
      ui.gain = { playerId: me.id, pts: r.gain };
      ui.bubble = { playerId: me.id, text: `Halfway there! +${r.gain} pts 🌱` };
      sfxCoin();
      showBanner('🌗', 'Halfway there!', `+${r.gain} pts · finish for the rest`, me.color);
      setTimeout(() => { ui.gain = null; render(); }, 1350);
    } else if (r.gain > 0) {
      ui.gain = { playerId: me.id, pts: r.gain };
      ui.bubble = { playerId: me.id, text: `+${r.gain} pts! Island growing 🌱` };
      ui.roccoOverride = r.gain >= 5
        ? `HUGE! +${r.gain} pts in one move, ${me.name}! (+${r.gain * 3} Dewdrops 💧)`
        : `Nice, ${me.name}! +${r.gain} pts & +${r.gain * 3} Dewdrops 💧`;
      sfxCoin();
      setTimeout(sfxClear, 130);
      showBanner('🌱', 'Your island grew!', `+${r.gain} pts · +${r.gain * 3} 💧`, me.color);
      confetti(me.color);
      setTimeout(() => { ui.gain = null; render(); }, 1350);
    } else {
      sfxTick();
    }
    if (r.keyEarned) setTimeout(() => toast('🔑 Daily sweep! Earned a Daily Chest Key + 15 Dewdrops!'), 1450);
    if (r.weeklyKeyEarned) setTimeout(() => toast('🏆 Weekly sweep! Earned a Weekly Chest Key + 15 Dewdrops!'), r.keyEarned ? 2400 : 1450);
    applyState(r.state);
  } catch (err) {
    toast(err.message);
  }
}

function bindHoldRings() {
  document.querySelectorAll('[data-hold]').forEach((el) => {
    const fg = el.querySelector('.ring-fg');
    if (!fg) return;
    const C = +fg.dataset.c;
    const start0 = +fg.dataset.off;
    const hid = el.dataset.hold;
    const h = serverState.habits.find((x) => x.id === hid);
    let raf = null;
    let finished = false;
    const reset = () => {
      cancelAnimationFrame(raf);
      raf = null;
      fg.style.transition = 'stroke-dashoffset .25s ease';
      fg.setAttribute('stroke-dashoffset', start0);
      el.style.transform = '';
    };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (el.hasAttribute('disabled')) return;
      const isDone = !!el.dataset.done;
      if (h.kind === 'numeric') {
        sfxTick();
        openNumericSheet(hid);
        return;
      }
      finished = false;
      fg.style.transition = 'none';
      el.style.transform = 'scale(.93)';
      sfxTick();
      const t0 = performance.now();
      const stepFn = (now) => {
        const p = Math.min(1, (now - t0) / 650);
        fg.setAttribute('stroke-dashoffset', (isDone ? start0 + (C - start0) * p : start0 * (1 - p)).toFixed(1));
        if (p < 1) {
          raf = requestAnimationFrame(stepFn);
        } else {
          finished = true;
          raf = null;
          el.style.transform = '';
          if (navigator.vibrate) navigator.vibrate(15);
          submitCheckin(hid, isDone ? 'uncheck' : 'completed');
        }
      };
      raf = requestAnimationFrame(stepFn);
    });
    const up = () => { if (!finished && raf) reset(); };
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => el.addEventListener(ev, up));
  });
}

function renderDock() {
  const meId = ui.activePlayer;
  const openProofs = serverState.feed.filter((f) => f.type === 'proof_request' && f.target_id === meId && !f.resolved).length;
  const dailyMine = serverState.habits.filter((h) => h.approval_status === 'approved' && h.cadence === 'daily' && (h.owner_id === 'shared' || h.owner_id === meId));
  const leftToday = dailyMine.filter((h) => !serverState.checkins.some((c) => c.habit_id === h.id && c.player_id === meId && c.date_str === serverState.todayStr && c.status === 'completed')).length;
  const items = [
    ['island', 'Islands', ICONS.island(), 0],
    ['growth', 'Growth', ICONS.growth(), leftToday],
    ['journey', 'Journey', ICONS.map(), openProofs],
    ['camp', 'Studio', ICONS.studio(), 0],
  ];
  document.getElementById('dock').innerHTML = items.map(([id, label, icon, badge]) => `
    <button data-tab="${id}" class="dock-item ${ui.tab === id ? 'active' : ''}">
      <span class="dock-icon">${icon}</span>
      <span class="dock-label">${label}</span>
      ${badge ? `<span class="dock-badge" style="background:${id === 'journey' ? '#EF4444' : '#14B8A6'}">${badge}</span>` : ''}
    </button>`).join('');
}

function bindEvents() {
  bindHoldRings();
  bindPanZoomStage('studio-zoom-stage', 'studio-zoom-viewport', ui.islandZoom);
  const on = (sel, fn) => document.querySelectorAll(sel).forEach((el) => { el.onclick = (e) => fn(el, e); });

  on('#settings-btn', () => openSettingsSheet());
  on('[data-tab]', (el) => { ui.tab = el.dataset.tab; sfxBloop(); render(); scrollTo({ top: 0, behavior: 'smooth' }); });
  on('[data-time]', (el) => { ui.timeMode = el.dataset.time; sfxTick(); render(); });
  on('[data-season]', async (el) => {
    try {
      const seasonTheme = el.dataset.season;
      const r = await api('/api/season/transfer', { seasonTheme });
      sfxTick();
      toast(seasonTheme === 'auto' ? `✨ Auto season active (${r.state.autoSeason.emoji} ${r.state.autoSeason.label})` : `${r.state.autoSeason.emoji} Theme: ${r.state.autoSeason.label}`);
      applyState(r.state);
    } catch (err) { toast(err.message); }
  });
  on('[data-visit]', (el) => openVisitSheet(el.dataset.visit));
  on('#open-shared-island, #open-shared-card', () => openSharedIslandSheet());
  on('#open-temp-island, #open-temp-card', () => openTempIslandSheet());
  on('[data-day]', (el) => { ui.dayMode = el.dataset.day; sfxTick(); render(); });
  on('#open-lineup', () => openLineupSheet());
  on('#toggle-math', () => { ui.showMath = !ui.showMath; sfxTick(); render(); });
  on('#open-milestones', () => openMilestonesSheet());
  on('#open-wager', () => openWagerAndStandingsSheet());

  on('#claim-summit-btn', async () => {
    try {
      const r = await api('/api/journey/claim-summit', { playerId: ui.activePlayer });
      sfxItem();
      confetti('#14B8A6');
      showBanner('🏔️', 'Summit Reached!', r.newlyUnlockedTransport ? `Unlocked ${r.newlyUnlockedTransport.emoji} ${r.newlyUnlockedTransport.name}!` : `+${r.dropReward} Dewdrops!`, '#0F8B8D');
      applyState(r.state);
    } catch (err) { toast(err.message); }
  });

  on('[data-av-base]', async (el) => {
    try {
      const base = { [el.dataset.avBase]: el.dataset.avVal };
      const r = await api('/api/avatar/update', { playerId: ui.activePlayer, base });
      sfxTick();
      applyState(r.state);
    } catch (err) { toast(err.message); }
  });
  on('[data-av-equip]', async (el) => {
    try {
      const r = await api('/api/avatar/update', {
        playerId: ui.activePlayer,
        equipSlot: el.dataset.avEquip,
        itemId: el.dataset.avItem || null,
      });
      sfxCoin();
      applyState(r.state);
    } catch (err) { toast(err.message); }
  });
  on('[data-av-buy]', async (el) => {
    try {
      const r = await api('/api/avatar/update', { playerId: ui.activePlayer, buyDewdropItemId: el.dataset.avBuy });
      sfxCoin();
      toast('Avatar gear unlocked & equipped!');
      applyState(r.state);
    } catch (err) { toast(err.message); }
  });

  on('#rocco-box', () => {
    if (ui.roccoOverride) ui.roccoOverride = null;
    else ui.roccoIdx += 1;
    sfxTick();
    runTypewriter();
  });

  on('[data-dd-open]', (el) => {
    sfxTick();
    openDoubleDownSheet(el.dataset.ddOpen);
  });

  on('[data-open-num]', (el) => {
    sfxTick();
    openNumericSheet(el.dataset.openNum);
  });

  on('[data-slip]', (el) => submitCheckin(el.dataset.slip, el.dataset.status));

  on('#chest-btn', async () => {
    try {
      const r = await api('/api/chest/open', { playerId: ui.activePlayer });
      applyState(r.state);
      showChestReveal(r.reward, getPlayer(ui.activePlayer));
    } catch (err) {
      sfxTick();
      toast(err.message);
    }
  });

  on('[data-banter]', async (el) => {
    const text = el.dataset.banter;
    ui.bubble = { playerId: ui.activePlayer, text };
    const r = await api('/api/banter', { actorId: ui.activePlayer, text });
    sfxBloop();
    toast('Sent!');
    applyState(r.state);
  });

  const banterForm = document.getElementById('banter-form');
  if (banterForm) {
    banterForm.onsubmit = async (e) => {
      e.preventDefault();
      const input = document.getElementById('banter-input');
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      ui.bubble = { playerId: ui.activePlayer, text };
      const r = await api('/api/banter', { actorId: ui.activePlayer, text });
      sfxBloop();
      applyState(r.state);
    };
  }

  on('[data-call-bs]', async (el) => {
    try {
      const r = await api('/api/proof/request', {
        actorId: ui.activePlayer,
        checkinId: el.dataset.callBs,
        habitId: el.dataset.habit,
      });
      sfxCoin();
      toast('📸 Proof challenge sent!');
      applyState(r.state);
    } catch (err) { toast(err.message); }
  });

  on('[data-open-proof]', (el) => openProofUploadSheet(el.dataset.openProof));
  on('[data-world]', (el) => { ui.mapWeek = el.dataset.world; sfxTick(); render(); });
  on('[data-month]', (el) => {
    const [y, m] = ui.calMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + Number(el.dataset.month), 1);
    ui.calMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    sfxTick();
    render();
  });
  on('[data-calview]', (el) => { ui.calView = el.dataset.calview; sfxTick(); render(); });
  on('[data-solop]', (el) => { ui.soloPlayer = el.dataset.solop; sfxTick(); render(); });
  on('[data-day-detail]', (el) => openDayDetailSheet(el.dataset.dayDetail));

  on('[data-studiotab]', (el) => { ui.studioTab = el.dataset.studiotab; sfxTick(); render(); });
  on('[data-equip-kind]', async (el) => {
    try {
      const r = await api('/api/studio/equip', {
        playerId: ui.activePlayer,
        kind: el.dataset.equipKind,
        itemId: el.dataset.equipId,
        slot: el.dataset.equipSlot || '',
      });
      sfxCoin();
      toast('Island Studio updated!');
      applyState(r.state);
    } catch (err) {
      sfxTick();
      toast(err.message);
    }
  });
  on('[data-paid]', async (el) => {
    const r = await api('/api/wager', { weekStart: el.dataset.paid, togglePaid: true });
    sfxTick();
    applyState(r.state);
  });
  on('#sound-btn', () => {
    ui.soundOn = !ui.soundOn;
    safeSet('rivalup_sound', ui.soundOn ? '1' : '0');
    render();
  });
}

function renderPairingScreen() {
  const p1 = getPlayer('p1');
  const p2 = getPlayer('p2');
  return `
    <div class="pair-screen">
      <div style="font-size:46px;line-height:1">🏝️</div>
      <div>
        <div class="eyebrow">RIVALUP · TWIN ISLANDS</div>
        <h1 class="page-title" style="margin-top:4px">Who's on this phone?</h1>
        <p style="font-size:13px;color:#64748B;margin:6px auto 0;max-width:300px;line-height:1.45">
          Tap your profile to lock this phone to your account. Your island will always appear on the left.
        </p>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;margin-top:6px">
        ${[p1, p2].map((p) => `
          <button data-pair-pick="${p.id}" class="pair-card">
            ${avatarHtml(p, 'avatar-lg')}
            <div style="flex:1;min-width:0">
              <div style="font-size:17px;font-weight:800;color:${p.color}">${esc(p.name)}</div>
              <div style="font-size:12px;font-weight:600;color:#64748B;margin-top:2px">Lv ${p.prestige.metrics.level} · ${esc(p.titleName)}</div>
            </div>
            <span style="font-size:12px;font-weight:800;color:#0F8B8D">I'm ${esc(p.name)} →</span>
          </button>`).join('')}
      </div>
      <p style="font-size:11px;color:#94A3B8;margin:4px 0 0">You can unpair anytime inside ⚙️ Settings.</p>
    </div>`;
}

function render() {
  if (!serverState || !Array.isArray(serverState.players) || !serverState.players.length) return;
  const root = document.getElementById('app-root');
  const dockWrap = document.querySelector('.dock-wrap');

  if (!ui.pairedPlayer) {
    if (dockWrap) dockWrap.classList.add('hidden');
    root.innerHTML = `<div class="anim-page">${renderPairingScreen()}</div>`;
    document.querySelectorAll('[data-pair-pick]').forEach((el) => {
      el.onclick = () => {
        const pid = el.dataset.pairPick;
        if (pid !== 'p1' && pid !== 'p2') return;
        ui.pairedPlayer = pid;
        ui.activePlayer = pid;
        ui.soloPlayer = pid;
        ui.roccoOverride = null;
        safeSet('rivalup_player_locked', pid);
        safeSet('rivalup_player', pid);
        sfxCoin();
        toast(`Locked to ${getPlayer(pid).name}! 🔒`);
        render();
        refreshState().catch(() => {});
      };
    });
    return;
  }

  if (dockWrap) dockWrap.classList.remove('hidden');
  const html = ui.tab === 'island' ? renderIslands()
    : ui.tab === 'growth' ? renderGrowth()
    : ui.tab === 'journey' ? renderJourney()
    : renderStudio();
  const changed = ui.lastTab !== ui.tab;
  root.innerHTML = `<div class="${changed ? 'anim-page' : ''}">${html}</div>`;
  ui.lastTab = ui.tab;
  renderDock();
  bindEvents();
  runTypewriter();
}

document.getElementById('sheet-backdrop').addEventListener('click', (e) => {
  if (e.target.id === 'sheet-backdrop') closeSheet();
});

window.addEventListener('unhandledrejection', (e) => {
  if (e?.reason?.message) toast(e.reason.message);
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

function bootApp() {
  document.getElementById('app-root').innerHTML = `<div class="loading-shell">Growing your islands…</div>`;
  refreshState(2).then(startSse).catch((err) => {
    document.getElementById('app-root').innerHTML = `
      <div class="loading-shell" style="display:flex;flex-direction:column;align-items:center;gap:12px">
        <div>Failed to connect: ${esc(err.message)}</div>
        <button id="retry-boot" class="nx-btn btn-primary">↻ Tap to Retry</button>
      </div>`;
    const btn = document.getElementById('retry-boot');
    if (btn) btn.onclick = () => bootApp();
  });
}

bootApp();
