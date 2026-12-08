// Projects world-atlas land + the countries used in collection.json to SVG space.
import fs from 'node:fs'
import { feature } from 'topojson-client'
import { geoNaturalEarth1, geoPath } from 'd3-geo'
const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-110m.json', 'utf8'))
const wc = JSON.parse(fs.readFileSync('node_modules/world-countries/countries.json', 'utf8'))
const coll = JSON.parse(fs.readFileSync('src/data/collection.json', 'utf8'))
const W = 960, H = 500
const land = feature(topo, topo.objects.countries)
const proj = geoNaturalEarth1().fitExtent([[8, 8], [W - 8, H - 8]], { type: 'Sphere' })
const path = geoPath(proj).digits(1)
const d = land.features.filter(f => f.properties.name !== 'Antarctica').map(f => path(f)).join('')
const used = {}
for (const a of coll.artists) if (a.country) used[a.country] = (used[a.country] || 0) + 1
const countries = {}
for (const [code, count] of Object.entries(used)) {
  const c = wc.find(x => x.cca2 === code)
  if (!c) { console.warn('no country', code); continue }
  const [lat, lng] = c.latlng
  const [x, y] = proj([lng, lat])
  countries[code] = { name: c.name.common, x: Math.round(x), y: Math.round(y), artists: count }
}
// size the pins, then push overlapping ones apart so every count stays readable
const list = Object.values(countries)
const maxA = Math.max(...list.map(c => c.artists))
for (const c of list) c.r = Math.round(13 + Math.sqrt(c.artists / maxA) * 40)
for (let it = 0; it < 200; it++) for (const a of list) for (const b of list) {
  if (a === b) continue
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, min = a.r + b.r + 3
  if (d < min) { const k = (min - d) / 2 / d; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k }
}
for (const c of list) { c.x = Math.round(c.x); c.y = Math.round(c.y) }
fs.writeFileSync('src/data/map.json', JSON.stringify({ width: W, height: H, land: d, countries }))
console.log(Object.keys(countries).length, 'countries,', (d.length / 1024).toFixed(0) + 'KB path')
