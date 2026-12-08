import raw from './data/collection.json'
import map from './data/map.json'

export type Album = {
  id: string; artist: string; artistKey: string; album: string; year: number; genres: string[]
  label: string; tracks: number; duration: number; format: string; bits: number | null
  rate: number | null; art: string | null; country: string | null
  longest: { title: string; dur: number }
}
export type Artist = { key: string; name: string; country: string | null; city: string | null; albums: number }
export const albums = raw.albums as Album[]
export const artists = raw.artists as Artist[]
export const worldMap = map as {
  width: number; height: number; land: string
  countries: Record<string, { name: string; x: number; y: number; r: number; artists: number }>
}
export const countryName = (code: string | null) => (code && worldMap.countries[code]?.name) || null
export const decadeOf = (y: number) => Math.floor(y / 10) * 10
export const isHiRes = (a: Album) => (a.bits ?? 16) > 16 || (a.rate ?? 44100) > 48000
export const fmtDur = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60)
  return h ? `${h} h ${m} min` : `${m} min`
}
export const fmtRate = (r: number | null) => (r ? `${r / 1000} kHz` : '')
