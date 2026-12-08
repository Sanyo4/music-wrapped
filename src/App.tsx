import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { stats, packBubbles } from './stats'
import { worldMap, fmtDur, fmtRate } from './data'
import { Cover, CountUp, useSeen, flag } from './util'
import Shelf from './Shelf'

const SECTIONS = ['Start', 'Numbers', 'Map', 'Age', 'Genres', 'Sound', 'Facts', 'Twin', 'Shelf'] as const

function Card({ id, label, children, className = '' }: { id: string; label: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`card ${className}`} aria-label={label} data-card>
      {children}
    </section>
  )
}

function Rail() {
  const [active, setActive] = useState(0)
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>('[data-card]')]
    const io = new IntersectionObserver(
      es => es.forEach(e => e.isIntersecting && setActive(els.indexOf(e.target as HTMLElement))),
      { threshold: 0.5 },
    )
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])
  return (
    <nav className="rail" aria-label="Sections">
      {SECTIONS.map((s, i) => (
        <a key={s} href={`#${s.toLowerCase()}`} className={i === active ? 'on' : i < active ? 'done' : ''}
          aria-label={s} aria-current={i === active ? 'step' : undefined} />
      ))}
    </nav>
  )
}

function Hero() {
  const [moved, setMoved] = useState(false)
  useEffect(() => {
    const f = () => setMoved(true)
    window.addEventListener('scroll', f, { once: true, passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  return (
    <Card id="start" label="Music Wrapped" className="hero">
      <div className="panel hero-panel">
        <h1>Music <span>Wrapped</span></h1>
        <p className="lede">A tour of a home music library.</p>
        <a className="gel" href="#numbers">
          Start
          <svg className={moved ? '' : 'bob'} width="18" height="18" viewBox="0 0 18 18" aria-hidden><path d="M4 7l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </a>
      </div>
      <Hills />
    </Card>
  )
}

function Hills() {
  return (
    <svg className="hills" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8be65a" /><stop offset="1" stopColor="#2aa84a" /></linearGradient>
        <linearGradient id="h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5fd36b" /><stop offset="1" stopColor="#12843f" /></linearGradient>
      </defs>
      <path d="M0 120 C200 40 380 60 560 110 S960 160 1200 70 V200 H0Z" fill="url(#h2)" opacity=".9" />
      <path d="M0 160 C220 90 420 120 640 150 S1020 170 1200 120 V200 H0Z" fill="url(#h1)" />
    </svg>
  )
}

function Numbers() {
  const [ref, seen] = useSeen<HTMLDivElement>()
  const items: [string, number][] = [['Artists', stats.artists], ['Albums', stats.albums], ['Tracks', stats.tracks], ['Hours', stats.hours]]
  return (
    <Card id="numbers" label="Headline numbers">
      <div className="panel" ref={ref}>
        <h2>The shelf, in numbers</h2>
        <div className="bubbles-4">
          {items.map(([l, n], i) => (
            <div className="orb" key={l} style={{ ['--d' as string]: `${i * 90}ms` }}>
              <b><CountUp to={n} go={seen} /></b>
              <span>{l}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}

function WorldMap() {
  const [ref, seen] = useSeen<HTMLDivElement>(0.3)
  const [hot, setHot] = useState<string | null>(null)
  const entries = Object.entries(worldMap.countries)
  const top = stats.countries.slice(0, 6)
  return (
    <Card id="map" label="Where the music comes from">
      <div className={`panel wide ${seen ? 'in' : ''}`} ref={ref}>
        <h2>Where it comes from</h2>
        <div className="sea">
          <svg viewBox={`0 0 ${worldMap.width} ${worldMap.height}`} role="img"
            aria-label={`Map of artist origins. ${top.map(c => `${c.name} ${c.n}`).join(', ')}.`}>
            <defs>
              <radialGradient id="orb" cx=".35" cy=".3" r=".8">
                <stop offset="0" stopColor="#ffffff" stopOpacity=".95" />
                <stop offset=".35" stopColor="#7be8ff" stopOpacity=".9" />
                <stop offset="1" stopColor="#0a7fc4" stopOpacity=".95" />
              </radialGradient>
            </defs>
            <path d={worldMap.land} className="land" />
            {entries.map(([code, c], i) => {
              const r = c.r
              return (
                <g key={code} className="pin" style={{ ['--i' as string]: i }} onMouseEnter={() => setHot(code)} onMouseLeave={() => setHot(null)}>
                  <circle cx={c.x} cy={c.y} r={r} fill="url(#orb)" stroke="#fff" strokeWidth="2" />
                  <text x={c.x} y={c.y + 8} textAnchor="middle" className="pin-n">{c.artists}</text>
                  {hot === code && <title>{c.name}</title>}
                </g>
              )
            })}
          </svg>
        </div>
        <ul className="chips">
          {top.map(c => <li key={c.code}><span aria-hidden>{flag(c.code)}</span> {c.name}</li>)}
        </ul>
        <p className="foot">{stats.located} artists placed, from MusicBrainz.</p>
      </div>
    </Card>
  )
}

function Age() {
  const [ref, seen] = useSeen<HTMLDivElement>(0.3)
  const max = Math.max(...stats.decades.map(d => d.n))
  return (
    <Card id="age" label="How old the music is">
      <div className={`panel wide ${seen ? 'in' : ''}`} ref={ref}>
        <h2>How old is it?</h2>
        <p className="big"><b><CountUp to={stats.avgAge} go={seen} decimals={1} /></b> years<small>average album age</small></p>
        <div className="bars" role="img" aria-label={`Albums per decade: ${stats.decades.map(d => `${d.decade}s ${d.n}`).join(', ')}`}>
          {stats.decades.map((d, i) => (
            <div key={d.decade} className="bar" style={{ ['--h' as string]: `${Math.max(6, (d.n / max) * 100)}%`, ['--i' as string]: i }}>
              <em>{d.n}</em><i /><span>{String(d.decade).slice(2)}s</span>
            </div>
          ))}
        </div>
        <div className="duo">
          {[['Oldest', stats.oldest], ['Newest', stats.newest]].map(([l, a]) => {
            const al = a as typeof stats.oldest
            return (
              <div className="mini" key={l as string}>
                <Cover id={al.art} size={72} />
                <div><small>{l as string}</small><b>{al.album}</b><span>{al.artist}, {al.year}</span></div>
              </div>
            )
          })}
        </div>
      </div>
    </Card>
  )
}

function Genres() {
  const [ref, seen] = useSeen<HTMLDivElement>(0.3)
  const narrow = typeof window !== 'undefined' && window.matchMedia('(max-width: 560px)').matches
  const W = narrow ? 340 : 640, H = narrow ? 400 : 400
  const bubbles = useMemo(() => packBubbles(W, H, narrow ? 14 : 10), [W, H, narrow])
  const shown = new Set(bubbles.map(b => b.genre))
  const rest = stats.genres.filter(g => !shown.has(g.genre))
  return (
    <Card id="genres" label="Genres">
      <div className={`panel wide ${seen ? 'in' : ''}`} ref={ref}>
        <h2>What it sounds like</h2>
        <svg viewBox={`0 0 ${W} ${H}`} className="genre-svg" role="img" aria-label={`Genres by album count: ${stats.genres.map(g => `${g.genre} ${g.n}`).join(', ')}`}>
          <defs>
            <radialGradient id="gb" cx=".32" cy=".28" r=".85">
              <stop offset="0" stopColor="#fff" stopOpacity=".95" />
              <stop offset=".3" stopColor="#bdf3ff" stopOpacity=".9" />
              <stop offset="1" stopColor="#35b6ee" stopOpacity=".95" />
            </radialGradient>
            <radialGradient id="gg" cx=".32" cy=".28" r=".85">
              <stop offset="0" stopColor="#fff" stopOpacity=".95" />
              <stop offset=".3" stopColor="#d4ffb8" stopOpacity=".9" />
              <stop offset="1" stopColor="#4bc766" stopOpacity=".95" />
            </radialGradient>
          </defs>
          {bubbles.map((b, i) => (
            <g key={b.genre} className="gb" style={{ ['--i' as string]: i }}>
              <circle cx={b.x} cy={b.y} r={b.r} fill={i % 2 ? 'url(#gg)' : 'url(#gb)'} stroke="#fff" strokeWidth="2" />
              <text x={b.x} y={b.y - 2} textAnchor="middle" className="gb-t">
                <tspan x={b.x} fontSize={Math.max(11, Math.min(22, (b.r * 1.7) / Math.max(6, b.genre.length * 0.62)))}>{b.genre}</tspan>
                <tspan x={b.x} dy={b.r > 60 ? 24 : 17} className="gb-n" fontSize={b.r > 60 ? 20 : 14}>{b.n}</tspan>
              </text>
            </g>
          ))}
        </svg>
        <ul className="chips">
          {rest.map(g => <li key={g.genre}>{g.genre} <b>{g.n}</b></li>)}
        </ul>
      </div>
    </Card>
  )
}

function Sound() {
  const [ref, seen] = useSeen<HTMLDivElement>(0.3)
  const max = Math.max(...stats.rates.map(r => r.n))
  return (
    <Card id="sound" label="Formats and hi-res audio">
      <div className={`panel wide ${seen ? 'in' : ''}`} ref={ref}>
        <h2>How good it sounds</h2>
        <div className="duo big-duo">
          <div className="orb lg"><b><CountUp to={stats.losslessShare} go={seen} />%</b><span>lossless</span></div>
          <div className="orb lg green"><b><CountUp to={stats.hiResAlbums} go={seen} /></b><span>albums above CD quality</span></div>
        </div>
        <div className="bars rates" role="img" aria-label={`Albums by sample rate: ${stats.rates.map(r => `${fmtRate(r.rate)} ${r.n}`).join(', ')}`}>
          {stats.rates.map((r, i) => (
            <div key={r.rate} className="bar" style={{ ['--h' as string]: `${Math.max(6, (r.n / max) * 100)}%`, ['--i' as string]: i }}>
              <em>{r.n}</em><i /><span>{r.rate / 1000}k</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}

function Facts() {
  const [ref, seen] = useSeen<HTMLDivElement>(0.2)
  const s = stats
  const facts: { k: string; v: string; sub: string; art?: string | null }[] = [
    { k: 'Longest album', v: s.longestAlbum.album, sub: `${s.longestAlbum.artist}, ${fmtDur(s.longestAlbum.duration)}`, art: s.longestAlbum.art },
    { k: 'Longest track', v: s.longestTrack.longest.title, sub: `${s.longestTrack.artist}, ${Math.floor(s.longestTrack.longest.dur / 60)} min ${s.longestTrack.longest.dur % 60} s`, art: s.longestTrack.art },
    { k: 'Most albums', v: s.topArtist.name, sub: `${s.topArtist.albums} on the shelf` },
    { k: 'Busiest year', v: String(s.bestYear.year), sub: `${s.bestYear.n} albums came out` },
    { k: 'Rarest genres', v: s.rareGenres.slice(0, 2).join(' and ') || '—', sub: `${s.rareGenres.length} genres with one album` },
    s.topLabel
      ? { k: 'Top label', v: s.topLabel.name, sub: `${s.topLabel.n} albums` }
      : { k: 'Most tracks', v: s.mostTracks.album, sub: `${s.mostTracks.tracks} tracks`, art: s.mostTracks.art },
  ]
  return (
    <Card id="facts" label="Fun facts">
      <div className={`panel wide ${seen ? 'in' : ''}`} ref={ref}>
        <h2>Shelf facts</h2>
        <div className="facts">
          {facts.map((f, i) => (
            <div className="fact" key={f.k} style={{ ['--i' as string]: i }}>
              {f.art && <Cover id={f.art} size={56} />}
              <small>{f.k}</small>
              <b>{f.v}</b>
              <span>{f.sub}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}

function Twin() {
  const [ref, seen] = useSeen<HTMLDivElement>(0.3)
  const t = stats.traits
  const rows: [string, number][] = [['Vintage', t.vintage], ['Hi-fi', t.hifi], ['Global', t.global], ['Variety', t.variety]]
  return (
    <Card id="twin" label="Collection twin">
      <div className={`panel wide ${seen ? 'in' : ''}`} ref={ref}>
        <h2>The shelf is a</h2>
        <p className="twin">{stats.twinName}</p>
        <div className="meters">
          {rows.map(([l, v], i) => (
            <div className="meter" key={l} style={{ ['--v' as string]: `${Math.min(100, v)}%`, ['--i' as string]: i }}>
              <span>{l}</span><div><i /></div><b>{Math.min(100, v)}</b>
            </div>
          ))}
        </div>
        <p className="foot">Scored from tags on the files. It knows what is stored, not what is played.</p>
      </div>
    </Card>
  )
}

const BUBBLES = Array.from({ length: 16 }, (_, i) => ({
  x: (i * 37 + 11) % 100, s: 18 + ((i * 53) % 70), d: 14 + ((i * 7) % 16), o: -((i * 5) % 20),
}))

export default function App() {
  useEffect(() => {
    const go = () => { const id = location.hash.slice(1); if (id) document.getElementById(id)?.scrollIntoView() }
    go()
    window.addEventListener('hashchange', go)
    return () => window.removeEventListener('hashchange', go)
  }, [])
  return (
    <>
      <a className="skip" href="#shelf">Skip to the shelf</a>
      <div className="sky" aria-hidden>
        <div className="flare" />
        {BUBBLES.map((b, i) => (
          <span key={i} className="amb" style={{ left: `${b.x}%`, width: b.s, height: b.s, animationDuration: `${b.d}s`, animationDelay: `${b.o}s` }} />
        ))}
      </div>
      <Rail />
      <main>
        <Hero />
        <Numbers />
        <WorldMap />
        <Age />
        <Genres />
        <Sound />
        <Facts />
        <Twin />
        <Shelf />
      </main>
    </>
  )
}
