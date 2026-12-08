import { useEffect, useMemo, useRef, useState } from 'react'
import { albums, artists, countryName, decadeOf, fmtDur, fmtRate, isHiRes, worldMap, type Album } from './data'
import { Cover, flag } from './util'
import spotifyIds from './data/spotify.json'
import spotifyArtists from './data/spotify-artists.json'

// Exact album when known, else the artist's page (Spotify's mobile site drops search terms from links), else a search.
const spotifyLink = (a: Album) => {
  const album = (spotifyIds as Record<string, string>)[a.id]
  if (album) return { href: `https://open.spotify.com/album/${album}`, label: 'Open in Spotify' }
  const artist = (spotifyArtists as Record<string, string>)[a.artistKey]
  if (artist) return { href: `https://open.spotify.com/artist/${artist}`, label: 'Open artist in Spotify' }
  return { href: `https://open.spotify.com/search/${encodeURIComponent(`${a.artist} ${a.album}`)}`, label: 'Search in Spotify' }
}

type View = 'albums' | 'artists'
const PAGE = 60

const genres = [...new Set(albums.flatMap(a => a.genres))].sort()
const decades = [...new Set(albums.map(a => decadeOf(a.year)))].sort((a, b) => b - a)
const countries = Object.entries(worldMap.countries).sort((a, b) => a[1].name.localeCompare(b[1].name))
const norm = (t: string) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019]/g, "'").toLowerCase()
const fmtFormat = (a: Album) => `${a.format.toUpperCase()} ${a.bits ?? 16}-bit ${fmtRate(a.rate)}`

export default function Shelf() {
  const [view, setView] = useState<View>('albums')
  const [q, setQ] = useState('')
  const [genre, setGenre] = useState('')
  const [decade, setDecade] = useState('')
  const [country, setCountry] = useState('')
  const [shown, setShown] = useState(PAGE)
  const [artistKey, setArtistKey] = useState('')
  const [open, setOpen] = useState<Album | null>(null)
  const dlg = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [focusAt, setFocusAt] = useState<number | null>(null)
  useEffect(() => {
    if (focusAt === null) return
    document.querySelectorAll<HTMLElement>('#shelf .grid .tile')[focusAt]?.focus()
    setFocusAt(null)
  }, [focusAt, shown])
  useEffect(() => { if (open) heading.current?.focus() }, [open?.id])

  const matches = useMemo(() => {
    const n = norm(q.trim())
    return albums.filter(a =>
      (!n || norm(a.album).includes(n) || norm(a.artist).includes(n)) &&
      (!genre || a.genres.includes(genre)) &&
      (!decade || decadeOf(a.year) === +decade) &&
      (!country || a.country === country) &&
      (!artistKey || a.artistKey === artistKey))
  }, [q, genre, decade, country, artistKey])

  const artistRows = useMemo(() => {
    const m = new Map<string, Album[]>()
    for (const a of matches) m.set(a.artistKey, [...(m.get(a.artistKey) || []), a])
    return [...m.entries()].map(([k, als]) => ({ key: k, name: als[0].artist, country: als[0].country, albums: als }))
  }, [matches])

  useEffect(() => { setShown(PAGE) }, [q, genre, decade, country, artistKey, view])

  useEffect(() => {
    const d = dlg.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const active = !!(q || genre || decade || country || artistKey)
  const clear = () => { setQ(''); setGenre(''); setDecade(''); setCountry(''); setArtistKey('') }
  const artistName = artistKey ? artists.find(a => a.key === artistKey)?.name : ''
  const others = open ? albums.filter(a => a.artistKey === open.artistKey && a.id !== open.id) : []

  return (
    <section id="shelf" className="card shelf" aria-label="Browse the collection" data-card>
      <div className="panel shelf-panel">
        <div className="shelf-head">
          <h2>The shelf</h2>
          <div className="seg" role="group" aria-label="View">
            <button aria-pressed={view === 'albums'} onClick={() => setView('albums')}>Albums</button>
            <button aria-pressed={view === 'artists'} onClick={() => setView('artists')}>Artists</button>
          </div>
        </div>
        <div className="filters">
          <input type="search" placeholder="Search albums and artists" aria-label="Search albums and artists" value={q} onChange={e => setQ(e.target.value)} />
          <select aria-label="Genre" value={genre} onChange={e => setGenre(e.target.value)}>
            <option value="">Genre</option>{genres.map(g => <option key={g}>{g}</option>)}
          </select>
          <select aria-label="Decade" value={decade} onChange={e => setDecade(e.target.value)}>
            <option value="">Decade</option>{decades.map(d => <option key={d} value={d}>{d}s</option>)}
          </select>
          <select aria-label="Country" value={country} onChange={e => setCountry(e.target.value)}>
            <option value="">Country</option>{countries.map(([c, v]) => <option key={c} value={c}>{v.name}</option>)}
          </select>
        </div>
        <div className="result-line" aria-live="polite">
          <span><b>{view === 'albums' ? matches.length : artistRows.length}</b> of {view === 'albums' ? albums.length : artists.length}</span>
          {artistKey && <button className="tag" onClick={() => setArtistKey('')}>{artistName} ✕</button>}
          {active && <button className="link" onClick={clear}>Clear</button>}
          {view === 'albums' && <span className="legend"><i className="hr" aria-hidden /> Hi-res</span>}
        </div>

        {matches.length === 0 ? (
          <p className="empty">Nothing matches. Loosen a filter.</p>
        ) : view === 'albums' ? (
          <ul className="grid">
            {matches.slice(0, shown).map(a => (
              <li key={a.id}>
                <button className="tile" onClick={() => setOpen(a)} aria-label={`${a.album} by ${a.artist}`}>
                  <span className="art"><Cover id={a.art} />{isHiRes(a) && <i className="hr" role="img" aria-label="Hi-res" />}</span>
                  <b>{a.album}</b><span>{a.artist}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="grid">
            {artistRows.slice(0, shown).map(r => (
              <li key={r.key}>
                <button className="tile" onClick={() => { setArtistKey(r.key); setView('albums') }} aria-label={`${r.name}, ${r.albums.length} ${r.albums.length === 1 ? 'album' : 'albums'}`}>
                  <span className="art stack">
                    {r.albums.slice(0, 3).map((a, i) => <Cover key={a.id} id={a.art} className={`s${i}`} />)}
                    <i className="n">{r.albums.length}</i>
                  </span>
                  <b>{r.name}</b><span>{r.country ? `${flag(r.country)} ${countryName(r.country)}` : ' '}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {(view === 'albums' ? matches.length : artistRows.length) > shown && (
          <div className="more-row"><button className="gel" onClick={() => { const from = shown; setShown(n => n + PAGE); setFocusAt(from) }}>Show {Math.min(PAGE, (view === 'albums' ? matches.length : artistRows.length) - shown)} more</button></div>
        )}
      </div>

      <dialog ref={dlg} className="sheet" onClose={() => setOpen(null)} onClick={e => e.target === dlg.current && setOpen(null)} aria-label="Album details">
        {open && (
          <div className="sheet-in">
            <button className="x" onClick={() => setOpen(null)} aria-label="Close">✕</button>
            <Cover id={open.art} className="hero-cover" size={300} alt={`${open.album} cover`} />
            <div className="sheet-body">
              <h3 ref={heading} tabIndex={-1}>{open.album}</h3>
              <button className="link big-link" onClick={() => { setArtistKey(open.artistKey); setView('albums'); setOpen(null) }}>{open.artist}</button>
              <p className="meta">{open.year} · {open.tracks} {open.tracks === 1 ? 'track' : 'tracks'} · {fmtDur(open.duration)}</p>
              <ul className="chips">
                {open.genres.map(g => <li key={g}>{g}</li>)}
                {open.country && <li>{flag(open.country)} {countryName(open.country)}</li>}
                {open.label && <li>{open.label}</li>}
              </ul>
              <p className={`fmt ${isHiRes(open) ? 'hi' : ''}`}>{fmtFormat(open)}</p>
              {(() => { const l = spotifyLink(open); return <a className="gel spotify" href={l.href} target="_blank" rel="noopener noreferrer">{l.label} <span aria-hidden>↗</span></a> })()}
              {others.length > 0 && (
                <div className="more">
                  {others.slice(0, 6).map(o => (
                    <button key={o.id} onClick={() => setOpen(o)} aria-label={`${o.album}`}><Cover id={o.art} size={64} /></button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </dialog>
    </section>
  )
}
