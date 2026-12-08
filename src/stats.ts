import { albums, artists, worldMap, decadeOf, isHiRes, type Album } from './data'

const THIS_YEAR = new Date().getFullYear()
const count = <T,>(xs: T[], f: (x: T) => string | number | null | undefined) => {
  const m = new Map<string | number, number>()
  for (const x of xs) {
    const k = f(x)
    if (k !== null && k !== undefined && k !== '') m.set(k, (m.get(k) || 0) + 1)
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}

const tracks = albums.reduce((s, a) => s + a.tracks, 0)
const seconds = albums.reduce((s, a) => s + a.duration, 0)
const byYear = [...albums].sort((a, b) => a.year - b.year)
const years = albums.map(a => a.year)
const genreCounts = count(albums.flatMap(a => a.genres.map(g => ({ g }))), x => x.g)
const decadeCounts = count(albums, a => decadeOf(a.year)).sort((a, b) => +a[0] - +b[0])
const hiRes = albums.filter(isHiRes)
const albumsByArtist = count(albums, a => a.artistKey)
const topArtistKey = albumsByArtist[0]
const rateCounts = count(albums, a => a.rate).sort((a, b) => +a[0] - +b[0])
const labels = count(albums.filter(a => a.label), a => a.label)
const longestAlbum = [...albums].sort((a, b) => b.duration - a.duration)[0]
const longestTrack = albums.reduce((best, a) => (a.longest.dur > best.longest.dur ? a : best), albums[0])
const mostTracks = [...albums].sort((a, b) => b.tracks - a.tracks)[0]
const shortest = [...albums].filter(a => a.tracks > 1).sort((a, b) => a.duration - b.duration)[0]
const bestYear = count(albums, a => a.year)[0]
const rareGenres = genreCounts.filter(([, n]) => n === 1).map(([g]) => g)
const avgYear = years.reduce((s, y) => s + y, 0) / years.length

const located = artists.filter(a => a.country)
const countryCounts = count(located, a => a.country).map(([code, n]) => ({
  code: String(code), n, name: worldMap.countries[String(code)]?.name ?? String(code),
}))

// Traits for the "collection twin": 0-100 each, from the shelf only.
const spread = new Set(genreCounts.map(([g]) => g)).size
const traits = {
  vintage: Math.min(100, Math.round(((THIS_YEAR - avgYear) / 20) * 100)),
  hifi: Math.round((hiRes.length / albums.length) * 100 * 2.2),
  global: Math.min(100, Math.round((countryCounts.length / 12) * 100)),
  variety: Math.min(100, Math.round((spread / 20) * 100)),
}
const traitNames: Record<keyof typeof traits, [string, string]> = {
  vintage: ['Time-travelling', 'Archivist'],
  hifi: ['Golden-eared', 'Audiophile'],
  global: ['Passport-stamped', 'Wanderer'],
  variety: ['Genre-hopping', 'Crate Digger'],
}
const ranked = (Object.keys(traits) as (keyof typeof traits)[]).sort((a, b) => traits[b] - traits[a])
const twinName = `${traitNames[ranked[0]][0]} ${traitNames[ranked[1]][1]}`

export const stats = {
  artists: artists.length,
  albums: albums.length,
  tracks,
  hours: Math.round(seconds / 3600),
  days: +(seconds / 86400).toFixed(1),
  oldest: byYear[0],
  newest: byYear[byYear.length - 1],
  avgAge: +(THIS_YEAR - avgYear).toFixed(1),
  avgYear: Math.round(avgYear),
  decades: decadeCounts.map(([d, n]) => ({ decade: +d, n })),
  genres: genreCounts.map(([g, n]) => ({ genre: String(g), n })),
  rareGenres,
  losslessShare: Math.round((albums.filter(a => ['flac', 'wav'].includes(a.format)).length / albums.length) * 100),
  hiResAlbums: hiRes.length,
  hiResShare: Math.round((hiRes.length / albums.length) * 100),
  bit24: albums.filter(a => (a.bits ?? 0) >= 24).length,
  rates: rateCounts.map(([r, n]) => ({ rate: +r, n })),
  topArtist: { name: albums.find(a => a.artistKey === topArtistKey[0])!.artist, albums: topArtistKey[1] },
  longestAlbum, longestTrack, mostTracks, shortest,
  topLabel: labels[0] && (!labels[1] || labels[1][1] < labels[0][1]) ? { name: String(labels[0][0]), n: labels[0][1] } : null,
  bestYear: { year: +bestYear[0], n: bestYear[1] },
  countries: countryCounts,
  located: located.length,
  traits, twinName,
}

export type Bubble = { genre: string; n: number; x: number; y: number; r: number }
/** Greedy circle packing on a fixed canvas, largest first. */
export function packBubbles(w: number, h: number, minCount: number): Bubble[] {
  const max = stats.genres[0].n
  const top = stats.genres.filter(g => g.n >= minCount)
  for (let scale = 1; scale > 0.4; scale -= 0.06) {
    const placed: Bubble[] = []
    for (const g of top) {
      const r = (30 + Math.sqrt(g.n / max) * 62) * scale * Math.min(1, w / 560)
      let angle = 0, rad = 0, spot: Bubble | null = null
      while (!spot && rad < 500) {
        const x = w / 2 + Math.cos(angle) * rad * 1.45
        const y = h / 2 + Math.sin(angle) * rad
        const fits = x - r > 4 && x + r < w - 4 && y - r > 4 && y + r < h - 4
        if (fits && placed.every(p => Math.hypot(p.x - x, p.y - y) > p.r + r + 3)) spot = { genre: g.genre, n: g.n, x, y, r }
        angle += 0.5; rad += 0.35
      }
      if (spot) placed.push(spot)
    }
    if (placed.length === top.length) return placed
  }
  return []
}
export type { Album }
