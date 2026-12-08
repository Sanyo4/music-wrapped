# Music Wrapped

A static Wrapped-style page about a home music library. Vite, React, TypeScript. No backend.

## How the data is made

Run once, outside the repo's build. `~/Music` is only read, never written.

1. `scripts/extract.py` reads tags with mutagen and writes `data/albums.json` and cover art as 300px webp in `public/art/`. It copies a fixed list of fields only. No play counts, ratings, last played, skips or file paths are read or written. It skips the Music.app library folder.
2. `scripts/lookup_mb.py` looks up each artist's origin on MusicBrainz (1 request per second, generic user agent) and caches it in `data/mb_cache.json`.
3. `scripts/build_data.py` merges them into `src/data/collection.json`. `scripts/build-map.mjs` projects the world map into `src/data/map.json`.

## Run

```
npm install
npm run dev
npm run build
```

`scripts/shoot.mjs`, `scripts/interact.mjs` and `scripts/measure.mjs` drive a built copy with the system Chrome for screenshots, a click-through and layout numbers.
