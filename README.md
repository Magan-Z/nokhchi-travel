# NOKHCHI TRAVEL: Чечня без границ

Новогодняя веб-версия сайта о путешествиях по Чечне: объёмная карта, планировщик с бюджетом, готовые маршруты и открытки.

**Сайт:** https://magan-z.github.io/nokhchi-travel/

Учебный прототип. Цены и длительность модельные.

## Сборка

```
cd src
npm install
node build.mjs
```

Получаются две версии: `index.html` с папкой `web/` для GitHub Pages (картинки и карта грузятся по мере надобности) и автономный `NOKHCHI-TRAVEL.html`, который открывается двойным щелчком без интернета.

## Источники

- Карта: © участники OpenStreetMap (ODbL), рельеф Terrain Tiles, расстояния OSRM
- Погода: Open-Meteo
- Фотографии: Wikimedia Commons, авторы и лицензии перечислены на странице [«Авторы фотографий»](https://magan-z.github.io/nokhchi-travel/#credits). Снимки обрезаны и приглушены по цвету, главный переведён в сумерки
- 3D: Three.js (MIT). Шрифты: Yeseva One, Golos Text, Marck Script (OFL)
