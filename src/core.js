// Данные, состояние, расчёт маршрутов. Модель стоимости и подбор — как в исходном прототипе.
import geo from './assets/geo.json'; import { data, byId, categories, groups } from './data.js';
export { geo };
export const A = {};
for (const [k, v] of Object.entries(window.__A || {})) { if (typeof v === 'string') { A[k] = v; continue; } const [m, b] = v, s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); A[k] = URL.createObjectURL(new Blob([u], { type: m })); }
delete window.__A;
export const get = (k, d) => { try { return JSON.parse(localStorage.getItem('nt-' + k)) ?? d; } catch { return d; } };
export const set = (k, v) => { try { localStorage.setItem('nt-' + k, JSON.stringify(v)); } catch { /* хранилище недоступно */ } };
export const money = n => Math.round(n).toLocaleString('ru-RU') + ' ₽';
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const plural = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
export const hours = m => { const h = Math.floor(m / 60), r = Math.round(m % 60 / 5) * 5; return r === 60 ? `${h + 1}\u00a0ч` : h ? `${h}\u00a0ч${r ? `\u00a0${r}\u00a0мин` : ''}` : `${Math.max(5, r)}\u00a0мин`; };

export const S = {
  favorites: get('favorites', []), saved: get('saved', []), services: get('services', []), events: get('events', []), visited: get('visited', []), trip: get('trip', []).filter(i => byId[i]), packed: get('packed', []),
  loop: get('loop', true), results: [], selected: null, filter: 'Все', query: '', page: 'home',
  form: { role: 'tourist', budget: 15000, days: 2, people: 2, transport: 'car', stay: true, free: false, pace: 'balanced', interests: ['Природа', 'История'] },
};

const score = o => 1 + S.form.interests.reduce((a, t) => a + (o.c === t ? 3 : o.tags.includes(t) ? 1.5 : 0), 0);
function cost(g, stops, f) {
  const transport = (g === 'city' ? (f.transport === 'public' ? 240 * f.people : f.transport === 'taxi' ? 1300 : 450) : f.transport === 'taxi' ? 4800 : 1800) * Math.min(f.days, Math.max(1, Math.ceil(stops.length / 3)));
  const food = 450 * f.people * f.days, stay = f.stay ? 1600 * Math.ceil(f.people / 2) * Math.max(0, f.days - 1) : 0, visits = stops.reduce((a, o) => a + o.price * f.people, 0);
  const h = stops.reduce((a, o) => a + o.h, 0) + (g === 'city' ? 1 : 3.5) + Math.max(0, stops.length - 1) * .35;
  return { g, stops, total: transport + food + stay + visits, transport, food, stay, visits, hours: h, s: stops.reduce((a, o) => a + score(o), 0), days: f.days, budget: f.budget, people: f.people };
}
export function compute() {
  const f = S.form; f.budget = Math.max(0, Math.min(1e6, Number(f.budget) || 0));
  const all = [], maxVisits = f.days * (f.pace === 'calm' ? 2 : f.pace === 'active' ? 4 : 3), maxHours = f.days * (f.pace === 'calm' ? 5 : f.pace === 'active' ? 9 : 7);
  for (const g of Object.keys(groups)) {
    if (f.transport === 'public' && g !== 'city') continue;
    const pool = data.filter(o => o.g === g && (!f.free || o.price === 0));
    for (let mask = 1; mask < (1 << pool.length); mask++) {
      const stops = pool.filter((_, i) => mask & (1 << i)); if (stops.length > maxVisits) continue;
      const r = cost(g, stops, f); if (r.total > f.budget || r.hours > maxHours) continue; all.push(r);
    }
  }
  all.sort((a, b) => b.s - a.s || a.total - b.total); const results = [];
  if (all.length) {
    const cheap = [...all].sort((a, b) => a.total - b.total || b.s - a.s)[0], rich = [...all].sort((a, b) => b.stops.length - a.stops.length || b.s - a.s || a.total - b.total)[0], key = x => x.stops.map(y => y.id).join();
    for (const [kind, r] of [['Сбалансированный', all[0]], ['Экономный', cheap], ['Насыщенный', rich], ...all.map(x => ['Альтернативный', x])]) { if (!results.some(x => key(x) === key(r))) results.push({ ...r, kind }); if (results.length === 3) break; }
  }
  return { results, count: all.length };
}
export function calculate() {
  const { results } = compute(); S.results = results; S.selected = results[0] || null;
  S.events.push({ budget: S.form.budget, interests: [...S.form.interests], role: S.form.role, count: results.length }); set('events', S.events); return results.length;
}
export function customPlan(ids, over = {}) {
  const f = { ...S.form, ...over }, stops = ids.map(i => byId[i]), gs = [...new Set(stops.map(o => o.g))], g = gs.length === 1 ? gs[0] : 'mix';
  const r = cost(g, stops, f); r.kind = 'Свой маршрут'; r.budget = over.budget ?? Math.max(f.budget, r.total); return r;
}
export const groupName = g => groups[g] || 'Маршрут по всей Чечне';

// — реальные дороги: предрасчёт OSRM по данным OpenStreetMap —
function leg(a, b) {
  const f = geo.routes[a + '-' + b], r = f || geo.routes[b + '-' + a]; if (!r) return { km: 0, min: 0, path: [] };
  const d = r[2], p = []; let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; p.push([x / 9999, y / 9999]); }
  if (!f) p.reverse(); return { km: r[0], min: r[1], path: p };
}
const dist = (a, b) => a === b ? 0 : (geo.routes[a + '-' + b] || geo.routes[b + '-' + a] || [0])[0];
export function tour(ids, loop = true) {
  const H = 'grozny', list = [...new Set(ids)]; if (!list.length) return { km: 0, min: 0, path: [], order: [], legs: [] };
  const rest = loop ? list.filter(i => i !== H) : list, len = o => { let s = loop && o.length ? dist(H, o[0]) + dist(o[o.length - 1], H) : 0; for (let i = 1; i < o.length; i++) s += dist(o[i - 1], o[i]); return s; };
  let best = rest, bl = Infinity;
  if (rest.length <= 7) { const perm = (a, n = a.length) => { if (n < 2) { const l = len(a); if (l < bl - .01) { bl = l; best = [...a]; } return; } for (let i = 0; i < n; i++) { perm(a, n - 1); const j = n % 2 ? 0 : i; [a[j], a[n - 1]] = [a[n - 1], a[j]]; } }; perm([...rest]); }
  else {
    for (const s of rest) { const o = [s], left = new Set(rest.filter(i => i !== s)); while (left.size) { const c = o[o.length - 1]; let n = null; for (const i of left) if (!n || dist(c, i) < dist(c, n)) n = i; o.push(n); left.delete(n); } if (len(o) < bl) { bl = len(o); best = o; } }
    for (let imp = true; imp;) { imp = false; for (let i = 0; i < best.length - 1; i++) for (let j = i + 1; j < best.length; j++) { const o = [...best.slice(0, i), ...best.slice(i, j + 1).reverse(), ...best.slice(j + 1)]; if (len(o) < bl - .01) { best = o; bl = len(o); imp = true; } } }
  }
  const seq = loop ? [H, ...best, H] : best, legs = []; let km = 0, min = 0, path = [];
  for (let i = 1; i < seq.length; i++) { if (seq[i] === seq[i - 1]) continue; const l = leg(seq[i - 1], seq[i]); km += l.km; min += l.min; path = path.concat(l.path); legs.push({ from: seq[i - 1], to: seq[i], ...l }); }
  return { km, min, path, legs, order: loop && list.includes(H) ? [H, ...best] : best };
}
export const yandexRoute = (ids, loop) => { const o = loop ? ['grozny', ...ids.filter(i => i !== 'grozny'), 'grozny'] : ids; return 'https://yandex.ru/maps/?rtext=' + o.map(i => geo.pts[i][2] + '%2C' + geo.pts[i][3]).join('~') + '&rtt=auto'; };
export const yandexPlace = id => `https://yandex.ru/maps/?pt=${geo.pts[id][3]},${geo.pts[id][2]}&z=14&l=map`;
export const osmPlace = id => `https://www.openstreetmap.org/?mlat=${geo.pts[id][2]}&mlon=${geo.pts[id][3]}#map=14/${geo.pts[id][2]}/${geo.pts[id][3]}`;

// — погода: Open-Meteo, без ключа; отправляются только координаты мест —
export const wx = {};
const WMO = c => c === 0 ? 'ясно' : c < 3 ? 'малооблачно' : c === 3 ? 'пасмурно' : c < 50 ? 'туман' : c < 60 ? 'морось' : c < 70 ? 'дождь' : c < 80 ? 'снег' : c < 83 ? 'ливень' : c < 90 ? 'снегопад' : 'гроза';
export async function loadWeather(done) {
  try {
    const ids = data.map(o => o.id), q = i => ids.map(k => geo.pts[k][i]).join(','); let j; const c = JSON.parse(sessionStorage.getItem('nt-wx') || 'null');
    if (c && Date.now() - c.t < 12e5) j = c.j; else {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${q(2)}&longitude=${q(3)}&current=temperature_2m,weather_code,wind_speed_10m,snow_depth&timezone=Europe%2FMoscow`, { signal: AbortSignal.timeout(9000) });
      if (!r.ok) return; j = (await r.json()).map(x => x.current); sessionStorage.setItem('nt-wx', JSON.stringify({ t: Date.now(), j }));
    }
    ids.forEach((k, i) => { const x = j[i], t = Math.round(x.temperature_2m); wx[k] = { t: (t > 0 ? '+' : t < 0 ? '−' : '') + Math.abs(t) + '°', d: WMO(x.weather_code), w: Math.round(x.wind_speed_10m / 3.6), s: Math.round((x.snow_depth || 0) * 100) }; }); done();
  } catch { /* без сети сайт работает без погоды */ }
}
