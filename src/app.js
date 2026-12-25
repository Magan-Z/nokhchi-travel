import { A, S, calculate, compute, customPlan, esc, geo, get, groupName, hours, loadWeather, money, osmPlace, plural, set, tour, wx, yandexPlace } from './core.js';
import { byId, catTone, data, holidayPlans } from './data.js';
import * as P from './pages.js'; import { act, band, btn, card, flake, heart, icon, mark, medal, price, strand, wxTag, wxText } from './ui.js';
import { drawCard } from './postcard.js';
const createMap = async (...a) => (await import('./map3d.js')).createMap(...a); // Three.js грузится, только когда нужна карта

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches; let decor = get('decor', !reduced), dark = get('dark', false), map = null, mapEl = null, trail = null;
const Y = () => { const d = new Date(Date.now() + 108e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() }; }, year = (() => { const t = Y(); return t.m < 2 ? t.y : t.y + 1; })();
const pc = { photo: 'lake', title: 'С Новым годом!', text: 'Пусть дорога будет чистой, чай горячим, а горы ближе, чем кажется.', from: '', year };

// — шапка и подвал —
const nav = [['catalog', 'Места'], ['map', 'Карта'], ['planner', 'Планировщик'], ['tourist', 'Гостям'], ['local', 'Местным'], ['business', 'Бизнесу'], ['postcard', 'Открытка']];
const brand = `<a class="brand" href="#home" aria-label="NOKHCHI TRAVEL, на главную">${mark()}<span><b>NOKHCHI</b><b>TRAVEL</b></span></a>`;
$('#top').innerHTML = `<div class="bar-t">${brand}<nav id="nav" aria-label="Основное меню">${nav.map(([p, n]) => `<a href="#${p}">${n}</a>`).join('')}</nav><div class="tb"><a class="ib fav" href="#profile" aria-label="Избранное и профиль">${icon('heart')}<b id="favN"></b></a><button type="button" class="ib" data-act="decor" aria-label="Снег и огни">${icon('snow')}</button><button type="button" class="ib" data-act="theme" aria-label="Ночная тема"></button><button type="button" class="ib burger" data-act="menu" aria-label="Меню" aria-expanded="false">${icon('menu')}</button></div></div><div class="garland" aria-hidden="true"></div>`;
$('#foot').innerHTML = `<svg class="fmt" viewBox="0 0 1440 170" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="M0 170V96l90-38 70 26 110-66 96 60 84-32 120 62 92-84 108 70 90-46 118 58 96-70 120 74 98-44 86 40 62-22v86z"/><path class="b" d="M0 170v-34l130-34 96 26 128-46 140 52 120-28 138 40 150-56 128 48 140-34 130 36 140-26v56z"/></svg><div class="wrap ft"><div class="ft-b">${brand}<p>Чечня без границ. Цифровая экосистема внутреннего и въездного туризма.</p><p class="che" lang="ce">Керлачу шарца!</p></div><nav aria-label="Разделы"><b>Поездка</b>${[['planner', 'Планировщик'], ['map', 'Карта'], ['catalog', 'Каталог мест'], ['compare', 'Сравнение маршрутов'], ['profile', 'Избранное']].map(([p, n]) => `<a href="#${p}">${n}</a>`).join('')}</nav><nav aria-label="О проекте"><b>Проект</b>${[['about', 'О проекте'], ['help', 'Справочник'], ['services', 'Каталог услуг'], ['analytics', 'Аналитика'], ['credits', 'Авторы фотографий']].map(([p, n]) => `<a href="#${p}">${n}</a>`).join('')}</nav></div><div class="band-w">${band}</div><p class="wrap legal">Учебный прототип. Цены и длительность модельные и не являются предложением бронирования. Карта: © участники OpenStreetMap, рельеф Terrain Tiles, погода Open-Meteo.</p>`;
const garland = () => { const n = Math.max(3, Math.round(innerWidth / 210)); $('.garland').innerHTML = Array.from({ length: n }, (_, i) => `<span><svg viewBox="0 0 200 50" preserveAspectRatio="none"><path d="M0 2Q100 54 200 2"/></svg>${[.1, .3, .5, .7, .9].map((t, k) => `<i class="b${(i * 5 + k) % 5}" style="left:${t * 100}%;top:${(2 + 2 * t * (1 - t) * 52).toFixed(1)}px;animation-delay:${-((i * 5 + k) * .37 % 3).toFixed(2)}s"></i>`).join('')}</span>`).join(''); };
garland(); let gT; addEventListener('resize', () => { clearTimeout(gT); gT = setTimeout(garland, 200); });

function notify(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(notify.t); notify.t = setTimeout(() => t.classList.remove('on'), 2600); }
function applyMode() { root.dataset.theme = dark ? 'dark' : 'light'; root.classList.toggle('calm', !decor); const t = $('[data-act=theme]'); t.innerHTML = icon(dark ? 'sun' : 'moon'); t.setAttribute('aria-label', dark ? 'Дневная тема' : 'Ночная тема'); $('[data-act=decor]').setAttribute('aria-pressed', decor); snow.run(); }
const favN = () => { $('#favN').textContent = S.favorites.length || ''; };

// — снег —
const snow = (() => {
  const c = $('#snow'), x = c.getContext('2d'); let f = [], raf = 0, W, H, D; const sp = document.createElement('canvas'); sp.width = sp.height = 32; { const q = sp.getContext('2d'), g = q.createRadialGradient(16, 16, 0, 16, 16, 15); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.85)'); g.addColorStop(.8, 'rgba(190,212,234,.2)'); g.addColorStop(1, 'rgba(158,190,222,0)'); q.fillStyle = g; q.fillRect(0, 0, 32, 32); }
  const size = () => { D = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; c.width = W * D; c.height = H * D; const n = Math.min(110, Math.round(W * H / 13000)); f = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1.2 + Math.random() ** 2 * 4.2, p: Math.random() * 7, s: .5 + Math.random() * .6 })); };
  let last = 0; const step = t => { raf = 0; if (!decor || document.hidden) { x.clearRect(0, 0, c.width, c.height); return; } const d = Math.min(3, (t - last) / 16.7 || 1); last = t; x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H); for (const p of f) { p.y += (p.r * .16 + .25) * p.s * d; p.x += Math.sin(t / 1900 + p.p) * .32 * d; if (p.y > H + 8) { p.y = -8; p.x = Math.random() * W; } x.globalAlpha = Math.min(.95, .35 + p.r / 8); x.drawImage(sp, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); } raf = requestAnimationFrame(step); };
  addEventListener('resize', size); document.addEventListener('visibilitychange', () => run()); size(); const run = () => { if (!raf) raf = requestAnimationFrame(step); }; return { run };
})();

// — главный экран: звёзды, отсчёт, параллакс —
function stars() { const c = $('.stars'); if (!c) return; const r = c.getBoundingClientRect(), x = c.getContext('2d'), D = Math.min(2, devicePixelRatio || 1); c.width = r.width * D; c.height = r.height * D; x.scale(D, D); let s = 5; const q = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < r.width / 6; i++) { x.globalAlpha = .2 + q() * .75; x.fillStyle = q() > .85 ? '#ffe2b0' : '#fff'; x.beginPath(); x.arc(q() * r.width, q() ** 1.4 * r.height, .4 + q() * 1.1, 0, 7); x.fill(); } }
let cdT; function countdown() {
  clearInterval(cdT); const el = $('[data-count]'); if (!el) return;
  const tick = () => {
    const n = Date.now(), t = Y(), old = t.m === 0 && t.d < 14, goal = (old ? Date.UTC(t.y, 0, 14) : Date.UTC(t.y + 1, 0, 1)) - 108e5, s = Math.max(0, Math.floor((goal - n) / 1000));
    $('.cl', el).textContent = old ? `С Новым ${t.y} годом! До старого Нового года` : `До Нового ${t.y + 1} года`; const v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60], u = [plural(v[0], 'день', 'дня', 'дней'), plural(v[1], 'час', 'часа', 'часов'), plural(v[2], 'минута', 'минуты', 'минут'), plural(v[3], 'секунда', 'секунды', 'секунд')];
    const h = v.map((q, i) => `<span><b>${String(q).padStart(2, '0')}</b><small>${u[i]}</small></span>`).join(''); $$('.cd', el).forEach(e => { e.innerHTML = h; });
  }; tick(); cdT = setInterval(tick, 1000);
}
addEventListener('scroll', () => { const y = scrollY; root.classList.toggle('scr', y > 60); if (S.page === 'home' && !reduced && y < 1100) { const t = $('.ttl'); if (t) t.style.transform = `translateY(${y * .34}px)`; } }, { passive: true });
let ro; function reveal() { ro?.disconnect(); if (reduced) return; ro = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }); $$('[data-r]').forEach(e => { if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('hid'); ro.observe(e); } }); }

// — карта —
const mapPts = () => data.map(o => ({ id: o.id, name: o.n, icon: o.id, tone: catTone[o.c], city: o.a === 'Грозный' }));
function mapCard(id) {
  const c = $('.m3-card', mapEl); if (!id) { c.hidden = true; map?.select(null); return; } const o = byId[id], inT = S.trip.includes(id);
  c.innerHTML = `<button type="button" class="ib x" data-act="mclose" aria-label="Закрыть">${icon('close')}</button><img src="${A[o.img]}" alt="${o.n}"><div><h3>${o.n}</h3><p>${o.a} ${wxTag(id)}</p>${o.f ? `<p class="fact">${o.f}</p>` : ''}<div class="acts"><button type="button" class="btn primary sm" data-act="detail" data-id="${id}"><span>Подробнее</span></button><button type="button" class="btn glass sm" data-act="trip" data-id="${id}" aria-pressed="${inT}">${icon(inT ? 'check' : 'plus')}<span>${inT ? 'В маршруте' : 'В маршрут'}</span></button></div></div>`; c.hidden = false; map?.select(id); mapEl.dataset.sel = id;
}
async function mountMap() {
  const el = $('[data-map]'); if (!el) return; mapEl = el; const full = el.dataset.map === 'full', token = {}; mountMap.t = token;
  const go = async () => {
    const m = await createMap($('.m3-host', el), { geo, relief: A.relief, height: A.height, points: mapPts(), still: reduced, onSelect: id => { mapCard(id); map?.focus(id); } });
    if (mountMap.t !== token) { m.destroy(); return; } map = m; el.classList.add('ready'); if (full) { m.wheel?.(true); drawTrip(); } const touch = matchMedia('(pointer:coarse)').matches;
    $('.m3-hint', el).textContent = m.flat ? '' : touch ? 'Проведите вбок, чтобы повернуть. Два пальца приближают.' : full ? 'Тяните, чтобы двигать. Колесо приближает, правая кнопка вращает.' : 'Тяните, чтобы двигать. Правая кнопка вращает.';
    if (m.flat) el.classList.add('is-flat');
    if (full && S.mfocus) { const id = S.mfocus; S.mfocus = null; setTimeout(() => { mapCard(id); map?.focus(id); }, 900); }
  };
  if (full) go(); else { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); go(); } }, { rootMargin: '500px' }); io.observe(el); }
}
function drawTrip(fit) { if (!map || S.page !== 'map') return; const T = tour(S.trip, S.loop); map.route(S.trip.length > 1 || (S.loop && S.trip.some(i => i !== 'grozny')) ? T.path : null); map.mark(T.order); if (fit && S.trip.length) map.fit?.(S.loop ? ['grozny', ...S.trip] : S.trip); }
function mapSide(tab) { if (tab) S.mtab = tab; const t = S.mtab || 'list'; $$('.mp-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === t)); $('#mpBody').innerHTML = t === 'trip' ? P.tripPanel() : P.mapList(); $('#tripN').textContent = S.trip.length || ''; }
function toggleTrip(id) { S.trip = S.trip.includes(id) ? S.trip.filter(i => i !== id) : [...S.trip, id]; set('trip', S.trip); notify(S.trip.includes(id) ? 'Добавлено в маршрут' : 'Убрано из маршрута'); if (S.page === 'map') { mapSide(); drawTrip(); } if (mapEl && !$('.m3-card', mapEl)?.hidden && mapEl.dataset.sel === id) mapCard(id); $$(`#modal [data-act=trip][data-id=${id}]`).forEach(b => { const on = S.trip.includes(id); b.setAttribute('aria-pressed', on); $('span', b).textContent = on ? 'В маршруте' : 'Добавить в маршрут'; }); }

// — окно места —
function detail(id) {
  const o = byId[id], m = $('#modal'), v = S.visited.includes(id), T = id === 'grozny' ? null : tour([id], false).order && (geo.routes['grozny-' + id] || null);
  m.innerHTML = `<button type="button" class="ib x" data-act="close" aria-label="Закрыть">${icon('close')}</button><div class="dt"><figure><img src="${A[o.img]}" alt="${o.n}">${wxTag(id, 'on-ph')}</figure><div class="dt-b">${medal(id, catTone[o.c], 'xl')}<h2>${o.n}</h2><p class="where">${o.a}, ${[o.c, ...o.tags].join(', ').toLowerCase()}</p><p>${o.d}</p>${o.f ? `<p class="fact">${o.f}</p>` : ''}<p class="tip">${icon('snow')}<span>${o.w}</span></p><ul class="dl"><li><b>≈ ${String(o.h).replace('.', ',')} ч</b>на месте</li><li><b>${o.price ? money(o.price) : 'Бесплатно*'}</b>${o.price ? 'с человека*' : 'вход'}</li>${T && T[0] > 3 ? `<li><b>${Math.round(T[0])} км</b>от Грозного, ≈ ${hours(T[1])}</li>` : ''}</ul><div class="acts">${act(S.trip.includes(id) ? 'В маршруте' : 'Добавить в маршрут', 'trip', 'primary', 'route', `data-id="${id}" aria-pressed="${S.trip.includes(id)}"`)}${act(v ? 'Огонёк горит' : 'Я здесь был', 'visit', 'ghost', v ? 'check' : 'about', `data-id="${id}" aria-pressed="${v}"`)}${heart(id, 'flat')}</div><p class="lnk"><button type="button" class="tl-b" data-act="onmap" data-id="${id}">Показать на карте</button><a href="${yandexPlace(id)}" target="_blank" rel="noopener">Яндекс Карты</a><a href="${osmPlace(id)}" target="_blank" rel="noopener">OpenStreetMap</a></p><p class="muted sm">* Условные данные прототипа, уточняйте перед поездкой.</p></div></div>`;
  if (!m.open) m.showModal(); m.scrollTop = 0;
}

// — маршрутизация —
const pages = { home: P.home, tourist: () => P.dashboard(false), local: () => P.dashboard(true), business: P.business, planner: P.planner, compare: P.compare, passport: P.passport, catalog: () => P.catalog('catalog'), family: () => P.catalog('family'), hidden: () => P.catalog('hidden'), map: P.mapPage, analytics: P.analytics, profile: P.profile, services: P.servicesPage, postcard: () => P.postcard(pc), credits: P.creditsPage, help: () => P.info('help'), about: () => P.info('about'), accessible: () => P.info('accessible'), events: () => P.info('events') };
const titles = { catalog: 'Каталог мест', map: 'Карта', planner: 'Планировщик', compare: 'Сравнение маршрутов', passport: 'Паспорт путешествия', profile: 'Избранное', postcard: 'Открытка', business: 'Предпринимателям', tourist: 'Путешественникам', local: 'Местным жителям', help: 'Справочник', about: 'О проекте', credits: 'Авторы фотографий', services: 'Каталог услуг', analytics: 'Аналитика', family: 'Семейный отдых', hidden: 'Неизведанная Чечня', events: 'Мероприятия', accessible: 'Доступный туризм' };
function render(keep) {
  let p = location.hash.slice(1) || 'home'; if (!pages[p]) p = 'home'; const y = scrollY; if (map) { map.destroy(); map = null; } mountMap.t = null; mapEl = null;
  if (p !== S.page) { S.query = ''; S.filter = p === 'catalog' && S.nextFilter ? S.nextFilter : 'Все'; S.nextFilter = null; } if ((p === 'tourist' || p === 'local') && S.page !== p) { S.form.role = p; S.form.stay = p === 'tourist'; }
  S.page = p; root.dataset.page = p; $('#app').innerHTML = pages[p](); document.title = (titles[p] ? titles[p] + ' | ' : '') + 'NOKHCHI TRAVEL' + (titles[p] ? '' : ': Чечня без границ');
  $$('#nav a').forEach(a => { const on = a.hash === '#' + p; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); menu(false); favN();
  scrollTo({ top: keep ? y : 0, behavior: 'instant' }); if (p === 'home') { stars(); countdown(); const c = $('[data-pc-demo]'); if (c) drawCard(c, { ...pc, photo: 'peak', text: 'Пусть дорога будет чистой, а чай горячим.' }); } else clearInterval(cdT);
  if (p === 'map') mapSide(); if (p === 'postcard') drawCard($('#pc'), pc); mountMap(); reveal();
}
const go = p => { if (location.hash === '#' + p) render(); else location.hash = p; }; addEventListener('hashchange', () => render());
function menu(v) { root.classList.toggle('menu', v); const b = $('.burger'); b.setAttribute('aria-expanded', v); b.innerHTML = icon(v ? 'close' : 'menu'); }
const relive = () => { const l = $('#live'); if (l) l.innerHTML = P.live(); };

const acts = {
  theme() { dark = !dark; set('dark', dark); applyMode(); }, decor() { decor = !decor; set('decor', decor); applyMode(); notify(decor ? 'Снег и огни включены' : 'Снег и огни выключены'); }, menu() { menu(!root.classList.contains('menu')); }, close() { $('#modal').close(); },
  fav(b) { const id = b.dataset.id, on = !S.favorites.includes(id); S.favorites = on ? [...S.favorites, id] : S.favorites.filter(i => i !== id); set('favorites', S.favorites); $$(`[data-act=fav][data-id=${id}]`).forEach(e => e.setAttribute('aria-pressed', on)); favN(); notify(on ? 'Добавлено в избранное' : 'Удалено из избранного'); if (S.page === 'profile' && !$('#modal').open) render(true); },
  detail(b) { detail(b.dataset.id); }, trip(b) { toggleTrip(b.dataset.id); }, onmap(b) { $('#modal').close(); const id = b.dataset.id; if (S.page === 'map') { mapCard(id); map?.focus(id); } else { S.mfocus = id; go('map'); } },
  visit(b) { const id = b.dataset.id, on = !S.visited.includes(id); S.visited = on ? [...S.visited, id] : S.visited.filter(i => i !== id); set('visited', S.visited); $('#modal').close(); notify(on ? `Огонёк зажжён: ${S.visited.length} из 12` : 'Отметка снята'); if (S.page === 'profile') render(true); },
  set(b) { const { k, v } = b.dataset; S.form[k] = isNaN(v) ? v : +v; if (k === 'role') { S.form.stay = v === 'tourist'; const c = $('[data-in=stay]'); if (c) c.checked = S.form.stay; } $$('button', b.parentNode).forEach(e => e.setAttribute('aria-pressed', e === b)); relive(); },
  interest(b) { const c = b.dataset.v, on = !S.form.interests.includes(c); S.form.interests = on ? [...S.form.interests, c] : S.form.interests.filter(i => i !== c); b.setAttribute('aria-pressed', on); relive(); },
  calc() { const n = calculate(); go('compare'); notify(n ? 'Маршруты рассчитаны' : 'Нет вариантов при таких условиях'); }, choose(b) { S.selected = S.results[+b.dataset.i]; go('passport'); },
  holiday(b) { const p = holidayPlans[+b.dataset.i]; S.selected = customPlan(p.ids, { days: p.days, stay: p.stay, people: 2, transport: 'car' }); S.selected.kind = p.t; go('passport'); },
  saveRoute() { if (!S.selected) return; S.saved.push(S.selected); set('saved', S.saved); notify('Маршрут сохранён в этом браузере'); }, openSaved(b) { S.selected = S.saved[+b.dataset.i]; go('passport'); }, delSaved(b) { S.saved.splice(+b.dataset.i, 1); set('saved', S.saved); render(true); notify('Маршрут удалён'); },
  downloadRoute() {
    const r = S.selected; if (!r) return; const ids = r.stops.map(o => o.id), T = tour(ids); const t = ['NOKHCHI TRAVEL: план поездки (демо)', groupName(r.g), `Дни: ${r.days}; человек: ${r.people}; бюджет: ${money(r.budget)}`, `Итого: ${money(r.total)}`, `Транспорт: ${money(r.transport)}; питание: ${money(r.food)}; проживание: ${money(r.stay)}; посещения: ${money(r.visits)}`, `Дорога из Грозного и обратно: ${Math.round(T.km)} км, около ${hours(T.min)}`, '', ...T.order.map((i, k) => `${k + 1}. ${byId[i].n}, ${byId[i].a}, ~${byId[i].h} ч (${geo.pts[i][2]}, ${geo.pts[i][3]})\n   ${byId[i].w}`), '', 'Цены, время и доступность требуют проверки. Не навигационный документ.'].join('\n');
    save(new Blob([t], { type: 'text/plain;charset=utf-8' }), 'NOKHCHI-TRAVEL-plan.txt');
  },
  filter(b) { S.filter = b.dataset.v; $$('[data-act=filter]').forEach(e => e.setAttribute('aria-pressed', e === b)); $('#grid').innerHTML = P.grid(S.page); }, resetCat() { S.filter = 'Все'; S.query = ''; render(true); },
  mtab(b) { mapSide(b.dataset.v); }, mfilter(b) { S.mf = b.dataset.v; mapSide(); const ok = new Set(P.mapItems().map(o => o.id)); map?.filter(i => ok.has(i)); }, mfocus(b) { mapCard(b.dataset.id); map?.focus(b.dataset.id); }, mclose() { mapCard(null); },
  preset(b) { S.trip = [...holidayPlans[+b.dataset.i].ids]; set('trip', S.trip); mapCard(null); mapSide('trip'); drawTrip(true); }, tripClear() { S.trip = []; set('trip', []); mapSide(); drawTrip(); map?.reset(); }, tripPlan() { S.selected = customPlan(tour(S.trip, S.loop).order); go('passport'); },
  delService(b) { S.services.splice(+b.dataset.i, 1); set('services', S.services); render(true); notify('Предложение удалено'); },
  peel(b) { const r = $('.tang-r'); if (b.classList.contains('open')) { b.classList.remove('open'); r.innerHTML = '<p class="hint">Ещё один мандарин</p>'; return; } let o; do o = data[Math.floor(Math.random() * data.length)]; while (o.id === trail); trail = o.id; b.classList.add('open'); setTimeout(() => { r.innerHTML = `<button type="button" class="tr" data-act="detail" data-id="${o.id}"><img src="${A[o.img]}" alt=""><span><small>Вам выпало</small><b>${o.n}</b><small>${o.a}</small></span>${icon('arrow')}</button>`; }, reduced ? 0 : 520); },
  pcPhoto(b) { pc.photo = b.dataset.v; press(b); drawCard($('#pc'), pc); }, pcTitle(b) { pc.title = b.dataset.v; press(b); drawCard($('#pc'), pc); }, pcSave() { $('#pc').toBlob(b => save(b, `otkrytka-${year}.png`)); notify('Открытка сохранена'); },
  pcShare() { $('#pc').toBlob(async b => { const f = new File([b], `otkrytka-${year}.png`, { type: 'image/png' }); try { if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: pc.title }); else save(b, f.name); } catch { /* отменено */ } }); },
};
const press = b => $$('button', b.parentNode).forEach(e => e.setAttribute('aria-pressed', e === b)), save = (b, n) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
document.addEventListener('click', e => {
  const sk = e.target.closest('[data-skip]'); if (sk) { e.preventDefault(); $('#app').focus(); return; }
  const m = e.target.closest('[data-mapact]'); if (m && map) { const k = m.dataset.mapact; k === 'in' ? map.zoom(.68) : k === 'out' ? map.zoom(1.45) : k === 'left' ? map.turn(-.6) : k === 'right' ? map.turn(.6) : k === 'tilt' ? map.tilt() : (map.reset(), mapCard(null)); return; }
  const b = e.target.closest('[data-act]'); if (b) { acts[b.dataset.act]?.(b); return; }
  if (e.target === $('#modal')) $('#modal').close(); const a = e.target.closest('#nav a'); if (a) menu(false);
  const c = e.target.closest('.place'); if (c && !e.target.closest('a,button')) $('[data-act=detail]', c)?.click();
});
document.addEventListener('input', e => {
  const i = e.target, k = i.dataset?.in; if (!k) return;
  if (k === 'budget' || k === 'budgetR') { S.form.budget = +i.value || 0; const o = $(k === 'budget' ? '[data-in=budgetR]' : '[data-in=budget]'); if (o) o.value = S.form.budget; relive(); } else if (k === 'stay' || k === 'free') { S.form[k] = i.checked; relive(); }
  else if (k === 'query') { S.query = i.value; $('#grid').innerHTML = P.grid(S.page); } else if (k === 'mq') { S.mq = i.value; const t = document.createElement('div'); t.innerHTML = P.mapList(); $('.ml').replaceWith($('.ml', t)); const ok = new Set(P.mapItems().map(o => o.id)); map?.filter(x => ok.has(x)); }
  else if (k === 'loop') { S.loop = i.checked; set('loop', S.loop); mapSide(); drawTrip(); } else if (k === 'pack') { const n = +i.dataset.i; S.packed = i.checked ? [...S.packed, n] : S.packed.filter(x => x !== n); set('packed', S.packed); $('#pkN').textContent = P.packN(); }
  else if (k === 'pcText') { pc.text = i.value; drawCard($('#pc'), pc); } else if (k === 'pcFrom') { pc.from = i.value; drawCard($('#pc'), pc); }
});
document.addEventListener('submit', e => { const f = e.target.closest('[data-form=service]'); if (!f) return; e.preventDefault(); const d = new FormData(f); S.services.push({ name: d.get('name'), cat: d.get('cat'), price: +d.get('price'), desc: d.get('desc') }); set('services', S.services); render(true); notify('Предложение сохранено'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu')) menu(false); });

applyMode(); render(); if (document.fonts?.ready) document.fonts.ready.then(() => { if (S.page === 'postcard') drawCard($('#pc'), pc); });
loadWeather(() => $$('[data-wx]').forEach(e => { if (wx[e.dataset.wx]) { e.innerHTML = wxText(e.dataset.wx); e.hidden = false; } }));
