import { A, S, money, tour, geo, wx, esc, hours, plural, groupName } from './core.js';
import { byId, data, categories, catIcon, catTone } from './data.js'; import { icon, mark, flake } from './icons.js';
export const cx = (...a) => a.filter(Boolean).join(' ');
export const btn = (t, p, cl = 'primary', ic = '') => `<a class="btn ${cl}" href="#${p}">${ic ? icon(ic) : ''}<span>${t}</span></a>`;
export const act = (t, a, cl = 'primary', ic = '', extra = '') => `<button type="button" class="btn ${cl}" data-act="${a}" ${extra}>${ic ? icon(ic) : ''}<span>${t}</span></button>`;
export const medal = (ic, tone = 'gold', cl = '') => `<span class="medal t-${tone} ${cl}">${icon(ic)}</span>`;
export const band = `<svg class="band" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><defs><pattern id="ist" width="56" height="30" patternUnits="userSpaceOnUse"><rect width="56" height="30" fill="var(--band-a)"/><path d="M28 32V15C28 7 21 3 15.500 5.500S9 16 14.500 17.500s8-4.500 4-8M28 32V15c0-8 7-12 12.500-9.500S47 16 41.500 17.500s-8-4.500-4-8M0 32V20M56 32V20" fill="none" stroke="var(--band-b)" stroke-width="3.600" stroke-linecap="round"/><path d="m0 6 5 7-5 7-5-7zM56 6l5 7-5 7-5-7z" fill="var(--band-c)"/></pattern></defs><rect width="100%" height="30" fill="url(#ist)"/></svg>`;
export const drift = (cl = '') => `<svg class="drift ${cl}" viewBox="0 0 1440 110" preserveAspectRatio="none" aria-hidden="true"><path class="d2" d="M0 62C160 20 330 22 520 52s330 40 520 4 300-26 400 6v48H0z"/><path class="d1" d="M0 84c190-34 380-30 590-10s330 20 520-6 240-14 330 4v38H0z"/></svg>`;
export const strand = (n, cl = '') => `<div class="strand ${cl}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<svg viewBox="0 0 120 44" preserveAspectRatio="none"><path d="M0 4Q60 34 120 4"/></svg>`).join('')}</div>`;
export const wxTag = (id, cl = '') => `<span class="wx ${cl}" data-wx="${id}" ${wx[id] ? '' : 'hidden'}>${wxText(id)}</span>`;
export const wxText = id => wx[id] ? `<b>${wx[id].t}</b> ${wx[id].d}` : '';
export const price = o => o.price ? money(o.price) + ' / чел.' : 'Бесплатно*';
export const heart = (id, cl = '') => `<button type="button" class="heart ${cl}" data-act="fav" data-id="${id}" aria-pressed="${S.favorites.includes(id)}" aria-label="В избранное: ${byId[id].n}">${icon('heart')}</button>`;
export const card = (o, cl = '') => `<article class="place ${cl}" data-r><div class="ph"><img src="${A[o.img]}" alt="${o.n}" loading="lazy">${heart(o.id)}${wxTag(o.id, 'on-ph')}</div>
<div class="bd">${medal(o.id, catTone[o.c])}<h3><button type="button" data-act="detail" data-id="${o.id}">${o.n}</button></h3><p class="where">${o.a}, ${o.c.toLowerCase()}</p><p class="ds">${o.d}</p><p class="meta"><span>≈ ${String(o.h).replace('.', ',')} ч</span><span>${price(o)}</span></p></div></article>`;
export const head = (t, d = '', right = '') => `<div class="shead" data-r><div><h2>${t}</h2>${d ? `<p>${d}</p>` : ''}</div>${right}</div>`;
export const pageHero = ({ t, d, img, ic, tone = 'gold', actions = '', pos = 'center', cl = '' }) => `<section class="phero ${cl}"><img class="bg" src="${A[img]}" alt="" style="object-position:${pos}"><div class="in">${medal(ic, tone, 'xl')}<div><h1>${t}</h1><p>${d}</p>${actions ? `<div class="acts">${actions}</div>` : ''}</div></div>${drift()}</section>`;
export const notice = `<p class="notice">* Цены и длительность условные, это учебный прототип. Перед поездкой уточните стоимость, часы работы и состояние дорог.</p>`;

// Плоская мини-карта: фрагмент того же рельефа и дорога между точками
export function miniMap(ids, loop = true, cl = '') {
  const T = tour(ids, loop), K = geo.h / geo.w, pts = [...new Set([...(loop && T.path.length ? ['grozny'] : []), ...T.order])];
  const xs = T.path.length ? T.path : ids.map(i => geo.pts[i]); let x0 = Math.min(...xs.map(p => p[0])), x1 = Math.max(...xs.map(p => p[0])), y0 = Math.min(...xs.map(p => p[1])) * K, y1 = Math.max(...xs.map(p => p[1])) * K;
  const cxx = (x0 + x1) / 2, cy = (y0 + y1) / 2, asp = 1.55; let w = Math.max((x1 - x0) * 1.35, (y1 - y0) * 1.35 * asp, .1), h = w / asp; const u = 1000, r = w * u / 34;
  // разведение близких меток
  const m = pts.map(i => ({ i, ax: geo.pts[i][0] * u, ay: geo.pts[i][1] * K * u })); m.forEach(p => { p.x = p.ax; p.y = p.ay - r * 1.5; });
  for (let k = 0; k < 40; k++) for (let a = 0; a < m.length; a++) for (let b = a + 1; b < m.length; b++) { let dx = m[b].x - m[a].x, dy = m[b].y - m[a].y; const d = Math.hypot(dx, dy) || .01, R = r * 2.5; if (d < R) { const q = (R - d) / 2 / d; m[a].x -= dx * q; m[a].y -= dy * q; m[b].x += dx * q; m[b].y += dy * q; } }
  const p = T.path.map(([x, y]) => `${(x * u).toFixed(1)},${(y * K * u).toFixed(1)}`).join(' ');
  return `<div class="mini ${cl}"><svg viewBox="${(cxx - w / 2) * u} ${(cy - h * .54) * u} ${w * u} ${h * u}" role="img" aria-label="Схема маршрута: ${T.order.map(i => byId[i].n).join(', ')}"><image href="${A.relief}" width="${u}" height="${u * K}"/><polyline points="${p}" class="rt1" style="stroke-width:${r * .34}"/><polyline points="${p}" class="rt2" style="stroke-width:${r * .3};stroke-dasharray:0 ${r * .95}"/>${m.map(q => { const n = T.order.indexOf(q.i); return `<line x1="${q.ax}" y1="${q.ay}" x2="${q.x}" y2="${q.y}" style="stroke-width:${r * .12}"/><circle cx="${q.ax}" cy="${q.ay}" r="${r * .2}" class="dot"/><g transform="translate(${q.x} ${q.y})"><circle r="${r}" class="mk${n < 0 ? ' st' : ''}"/><svg x="${-r * .68}" y="${-r * .68}" width="${r * 1.36}" height="${r * 1.36}" class="ic" viewBox="0 0 48 48">${icon(n < 0 ? 'home' : q.i).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></g>`; }).join('')}</svg></div>`;
}
export const stack = r => { const p = [['Транспорт', r.transport, 'a'], ['Питание', r.food, 'b'], ['Проживание', r.stay, 'c'], ['Посещения', r.visits, 'd']]; return `<div class="stack"><div class="sb">${p.filter(x => x[1]).map(([n, v, c]) => `<i class="s-${c}" style="flex:${v}" title="${n}: ${money(v)}"></i>`).join('')}</div><ul>${p.map(([n, v, c]) => `<li><i class="s-${c}"></i><span>${n}</span><b>${money(v)}</b></li>`).join('')}</ul></div>`; };
export const stopsRow = ids => `<ol class="stops">${ids.map(i => `<li>${medal(i, catTone[byId[i].c], 'sm')}<span>${byId[i].n}</span></li>`).join('')}</ol>`;
export const roadLine = ids => { const T = tour(ids); return `${Math.round(T.km)} км по дорогам, ≈ ${hours(T.min)} за рулём`; };
export const chips = (list, cur, a) => `<div class="chips">${list.map(c => `<button type="button" class="chip" data-act="${a}" data-v="${c}" aria-pressed="${Array.isArray(cur) ? cur.includes(c) : cur === c}">${icon(catIcon[c])}${c}</button>`).join('')}</div>`;
export const seg = (k, opts, cur, label) => `<div class="fld"><span class="lb">${label}</span><div class="seg" role="group" aria-label="${label}">${opts.map(([v, t, ic]) => `<button type="button" data-act="set" data-k="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${ic ? icon(ic) : ''}${t}</button>`).join('')}</div></div>`;
export { icon, mark, flake };
