// Объёмная карта: рельеф из открытых данных высот, метки поверх в HTML, маршрут-гирлянда по реальным дорогам.
import {
  Scene, PerspectiveCamera, WebGLRenderer, PlaneGeometry, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial,
  TextureLoader, SRGBColorSpace, LinearFilter, DoubleSide, Vector3, Points, PointsMaterial, CanvasTexture, AdditiveBlending,
  CatmullRomCurve3, TubeGeometry, Color, MOUSE, TOUCH,
} from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { icon } from './icons.js';

const W = 10, EX = 0.06 * 3.1 / 1000; // единицы сцены на метр с вертикальным усилением ×3.1
let heightCache;

async function loadHeights(url, gw, gh) {
  if (heightCache) return heightCache;
  const im = new Image(); im.src = url; await im.decode();
  const c = document.createElement('canvas'); c.width = gw; c.height = gh;
  const x = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, gw, gh).data, out = new Float32Array(gw * gh);
  for (let i = 0; i < out.length; i++) out[i] = (d[i * 4] * 256 + d[i * 4 + 1]) / 4;
  return (heightCache = out);
}
const glowTex = () => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.85)'); g.addColorStop(.45, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new CanvasTexture(c);
};

export async function createMap(host, { geo, relief, height, points, onSelect, still = false, wheel = false }) {
  const Hh = W * geo.h / geo.w, reduce = still;
  host.innerHTML = `<div class="m3-stage"></div><svg class="m3-stems" aria-hidden="true"></svg><div class="m3-towns" aria-hidden="true"></div><div class="m3-pins"></div>`;
  const stage = host.querySelector('.m3-stage'), stems = host.querySelector('.m3-stems'), pinsEl = host.querySelector('.m3-pins'), townsEl = host.querySelector('.m3-towns');
  let dead = false, raf = 0, visible = true, renderer = null, H = null;

  const hAt = (u, v) => {
    if (!H) return 0; const x = Math.min(geo.gw - 1.001, Math.max(0, u * geo.gw - .5)), y = Math.min(geo.gh - 1.001, Math.max(0, v * geo.gh - .5));
    const i = x | 0, j = y | 0, a = x - i, b = y - j, g = (p, q) => H[q * geo.gw + p];
    return ((g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b) * EX;
  };
  const pos = (u, v, up = 0) => new Vector3((u - .5) * W, hAt(u, v) + up, (v - .5) * Hh);

  // — метки —
  const pins = points.map(p => {
    const b = document.createElement('button'); b.className = `pin t-${p.tone}`; b.type = 'button'; b.dataset.id = p.id;
    b.innerHTML = `${icon(p.icon)}<span>${p.name}</span>`; b.setAttribute('aria-label', p.name); b.addEventListener('click', () => onSelect(p.id)); pinsEl.append(b);
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'g'); l.innerHTML = '<line/><circle r="3"/>'; stems.append(l);
    const [u, v] = geo.pts[p.id]; return { ...p, u, v, b, l, dx: null, dy: null, on: true };
  });
  const towns = geo.towns.map(([n, u, v]) => { const s = document.createElement('i'); s.textContent = n; townsEl.append(s); return { u, v, s, half: n.length * 3.7 + 4 }; });

  let project; // (u,v,up) -> [x,y,ok]
  const size = () => [host.clientWidth || 1, host.clientHeight || 1];
  let first = true;
  const layout = () => {
    const [w, h] = size(), act = pins.filter(p => p.on);
    for (const p of act) { const [x, y, ok] = project(p.u, p.v); p.ax = x; p.ay = y; p.ok = ok; p.px = x; p.py = y - 40; }
    const R = w < 560 ? 44 : 51;
    for (let k = 0; k < 26; k++) {
      for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) {
        const a = act[i], b = act[j]; let dx = b.px - a.px, dy = b.py - a.py; if (!dx && !dy) dx = i - j; const d = Math.hypot(dx, dy) || .01;
        if (d < R) { const m = (R - d) / 2 / d; a.px -= dx * m; a.py -= dy * m; b.px += dx * m; b.py += dy * m; }
      }
      for (const p of act) { p.px += (p.ax - p.px) * .03; p.py += (p.ay - 40 - p.py) * .05; }
    }
    for (const p of pins) {
      p.b.hidden = p.l.style.display = ''; if (!p.on) { p.b.hidden = true; p.l.style.display = 'none'; continue; }
      const x = p.px, y = p.py, ease = first || reduce ? 1 : .3; p.dx = p.dx == null ? x : p.dx + (x - p.dx) * ease; p.dy = p.dy == null ? y : p.dy + (y - p.dy) * ease;
      const out = !p.ok || p.dx < -40 || p.dx > w + 40 || p.dy < -40 || p.dy > h + 40; p.b.style.visibility = out ? 'hidden' : ''; p.l.style.visibility = out ? 'hidden' : '';
      p.b.style.transform = `translate(${p.dx.toFixed(1)}px,${p.dy.toFixed(1)}px) translate(-50%,-50%)`; p.b.style.zIndex = Math.round(p.dy);
      p.b.classList.toggle('flip', p.dx > w - 190);
      const [ln, c] = p.l.children; ln.setAttribute('x1', p.dx); ln.setAttribute('y1', p.dy); ln.setAttribute('x2', p.ax); ln.setAttribute('y2', p.ay); c.setAttribute('cx', p.ax); c.setAttribute('cy', p.ay);
    }
    for (const t of towns) { const [x, y, ok] = project(t.u, t.v); t.s.style.transform = `translate(${x.toFixed(1)}px,${(y + 9).toFixed(1)}px) translate(-50%,0)`; 
      const hit = x < t.half || x > w - t.half || pins.some(p => p.on && Math.abs(p.dx - x) < t.half + 23 && Math.abs(p.dy - y - 15) < 30); t.s.style.visibility = ok && !hit ? '' : 'hidden'; }
    first = false;
  };
  const api = {
    select(id) { pins.forEach(p => p.b.classList.toggle('on', p.id === id)); },
    filter(fn) { pins.forEach(p => { p.on = fn(p.id); p.dx = p.dy = null; }); api.wake?.(); },
    mark(ids) { pins.forEach(p => { const i = ids.indexOf(p.id); p.b.classList.toggle('in', i >= 0); p.b.dataset.n = i >= 0 ? i + 1 : ''; }); },
  };

  // — запасной вариант без WebGL: та же карта сверху —
  const flat = () => {
    host.classList.add('flat'); stage.innerHTML = `<img src="${relief}" alt=""><svg viewBox="0 0 1000 ${1000 * geo.h / geo.w}" aria-hidden="true"><polyline class="flat-route"/></svg>`;
    const fit = () => { const [w, h] = size(), k = Math.min(w / geo.w, h / geo.h) * .98; return [geo.w * k, geo.h * k, (w - geo.w * k) / 2, (h - geo.h * k) / 2]; };
    project = (u, v) => { const [a, b, x, y] = fit(); return [x + u * a, y + v * b, true]; };
    const paint = () => { const [a, b, x, y] = fit(); for (const e of stage.children) e.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${a}px;height:${b}px`; first = true; layout(); };
    const ro = new ResizeObserver(paint); ro.observe(host); paint();
    Object.assign(api, { flat: true, wake: paint, focus() {}, reset() {}, zoom() {}, turn() {}, tilt() {}, destroy() { ro.disconnect(); host.innerHTML = ''; },
      route(path) { stage.querySelector('.flat-route').setAttribute('points', (path || []).map(([u, v]) => `${u * 1000},${v * 1000 * geo.h / geo.w}`).join(' ')); } });
    return api;
  };
  try { renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return flat(); }

  let tex;
  try { [H, tex] = await Promise.all([loadHeights(height, geo.gw, geo.gh), new TextureLoader().loadAsync(relief)]); } catch { renderer.dispose(); return flat(); }
  tex.colorSpace = SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); tex.minFilter = LinearFilter; tex.generateMipmaps = false;
  stage.append(renderer.domElement);
  const scene = new Scene(), cam = new PerspectiveCamera(32, 1, .1, 80), ctl = new MapControls(cam, renderer.domElement);

  // поверхность
  const g = new PlaneGeometry(W, Hh, geo.gw - 1, geo.gh - 1); g.rotateX(-Math.PI / 2);
  const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, hAt((pa.getX(i) / W) + .5, (pa.getZ(i) / Hh) + .5));
  scene.add(new Mesh(g, new MeshBasicMaterial({ map: tex, alphaTest: .5 })));
  // срез по границе республики — как у макета
  const B = geo.border, vp = [], vc = [], ix = [], base = -.3, top = new Color('#7d9fcb'), low = new Color('#0d2447'), dense = [];
  for (let i = 0; i < B.length - 1; i++) { const [a, b] = [B[i], B[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .004)); for (let k = 0; k < n; k++) dense.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  dense.push(dense[0]);
  dense.forEach(([u, v], i) => { const p = pos(u, v, -.004); vp.push(p.x, p.y, p.z, p.x, base, p.z); vc.push(top.r, top.g, top.b, low.r, low.g, low.b); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } });
  const wg = new BufferGeometry(); wg.setAttribute('position', new Float32BufferAttribute(vp, 3)); wg.setAttribute('color', new Float32BufferAttribute(vc, 3)); wg.setIndex(ix);
  scene.add(new Mesh(wg, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })));

  // снег в воздухе
  const gt = glowTex(), N = reduce ? 0 : 420, sp = new Float32Array(N * 3), sv = [];
  for (let i = 0; i < N; i++) { sp[i * 3] = (Math.random() - .5) * 15; sp[i * 3 + 1] = Math.random() * 6; sp[i * 3 + 2] = (Math.random() - .5) * 15; sv.push(.25 + Math.random() * .45); }
  const sg = new BufferGeometry(); sg.setAttribute('position', new Float32BufferAttribute(sp, 3)); const spos = sg.attributes.position;
  scene.add(new Points(sg, new PointsMaterial({ size: .055, map: gt, transparent: true, opacity: .8, depthWrite: false })));

  // маршрут
  let rt = null; const BULB = ['#ffd27a', '#ff8a3c', '#ff5a4d', '#7fd8ff', '#8ff0b4'].map(c => new Color(c));
  api.route = path => {
    if (rt) { scene.remove(rt.tube, rt.pts); rt.tube.geometry.dispose(); rt.pts.geometry.dispose(); rt.tube.material.dispose(); rt.pts.material.dispose(); rt = null; }
    if (path && path.length > 1) {
      const v = path.map(([u, w]) => pos(u, w, .035)).filter((p, i, a) => !i || p.distanceTo(a[i - 1]) > .004); if (v.length < 2) return;
      const curve = new CatmullRomCurve3(v, false, 'catmullrom', .1), len = curve.getLength(), seg = Math.min(1800, Math.max(40, Math.round(len * 60)));
      const tg = new TubeGeometry(curve, seg, .011, 5), n = Math.min(260, Math.max(4, Math.round(len / .1))), q = curve.getSpacedPoints(n), bp = [], bc = [];
      q.forEach((p, i) => { bp.push(p.x, p.y + .025, p.z); const c = BULB[i % BULB.length]; bc.push(c.r, c.g, c.b); });
      const pg = new BufferGeometry(); pg.setAttribute('position', new Float32BufferAttribute(bp, 3)); pg.setAttribute('color', new Float32BufferAttribute(bc, 3));
      const grow = { value: 0 }, tm = new MeshBasicMaterial({ color: '#7a3d12' }); tm.onBeforeCompile = s => { s.uniforms.grow = grow; s.vertexShader = 'uniform float grow;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * grow;'); };
      const tube = new Mesh(tg, tm), pts = new Points(pg, new PointsMaterial({ size: .2, map: gt, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending }));
      scene.add(tube, pts); rt = { tube, pts, grow, t: performance.now(), total: tg.index.count, n: q.length };
      if (!reduce) { tg.setDrawRange(0, 0); pg.setDrawRange(0, 0); }
    }
    wake();
  };

  // камера
  ctl.enableDamping = !reduce; ctl.dampingFactor = .08; ctl.minPolarAngle = .02; ctl.maxPolarAngle = 1.22; ctl.minDistance = 2.2; ctl.maxDistance = 26; ctl.enableZoom = wheel; ctl.zoomSpeed = .7; ctl.rotateSpeed = .6;
  ctl.mouseButtons = { LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE }; ctl.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN }; renderer.domElement.style.touchAction = 'pan-y';
  let fly = null; const sph = (t, d, pol, az) => new Vector3(t.x + d * Math.sin(pol) * Math.sin(az), t.y + d * Math.cos(pol), t.z + d * Math.sin(pol) * Math.cos(az));
  const homeView = () => { const [w, h] = size(), a = w / h; const t = new Vector3(-.15, 0, a < 1 ? .5 : 1.0); return [t, a < .8 ? 15.5 / Math.max(a, .55) * .9 : a < 1.25 ? 16.5 : 14.2, a < 1 ? .62 : .86, a < 1 ? .1 : .22]; };
  const to = (t, d, pol, az, ms = 1300) => {
    const c = ctl.getPolarAngle(), z = ctl.getAzimuthalAngle(), d0 = cam.position.distanceTo(ctl.target);
    if (reduce) ms = 0; fly = { t0: performance.now(), ms, a: [ctl.target.clone(), d0, c, z], b: [t, d, pol, az] }; wake();
  };
  api.reset = () => to(...homeView());
  api.focus = id => { const p = pins.find(q => q.id === id); if (!p) return; const t = pos(p.u, p.v); to(t, p.city ? 4.6 : 4.2, .98, ctl.getAzimuthalAngle() * .5 + .12, 1500); };
  api.fit = ids => {
    const ps = ids.map(i => pins.find(q => q.id === i)).filter(Boolean).map(p => pos(p.u, p.v)); if (ps.length < 2) return ids[0] ? api.focus(ids[0]) : api.reset();
    const c = ps.reduce((s, p) => s.add(p), new Vector3()).divideScalar(ps.length), r = Math.max(...ps.map(p => p.distanceTo(c))); const [w, h] = size(); to(c, Math.min(15, Math.max(3.6, r * 4.6 * Math.max(1, 1.1 * h / w))), .82, .15);
  };
  api.zoom = k => { const d = cam.position.distanceTo(ctl.target); to(ctl.target.clone(), Math.min(24, Math.max(2.3, d * k)), ctl.getPolarAngle(), ctl.getAzimuthalAngle(), 450); };
  api.turn = a => to(ctl.target.clone(), cam.position.distanceTo(ctl.target), ctl.getPolarAngle(), ctl.getAzimuthalAngle() + a, 600);
  api.tilt = () => { const topDown = ctl.getPolarAngle() < .25; to(ctl.target.clone(), cam.position.distanceTo(ctl.target), topDown ? .92 : .03, topDown ? .2 : 0, 900); return !topDown; };
  const tmp = new Vector3();
  project = (u, v) => { const [w, h] = size(); tmp.copy(pos(u, v)).project(cam); return [(tmp.x + 1) / 2 * w, (1 - tmp.y) / 2 * h, tmp.z < 1]; };

  const resize = () => { const [w, h] = size(); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); first = true; wake(); };
  let last = 0, idle = 0;
  const frame = now => {
    raf = 0; if (dead || !visible) return; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    if (fly) {
      const k = fly.ms ? Math.min(1, (now - fly.t0) / fly.ms) : 1, e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, m = (a, b) => a + (b - a) * e, [A, C] = [fly.a, fly.b];
      ctl.target.lerpVectors(A[0], C[0], e); cam.position.copy(sph(ctl.target, m(A[1], C[1]), Math.max(.021, m(A[2], C[2])), m(A[3], C[3]))); if (k >= 1) fly = null;
    }
    ctl.target.x = Math.min(4.6, Math.max(-4.6, ctl.target.x)); ctl.target.z = Math.min(5, Math.max(-5, ctl.target.z)); ctl.target.y = Math.min(.8, Math.max(-.1, ctl.target.y)); ctl.update();
    if (N) { for (let i = 0; i < N; i++) { let y = spos.getY(i) - sv[i] * dt; if (y < 0) y = 6; spos.setY(i, y); spos.setX(i, spos.getX(i) + Math.sin(now / 1600 + i) * .0016); } spos.needsUpdate = true; }
    if (rt && !reduce) {
      const k = Math.min(1, (now - rt.t) / 2200); rt.tube.geometry.setDrawRange(0, Math.floor(rt.total * k / 3) * 3); rt.pts.geometry.setDrawRange(0, Math.floor(rt.n * k));
      const c = rt.pts.geometry.attributes.color; for (let i = 0; i < rt.n; i++) { const q = BULB[i % 5], f = .5 + .5 * Math.sin(now / 420 + i * 1.7); c.setXYZ(i, q.r * f, q.g * f, q.b * f); } c.needsUpdate = true;
    }
    if (rt) { const s = Math.min(1.1, Math.max(.36, cam.position.distanceTo(ctl.target) / 11)); rt.grow.value = .011 * (s - 1); rt.pts.material.size = .2 * s; }
    renderer.render(scene, cam); layout();
    if (!reduce || fly || ++idle < 30) raf = requestAnimationFrame(frame);
  };
  function wake() { idle = 0; if (!raf && !dead && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  api.wake = wake; ctl.addEventListener('change', wake); ctl.addEventListener('start', () => { fly = null; });
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; host.dispatchEvent(new CustomEvent('maplost')); });
  const ro = new ResizeObserver(resize); ro.observe(host); const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }); io.observe(host);
  { const [t, d, pol, az] = homeView(); ctl.target.copy(t); if (reduce) cam.position.copy(sph(t, d, pol, az)); else { cam.position.copy(sph(t, d * 1.5, .3, az - .9)); to(t, d, pol, az, 2600); } }
  resize();
  api.wheel = v => { ctl.enableZoom = v; };
  api.destroy = () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); api.route(null); ctl.dispose(); g.dispose(); wg.dispose(); sg.dispose(); tex.dispose(); gt.dispose(); renderer.dispose(); renderer.forceContextLoss?.(); host.innerHTML = ''; };
  return api;
}
