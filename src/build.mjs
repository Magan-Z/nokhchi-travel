// Сборка в один автономный HTML-файл: node build.mjs [выходной файл]
import { build } from 'esbuild'; import fs from 'fs'; import path from 'path';
const dir = import.meta.dirname, rd = p => fs.readFileSync(path.join(dir, p)), b64 = (p, m) => `data:${m};base64,${rd(p).toString('base64')}`;
const js = await build({ entryPoints: [path.join(dir, 'app.js')], bundle: true, minify: true, format: 'iife', target: 'es2021', write: false, legalComments: 'none', loader: { '.json': 'json' } });
const assets = {}; for (const f of fs.readdirSync(path.join(dir, 'assets/img'))) assets[f.replace(/\.\w+$/, '')] = [f.endsWith('.png') ? 'image/png' : 'image/webp', rd('assets/img/' + f).toString('base64')];
const face = (n, f, w) => `@font-face{font-family:'${n}';font-weight:${w};font-display:swap;src:url(${b64(`assets/fonts/${f}.woff2`, 'font/woff2')}) format('woff2')}`;
const css = face('Yeseva One', 'YesevaOne-Regular', '400') + face('Golos Text', 'GolosText', '400 900') + face('Marck Script', 'MarckScript-Regular', '400') + rd('styles.css').toString();
const esc = s => s.replace(/<\/(script)/gi, '<\\/$1');
let html = rd('index.html').toString();
html = html.replace('/*CSS*/', () => css).replace('/*ASSETS*/', () => 'window.__A=' + JSON.stringify(assets)).replace('/*JS*/', () => esc(js.outputFiles[0].text));
const out = process.argv[2] || path.join(dir, '..', 'NOKHCHI-TRAVEL.html'); fs.writeFileSync(out, html); console.log(out, (html.length / 1e6).toFixed(2) + ' MB');
// Версия для хостинга: картинки, шрифты и карта отдельными файлами, грузятся по мере надобности
if (!process.argv[2]) {
  const root = path.join(dir, '..'), web = path.join(root, 'web'); fs.rmSync(web, { recursive: true, force: true });
  const r = await build({ entryPoints: [path.join(dir, 'app.js')], bundle: true, minify: true, format: 'esm', splitting: true, target: 'es2021', outdir: web, entryNames: '[name]-[hash]', chunkNames: '[name]-[hash]', metafile: true, legalComments: 'none', loader: { '.json': 'json' } });
  const main = Object.entries(r.metafile.outputs).find(([, o]) => o.entryPoint?.endsWith('app.js'))[0], urls = {};
  for (const f of fs.readdirSync(path.join(dir, 'assets/img'))) urls[f.replace(/\.\w+$/, '')] = 'src/assets/img/' + f;
  const F = 'src/assets/fonts/', ff = (n, f, w) => `@font-face{font-family:'${n}';font-weight:${w};font-display:swap;src:url(${F}${f}.woff2) format('woff2')}`;
  const pre = ['YesevaOne-Regular', 'GolosText'].map(f => `<link rel="preload" href="${F}${f}.woff2" as="font" type="font/woff2" crossorigin>`).join('')
    + `<link rel="preload" as="image" href="${urls.hero_fg}" media="(min-width:641px)"><link rel="preload" as="image" href="${urls.hero_fg_s}" media="(max-width:640px)">`;
  const h = rd('index.html').toString().replace('/*CSS*/', () => ff('Yeseva One', 'YesevaOne-Regular', '400') + ff('Golos Text', 'GolosText', '400 900') + ff('Marck Script', 'MarckScript-Regular', '400') + rd('styles.css')).replace('/*ASSETS*/', () => 'window.__A=' + JSON.stringify(urls))
    .replace('<script>/*JS*/</script>', () => `<script type="module" src="web/${path.basename(main)}"></script>`).replace('<style>', () => pre + '<style>');
  fs.writeFileSync(path.join(root, 'index.html'), h); for (const [f, o] of Object.entries(r.metafile.outputs)) console.log(path.basename(f), (o.bytes / 1e3 | 0) + ' KB');
}
