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
const out = process.argv[2] || path.join(dir, '..', 'NOKHCHI-TRAVEL.html'); fs.writeFileSync(out, html); if (!process.argv[2]) fs.writeFileSync(path.join(dir, '..', 'index.html'), html); // index.html — для GitHub Pages
 console.log(out, (html.length / 1e6).toFixed(2) + ' MB', 'js', (js.outputFiles[0].text.length / 1e3 | 0) + ' KB');
